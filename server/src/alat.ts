/**
 * F103 - Tool-Calling ke State Twin.
 *
 * ATURAN 1 ADALAH SELURUH ALASAN FILE INI ADA:
 * **chatbot tidak pernah mengarang angka.** Setiap angka dalam jawaban harus
 * berasal dari keluaran alat di sini. Kalau alat tidak punya datanya,
 * jawabannya adalah "saya tidak punya datanya" -- bukan perkiraan yang
 * kedengaran masuk akal. Chatbot yang menebak isi rumah adalah kebohongan
 * yang berbahaya, bukan ketidaknyamanan kecil.
 *
 * Konsekuensi desainnya: tidak ada state twin yang dijejalkan ke prompt.
 * Model hanya boleh melihat apa yang dikembalikan alat, dan setiap keluaran
 * alat membawa `sumber` dan `mutu` yang WAJIB diteruskan ke jawaban
 * (aturan 2, F007, F037).
 */
import {
  arusDariVA, periksaJarakSni, periksaMcbVsKabel, periksaPagar,
  type Metrik, type MutuData, type Peran, type SumberPerangkat,
} from '@sigap/shared';
import type { Hub } from './hub.ts';
import { LABEL_POLA } from './listrik.ts';

/**
 * Bentuk keluaran `baca_asbuilt`. Ditulis eksplisit karena dua cabangnya
 * (listrik dan pipa) berbeda bentuk, dan inferensi akan mengunci ke cabang
 * pertama lalu menolak cabang kedua.
 */
export interface DataAsbuilt {
  jenis: 'listrik' | 'pipa';
  sirkuit?: Array<{
    id: string; nama: string; mcbAmpere: number; luasMm2: number;
    penerangan: boolean; segmen: number; bebanNominalVA: number; arusNominalA: number;
    e01: { tingkat: string; pesan: string };
  }>;
  diagnosa?: unknown;
  jalur?: Array<{
    id: string; jenisPipa: string; diameterInci: number;
    segmen: number; menujuSeptic: string | null;
  }>;
  sni?: {
    status: string; jarakHorizontalM: number | null;
    septicDiAtasSumur: boolean; pesan: string;
  };
}

export type NamaAlat =
  | 'baca_status_unit'
  | 'baca_metrik'
  | 'baca_temuan'
  | 'baca_asbuilt'
  | 'baca_linimasa'
  | 'kirim_perintah'
  | 'baca_jadwal_perawatan'
  | 'baca_portofolio';

/**
 * Setiap keluaran alat membawa asal datanya. Tidak ada jalan untuk
 * mengembalikan angka tanpa `sumber` -- tipe ini yang memaksanya.
 */
export interface Terukur {
  nilai: number;
  satuan: string;
  sumber: SumberPerangkat;
  mutu: MutuData;
  ts: number;
}

export interface HasilAlat<T = unknown> {
  alat: NamaAlat;
  ok: boolean;
  /** Kosong berarti alat memang tidak punya data. Bukan nol, bukan perkiraan. */
  data: T | null;
  /** Alasan yang bisa dibacakan, dipakai kalau `ok` false. */
  alasan: string;
}

export interface CatatanAlat {
  ts: number;
  peran: Peran;
  alat: NamaAlat;
  unitId: string;
  ok: boolean;
  /** Argumen yang diringkas, untuk audit ulang jawaban (aturan 5). */
  argumen: Record<string, unknown>;
}

/** Alat mana yang boleh dipanggil peran mana (aturan 4, matriks F009). */
const IZIN_ALAT: Readonly<Record<NamaAlat, readonly Peran[]>> = {
  baca_status_unit: ['penghuni', 'tukang'],
  baca_metrik: ['penghuni', 'tukang'],
  baca_temuan: ['penghuni', 'tukang'],
  baca_asbuilt: ['penghuni', 'tukang'],
  baca_linimasa: ['penghuni', 'tukang'],
  kirim_perintah: ['penghuni'],
  baca_jadwal_perawatan: ['penghuni', 'tukang'],
  // F009 aturan 1: agregat untuk developer dan bank, TIDAK untuk penghuni
  // satu unit. Penghuni tidak punya kepentingan atas data tetangganya.
  baca_portofolio: ['pengelola', 'developer', 'bank', 'admin'],
};

export class KotakAlat {
  private hub: Hub;
  private catatan: CatatanAlat[] = [];

  constructor(hub: Hub) {
    this.hub = hub;
  }

