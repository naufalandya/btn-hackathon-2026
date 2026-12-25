/**
 * F044 Mode Rumah dan F041 Deteksi Intrusi.
 *
 * Sesuai arsitektur sistem as-built rumah subsidi:
 * 1. Tidak ada kamera (F041 aturan 5): privasi penghuni, biaya murah untuk MBR,
 *    dan minim kebutuhan bandwidth. Deteksi berbasis sensor PIR (gerak) dan reed
 *    switch (kontak).
 * 2. Mode rumah (F044) memberi konteks pada pembacaan sensor:
 *    - `di_rumah`: intrusi nonaktif, kenyamanan termal dipantau.
 *    - `pergi`: intrusi aktif penuh, konsumsi hantu dipantau (F024, F072).
 *    - `tidur`: intrusi perimeter (kontak pintu/jendela), ambang CO diperketat.
 *    - `liburan`: intrusi penuh, toleransi anomali listrik rendah.
 *    - `renovasi`: alarm gerak dilonggarkan, akses tukang aktif.
 * 3. Aturan 3 F044: keselamatan gas dan kebakaran TIDAK PERNAH tunduk pada mode.
 *    Mode renovasi dan pergi tetap mendeteksi gas LPG dan kebakaran dengan sensitivitas penuh.
 */

export type ModeRumah = 'di_rumah' | 'pergi' | 'tidur' | 'liburan' | 'renovasi';

export const DAFTAR_MODE_RUMAH: readonly ModeRumah[] = [
  'di_rumah', 'pergi', 'tidur', 'liburan', 'renovasi',
];

export interface InfoModeRumah {
  mode: ModeRumah;
  label: string;
  ikon: string;
  keterangan: string;
  intrusiAktif: boolean;
}

export const INFO_MODE_RUMAH: Readonly<Record<ModeRumah, InfoModeRumah>> = {
  di_rumah: {
    mode: 'di_rumah',
    label: 'Di Rumah',
    ikon: '🏠',
    keterangan: 'Penghuni beraktivitas normal. Deteksi intrusi dinonaktifkan.',
    intrusiAktif: false,
  },
  pergi: {
    mode: 'pergi',
    label: 'Pergi',
    ikon: '🚶',
    keterangan: 'Rumah kosong harian. Deteksi intrusi aktif penuh, konsumsi hantu dipantau.',
    intrusiAktif: true,
  },
  tidur: {
    mode: 'tidur',
    label: 'Tidur',
    ikon: '🌙',
    keterangan: 'Penghuni istirahat malam. Perimeter pintu/jendela dipantau ketat.',
    intrusiAktif: true,
  },
  liburan: {
    mode: 'liburan',
    label: 'Liburan',
    ikon: '🏖️',
    keterangan: 'Rumah kosong jangka panjang. Seluruh anomali dan intrusi dipantau penuh.',
    intrusiAktif: true,
  },
  renovasi: {
    mode: 'renovasi',
    label: 'Renovasi',
    ikon: '🔨',
    keterangan: 'Tukang sedang bekerja. Alarm gerak dilonggarkan, alarm gas dan kebakaran tetap aktif.',
    intrusiAktif: false,
  },
};

export type KeyakinanIntrusi = 'rendah' | 'sedang' | 'tinggi';
export type TingkatIntrusi = 'aman' | 'waspada' | 'alarm';

export interface SampelSensorKeamanan {
  ts: number;
  slotId: string;
  ruangan: string;
  metrik: 'gerak' | 'kontak';
  nilai: number;
}

export interface HasilEvaluasiIntrusi {
  terdeteksi: boolean;
  tingkat: TingkatIntrusi;
  keyakinan: KeyakinanIntrusi | null;
  urutanSensor: string[];
  ringkasan: string;
  alasan: string;
}

/** Jendela waktu korelasi antar sensor (detik). Kontak terbuka lalu gerak dalam 60s. */
export const JENDELA_KORELASI_DETIK = 60;

/**
 * Kontak reed switch normal:
 * 1 = kontak rapat/tertutup (pintu tertutup).
 * 0 = kontak terputus/terbuka (pintu/jendela terbuka).
 */
export function isKontakTerbuka(nilai: number): boolean {
  return nilai === 0;
}

/** PIR sensor normal: 1 = terdeteksi gerak, 0 = tenang. */
export function isAdaGerak(nilai: number): boolean {
  return nilai > 0;
}

/**
 * F041 aturan 1-4: evaluasi urutan sensor dalam konteks mode rumah.
 */
