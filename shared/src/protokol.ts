/**
 * F005 - Protokol Pesan Twin-Perangkat.
 *
 * Kontrak ini dipakai IDENTIK oleh node fisik (ESP32) dan node simulasi.
 * Itu klaim teknis utama produk (F114): tidak ada pintu belakang ke mesin deteksi.
 *
 * Invarian yang dijaga test:
 *  1. Setiap cmd punya cmdId unik dan WAJIB di-ack.
 *  2. cmdId sama tidak pernah dieksekusi dua kali (idempoten).
 *  3. cmd tanpa ack dalam ttlDetik = drift, BUKAN sukses.
 *  4. Node simulasi memakai topic dan payload identik.
 *  5. Metrik tak terdeklarasi DITOLAK, bukan diterima diam-diam.
 */
import type { KapabilitasPerangkat } from './schema.ts';

export const VERSI_PROTOKOL = '1.0.0' as const;

/** Sumber data. Hanya dua nilai. Tidak ada yang ketiga (F007). */
export type SumberPerangkat = 'fisik' | 'simulasi';

/** F037: mutu data mengalir sampai ke UI dan chatbot. */
export type MutuData = 'ok' | 'kalibrasi' | 'curiga';

export type Metrik =
  | 'gas_lpg_ppm' | 'suhu_c' | 'kelembapan_rh' | 'asap_ppm' | 'co_ppm'
  | 'pm25_ugm3' | 'arus_a' | 'tegangan_v' | 'daya_w' | 'faktor_daya'
  | 'energi_kwh' | 'gerak' | 'kontak' | 'aliran_lpm';

export type AksiAktuator = 'set_servo' | 'set_relay' | 'buzzer';

export type HasilAck = 'ok' | 'gagal' | 'kedaluwarsa' | 'tidak_didukung';

/** F010: tingkat degradasi yang dilaporkan perangkat. */
export type TingkatDegradasi = 'L0' | 'L1' | 'L2' | 'L3';

export interface KapabilitasSensor {
  jenis: 'sensor';
  metrik: Metrik;
  /** Interval kirim, detik. */
  interval: number;
}

export interface KapabilitasAktuator {
  jenis: 'aktuator';
  aksi: AksiAktuator;
  rentang?: readonly [number, number];
  nilai?: readonly string[];
}

export type DeklarasiKapabilitas = KapabilitasSensor | KapabilitasAktuator;

export interface PesanRegister {
  deviceId: string;
  unitId: string;
  slotId: string;
  sumber: SumberPerangkat;
  firmware: string;
  versiProtokol: string;
  kapabilitas: readonly DeklarasiKapabilitas[];
}

export interface PesanTelemetri {
  ts: number;
  metrik: Metrik;
  nilai: number;
  mutu: MutuData;
}

export interface PesanPerintah {
  cmdId: string;
  aksi: AksiAktuator;
  nilai: number | string;
  /** Wajib. Perintah kedaluwarsa tidak boleh dieksekusi perangkat. */
  ttlDetik: number;
}

export interface PesanAck {
  cmdId: string;
  hasil: HasilAck;
  nilaiAkhir?: number | string;
  ts: number;
  pesan?: string;
}

export interface PesanHeartbeat {
  ts: number;
  uptimeDetik: number;
  rssi: number | null;
  bateraiPersen: number | null;
  tingkatDegradasi: TingkatDegradasi;
}

export type JenisPesan = 'register' | 'telemetry' | 'ack' | 'hb';

export type PesanMasuk =
  | { jenis: 'register'; deviceId: string; isi: PesanRegister }
  | { jenis: 'telemetry'; deviceId: string; isi: PesanTelemetri }
  | { jenis: 'ack'; deviceId: string; isi: PesanAck }
  | { jenis: 'hb'; deviceId: string; isi: PesanHeartbeat };

export type PesanKeluar =
  | { jenis: 'cmd'; deviceId: string; isi: PesanPerintah }
  | { jenis: 'cfg'; deviceId: string; isi: Record<string, unknown> };

/** Topic MQTT. Node simulasi memakai bentuk yang sama (invarian 4). */
export function topic(unitId: string, deviceId: string, jenis: JenisPesan | 'cmd' | 'cfg'): string {
  return `sigap/${unitId}/${deviceId}/${jenis}`;
}

const METRIK_PER_KAPABILITAS: Record<KapabilitasPerangkat, readonly Metrik[]> = {
  gas: ['gas_lpg_ppm'],
  suhu: ['suhu_c'],
  kelembapan: ['kelembapan_rh'],
  asap: ['asap_ppm'],
  co: ['co_ppm'],
  pm25: ['pm25_ugm3'],
  listrik: ['arus_a', 'tegangan_v', 'daya_w', 'faktor_daya', 'energi_kwh'],
  gerak: ['gerak'],
  kontak: ['kontak'],
  aliran_air: ['aliran_lpm'],
  aktuator_servo: [],
  aktuator_relay: [],
  buzzer: [],
};

/** Metrik yang sah untuk satu slot, diturunkan dari kapabilitas slot di template. */
export function metrikSahUntukSlot(kapabilitas: readonly KapabilitasPerangkat[]): Set<Metrik> {
  const out = new Set<Metrik>();
  for (const k of kapabilitas) for (const m of METRIK_PER_KAPABILITAS[k]) out.add(m);
  return out;
}

/** Aksi aktuator yang sah untuk satu slot. */
export function aksiSahUntukSlot(kapabilitas: readonly KapabilitasPerangkat[]): Set<AksiAktuator> {
  const out = new Set<AksiAktuator>();
  if (kapabilitas.includes('aktuator_servo')) out.add('set_servo');
  if (kapabilitas.includes('aktuator_relay')) out.add('set_relay');
  if (kapabilitas.includes('buzzer')) out.add('buzzer');
  return out;
}

let urutanCmd = 0;
export function buatCmdId(): string {
  urutanCmd += 1;
  return `c-${Date.now().toString(36)}-${urutanCmd.toString(36)}`;
}