  /** Aturan 5: semua panggilan dicatat, sehingga jawaban bisa diaudit ulang. */
  riwayat(): readonly CatatanAlat[] { return [...this.catatan]; }

  private jalankan<T>(
    alat: NamaAlat, peran: Peran, unitId: string, argumen: Record<string, unknown>,
    isi: () => HasilAlat<T>,
  ): HasilAlat<T> {
    const bungkus = (h: HasilAlat<T>): HasilAlat<T> => {
      this.catatan.push({ ts: Date.now(), peran, alat, unitId, ok: h.ok, argumen });
      return h;
    };

    if (!IZIN_ALAT[alat].includes(peran)) {
      return bungkus({
        alat, ok: false, data: null,
        alasan: `Peran ${peran} tidak berhak memanggil ${alat}.`,
      });
    }
    if (alat !== 'baca_portofolio' && !this.hub.unit(unitId)) {
      return bungkus({ alat, ok: false, data: null, alasan: `Unit ${unitId} tidak dikenal.` });
    }
    return bungkus(isi());
  }

  // --- 1. baca_status_unit -------------------------------------------------

  baca_status_unit(peran: Peran, unitId: string) {
    return this.jalankan('baca_status_unit', peran, unitId, { unitId }, () => {
      const unit = this.hub.unit(unitId)!;
      const temuan = this.hub.deteksi.temuanAktif(unitId);
      const sumberHitung = this.hub.hitungSumber(unitId);
      return {
        alat: 'baca_status_unit' as const, ok: true, alasan: '',
        data: {
          unitId,
          alamat: `${unit.alamat.blok}${unit.alamat.nomor}`,
          temuanAktif: temuan.map((t) => ({
            id: t.id, jenis: t.jenis, tingkat: t.tingkat, ruangan: t.ruangan,
            sumber: t.sumber, mutu: t.mutu, dibisukan: t.bisuSampaiTs !== null,
          })),
          statusRuangan: [...this.hub.statusKeselamatan(unitId)].map(([r, t]) => ({ ruangan: r, tingkat: t })),
          polaListrik: this.hub.listrik.temuanAktif(unitId).map((t) => ({
            pola: t.pola, label: LABEL_POLA[t.pola], keyakinan: t.keyakinan, sumber: t.sumber,
          })),
          // F051: kelayakhunian termal ikut di status unit, karena itu yang
          // dibandingkan antar unit -- bukan suhu sesaat.
          termal: this.hub.ringkasanTermal(unitId),
          // F007: panel ringkasan selalu bisa menyebut komposisinya.
          perangkat: sumberHitung,
        },
      };
    });
  }

  // --- 2. baca_metrik ------------------------------------------------------

  /**
   * Nilai terakhir satu metrik, digabung dari semua perangkat yang melaporkan.
   *
   * Kalau tidak ada perangkat yang melaporkan metrik itu, hasilnya `ok: false`
   * dengan alasan yang jelas -- BUKAN nol. Mengembalikan nol di sini akan
   * membuat chatbot bilang "suhu 0 derajat" pada rumah yang sensornya mati.
   */
  baca_metrik(peran: Peran, unitId: string, metrik: Metrik) {
    return this.jalankan('baca_metrik', peran, unitId, { unitId, metrik }, () => {
      const bacaan: Array<Terukur & { deviceId: string; ruangan: string | null }> = [];
      for (const p of this.hub.ringkasan(unitId)) {
        const e = this.hub.metrikTerakhir(p.deviceId, metrik);
        if (!e || e.nilai === undefined) continue;
        bacaan.push({
          deviceId: p.deviceId, ruangan: this.hub.ruanganPerangkat(p.deviceId),
          nilai: e.nilai, satuan: SATUAN[metrik] ?? '', sumber: e.sumber,
          mutu: e.mutu ?? 'ok', ts: e.ts,
        });
      }
      if (bacaan.length === 0) {
        return {
          alat: 'baca_metrik' as const, ok: false, data: null,
          alasan: `Tidak ada perangkat di unit ini yang melaporkan ${metrik}. ` +
            'Saya tidak punya angkanya.',
        };
      }
      return { alat: 'baca_metrik' as const, ok: true, alasan: '', data: { metrik, bacaan } };
    });
  }

  // --- 3. baca_temuan ------------------------------------------------------

