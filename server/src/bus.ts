/**
 * F008 - Event Bus & Penyimpanan Time-Series.
 *
 * Fase 1 sengaja memakai penyimpanan dalam memori + batas ukuran, bukan
 * TimescaleDB atau InfluxDB. Lihat arsitektur/stack.md: itu menghabiskan hari
 * yang seharusnya dipakai untuk prototype yang bisa dilihat juri.
 *
 * Aturan 1: semua event WAJIB membawa `sumber`, dan agregat yang mencampur
 * fisik dan simulasi harus bisa dipisah kembali.
 * Aturan 3: event `alert` tidak pernah dihapus. Itu catatan keselamatan.
 * Aturan 5: fitur lain tidak boleh membaca penyimpanan langsung. Semua lewat langganan.
 */
import type { Metrik, MutuData, SumberPerangkat } from '@sigap/shared';

export type JenisEvent =
  | 'telemetry' | 'cmd' | 'ack' | 'alert' | 'state_change' | 'maintenance' | 'sim_event'
  /**
   * F107 aturan 5: setiap aksi `berdampak` ke atas dicatat PERMANEN dengan
   * aktor, waktu, dan jalur (chat/hotspot/otomasi). Sama seperti `alert`,
   * event ini tidak pernah dibuang -- catatan yang bisa hilang karena buffer
   * penuh bukan catatan audit.
   */
  | 'audit';

export interface Event {
  ts: number;
  unitId: string;
  deviceId: string;
  sumber: SumberPerangkat;
  jenis: JenisEvent;
  metrik?: Metrik;
  nilai?: number;
  mutu?: MutuData;
  /** Muatan tambahan untuk jenis non-telemetri. */
  data?: Record<string, unknown>;
}

type Pendengar = (e: Event) => void;

const BATAS_MENTAH = 200_000;

export class EventBus {
  private pendengar = new Set<Pendengar>();
  private mentah: Event[] = [];
  private peringatan: Event[] = [];

  /** Aturan 5: satu-satunya jalan fitur lain menerima event. */
  langganan(fn: Pendengar): () => void {
    this.pendengar.add(fn);
    return () => this.pendengar.delete(fn);
  }

  terbitkan(e: Event): void {
    // Aturan 4: append-only. Koreksi dilakukan dengan event baru.
    if (e.jenis === 'alert' || e.jenis === 'audit') {
      this.peringatan.push(e); // Aturan 3: tidak pernah dibuang.
    } else {
      this.mentah.push(e);
      if (this.mentah.length > BATAS_MENTAH) this.mentah.splice(0, this.mentah.length - BATAS_MENTAH);
    }
    for (const fn of this.pendengar) fn(e);
  }

  /** Aturan 1: agregat bisa dipecah ulang berdasarkan sumber. */
  cari(opsi: {
    unitId?: string;
    deviceId?: string;
    metrik?: Metrik;
    jenis?: JenisEvent;
    sumber?: SumberPerangkat;
    sejak?: number;
    batas?: number;
  } = {}): Event[] {
    const abadi = opsi.jenis === 'alert' || opsi.jenis === 'audit';
    const sumberData = abadi ? this.peringatan : [...this.mentah, ...this.peringatan];
    const hasil = sumberData.filter((e) =>
      (opsi.unitId === undefined || e.unitId === opsi.unitId) &&
      (opsi.deviceId === undefined || e.deviceId === opsi.deviceId) &&
      (opsi.metrik === undefined || e.metrik === opsi.metrik) &&
      (opsi.jenis === undefined || e.jenis === opsi.jenis) &&
      (opsi.sumber === undefined || e.sumber === opsi.sumber) &&
      (opsi.sejak === undefined || e.ts >= opsi.sejak));
    hasil.sort((a, b) => a.ts - b.ts);
    return opsi.batas ? hasil.slice(-opsi.batas) : hasil;
  }

  nilaiTerakhir(deviceId: string, metrik: Metrik): Event | null {
    for (let i = this.mentah.length - 1; i >= 0; i--) {
      const e = this.mentah[i]!;
      if (e.deviceId === deviceId && e.metrik === metrik) return e;
    }
    return null;
  }

  statistik(): { mentah: number; peringatan: number; fisik: number; simulasi: number } {
    let fisik = 0;
    let simulasi = 0;
    // paritas-ok: pemisahan agregat (F008 aturan 1), bukan percabangan jalur data.
    for (const e of this.mentah) (e.sumber === 'fisik' ? fisik++ : simulasi++);
    return { mentah: this.mentah.length, peringatan: this.peringatan.length, fisik, simulasi };
  }
}
