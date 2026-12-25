/**
 * F051 - Pemantauan Termal (akumulasi dan agregat per unit).
 *
 * Perhitungannya ada di `shared/src/termal.ts` dan murni. Yang di sini hanya
 * mengumpulkan riwayat dari jalur telemetri dan menjawab per ruangan.
 *
 * Digerakkan event, bebas `Date.now()` di jalur keputusan (K017).
 */
import {
  agregatTermal, narasiTermal, narasiTermalRingkas, statusTermal,
  type AgregatTermal, type SampelTermal, type StatusTermalRuangan, type UnitRumah,
} from '@sigap/shared';
import type { Event, EventBus } from './bus.ts';

/**
 * Jendela riwayat yang disimpan, jam.
 *
 * 26 jam, bukan 24: agregat harian butuh jendela penuh, dan kalau batasnya
 * tepat 24 jam maka sampel paling awal terbuang persis saat dibutuhkan.
 */
export const JENDELA_RIWAYAT_JAM = 26;

export interface RingkasanTermal {
  unitId: string;
  ruangan: readonly StatusTermalRuangan[];
  /** Agregat dari ruangan paling panas yang TERUKUR, bukan dari estimasi. */
  agregat: AgregatTermal;
  ruanganAcuan: string | null;
  narasi: string;
  /** Satu kalimat, untuk chat yang dibatasi 3 kalimat (F101 aturan 5). */
  narasiRingkas: string;
}

export class MesinTermal {
  private bus: EventBus;
  /** deviceId -> riwayat suhu dan kelembapan yang sudah dipasangkan. */
  private riwayat = new Map<string, SampelTermal[]>();
  private rhTerakhir = new Map<string, number>();
  private lepas: (() => void) | null = null;

  constructor(bus: EventBus) {
    this.bus = bus;
  }

  mulai(): void {
    if (this.lepas) return;
    this.lepas = this.bus.langganan((e) => this.terima(e));
  }

  hentikan(): void { this.lepas?.(); this.lepas = null; }

  bersihkan(): void { this.riwayat.clear(); this.rhTerakhir.clear(); }

  private terima(e: Event): void {
    if (e.jenis !== 'telemetry' || e.nilai === undefined) return;

    // Kelembapan datang sebagai metrik terpisah. Disimpan sebagai nilai
    // terakhir, lalu dipasangkan ke sampel suhu berikutnya -- keduanya
    // dikirim pada interval yang sama oleh perangkat yang sama.
    if (e.metrik === 'kelembapan_rh') { this.rhTerakhir.set(e.deviceId, e.nilai); return; }
    if (e.metrik !== 'suhu_c') return;

    const daftar = this.riwayat.get(e.deviceId) ?? [];
    daftar.push({
      ts: e.ts, suhuC: e.nilai,
      rhPersen: this.rhTerakhir.get(e.deviceId) ?? null,
    });
    const batas = e.ts - JENDELA_RIWAYAT_JAM * 3_600_000;
    while (daftar.length > 0 && daftar[0]!.ts < batas) daftar.shift();
    this.riwayat.set(e.deviceId, daftar);
  }

  /** Riwayat satu perangkat. Dipakai alat F103 dan grafik. */
  riwayatPerangkat(deviceId: string): readonly SampelTermal[] {
    return this.riwayat.get(deviceId) ?? [];
  }

  /**
   * Ringkasan termal unit.
   *
   * `sensorPerRuangan` memetakan ruangan ke perangkat yang benar-benar
   * mengukurnya. Ruangan yang tidak ada di peta itu akan DIESTIMASI dan
   * ditandai (F051 aturan 4) -- tidak pernah dilaporkan sebagai pengukuran.
   */
  ringkasan(unit: UnitRumah, sensorPerRuangan: ReadonlyMap<string, string>): RingkasanTermal {
    const terukur = new Map<string, { suhuC: number; rhPersen: number | null }>();
    for (const [ruanganId, deviceId] of sensorPerRuangan) {
      const daftar = this.riwayat.get(deviceId) ?? [];
      const akhir = daftar[daftar.length - 1];
      if (!akhir) continue;
      terukur.set(ruanganId, { suhuC: akhir.suhuC, rhPersen: akhir.rhPersen });
    }

    const ruangan = statusTermal(unit.ruangan, terukur, unit.orientasiUtaraDerajat);

    // Agregat diambil dari ruangan TERUKUR yang paling panas. Memakai ruangan
    // estimasi di sini akan membuat angka kelayakhunian unit berdiri di atas
    // tebakan, dan angka itulah yang nanti masuk portofolio (aturan 5).
    const kandidat = ruangan
      .filter((r) => !r.estimasi)
      .sort((a, b) => b.indeksC - a.indeksC);
    const acuan = kandidat[0] ?? null;
    const deviceAcuan = acuan ? sensorPerRuangan.get(acuan.ruanganId) : undefined;
    const agregat = agregatTermal(deviceAcuan ? this.riwayat.get(deviceAcuan) ?? [] : []);

    return {
      unitId: unit.unitId,
      ruangan,
      agregat,
      ruanganAcuan: acuan?.ruanganId ?? null,
      narasi: acuan
        ? narasiTermal(agregat)
        : 'Belum ada sensor suhu yang melaporkan di unit ini.',
      narasiRingkas: acuan
        ? narasiTermalRingkas(agregat)
        : 'Belum ada sensor suhu yang melaporkan di unit ini.',
    };
  }
}
