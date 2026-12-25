/**
 * F106 — Laporan Berkala & Ringkasan Kondisi Rumah.
 *
 * Menerapkan:
 * - Pembuatan ringkasan mingguan (tiap Senin) dan bulanan untuk penghuni rumah subsidi.
 * - Aturan 1: Jangan kirim laporan kosong. Jika kondisi normal tanpa hal baru, pengiriman dihindari.
 * - Aturan 2: Laporan mingguan maksimal 5 butir ringkasan padat dan jelas.
 * - Aturan 3: Menyertakan minimal satu pencapaian positif bila ada (tagihan turun, perbaikan selesai, indeks naik).
 * - Aturan 4: Gaya bahasa pendek, konkret, dan mudah dipahami tanpa jargon teknis.
 * - Aturan 5: Penghuni dapat menonaktifkan laporan berkala, tetapi alarm keselamatan vital tidak bisa dimatikan.
 */

export type JenisLaporanBerkala = 'mingguan' | 'bulanan';

export interface PreferensiNotifikasiPenghuni {
  unitId: string;
  langgananLaporanBerkala: boolean; // Aturan 5: bisa dimatikan penghuni
  alarmKeselamatanWajib: true; // Aturan 5: alarm darurat TIDAK BISA dimatikan
}

export interface InputLaporanBerkala {
  unitId: string;
  jenis: JenisLaporanBerkala;
  tanggalLaporan: string; // YYYY-MM-DD
  statusKeselamatan: string; // misal 'aman', 'waspada_lpg', dll
  proyeksiTagihanListrikRp?: number;
  perubahanTagihanVsBulanLaluRp?: number; // negatif berarti hemat
  tugasPerawatanSelesai?: string[];
  tugasPerawatanMingguIni?: string[];
  skorKelayakhunian?: number;
  perubahanSkorVsLalu?: number;
  preferensi?: PreferensiNotifikasiPenghuni;
}

export interface HasilLaporanBerkala {
  laporanId: string;
  unitId: string;
  jenis: JenisLaporanBerkala;
  tanggalLaporan: string;
  kirimLaporan: boolean; // Aturan 1: false jika kosong atau dimatikan penghuni
  alasanTidakKirim?: string;
  butirRingkasan: string[]; // Aturan 2: maks 5 butir
  pencapaianPositif?: string; // Aturan 3: apresiasi positif bila ada
  pesanFormatTeks: string;
}

/**
 * Membentuk laporan berkala mingguan atau bulanan (F106).
 */
export function bentukLaporanBerkala(input: InputLaporanBerkala): HasilLaporanBerkala {
  const {
    unitId,
    jenis,
    tanggalLaporan,
    statusKeselamatan,
    proyeksiTagihanListrikRp,
    perubahanTagihanVsBulanLaluRp,
    tugasPerawatanSelesai = [],
    tugasPerawatanMingguIni = [],
    skorKelayakhunian,
    perubahanSkorVsLalu,
    preferensi = { unitId, langgananLaporanBerkala: true, alarmKeselamatanWajib: true },
  } = input;

  // Aturan 5: Cek jika penghuni mematikan langganan laporan berkala
  if (!preferensi.langgananLaporanBerkala) {
    return {
      laporanId: `rpt-${jenis}-${unitId}-${tanggalLaporan}`,
      unitId,
      jenis,
      tanggalLaporan,
      kirimLaporan: false,
      alasanTidakKirim: 'Penghuni menonaktifkan langganan ringkasan berkala.',
      butirRingkasan: [],
      pesanFormatTeks: '',
    };
  }

  const butir: string[] = [];
  let pencapaianPositif: string | undefined;

  // 1. Status keselamatan
  if (statusKeselamatan === 'aman') {
    butir.push('Sistem instalasi listrik dan sensor keselamatan dalam kondisi aman.');
  } else {
    butir.push(`Status keselamatan: ${statusKeselamatan}.`);
  }

  // 2. Evaluasi pencapaian positif (Aturan 3)
  if (perubahanTagihanVsBulanLaluRp && perubahanTagihanVsBulanLaluRp < 0) {
    const hematRp = Math.abs(perubahanTagihanVsBulanLaluRp).toLocaleString('id-ID');
    pencapaianPositif = `Hebat! Pemakaian listrik Anda lebih hemat Rp ${hematRp} dibandingkan bulan lalu.`;
    butir.push(pencapaianPositif);
  } else if (tugasPerawatanSelesai.length > 0) {
    pencapaianPositif = `Tugas perawatan selesai: ${tugasPerawatanSelesai[0]}.`;
    butir.push(pencapaianPositif);
  } else if (perubahanSkorVsLalu && perubahanSkorVsLalu > 0) {
    pencapaianPositif = `Indeks kelayakhunian rumah naik +${perubahanSkorVsLalu} poin menjadi ${skorKelayakhunian}/100.`;
    butir.push(pencapaianPositif);
  }

  // 3. Proyeksi tagihan listrik
  if (proyeksiTagihanListrikRp !== undefined) {
    butir.push(`Proyeksi tagihan listrik akhir bulan sekitar Rp ${proyeksiTagihanListrikRp.toLocaleString('id-ID')}.`);
  }

  // 4. Agenda perawatan terdekat
  if (tugasPerawatanMingguIni.length > 0) {
    butir.push(`Jadwal minggu ini: ${tugasPerawatanMingguIni.slice(0, 2).join('; ')}.`);
  }

  // Aturan 2: Laporan mingguan dibatasi MAKSIMAL 5 butir
  const butirFinal = butir.slice(0, 5);

  // Aturan 1: Jangan kirim laporan kosong tanpa informasi berarti
  if (butirFinal.length <= 1 && statusKeselamatan === 'aman' && !pencapaianPositif && !proyeksiTagihanListrikRp) {
    return {
      laporanId: `rpt-${jenis}-${unitId}-${tanggalLaporan}`,
      unitId,
      jenis,
      tanggalLaporan,
      kirimLaporan: false,
      alasanTidakKirim: 'Aturan 1: Tidak ada perubahan atau peristiwa penting untuk dilaporkan.',
      butirRingkasan: [],
      pesanFormatTeks: '',
    };
  }

  const judul = jenis === 'mingguan' ? 'Ringkasan Rumah Mingguan' : 'Laporan Kelayakhunian Bulanan';
  const pesanFormatTeks = `
[ ${judul} — ${tanggalLaporan} ]
${butirFinal.map((b, i) => `${i + 1}. ${b}`).join('\n')}
`.trim();

  return {
    laporanId: `rpt-${jenis}-${unitId}-${tanggalLaporan}`,
    unitId,
    jenis,
    tanggalLaporan,
    kirimLaporan: true,
    butirRingkasan: butirFinal,
    pencapaianPositif,
    pesanFormatTeks,
  };
}
