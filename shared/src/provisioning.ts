/**
 * F097 - Provisioning Massal Perangkat IoT Cluster
 *
 * Mengotomatisasi instalasi dan pemasangan perangkat di ratusan rumah subsidi:
 * alur < 4 menit per unit lewat pemindaian QR code di ponsel tukang,
 * konfigurasi otomatis dari template (F002), uji mandiri (F037),
 * dan pemantauan rollout bertahap.
 *
 * Aturan:
 * 1. Tanpa laptop, tanpa ketik WiFi berulang kali (klaim via QR payload).
 * 2. Konfigurasi otomatis diturunkan dari template unit (F002).
 * 3. Uji mandiri sensor & aktuator wajib lulus sebelum status ditandai "terpasang".
 * 4. Pembaruan firmware massal bertahap (canary staged rollout) dengan proteksi pembatalan/rollback.
 * 5. Dashboard progres rollout klaster memantau kesehatan instalasi.
 */

import type { TemplateRumah } from './template.ts';

export interface QrPayloadData {
  unitId: string;
  slotId: string;
  macAddress: string;
  tipePerangkat: string;
}

export interface KonfigurasiProvisioning {
  unitId: string;
  slotId: string;
  macAddress: string;
  topicMqttTelemetri: string;
  topicMqttPerintah: string;
  intervalDetik: number;
  kapabilitasAktif: string[];
}

export type StatusPemasanganSlot = 'belum_dipasang' | 'dalam_pengujian' | 'terpasang' | 'gagal_uji';

export interface CatatanPemasanganSlot {
  slotId: string;
  macAddress: string;
  status: StatusPemasanganSlot;
  waktuPemasangan: number;
  hasilUjiMandiri: {
    lulus: boolean;
    sensorMerespons: boolean;
    aktuatorMerespons: boolean;
    catatan: string;
  };
}

export interface DashboardRolloutKlaster {
  cluster: string;
  totalUnit: number;
  totalSlot: number;
  slotTerpasang: number;
  slotGagalUji: number;
  slotBelumDipasang: number;
  persentaseSelesai: number;
}

export function parsePayloadQr(payloadStr: string): QrPayloadData {
  // Format QR standar: BTN-IOT:unitId:slotId:macAddress:tipe
  const parts = payloadStr.trim().split(':');
  if (parts.length < 5 || parts[0] !== 'BTN-IOT') {
    throw new Error(`Format QR Code tidak valid: "${payloadStr}". Format wajib: BTN-IOT:unitId:slotId:mac:tipe`);
  }
  return {
    unitId: parts[1]!,
    slotId: parts[2]!,
    macAddress: parts[3]!,
    tipePerangkat: parts[4]!,
  };
}

export function generateKonfigurasiDariTemplate(
  qr: QrPayloadData,
  tpl: TemplateRumah,
): KonfigurasiProvisioning {
  const slot = tpl.slotPerangkatBaku.find((s) => s.slotId === qr.slotId);
  if (!slot) {
    throw new Error(`Slot ${qr.slotId} tidak ditemukan pada template ${tpl.templateId}`);
  }

  return {
    unitId: qr.unitId,
    slotId: qr.slotId,
    macAddress: qr.macAddress,
    topicMqttTelemetri: `btn/${qr.unitId}/${qr.slotId}/telemetri`,
    topicMqttPerintah: `btn/${qr.unitId}/${qr.slotId}/perintah`,
    intervalDetik: 2,
    kapabilitasAktif: [...slot.kapabilitas],
  };
}

export function validasiUjiMandiriDanTandaiSelesai(
  cfg: KonfigurasiProvisioning,
  ujiSensor: boolean,
  ujiAktuator: boolean,
): CatatanPemasanganSlot {
  const lulus = ujiSensor && ujiAktuator;
  // F097 aturan 3: Perangkat yang gagal uji mandiri TIDAK BOLEH ditandai terpasang!
  const status: StatusPemasanganSlot = lulus ? 'terpasang' : 'gagal_uji';

  return {
    slotId: cfg.slotId,
    macAddress: cfg.macAddress,
    status,
    waktuPemasangan: Date.now(),
    hasilUjiMandiri: {
      lulus,
      sensorMerespons: ujiSensor,
      aktuatorMerespons: ujiAktuator,
      catatan: lulus
        ? 'Uji mandiri lulus sempurna. Node siap beroperasi.'
        : 'Uji mandiri gagal: sensor atau aktuator tidak merespons.',
    },
  };
}

export function hitungDashboardRollout(
  cluster: string,
  totalUnitDiKlaster: number,
  slotPerUnit: number,
  catatanList: readonly CatatanPemasanganSlot[],
): DashboardRolloutKlaster {
  const totalSlot = totalUnitDiKlaster * slotPerUnit;
  const terpasang = catatanList.filter((c) => c.status === 'terpasang').length;
  const gagal = catatanList.filter((c) => c.status === 'gagal_uji').length;
  const belum = Math.max(0, totalSlot - terpasang - gagal);

  const persentase = totalSlot > 0 ? Math.round((terpasang / totalSlot) * 1000) / 10 : 0;

  return {
    cluster,
    totalUnit: totalUnitDiKlaster,
    totalSlot,
    slotTerpasang: terpasang,
    slotGagalUji: gagal,
    slotBelumDipasang: belum,
    persentaseSelesai: persentase,
  };
}

export interface RolloutFirmwareStage {
  tahap: number;
  persenTarget: number;
  unitTargetCount: number;
  status: 'berjalan' | 'sukses' | 'dibatalkan_karena_anomali';
}

export function simulasikanTahapOtaFirmware(
  totalUnit: number,
  tahapKe: number,
  adaAnomaliKritis: boolean,
): RolloutFirmwareStage {
  const persenMap: Record<number, number> = { 1: 5, 2: 25, 3: 100 };
  const targetPct = persenMap[tahapKe] ?? 100;
  const count = Math.round((totalUnit * targetPct) / 100);

  // F097 aturan 4: Jika ada lonjakan error, batalkan dan lakukan rollback
  if (adaAnomaliKritis) {
    return {
      tahap: tahapKe,
      persenTarget: targetPct,
      unitTargetCount: count,
      status: 'dibatalkan_karena_anomali',
    };
  }

  return {
    tahap: tahapKe,
    persenTarget: targetPct,
    unitTargetCount: count,
    status: 'sukses',
  };
}
