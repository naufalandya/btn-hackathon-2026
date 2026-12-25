/**
 * F031 Deteksi Gas LPG, F032 Deteksi Kebakaran Dini, F034 Rantai Eskalasi,
 * F036 Mitigasi Otomatis.
 *
 * Keputusan desain: mesin ini DIGERAKKAN TICK, bukan setTimeout. Semua waktu
 * masuk sebagai argumen `sekarang`. Alasannya dua: bisa diuji deterministik,
 * dan bisa dipercepat untuk demo (F113).
 */
import { BISU_MAKS_DETIK } from '@sigap/shared';
import type { Metrik, MutuData, SumberPerangkat } from '@sigap/shared';
import type { Event, EventBus } from './bus.ts';

export type TingkatBahaya = 'normal' | 'waspada' | 'bahaya' | 'kritis';
export type JenisBahaya = 'gas' | 'kebakaran';

/** F031: ambang berjenjang. Durasi konfirmasi WAJIB -- sensor MQ punya lonjakan sesaat. */
export const AMBANG_GAS: ReadonlyArray<{ tingkat: TingkatBahaya; ppm: number; durasiDetik: number }> = [
  { tingkat: 'kritis', ppm: 3000, durasiDetik: 3 },
  { tingkat: 'bahaya', ppm: 1000, durasiDetik: 10 },
  { tingkat: 'waspada', ppm: 400, durasiDetik: 30 },
];

/** F031 aturan 2: kenaikan cepat mempercepat naik tingkat. Regulator bocor naik cepat. */
export const GRADIEN_CEPAT_PPM_PER_DETIK = 120;

/** F032: laju kenaikan suhu lebih dini daripada asap. */
export const LAJU_SUHU_WASPADA_C_PER_MENIT = 3;
export const LAJU_SUHU_KRITIS_C_PER_MENIT = 8;

/**
 * Syarat minimum sebelum laju boleh dihitung.
 *
 * Tanpa ini, derau sensor pada jendela pendek menghasilkan laju raksasa:
 * derau 0,4 derajat C dalam 2 detik = 12 derajat C per menit, dan itu memicu
 * ALARM KEBAKARAN PALSU di ruangan yang sedang adem. Bug ini benar-benar
 * terjadi dan ketangkap test, bukan mata.
 *
 * Alarm palsu membunuh adopsi: penghuni akan mencabut alat dalam seminggu.
 */
export const MIN_RENTANG_LAJU_DETIK = 20;
export const MIN_SAMPEL_LAJU = 4;

export interface Temuan {
  id: string;
  unitId: string;
  deviceId: string;
  sumber: SumberPerangkat;
  jenis: JenisBahaya;
  tingkat: TingkatBahaya;
  ruangan: string | null;
  nilai: number;
  mutu: MutuData;
  mulaiTs: number;
  tsTerakhir: number;
  /** F034: tingkat eskalasi yang sudah dijalankan. */
  eskalasiTercapai: number;
  /** F034 aturan 2: eskalasi berhenti saat ADA YANG MENGAKUI. */
  diakuiOleh: string | null;
  /** F031 aturan 5: tidak kembali normal sebelum penghuni mengonfirmasi. */
  menungguKonfirmasi: boolean;
  /**
   * F107 aturan 2: kapan pembisuan berakhir. `null` berarti tidak dibisukan.
   * Yang dibisukan hanya BUNYINYA; deteksi, temuan, dan eskalasi tetap jalan.
   */
  bisuSampaiTs: number | null;
  alasanBisu: string | null;
}

/** F034 rantai eskalasi. Tingkat 0 tidak pernah bergantung jaringan. */
export const RANTAI_ESKALASI: ReadonlyArray<{ tingkat: number; detik: number; aksi: string; butuhJaringan: boolean }> = [
  { tingkat: 0, detik: 0, aksi: 'buzzer lokal di perangkat', butuhJaringan: false },
  { tingkat: 1, detik: 0, aksi: 'twin merah + notifikasi penghuni', butuhJaringan: true },
  { tingkat: 2, detik: 60, aksi: 'notifikasi kontak darurat penghuni', butuhJaringan: true },
  { tingkat: 3, detik: 180, aksi: 'notifikasi pengelola cluster', butuhJaringan: true },
  { tingkat: 4, detik: 300, aksi: 'dinas kebakaran (opt-in, kritis saja)', butuhJaringan: true },
];

