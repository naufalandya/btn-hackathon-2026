/**
 * F111 - Mesin Skenario Anomali (implementasi).
 *
 * Aturan 1: skenario masuk lewat JALUR TELEMETRI YANG SAMA dengan perangkat
 * nyata. Tidak ada pintu belakang ke mesin deteksi -- mesin skenario hanya
 * menyuntik nilai ke node simulasi, lalu node itu mengirim telemetri biasa.
 * Aturan 2: semua data skenario bertanda `sumber: simulasi` (F007).
 * Aturan 5: skenario bisa dihentikan di tengah dan state kembali bersih.
 */
import { durasiSkenario, type Harapan, type Skenario } from '@sigap/shared';
import type { Event, EventBus } from './bus.ts';
import type { Hub } from './hub.ts';

export interface HasilHarapan {
  harapan: Harapan;
  tercapai: boolean;
  catatan: string;
}

export interface HasilJalan {
  skenarioId: string;
  durasiDetik: number;
  harapan: HasilHarapan[];
  lulus: boolean;
}

export class MesinSkenario {
  private hub: Hub;
  private bus: EventBus;
  private aktif: Skenario | null = null;
  private mulaiTs = 0;
  private langkahTerpakai = new Set<number>();
  private mitigasiTercatat: Array<{ aksi: string; nilai: string }> = [];

  constructor(hub: Hub, bus: EventBus) {
    this.hub = hub;
    this.bus = bus;
  }

  /** Dicatat saat mitigasi mengirim perintah, untuk pemeriksaan harapan. */
  catatMitigasi(aksi: string, nilai: string): void {
    this.mitigasiTercatat.push({ aksi, nilai });
  }

  skenarioAktif(): Skenario | null { return this.aktif; }

  mulai(s: Skenario, unitId: string, sekarang = Date.now()): void {
    this.hentikan(unitId);
    this.aktif = s;
    this.mulaiTs = sekarang;
    this.langkahTerpakai.clear();
    this.mitigasiTercatat = [];
    if (s.modeRumah) {
      this.hub.setModeRumah(unitId, s.modeRumah, `Skenario ${s.nama}`, 'otomatis');
    }
  }

  /** Aturan 5: state kembali bersih. Dipakai tombol reset demo (F122). */
  hentikan(unitId: string): void {
    if (this.aktif) {
      for (const slotId of new Set(this.aktif.langkah.map((l) => l.slotId))) {
        this.hub.nodeSimulasi(`sim-${unitId}-${slotId}`)?.hapusSuntikan();
      }
    }
    // Pola listrik ikut dibersihkan: temuan arcing dari skenario sebelumnya
    // tidak boleh terbawa dan membuat diagnosa skenario berikutnya terlihat
    // lebih yakin daripada seharusnya.
    this.hub.listrik.bersihkan();
    this.hub.termal.bersihkan();
    this.hub.beban.bersihkan();
    this.hub.setModeRumah(unitId, 'di_rumah', 'Reset skenario', 'otomatis');
    this.aktif = null;
    this.langkahTerpakai.clear();
  }

  /**
   * Satu putaran. Menyuntik langkah yang waktunya tiba, lalu Hub mengirim
   * telemetri seperti biasa lewat jalur yang sama.
   */
  tick(unitId: string, sekarang = Date.now()): void {
    if (!this.aktif) return;
    const lewatDetik = (sekarang - this.mulaiTs) / 1000;
    const s = this.aktif;

    s.langkah.forEach((l, i) => {
      if (this.langkahTerpakai.has(i) || lewatDetik < l.t) return;
      const node = this.hub.nodeSimulasi(`sim-${unitId}-${l.slotId}`);
      if (!node) return;
      node.suntik(l.metrik, l.nilai);
      this.langkahTerpakai.add(i);
      this.bus.terbitkan({
        ts: sekarang, unitId, deviceId: node.deviceId, sumber: 'simulasi',
        jenis: 'sim_event',
        data: { skenarioId: s.skenarioId, langkah: i, metrik: l.metrik, nilai: l.nilai },
      });
    });
  }

