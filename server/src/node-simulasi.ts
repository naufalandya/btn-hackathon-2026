/**
 * F114 - Paritas Simulasi-Nyata.
 *
 * Node simulasi adalah KLIEN PROTOKOL PENUH: mendaftar, mengirim telemetri,
 * menerima perintah, membalas ack, mengirim heartbeat. BUKAN fungsi yang
 * menyuntik data ke database.
 *
 * Aturan 3: node simulasi juga BISA GAGAL -- tidak merespons perintah,
 * mengirim mutu `curiga`, dan mati. Simulasi yang selalu sempurna tidak
 * menguji apa pun.
 */
import {
  VERSI_PROTOKOL,
  type AksiAktuator, type DeklarasiKapabilitas, type KapabilitasPerangkat,
  type Metrik, type MutuData, type PesanAck, type PesanHeartbeat,
  type PesanPerintah, type PesanRegister, type PesanTelemetri,
  aksiSahUntukSlot, metrikSahUntukSlot,
} from '@sigap/shared';

export interface OpsiKegagalan {
  /** Tidak membalas ack. Menguji F005 invarian 3 dan F006 drift. */
  abaikanPerintah?: boolean;
  /** Melaporkan nilai akhir yang berbeda dari yang diperintahkan (servo macet). */
  servoMacetDi?: number;
  /** Mengirim mutu curiga (F037). */
  mutuCuriga?: boolean;
  /** Berhenti mengirim apa pun (perangkat mati). */
  mati?: boolean;
  /** Nilai sensor dibekukan (F037 S01). */
  nilaiBeku?: boolean;
}

export interface KirimPesan {
  register: (p: PesanRegister) => void;
  telemetri: (deviceId: string, t: PesanTelemetri) => void;
  ack: (deviceId: string, a: PesanAck) => void;
  heartbeat: (deviceId: string, h: PesanHeartbeat) => void;
}

/** Nilai dasar per metrik untuk rumah subsidi tipe 36 di siang hari. */
const DASAR: Partial<Record<Metrik, number>> = {
  gas_lpg_ppm: 90, suhu_c: 31.4, kelembapan_rh: 72, asap_ppm: 40, co_ppm: 4,
  pm25_ugm3: 22, arus_a: 1.4, tegangan_v: 219, daya_w: 300, faktor_daya: 0.93,
  energi_kwh: 0, gerak: 0, kontak: 1, aliran_lpm: 0,
};

const DERAU: Partial<Record<Metrik, number>> = {
  gas_lpg_ppm: 12, suhu_c: 0.4, kelembapan_rh: 2, asap_ppm: 6, co_ppm: 1,
  pm25_ugm3: 4, arus_a: 0.25, tegangan_v: 2.5, daya_w: 40, faktor_daya: 0.02,
};

export class NodeSimulasi {
  readonly deviceId: string;
  readonly unitId: string;
  readonly slotId: string;
  readonly kapabilitas: DeklarasiKapabilitas[];

  private mulaiTs = Date.now();
  private energi = 0;
  private suntikan = new Map<Metrik, number>();
  /**
   * Nilai dasar dari simulator kebiasaan penghuni (`MesinHunian`).
   *
   * Dipisahkan dari `suntikan` karena keduanya punya PRIORITAS BERBEDA dan
   * sumber yang berbeda. Rutinitas harian hanya menggeser nilai normal;
   * skenario keselamatan memaksakan nilai. Kalau keduanya berbagi satu peta,
   * rutinitas yang ditulis tiap tick akan menghapus kebocoran gas yang sedang
   * disimulasikan -- persis bug yang membuat alarm hilang sendiri.
   */
  private dasarHunian = new Map<Metrik, number>();
  private terakhir = new Map<Metrik, number>();
  /** Kapan tiap metrik terakhir dikirim, untuk menghormati interval deklarasi. */
  private terakhirKirimTs = new Map<Metrik, number>();
  private nilaiAktuator = new Map<AksiAktuator, number | string>();

  private kirim: KirimPesan;
  kegagalan: OpsiKegagalan;

  constructor(
    opsi: { deviceId: string; unitId: string; slotId: string; kapabilitasSlot: readonly KapabilitasPerangkat[] },
    kirim: KirimPesan,
    kegagalan: OpsiKegagalan = {},
  ) {
    this.kirim = kirim;
    this.kegagalan = kegagalan;
    this.deviceId = opsi.deviceId;
    this.unitId = opsi.unitId;
    this.slotId = opsi.slotId;

    // Kapabilitas diturunkan dari slot template, sama seperti perangkat fisik.
    const metrik = [...metrikSahUntukSlot(opsi.kapabilitasSlot)];
    const aksi = [...aksiSahUntukSlot(opsi.kapabilitasSlot)];
    this.kapabilitas = [
      ...metrik.map((m): DeklarasiKapabilitas => ({
        jenis: 'sensor', metrik: m, interval: m === 'suhu_c' || m === 'kelembapan_rh' ? 10 : 2,
      })),
      ...aksi.map((a): DeklarasiKapabilitas => ({
        jenis: 'aktuator', aksi: a,
        ...(a === 'set_servo' ? { rentang: [0, 90] as const } : { nilai: ['on', 'off'] as const }),
      })),
    ];
  }

