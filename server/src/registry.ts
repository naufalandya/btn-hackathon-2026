/**
 * F004 - Registry Perangkat & Kapabilitas, dan F006 - Device Shadow.
 *
 * Node fisik dan node simulasi mendaftar lewat JALUR YANG SAMA. Tidak ada
 * cabang kode berdasarkan `sumber` di jalur pemrosesan data (F114 aturan 1).
 * Satu-satunya tempat `sumber` dipakai adalah penandaan UI dan pemisahan agregat.
 */
import {
  aksiSahUntukSlot, metrikSahUntukSlot, VERSI_PROTOKOL,
  type AksiAktuator, type DeklarasiKapabilitas, type Metrik, type PesanAck,
  type PesanHeartbeat, type PesanPerintah, type PesanRegister, type PesanTelemetri,
  type SumberPerangkat, type TingkatDegradasi, type UnitRumah,
} from '@sigap/shared';
import type { EventBus } from './bus.ts';

export type StatusPerangkat = 'daring' | 'mati' | 'drift';

export interface Perangkat {
  deviceId: string;
  unitId: string;
  slotId: string;
  sumber: SumberPerangkat;
  firmware: string;
  kapabilitas: readonly DeklarasiKapabilitas[];
  metrikSah: Set<Metrik>;
  aksiSah: Set<AksiAktuator>;
  terakhirTerlihat: number;
  intervalTerlamaDetik: number;
  tingkatDegradasi: TingkatDegradasi;
  bateraiPersen: number | null;
  rssi: number | null;
  /** F006: yang diinginkan vs yang dilaporkan. */
  desired: Record<string, number | string>;
  reported: Record<string, number | string>;
  drift: string[];
}

export interface PerintahTertunda {
  cmdId: string;
  deviceId: string;
  aksi: AksiAktuator;
  nilai: number | string;
  dikirimTs: number;
  ttlDetik: number;
}

export interface HasilRegister {
  ok: boolean;
  alasan?: string;
  perangkat?: Perangkat;
}

/** F006 aturan 2: beda desired vs reported lebih dari ini = drift. */
export const AMBANG_DRIFT_MS = 10_000;

export class Registry {
  private perangkat = new Map<string, Perangkat>();
  private tertunda = new Map<string, PerintahTertunda>();
  private cmdDilihat = new Set<string>();

  private bus: EventBus;
  private unitPerId: Map<string, UnitRumah>;

  constructor(bus: EventBus, unitPerId: Map<string, UnitRumah>) {
    this.bus = bus;
    this.unitPerId = unitPerId;
  }