/** F034 aturan 4: gas naik lebih cepat dari anomali listrik. */
const PERCEPATAN_GAS = 1;

export interface PerintahMitigasi {
  deviceId: string;
  aksi: 'set_relay' | 'buzzer';
  nilai: string;
  alasan: string;
}

interface Riwayat { ts: number; nilai: number }

export interface OpsiMesin {
  /** Dipanggil saat mitigasi otomatis perlu mengirim perintah ke perangkat. */
  kirimMitigasi?: (p: PerintahMitigasi) => void;
  /** Pemetaan deviceId ke ruangan, dari slot unit. */
  ruanganPerDevice?: Map<string, string>;
  /** Perangkat yang memegang relay sirkuit, per ruangan. */
  relayPerRuangan?: Map<string, string>;
  /** F027: sirkuit penerangan tidak boleh diputus otomatis. */
  deviceIdPenerangan?: Set<string>;
}

export class MesinDeteksi {
  private bus: EventBus;
  private opsi: OpsiMesin;
  private riwayatGas = new Map<string, Riwayat[]>();
  private riwayatSuhu = new Map<string, Riwayat[]>();
  /** Sejak kapan nilai berada di atas ambang suatu tingkat. */
  private sejakDiAtas = new Map<string, number>();
  private temuan = new Map<string, Temuan>();
  private nomor = 0;
  private lepas: (() => void) | null = null;

  constructor(bus: EventBus, opsi: OpsiMesin = {}) {
    this.bus = bus;
    this.opsi = opsi;
  }

  /** F008 aturan 5: mesin ini membaca lewat langganan, bukan database. */
  mulai(): void {
    if (this.lepas) return;
    this.lepas = this.bus.langganan((e) => this.terimaEvent(e));
  }

  hentikan(): void { this.lepas?.(); this.lepas = null; }

  private terimaEvent(e: Event): void {
    if (e.jenis !== 'telemetry' || e.nilai === undefined) return;
    if (e.metrik === 'gas_lpg_ppm') this.prosesGas(e);
    if (e.metrik === 'suhu_c') this.prosesSuhu(e);
  }

  private simpanRiwayat(peta: Map<string, Riwayat[]>, kunci: string, e: Event, jendelaDetik: number): Riwayat[] {
    const daftar = peta.get(kunci) ?? [];
    daftar.push({ ts: e.ts, nilai: e.nilai! });
    const batas = e.ts - jendelaDetik * 1000;
    while (daftar.length > 0 && daftar[0]!.ts < batas) daftar.shift();
    peta.set(kunci, daftar);
    return daftar;
  }

  /**
   * Laju perubahan per detik, dihitung dengan regresi kuadrat terkecil.
   *
   * Regresi dipakai, bukan selisih dua titik ujung, supaya satu sampel
   * menyimpang tidak menentukan hasil. Mengembalikan null bila jendela terlalu
   * pendek atau sampel terlalu sedikit untuk disimpulkan.
   */
  private laju(daftar: Riwayat[], minRentangDetik: number, minSampel: number): number | null {
    if (daftar.length < minSampel) return null;
    const awal = daftar[0]!;
    const akhir = daftar[daftar.length - 1]!;
    const rentang = (akhir.ts - awal.ts) / 1000;
    if (rentang < minRentangDetik) return null;

    let sx = 0, sy = 0, sxy = 0, sxx = 0;
    const n = daftar.length;
    for (const d of daftar) {
      const x = (d.ts - awal.ts) / 1000;
      sx += x; sy += d.nilai; sxy += x * d.nilai; sxx += x * x;
    }
    const pembagi = n * sxx - sx * sx;
    if (Math.abs(pembagi) < 1e-9) return null;
    return (n * sxy - sx * sy) / pembagi;
  }