  daftar(): void {
    if (this.kegagalan.mati) return;
    this.kirim.register({
      deviceId: this.deviceId, unitId: this.unitId, slotId: this.slotId,
      sumber: 'simulasi', firmware: '0.3.1-sim', versiProtokol: VERSI_PROTOKOL,
      kapabilitas: this.kapabilitas,
    });
  }

  /** Mesin skenario (F111) menyuntik nilai lewat sini, bukan ke database. */
  suntik(metrik: Metrik, nilai: number): void { this.suntikan.set(metrik, nilai); }
  hapusSuntikan(): void { this.suntikan.clear(); }

  /**
   * Nilai dasar dari rutinitas rumah. Selalu KALAH dari `suntik`, sehingga
   * skenario keselamatan tidak pernah tertimpa jadwal setrika.
   */
  suntikDasar(metrik: Metrik, nilai: number): void { this.dasarHunian.set(metrik, nilai); }
  hapusDasar(): void { this.dasarHunian.clear(); }

  /**
   * Satu putaran: kirim telemetri untuk metrik yang intervalnya sudah tiba.
   *
   * Interval WAJIB dihormati. Perangkat fisik yang mendeklarasikan interval 10 s
   * tidak akan mengirim tiap detik, dan mengirim lebih sering akan membuat
   * perhitungan laju di hilir salah (lihat deteksi.ts: laju dari derau sensor
   * pernah memicu alarm kebakaran palsu).
   */
  tick(sekarang = Date.now()): void {
    if (this.kegagalan.mati) return;
    const mutu: MutuData = this.kegagalan.mutuCuriga ? 'curiga' : 'ok';

    for (const k of this.kapabilitas) {
      if (k.jenis !== 'sensor') continue;
      const m = k.metrik;

      const terakhirKirim = this.terakhirKirimTs.get(m);
      if (terakhirKirim !== undefined && sekarang - terakhirKirim < k.interval * 1000) continue;
      this.terakhirKirimTs.set(m, sekarang);

      let nilai: number;

      const disuntik = this.suntikan.get(m);
      const dasarRumah = this.dasarHunian.get(m);
      if (disuntik !== undefined) {
        nilai = disuntik;
      } else if (this.kegagalan.nilaiBeku && this.terakhir.has(m)) {
        nilai = this.terakhir.get(m)!;
      } else if (dasarRumah !== undefined) {
        // Derau kecil tetap ditambahkan: meteran yang melaporkan angka bulat
        // identik tiap 2 detik akan terlihat seperti data palsu, dan memang.
        const derau = (DERAU[m] ?? 0) * (Math.random() - 0.5) * 0.4;
        nilai = Number(Math.max(0, dasarRumah + derau).toFixed(3));
      } else if (m === 'energi_kwh') {
        this.energi += 0.0008;
        nilai = Number(this.energi.toFixed(5));
      } else {
        const dasar = DASAR[m] ?? 0;
        const derau = DERAU[m] ?? 0;
        nilai = Number((dasar + (Math.random() - 0.5) * 2 * derau).toFixed(3));
      }

      this.terakhir.set(m, nilai);
      this.kirim.telemetri(this.deviceId, { ts: sekarang, metrik: m, nilai, mutu });
    }
  }

  /** Perangkat menerima perintah. Idempoten: cmdId sama tidak dieksekusi dua kali. */
  private cmdDiproses = new Set<string>();

  terimaPerintah(c: PesanPerintah, dikirimTs: number, sekarang = Date.now()): void {
    if (this.kegagalan.mati) return;
    if (this.kegagalan.abaikanPerintah) return; // menguji drift

    if (this.cmdDiproses.has(c.cmdId)) return; // invarian 2
    this.cmdDiproses.add(c.cmdId);

    // Invarian: perintah kedaluwarsa tidak boleh dieksekusi perangkat.
    if (sekarang - dikirimTs > c.ttlDetik * 1000) {
      this.kirim.ack(this.deviceId, { cmdId: c.cmdId, hasil: 'kedaluwarsa', ts: sekarang });
      return;
    }

    let nilaiAkhir: number | string = c.nilai;
    if (c.aksi === 'set_servo' && this.kegagalan.servoMacetDi !== undefined) {
      nilaiAkhir = this.kegagalan.servoMacetDi; // servo ditahan tangan
    }
    this.nilaiAktuator.set(c.aksi, nilaiAkhir);
    this.kirim.ack(this.deviceId, {
      cmdId: c.cmdId, hasil: 'ok', nilaiAkhir, ts: sekarang,
    });
  }

  heartbeat(sekarang = Date.now()): void {
    if (this.kegagalan.mati) return;
    this.kirim.heartbeat(this.deviceId, {
      ts: sekarang,
      uptimeDetik: Math.round((sekarang - this.mulaiTs) / 1000),
      rssi: -52 - Math.round(Math.random() * 20),
      bateraiPersen: 96,
      tingkatDegradasi: 'L0',
    });
  }

  nilaiAktuatorSekarang(aksi: AksiAktuator): number | string | undefined {
    return this.nilaiAktuator.get(aksi);
  }
}