  daftar(p: PesanRegister): HasilRegister {
    if (p.versiProtokol !== VERSI_PROTOKOL) {
      return { ok: false, alasan: `versi protokol ${p.versiProtokol} tidak cocok dengan ${VERSI_PROTOKOL}` };
    }
    const unit = this.unitPerId.get(p.unitId);
    if (!unit) return { ok: false, alasan: `unit tidak dikenal: ${p.unitId}` };

    const slot = unit.slotPerangkat.find((s) => s.slotId === p.slotId);
    if (!slot) return { ok: false, alasan: `slot tidak ada di unit: ${p.slotId}` };

    // Aturan 2: satu slot dihuni satu perangkat.
    const penghuni = [...this.perangkat.values()].find(
      (x) => x.unitId === p.unitId && x.slotId === p.slotId && x.deviceId !== p.deviceId);
    if (penghuni) {
      return { ok: false, alasan: `slot ${p.slotId} sudah dihuni ${penghuni.deviceId}` };
    }

    // Aturan 5: `sumber` tidak boleh diubah setelah pendaftaran.
    const lama = this.perangkat.get(p.deviceId);
    // paritas-ok: penjagaan integritas saat pendaftaran (F004 aturan 5).
    // Node simulasi tidak boleh menyamar jadi fisik. Bukan percabangan jalur data.
    if (lama && lama.sumber !== p.sumber) {
      return { ok: false, alasan: `sumber tidak boleh berubah dari ${lama.sumber} ke ${p.sumber}` };
    }

    // Aturan 1: perangkat mendeklarasikan kapabilitas, twin tidak mengasumsikan.
    // Tapi deklarasi dibatasi kapabilitas slot di template.
    const metrikSlot = metrikSahUntukSlot(slot.kapabilitas);
    const aksiSlot = aksiSahUntukSlot(slot.kapabilitas);
    for (const k of p.kapabilitas) {
      if (k.jenis === 'sensor' && !metrikSlot.has(k.metrik)) {
        return { ok: false, alasan: `metrik ${k.metrik} tidak sah untuk slot ${p.slotId}` };
      }
      if (k.jenis === 'aktuator' && !aksiSlot.has(k.aksi)) {
        return { ok: false, alasan: `aksi ${k.aksi} tidak sah untuk slot ${p.slotId}` };
      }
    }

    const interval = p.kapabilitas
      .filter((k): k is Extract<DeklarasiKapabilitas, { jenis: 'sensor' }> => k.jenis === 'sensor')
      .reduce((m, k) => Math.max(m, k.interval), 1);

    const baru: Perangkat = {
      deviceId: p.deviceId, unitId: p.unitId, slotId: p.slotId, sumber: p.sumber,
      firmware: p.firmware, kapabilitas: p.kapabilitas,
      metrikSah: new Set(p.kapabilitas.filter((k) => k.jenis === 'sensor').map((k) => (k as KapabilitasSensorLike).metrik)),
      aksiSah: new Set(p.kapabilitas.filter((k) => k.jenis === 'aktuator').map((k) => (k as KapabilitasAktuatorLike).aksi)),
      terakhirTerlihat: Date.now(), intervalTerlamaDetik: interval,
      tingkatDegradasi: 'L0', bateraiPersen: null, rssi: null,
      desired: lama?.desired ?? {}, reported: lama?.reported ?? {}, drift: [],
    };
    this.perangkat.set(p.deviceId, baru);
    this.bus.terbitkan({
      ts: Date.now(), unitId: p.unitId, deviceId: p.deviceId, sumber: p.sumber,
      jenis: 'state_change', data: { peristiwa: 'register', slotId: p.slotId, firmware: p.firmware },
    });
    return { ok: true, perangkat: baru };
  }

  ambil(deviceId: string): Perangkat | undefined { return this.perangkat.get(deviceId); }
  semua(): Perangkat[] { return [...this.perangkat.values()]; }
  perUnit(unitId: string): Perangkat[] { return this.semua().filter((p) => p.unitId === unitId); }

  /**
   * F004 aturan 4: metrik yang tidak dideklarasikan DITOLAK DAN DICATAT,
   * bukan diterima diam-diam. Ini mencegah firmware liar.
   */
  telemetri(deviceId: string, t: PesanTelemetri): { ok: boolean; alasan?: string } {
    const d = this.perangkat.get(deviceId);
    if (!d) return { ok: false, alasan: `perangkat belum terdaftar: ${deviceId}` };
    if (!d.metrikSah.has(t.metrik)) {
      this.bus.terbitkan({
        ts: Date.now(), unitId: d.unitId, deviceId, sumber: d.sumber, jenis: 'state_change',
        data: { peristiwa: 'metrik_ditolak', metrik: t.metrik },
      });
      return { ok: false, alasan: `metrik tidak dideklarasikan: ${t.metrik}` };
    }
    if (!Number.isFinite(t.nilai)) return { ok: false, alasan: `nilai tidak wajar: ${t.nilai}` };

    d.terakhirTerlihat = Date.now();
    this.bus.terbitkan({
      ts: t.ts, unitId: d.unitId, deviceId, sumber: d.sumber,
      jenis: 'telemetry', metrik: t.metrik, nilai: t.nilai, mutu: t.mutu,
    });
    return { ok: true };
  }

  heartbeat(deviceId: string, h: PesanHeartbeat): void {
    const d = this.perangkat.get(deviceId);
    if (!d) return;
    d.terakhirTerlihat = Date.now();
    d.tingkatDegradasi = h.tingkatDegradasi;
    d.bateraiPersen = h.bateraiPersen;
    d.rssi = h.rssi;
  }

