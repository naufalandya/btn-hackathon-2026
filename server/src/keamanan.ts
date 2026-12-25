/**
 * F044 Mode Rumah dan F041 Deteksi Intrusi (sisi Server / Hub).
 *
 * Menerima telemetri `gerak` dan `kontak` dari bus, mengevaluasi dalam
 * konteks mode rumah saat ini, dan memancarkan event `alert` atau `state_change`.
 */
import {
  evaluasiIntrusi,
  type HasilEvaluasiIntrusi,
  type ModeRumah,
  type SampelSensorKeamanan,
} from '@sigap/shared';
import type { Event, EventBus } from './bus.ts';

export interface OpsiMesinKeamanan {
  /** Pemetaan deviceId ke ruangan, diambil dari slot perangkat unit. */
  ruanganPerDevice?: Map<string, string>;
  /** Pemetaan deviceId ke slotId. */
  slotPerDevice?: Map<string, string>;
}

export class MesinKeamanan {
  private readonly bus: EventBus;
  private readonly opsi: OpsiMesinKeamanan;
  private modePerUnit = new Map<string, ModeRumah>();
  private pemicuPerUnit = new Map<string, 'manual' | 'otomatis'>();
  private riwayatPerUnit = new Map<string, SampelSensorKeamanan[]>();
  private statusPerUnit = new Map<string, HasilEvaluasiIntrusi>();
  private lepasLangganan: (() => void) | null = null;

  constructor(
    bus: EventBus,
    opsi: OpsiMesinKeamanan = {},
  ) {
    this.bus = bus;
    this.opsi = opsi;
  }

  mulai(): void {
    if (this.lepasLangganan) return;
    this.lepasLangganan = this.bus.langganan((e) => this.tanganiEvent(e));
  }

  berhenti(): void {
    if (this.lepasLangganan) {
      this.lepasLangganan();
      this.lepasLangganan = null;
    }
  }

  mode(unitId: string): ModeRumah {
    return this.modePerUnit.get(unitId) ?? 'di_rumah';
  }

  pemicu(unitId: string): 'manual' | 'otomatis' {
    return this.pemicuPerUnit.get(unitId) ?? 'manual';
  }

  setMode(
    unitId: string,
    modeBaru: ModeRumah,
    alasan?: string,
    pemicu: 'manual' | 'otomatis' = 'manual',
    sekarang = Date.now(),
  ): void {
    const modeLama = this.mode(unitId);
    if (modeLama === modeBaru) return;

    this.modePerUnit.set(unitId, modeBaru);
    this.pemicuPerUnit.set(unitId, pemicu);

    // F044 aturan 4: perpindahan mode dicatat sebagai event di bus
    this.bus.terbitkan({
      ts: sekarang,
      unitId,
      deviceId: 'hub-keamanan',
      sumber: 'simulasi',
      jenis: 'state_change',
      data: {
        peristiwa: 'ganti_mode_rumah',
        modeLama,
        modeBaru,
        pemicu,
        alasan: alasan ?? `Pergantian mode ke ${modeBaru}`,
      },
    });

    // Re-evaluasi status intrusi pada mode baru
    this.evaluasiUnit(unitId, sekarang);
  }

  status(unitId: string): HasilEvaluasiIntrusi {
    return this.statusPerUnit.get(unitId) ?? {
      terdeteksi: false,
      tingkat: 'aman',
      keyakinan: null,
      urutanSensor: [],
      ringkasan: 'Aman: belum ada aktivitas mencurigakan.',
      alasan: 'Inisialisasi',
    };
  }

  tick(sekarang = Date.now()): void {
    for (const unitId of this.modePerUnit.keys()) {
      this.evaluasiUnit(unitId, sekarang);
    }
  }

  private tanganiEvent(e: Event): void {
    if (e.jenis !== 'telemetry' || !e.metrik || e.nilai === undefined) return;
    if (e.metrik !== 'gerak' && e.metrik !== 'kontak') return;

    const unitId = e.unitId;
    if (!unitId) return;

    const slotId = this.opsi.slotPerDevice?.get(e.deviceId) ?? e.deviceId;
    const ruangan = this.opsi.ruanganPerDevice?.get(e.deviceId) ?? 'ruang-tamu';

    const riwayat = this.riwayatPerUnit.get(unitId) ?? [];
    riwayat.push({
      ts: e.ts,
      slotId,
      ruangan,
      metrik: e.metrik,
      nilai: e.nilai,
    });

    // Jaga riwayat maksimal 50 sampel terakhir
    if (riwayat.length > 50) riwayat.shift();
    this.riwayatPerUnit.set(unitId, riwayat);

    this.evaluasiUnit(unitId, e.ts, e.deviceId, e.sumber);
  }

  private evaluasiUnit(
    unitId: string,
    sekarang: number,
    deviceId = 'hub-keamanan',
    sumber: 'fisik' | 'simulasi' = 'simulasi',
  ): void {
    const mode = this.mode(unitId);
    const riwayat = this.riwayatPerUnit.get(unitId) ?? [];
    const statusLama = this.status(unitId);

    const hasil = evaluasiIntrusi(mode, riwayat, sekarang);
    this.statusPerUnit.set(unitId, hasil);

    // Jika terjadi transisi tingkat atau kenaikan keyakinan, terbitkan alert di event bus
    const statusBerubah = statusLama.tingkat !== hasil.tingkat || statusLama.keyakinan !== hasil.keyakinan;
    if (hasil.terdeteksi && statusBerubah) {
      this.bus.terbitkan({
        ts: sekarang,
        unitId,
        deviceId,
        sumber,
        jenis: 'alert',
        metrik: 'gerak',
        data: {
          jenisAlert: 'intrusi',
          tingkat: hasil.tingkat,
          keyakinan: hasil.keyakinan,
          urutanSensor: hasil.urutanSensor,
          ringkasan: hasil.ringkasan,
          modeRumah: mode,
        },
      });
    }
  }
}