  /** F111 aturan 3: harapan diperiksa program, jadi pustaka demo = suite regresi. */
  periksaHarapan(unitId: string): HasilJalan {
    const s = this.aktif;
    if (!s) throw new Error('tidak ada skenario aktif');

    const alert = this.bus.cari({ unitId, jenis: 'alert' });
    const hasil: HasilHarapan[] = s.harapan.map((h) => this.periksaSatu(h, alert, unitId));

    return {
      skenarioId: s.skenarioId,
      durasiDetik: durasiSkenario(s),
      harapan: hasil,
      lulus: hasil.every((x) => x.tercapai),
    };
  }

  private periksaSatu(h: Harapan, alert: Event[], unitId: string): HasilHarapan {
    const bungkus = (tercapai: boolean, catatan: string): HasilHarapan =>
      ({ harapan: h, tercapai, catatan });

    if (h.jenis === 'bahaya') {
      const cocok = alert.filter((e) =>
        e.data?.jenisBahaya === h.jenisBahaya && e.data?.tingkat === h.tingkat);
      return bungkus(cocok.length > 0,
        cocok.length > 0
          ? `${h.jenisBahaya} mencapai tingkat ${h.tingkat}`
          : `${h.jenisBahaya} tidak pernah mencapai ${h.tingkat}`);
    }
    if (h.jenis === 'eskalasi') {
      const cocok = alert.filter((e) =>
        e.data?.peristiwa === 'eskalasi' && e.data?.tingkatEskalasi === h.tingkatEskalasi);
      return bungkus(cocok.length > 0, `eskalasi tingkat ${h.tingkatEskalasi}`);
    }
    if (h.jenis === 'mitigasi') {
      const cocok = this.mitigasiTercatat.filter((m) => m.aksi === h.aksi && m.nilai === h.nilai);
      return bungkus(cocok.length > 0, `mitigasi ${h.aksi}=${h.nilai}`);
    }
    if (h.jenis === 'tanpa_alarm') {
      // F112 aturan 2: menunjukkan sistem yang TIDAK berbunyi sama meyakinkannya
      // dengan yang berbunyi benar. Alarm palsu membunuh adopsi.
      const alarm = alert.filter((e) =>
        e.data?.tingkat === 'bahaya' || e.data?.tingkat === 'kritis');
      return bungkus(alarm.length === 0,
        alarm.length === 0
          ? 'tidak ada alarm, sesuai harapan'
          : `muncul ${alarm.length} alarm yang tidak diinginkan`);
    }
    if (h.jenis === 'intrusi') {
      const cocok = alert.filter((e) =>
        e.data?.jenisAlert === 'intrusi' && e.data?.tingkat === h.tingkat &&
        (!h.keyakinan || e.data?.keyakinan === h.keyakinan));
      return bungkus(cocok.length > 0,
        cocok.length > 0
          ? `intrusi tingkat ${h.tingkat} terdeteksi`
          : `intrusi tingkat ${h.tingkat} tidak terdeteksi`);
    }
    if (h.jenis === 'pola_listrik') {
      const cocok = alert.filter((e) =>
        e.data?.peristiwa === 'pola_listrik' && e.data?.pola === h.pola);
      return bungkus(cocok.length > 0,
        cocok.length > 0
          ? `pola ${h.pola} terbaca di panel`
          : `pola ${h.pola} tidak pernah terbaca`);
    }
    if (h.jenis === 'lokalisasi') {
      // F026: kunci jawaban skenario diuji terhadap lokalisasi, bukan dinilai
      // mata. Dua sisi sekaligus -- memuat segmen yang benar, DAN rentangnya
      // cukup sempit untuk berguna.
      const d = this.hub.diagnosaSegmen(unitId);
      const r = d?.rentang;
      if (!r || !r.konsisten) {
        return bungkus(false, `lokalisasi tidak menghasilkan rentang: ${d?.narasi ?? 'tidak ada diagnosa'}`);
      }
      const lebar = r.jarakPanelMaksM - r.jarakPanelMinM;
      const memuat = r.segmenId.includes(h.memuatSegmen);
      const cukupSempit = lebar <= h.maksRentangM;
      return bungkus(memuat && cukupSempit,
        `rentang [${r.segmenId.join(', ')}] lebar ${lebar.toFixed(2)} m; ` +
        `memuat ${h.memuatSegmen}: ${memuat}; batas ${h.maksRentangM} m: ${cukupSempit}`);
    }
    return bungkus(true, `temuan data ${h.kode} diperiksa di luar mesin skenario`);
  }
}