export function evaluasiIntrusi(
  mode: ModeRumah,
  riwayatSensor: readonly SampelSensorKeamanan[],
  sekarangTs = Date.now(),
): HasilEvaluasiIntrusi {
  // Aturan 1: di_rumah dan renovasi tidak memicu alarm intrusi
  if (mode === 'di_rumah') {
    return {
      terdeteksi: false,
      tingkat: 'aman',
      keyakinan: null,
      urutanSensor: [],
      ringkasan: 'Aman: mode di rumah mengizinkan aktivitas normal.',
      alasan: 'Mode di rumah mengabaikan pemicu intrusi.',
    };
  }

  if (mode === 'renovasi') {
    return {
      terdeteksi: false,
      tingkat: 'aman',
      keyakinan: null,
      urutanSensor: [],
      ringkasan: 'Aman: mode renovasi melonggarkan deteksi gerak.',
      alasan: 'Mode renovasi menekan alarm gerak untuk mencegah alarm palsu saat tukang bekerja.',
    };
  }

  // Filter sampel dalam jendela korelasi
  const batasTs = sekarangTs - JENDELA_KORELASI_DETIK * 1000;
  const sampelRelevan = riwayatSensor
    .filter((s) => s.ts >= batasTs && s.ts <= sekarangTs)
    .sort((a, b) => a.ts - b.ts);

  const adaKontakTerbuka = sampelRelevan.find((s) => s.metrik === 'kontak' && isKontakTerbuka(s.nilai));
  const adaGerak = sampelRelevan.find((s) => s.metrik === 'gerak' && isAdaGerak(s.nilai));

  // Aturan 2: Urutan kontak lalu PIR = keyakinan tinggi
  if (adaKontakTerbuka && adaGerak) {
    const urutan: string[] = [];
    if (adaKontakTerbuka.ts <= adaGerak.ts) {
      urutan.push(`kontak:${adaKontakTerbuka.slotId}@${adaKontakTerbuka.ruangan}`);
      urutan.push(`gerak:${adaGerak.slotId}@${adaGerak.ruangan}`);
    } else {
      urutan.push(`gerak:${adaGerak.slotId}@${adaGerak.ruangan}`);
      urutan.push(`kontak:${adaKontakTerbuka.slotId}@${adaKontakTerbuka.ruangan}`);
    }

    return {
      terdeteksi: true,
      tingkat: 'alarm',
      keyakinan: 'tinggi',
      urutanSensor: urutan,
      ringkasan: `Intrusi terdeteksi dengan keyakinan tinggi di ${adaGerak.ruangan} setelah akses pintu/jendela.`,
      alasan: 'Korelasi kontak pintu terbuka diikuti deteksi gerak dalam rumah kosong.',
    };
  }

  // Kontak terbuka tanpa gerak terdeteksi
  if (adaKontakTerbuka && !adaGerak) {
    return {
      terdeteksi: true,
      tingkat: 'alarm',
      keyakinan: 'sedang',
      urutanSensor: [`kontak:${adaKontakTerbuka.slotId}@${adaKontakTerbuka.ruangan}`],
      ringkasan: `Akses pintu/jendela terbuka di ${adaKontakTerbuka.ruangan} saat rumah mode ${INFO_MODE_RUMAH[mode].label.toLowerCase()}.`,
      alasan: 'Pintu atau jendela terbuka tanpa laporan gerak di dalam.',
    };
  }

  // Aturan 4: PIR sendiri tanpa kontak terbuka = keyakinan rendah (bisa hewan, gorden, serangga)
  if (!adaKontakTerbuka && adaGerak) {
    const jumlahSampelGerak = sampelRelevan.filter((s) => s.metrik === 'gerak' && isAdaGerak(s.nilai)).length;
    // Bila hanya satu sampel sesaat, status waspada bukan alarm langsung
    if (jumlahSampelGerak <= 1) {
      return {
        terdeteksi: true,
        tingkat: 'waspada',
        keyakinan: 'rendah',
        urutanSensor: [`gerak:${adaGerak.slotId}@${adaGerak.ruangan}`],
        ringkasan: `Gerakan tunggal terdeteksi di ${adaGerak.ruangan}. Potensi alarm palsu (hewan/gorden).`,
        alasan: 'PIR sendiri tanpa pembukaan kontak awal diberi keyakinan rendah.',
      };
    }

    return {
      terdeteksi: true,
      tingkat: 'alarm',
      keyakinan: 'sedang',
      urutanSensor: [`gerak:${adaGerak.slotId}@${adaGerak.ruangan}x${jumlahSampelGerak}`],
      ringkasan: `Aktivitas gerak berulang di ${adaGerak.ruangan} saat rumah mode ${INFO_MODE_RUMAH[mode].label.toLowerCase()}.`,
      alasan: 'Deteksi gerak berkelanjutan di dalam ruangan tanpa reed terbuka.',
    };
  }

  return {
    terdeteksi: false,
    tingkat: 'aman',
    keyakinan: null,
    urutanSensor: [],
    ringkasan: `Aman: tidak ada aktivitas mencurigakan saat mode ${INFO_MODE_RUMAH[mode].label.toLowerCase()}.`,
    alasan: 'Sensor dalam batas normal.',
  };
}