  baca_temuan(peran: Peran, unitId: string, jenis?: 'gas' | 'kebakaran') {
    return this.jalankan('baca_temuan', peran, unitId, { unitId, jenis }, () => {
      const semua = this.hub.deteksi.temuanAktif(unitId)
        .filter((t) => !jenis || t.jenis === jenis);
      return {
        alat: 'baca_temuan' as const, ok: true, alasan: '',
        data: semua.map((t) => ({
          id: t.id, jenis: t.jenis, tingkat: t.tingkat, ruangan: t.ruangan,
          nilai: t.nilai, sumber: t.sumber, mutu: t.mutu,
          eskalasiTercapai: t.eskalasiTercapai, diakuiOleh: t.diakuiOleh,
          dibisukan: t.bisuSampaiTs !== null, alasanBisu: t.alasanBisu,
        })),
      };
    });
  }

  // --- 4. baca_asbuilt -----------------------------------------------------

  /**
   * As-built listrik atau pipa, lengkap dengan pelanggaran yang ditemukan.
   *
   * Temuan E01 (MCB melebihi kapasitas kabel) dan SNI jarak septic berasal
   * MURNI DARI DATA -- tanpa sensor, tanpa menunggu baseline. Itu temuan
   * termurah dan paling kuat yang dimiliki produk ini.
   */
  baca_asbuilt(peran: Peran, unitId: string, jenis: 'listrik' | 'pipa' = 'listrik') {
    return this.jalankan<DataAsbuilt>('baca_asbuilt', peran, unitId, { unitId, jenis }, () => {
      const unit = this.hub.unit(unitId)!;
      if (jenis === 'pipa') {
        const sni = periksaJarakSni(unit);
        return {
          alat: 'baca_asbuilt' as const, ok: true, alasan: '',
          data: {
            jenis,
            jalur: unit.jalurPipa.map((p) => ({
              id: p.id, jenisPipa: p.jenis, diameterInci: p.diameterInci,
              segmen: p.segmen.length, menujuSeptic: p.menujuSeptic,
            })),
            sni: {
              status: sni.status,
              jarakHorizontalM: sni.jarakHorizontalM,
              septicDiAtasSumur: sni.septicDiAtasSumur,
              pesan: sni.pesan,
            },
          },
        };
      }
      return {
        alat: 'baca_asbuilt' as const, ok: true, alasan: '',
        data: {
          jenis,
          sirkuit: unit.sirkuitListrik.map((c) => {
            const e01 = periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2);
            return {
              id: c.id, nama: c.nama, mcbAmpere: c.mcbAmpere,
              luasMm2: c.kabel.luasMm2, penerangan: c.penerangan,
              segmen: c.segmen.length,
              bebanNominalVA: c.titikBeban.reduce((s, t) => s + t.vaNominal, 0),
              arusNominalA: Number(
                arusDariVA(c.titikBeban.reduce((s, t) => s + t.vaNominal, 0)).toFixed(2)),
              e01: { tingkat: e01.tingkat, pesan: e01.pesan },
            };
          }),
          // F026: segmen tersangka, kalau sedang ada.
          diagnosa: this.hub.diagnosaSegmen(unitId),
        },
      };
    });
  }

  // --- 5. baca_linimasa ----------------------------------------------------

  baca_linimasa(peran: Peran, unitId: string, batas = 20) {
    return this.jalankan('baca_linimasa', peran, unitId, { unitId, batas }, () => {
      const alert = this.hub.bus.cari({ unitId, jenis: 'alert', batas });
      const audit = this.hub.bus.cari({ unitId, jenis: 'audit', batas });
      const gabung = [...alert, ...audit].sort((a, b) => a.ts - b.ts).slice(-batas);
      return {
        alat: 'baca_linimasa' as const, ok: true, alasan: '',
        data: gabung.map((e) => ({
          ts: e.ts, jenis: e.jenis, sumber: e.sumber,
          peristiwa: e.data?.peristiwa ?? null, data: e.data ?? {},
        })),
      };
    });
  }

  // --- 6. kirim_perintah ---------------------------------------------------

  /**
   * ATURAN 3: alat ini TIDAK PERNAH dieksekusi langsung oleh model.
   *
   * Pagar F107 diperiksa di dalam sini, bukan di prompt, dan `butuhKonfirmasi`
   * dikembalikan sebagai hasil -- bukan dilewati. Pemanggil (asisten) yang
   * wajib meminta konfirmasi eksplisit dulu dan memanggil ulang dengan
   * `sudahDikonfirmasi`.
   */
  kirim_perintah(
    peran: Peran, unitId: string,
    arg: {
      deviceId: string;
      aksi: 'set_servo' | 'set_relay' | 'buzzer';
      nilai: number | string;
      jenisPermintaan: Parameters<typeof periksaPagar>[1];
      sudahDikonfirmasi?: boolean;
      jalur: 'chat' | 'hotspot' | 'otomasi';
      aktor: string;
    },
  ) {
    return this.jalankan('kirim_perintah', peran, unitId, { ...arg }, () => {
      const pagar = periksaPagar(peran, arg.jenisPermintaan);
      if (!pagar.diizinkan) {
        return { alat: 'kirim_perintah' as const, ok: false, data: null, alasan: pagar.alasan };
      }
      if (pagar.butuhKonfirmasi && !arg.sudahDikonfirmasi) {
        return {
          alat: 'kirim_perintah' as const, ok: false, data: null,
          alasan: 'Perintah ini butuh konfirmasi eksplisit lebih dulu.',
        };
      }

      // Aturan 5 F107: dicatat permanen SEBELUM dieksekusi, dengan jalurnya.
      this.hub.bus.terbitkan({
        ts: Date.now(), unitId, deviceId: arg.deviceId, sumber: 'simulasi',
        jenis: 'audit',
        data: {
          peristiwa: 'perintah_dikirim', aksi: arg.aksi, nilai: arg.nilai,
          kelas: pagar.kelas, jalur: arg.jalur, aktor: arg.aktor, peran,
        },
      });

      const hasil = this.hub.kirimPerintah(arg.deviceId, arg.aksi, arg.nilai, 10);
      if (!hasil.ok) {
        return {
          alat: 'kirim_perintah' as const, ok: false, data: null,
          alasan: hasil.alasan ?? 'Perintah tidak bisa disiapkan.',
        };
      }

      // F104 aturan 1: yang dilaporkan adalah `reported`, bukan `desired`.
      const r = this.hub.ringkasan(unitId).find((x) => x.deviceId === arg.deviceId);
      const terkonfirmasi = !!r && r.drift.length === 0 && r.reported[arg.aksi] === arg.nilai;
      return {
        alat: 'kirim_perintah' as const, ok: true, alasan: '',
        data: {
          cmdId: hasil.cmdId, kelas: pagar.kelas,
          terkonfirmasi,
          reported: r?.reported ?? {},
          desired: r?.desired ?? {},
          drift: r?.drift ?? [],
        },
      };
    });
  }

  // --- 7. baca_jadwal_perawatan -------------------------------------------

  /**
   * Jadwal perawatan. Belum ada mesin jadwal (F071), jadi alat ini JUJUR
   * mengaku belum punya data daripada mengembalikan daftar kosong yang
   * terbaca sebagai "tidak ada perawatan yang perlu dilakukan".
   */
  baca_jadwal_perawatan(peran: Peran, unitId: string) {
    return this.jalankan('baca_jadwal_perawatan', peran, unitId, { unitId }, () => ({
      alat: 'baca_jadwal_perawatan' as const, ok: false, data: null,
      alasan: 'Jadwal perawatan belum dibangun (F071). Saya belum punya datanya, ' +
        'dan daftar kosong akan menyesatkan.',
    }));
  }

  // --- 8. baca_portofolio --------------------------------------------------

  /**
   * Agregat cluster. F009 aturan 1: TIDAK PERNAH data mentah perilaku
   * penghuni, hanya hitungan dan risiko. Itu batas hukum, bukan pilihan.
   */
  baca_portofolio(peran: Peran, clusterId: string) {
    return this.jalankan('baca_portofolio', peran, clusterId, { clusterId }, () => ({
      alat: 'baca_portofolio' as const, ok: true, alasan: '',
      data: this.hub.agregatPortofolio(),
    }));
  }
}

/** Satuan per metrik. Angka tanpa satuan adalah angka yang menyesatkan. */
export const SATUAN: Readonly<Partial<Record<Metrik, string>>> = {
  gas_lpg_ppm: 'ppm',
  suhu_c: '°C',
  kelembapan_rh: '%',
  asap_ppm: 'ppm',
  co_ppm: 'ppm',
  pm25_ugm3: 'µg/m³',
  arus_a: 'A',
  tegangan_v: 'V',
  daya_w: 'W',
  faktor_daya: '',
  energi_kwh: 'kWh',
  aliran_lpm: 'L/menit',
};