  /**
   * Menyiapkan perintah. Mengembalikan pesan yang harus dikirim ke perangkat.
   * F005 invarian 1: setiap perintah punya cmdId unik dan wajib di-ack.
   */
  siapkanPerintah(
    deviceId: string, aksi: AksiAktuator, nilai: number | string, cmdId: string, ttlDetik = 10,
  ): { ok: boolean; alasan?: string; pesan?: PesanPerintah } {
    const d = this.perangkat.get(deviceId);
    if (!d) return { ok: false, alasan: `perangkat belum terdaftar: ${deviceId}` };
    if (!d.aksiSah.has(aksi)) return { ok: false, alasan: `aksi tidak didukung perangkat: ${aksi}` };

    const pesan: PesanPerintah = { cmdId, aksi, nilai, ttlDetik };
    this.tertunda.set(cmdId, {
      cmdId, deviceId, aksi, nilai, dikirimTs: Date.now(), ttlDetik,
    });
    // F006: desired dicatat, tapi UI tetap menampilkan reported.
    d.desired[aksi] = nilai;
    this.bus.terbitkan({
      ts: Date.now(), unitId: d.unitId, deviceId, sumber: d.sumber, jenis: 'cmd',
      data: { cmdId, aksi, nilai, ttlDetik },
    });
    return { ok: true, pesan };
  }

  /** F005 invarian 2: cmdId sama tidak pernah dieksekusi dua kali. */
  sudahPernahDiproses(cmdId: string): boolean { return this.cmdDilihat.has(cmdId); }

  ack(deviceId: string, a: PesanAck): { ok: boolean; alasan?: string } {
    const d = this.perangkat.get(deviceId);
    if (!d) return { ok: false, alasan: `perangkat belum terdaftar: ${deviceId}` };
    if (this.cmdDilihat.has(a.cmdId)) return { ok: false, alasan: `ack ganda untuk ${a.cmdId}` };

    const tunda = this.tertunda.get(a.cmdId);
    if (!tunda) return { ok: false, alasan: `cmdId tidak dikenal: ${a.cmdId}` };

    this.cmdDilihat.add(a.cmdId);
    this.tertunda.delete(a.cmdId);
    d.terakhirTerlihat = Date.now();

    if (a.hasil === 'ok' && a.nilaiAkhir !== undefined) {
      d.reported[tunda.aksi] = a.nilaiAkhir;
    }
    this.perbaruiDrift(d);
    this.bus.terbitkan({
      ts: a.ts, unitId: d.unitId, deviceId, sumber: d.sumber, jenis: 'ack',
      data: { cmdId: a.cmdId, hasil: a.hasil, nilaiAkhir: a.nilaiAkhir ?? null },
    });
    return { ok: true };
  }

  /**
   * F005 invarian 3 dan F006 aturan 2: perintah tanpa ack dalam ttlDetik
   * menjadi DRIFT, bukan sukses. UI menampilkan kuning, bukan hijau.
   */
  periksaKedaluwarsa(sekarang = Date.now()): PerintahTertunda[] {
    const lewat: PerintahTertunda[] = [];
    for (const [cmdId, t] of this.tertunda) {
      if (sekarang - t.dikirimTs > t.ttlDetik * 1000) {
        lewat.push(t);
        this.tertunda.delete(cmdId);
        const d = this.perangkat.get(t.deviceId);
        if (d) {
          this.perbaruiDrift(d);
          this.bus.terbitkan({
            ts: sekarang, unitId: d.unitId, deviceId: d.deviceId, sumber: d.sumber, jenis: 'ack',
            data: { cmdId, hasil: 'kedaluwarsa' },
          });
        }
      }
    }
    return lewat;
  }

  private perbaruiDrift(d: Perangkat): void {
    d.drift = Object.keys(d.desired).filter((k) => d.desired[k] !== d.reported[k]);
  }

  /** F004 aturan 3: tanpa kabar lebih dari 3x interval terlama = mati. */
  status(d: Perangkat, sekarang = Date.now()): StatusPerangkat {
    if (sekarang - d.terakhirTerlihat > d.intervalTerlamaDetik * 3000) return 'mati';
    if (d.drift.length > 0) return 'drift';
    return 'daring';
  }

  /** Perintah yang masih menunggu ack. */
  menunggu(): PerintahTertunda[] { return [...this.tertunda.values()]; }
}

interface KapabilitasSensorLike { metrik: Metrik }
interface KapabilitasAktuatorLike { aksi: AksiAktuator }