  private prosesGas(e: Event): void {
    const daftar = this.simpanRiwayat(this.riwayatGas, e.deviceId, e, 60);
    const lajuGas = this.laju(daftar, 6, 3);
    const cepat = lajuGas !== null && lajuGas >= GRADIEN_CEPAT_PPM_PER_DETIK;

    let tercapai: TingkatBahaya = 'normal';
    for (const a of AMBANG_GAS) {
      if (e.nilai! < a.ppm) continue;
      const kunci = `${e.deviceId}:gas:${a.tingkat}`;
      const sejak = this.sejakDiAtas.get(kunci) ?? e.ts;
      this.sejakDiAtas.set(kunci, sejak);
      // F031 aturan 1: konfirmasi durasi wajib. Aturan 2: gradien cepat memangkas durasi.
      const perlu = cepat ? a.durasiDetik / 2 : a.durasiDetik;
      if ((e.ts - sejak) / 1000 >= perlu) { tercapai = a.tingkat; break; }
    }
    // Bersihkan penanda untuk ambang yang sudah tidak terlampaui.
    for (const a of AMBANG_GAS) {
      if (e.nilai! < a.ppm) this.sejakDiAtas.delete(`${e.deviceId}:gas:${a.tingkat}`);
    }

    this.perbaruiTemuan('gas', e, tercapai);
  }

  private prosesSuhu(e: Event): void {
    const daftar = this.simpanRiwayat(this.riwayatSuhu, e.deviceId, e, 180);
    const lajuPerDetik = this.laju(daftar, MIN_RENTANG_LAJU_DETIK, MIN_SAMPEL_LAJU);
    if (lajuPerDetik === null) return; // belum cukup data untuk disimpulkan
    const lajuPerMenit = lajuPerDetik * 60;

    let tingkat: TingkatBahaya = 'normal';
    if (lajuPerMenit >= LAJU_SUHU_KRITIS_C_PER_MENIT) tingkat = 'kritis';
    else if (lajuPerMenit >= LAJU_SUHU_WASPADA_C_PER_MENIT) tingkat = 'waspada';

    this.perbaruiTemuan('kebakaran', e, tingkat, lajuPerMenit);
  }

  private perbaruiTemuan(jenis: JenisBahaya, e: Event, tingkat: TingkatBahaya, nilai?: number): void {
    const kunci = `${e.deviceId}:${jenis}`;
    const ada = this.temuan.get(kunci);

    if (tingkat === 'normal') {
      // F031 aturan 5: tidak kembali normal sebelum penghuni mengonfirmasi.
      if (ada && !ada.menungguKonfirmasi) {
        ada.menungguKonfirmasi = true;
        ada.tsTerakhir = e.ts;
      }
      return;
    }

    if (!ada) {
      this.nomor += 1;
      const baru: Temuan = {
        id: `t-${jenis}-${this.nomor}`,
        unitId: e.unitId, deviceId: e.deviceId, sumber: e.sumber, jenis, tingkat,
        ruangan: this.opsi.ruanganPerDevice?.get(e.deviceId) ?? null,
        nilai: nilai ?? e.nilai!, mutu: e.mutu ?? 'ok',
        mulaiTs: e.ts, tsTerakhir: e.ts,
        eskalasiTercapai: -1, diakuiOleh: null, menungguKonfirmasi: false,
        bisuSampaiTs: null, alasanBisu: null,
      };
      this.temuan.set(kunci, baru);
      this.terbitkanAlert(baru, 'temuan_baru');
      this.jalankanEskalasi(baru, e.ts);
      this.mitigasi(baru);
      return;
    }

    const naik = urutan(tingkat) > urutan(ada.tingkat);
    ada.tsTerakhir = e.ts;
    ada.nilai = nilai ?? e.nilai!;
    ada.mutu = e.mutu ?? 'ok';
    ada.menungguKonfirmasi = false;
    if (naik) {
      ada.tingkat = tingkat;
      this.terbitkanAlert(ada, 'tingkat_naik');
      this.jalankanEskalasi(ada, e.ts);
      this.mitigasi(ada);
    }
  }

  private terbitkanAlert(t: Temuan, peristiwa: string): void {
    this.bus.terbitkan({
      ts: t.tsTerakhir, unitId: t.unitId, deviceId: t.deviceId, sumber: t.sumber,
      jenis: 'alert',
      data: {
        peristiwa, temuanId: t.id, jenisBahaya: t.jenis, tingkat: t.tingkat,
        ruangan: t.ruangan, nilai: t.nilai, mutu: t.mutu,
      },
    });
  }

  /**
   * F036 Mitigasi Otomatis.
   *
   * ATURAN 1 YANG PALING PENTING: jangan pernah menyalakan kipas atau alat
   * listrik saat gas terdeteksi. Motor listrik memercik. Kesalahan ini terlihat
   * cerdas tapi membunuh. Instruksinya: buka jendela manual.
   *
   * ATURAN 2: sirkuit penerangan tidak pernah diputus otomatis. Orang butuh
   * melihat untuk bisa keluar.
   */
  private mitigasi(t: Temuan): void {
    const kirim = this.opsi.kirimMitigasi;
    if (!kirim) return;
    if (t.tingkat !== 'bahaya' && t.tingkat !== 'kritis') return;

    // Buzzer selalu, dan tidak menunggu konfirmasi server (F010).
    // Satu-satunya hal yang bisa menundanya adalah pembisuan berbatas waktu
    // (F107 aturan 2) -- dan itu pun hanya bunyinya, bukan deteksinya.
    if (t.bisuSampaiTs === null) {
      kirim({
        deviceId: t.deviceId, aksi: 'buzzer', nilai: 'on',
        alasan: `${t.jenis} tingkat ${t.tingkat} di ${t.ruangan ?? 'unit'}`,
      });
    }

    // Pemutusan daya hanya untuk sirkuit di RUANGAN YANG SAMA, bukan seluruh rumah.
    if (!t.ruangan) return;
    const relay = this.opsi.relayPerRuangan?.get(t.ruangan);
    if (!relay) return;
    if (this.opsi.deviceIdPenerangan?.has(relay)) return; // aturan 2

    kirim({
      deviceId: relay, aksi: 'set_relay', nilai: 'off',
      alasan: `putus sirkuit ${t.ruangan} karena ${t.jenis} ${t.tingkat}; penerangan TIDAK diputus`,
    });
  }

  /** F034: eskalasi berjenjang. Tingkat 0 jalan tanpa jaringan. */
  private jalankanEskalasi(t: Temuan, sekarang: number): void {
    if (t.diakuiOleh) return; // aturan 2
    const percepat = t.jenis === 'gas' ? PERCEPATAN_GAS : 0;

    for (const r of RANTAI_ESKALASI) {
      if (r.tingkat <= t.eskalasiTercapai) continue;
      // Aturan 3: tingkat 4 hanya untuk kritis, dan hanya bila di-opt-in.
      if (r.tingkat === 4 && t.tingkat !== 'kritis') continue;

      const detikPerlu = r.tingkat === 2 && percepat ? r.detik / 2 : r.detik;
      if ((sekarang - t.mulaiTs) / 1000 < detikPerlu) continue;

      t.eskalasiTercapai = r.tingkat;
      this.bus.terbitkan({
        ts: sekarang, unitId: t.unitId, deviceId: t.deviceId, sumber: t.sumber,
        jenis: 'alert',
        data: {
          peristiwa: 'eskalasi', temuanId: t.id, tingkatEskalasi: r.tingkat,
          aksi: r.aksi, butuhJaringan: r.butuhJaringan, tingkatBahaya: t.tingkat,
        },
      });
    }
  }

  /** Dipanggil tiap putaran: menaikkan eskalasi temuan yang belum diakui. */
  tick(sekarang = Date.now()): void {
    for (const t of this.temuan.values()) {
      this.periksaAkhirBisu(t, sekarang);
      if (t.diakuiOleh || t.menungguKonfirmasi) continue;
      this.jalankanEskalasi(t, sekarang);
    }
  }

  /**
   * F107 aturan 2: pembisuan berakhir sendiri, lalu alarm aktif kembali.
   *
   * Dibuat sebagai pemeriksaan per tick, bukan setTimeout, supaya mengikuti
   * K017: tidak ada `Date.now()` tersembunyi, dan bisa diuji deterministik.
   * Kalau pakai setTimeout, demo yang di-reset 50 kali akan meninggalkan timer
   * yang menyala sendiri di belakang.
   */
  private periksaAkhirBisu(t: Temuan, sekarang: number): void {
    if (t.bisuSampaiTs === null || sekarang < t.bisuSampaiTs) return;
    t.bisuSampaiTs = null;
    t.alasanBisu = null;
    this.bus.terbitkan({
      ts: sekarang, unitId: t.unitId, deviceId: t.deviceId, sumber: t.sumber,
      jenis: 'alert',
      data: { peristiwa: 'bisu_berakhir', temuanId: t.id, tingkat: t.tingkat },
    });
    // Bunyi dikembalikan lewat jalur mitigasi yang sama, bukan jalur khusus.
    if (t.tingkat === 'bahaya' || t.tingkat === 'kritis') this.mitigasi(t);
  }

  /**
   * F107 aturan 2: membisukan BUNYI alarm, maksimal 10 menit, dengan alasan.
   *
   * Yang tidak pernah bisa dimatikan: deteksi, temuan, dan eskalasi. Itu
   * sebabnya fungsi ini tidak menyentuh `tingkat` maupun `eskalasiTercapai`.
   */
  bisukan(
    temuanId: string, alasan: string, sekarang = Date.now(), detik = BISU_MAKS_DETIK,
  ): { ok: boolean; sampaiTs?: number; alasan?: string } {
    if (!alasan.trim()) {
      return { ok: false, alasan: 'Pembisuan alarm butuh alasan yang dicatat.' };
    }
    const batas = Math.min(detik, BISU_MAKS_DETIK);
    for (const t of this.temuan.values()) {
      if (t.id !== temuanId) continue;
      t.bisuSampaiTs = sekarang + batas * 1000;
      t.alasanBisu = alasan;
      this.bus.terbitkan({
        ts: sekarang, unitId: t.unitId, deviceId: t.deviceId, sumber: t.sumber,
        jenis: 'audit',
        data: {
          peristiwa: 'alarm_dibisukan', temuanId, alasan, detik: batas,
          catatan: 'hanya bunyi; deteksi dan eskalasi tetap jalan',
        },
      });
      // Bunyi dimatikan sekarang, bukan menunggu siklus mitigasi berikutnya.
      this.opsi.kirimMitigasi?.({
        deviceId: t.deviceId, aksi: 'buzzer', nilai: 'off',
        alasan: `dibisukan ${batas} detik: ${alasan}`,
      });
      return { ok: true, sampaiTs: t.bisuSampaiTs };
    }
    return { ok: false, alasan: `Tidak ada temuan aktif bernama ${temuanId}.` };
  }

  /** F034 aturan 2: eskalasi berhenti saat diakui, bukan saat sensor normal. */
  akui(temuanId: string, oleh: string, sekarang = Date.now()): boolean {
    for (const t of this.temuan.values()) {
      if (t.id !== temuanId) continue;
      t.diakuiOleh = oleh;
      this.bus.terbitkan({
        ts: sekarang, unitId: t.unitId, deviceId: t.deviceId, sumber: t.sumber,
        jenis: 'alert', data: { peristiwa: 'diakui', temuanId, oleh },
      });
      return true;
    }
    return false;
  }

  /** F031 aturan 5: penghuni mengonfirmasi, baru temuan ditutup. */
  konfirmasiAman(temuanId: string, sekarang = Date.now()): boolean {
    for (const [kunci, t] of this.temuan) {
      if (t.id !== temuanId) continue;
      if (!t.menungguKonfirmasi) return false;
      this.temuan.delete(kunci);
      this.bus.terbitkan({
        ts: sekarang, unitId: t.unitId, deviceId: t.deviceId, sumber: t.sumber,
        jenis: 'alert', data: { peristiwa: 'ditutup', temuanId },
      });
      return true;
    }
    return false;
  }

  temuanAktif(unitId?: string): Temuan[] {
    const semua = [...this.temuan.values()];
    return unitId ? semua.filter((t) => t.unitId === unitId) : semua;
  }

  /** Tingkat bahaya tertinggi per ruangan, untuk layer keselamatan di twin (F014). */
  statusRuangan(unitId: string): Map<string, TingkatBahaya> {
    const peta = new Map<string, TingkatBahaya>();
    for (const t of this.temuanAktif(unitId)) {
      if (!t.ruangan || t.menungguKonfirmasi) continue;
      const ada = peta.get(t.ruangan);
      if (!ada || urutan(t.tingkat) > urutan(ada)) peta.set(t.ruangan, t.tingkat);
    }
    return peta;
  }
}

function urutan(t: TingkatBahaya): number {
  return { normal: 0, waspada: 1, bahaya: 2, kritis: 3 }[t];
}
