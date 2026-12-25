/**
 * F113 - Percepatan Waktu & Riwayat Sintetis.
 *
 * Baseline F024 butuh 72 jam data. `jam_di_atas_30` butuh 24 jam. Kita punya
 * demo 90 detik. Percepatan waktu adalah satu-satunya cara menunjukkan fitur
 * berbasis riwayat tanpa berbohong tentang datanya.
 *
 * ATURAN 1 ADALAH BATAS YANG TIDAK BOLEH DILANGGAR:
 * percepatan HANYA berlaku untuk data simulasi. Data dari perangkat fisik
 * selalu waktu nyata. Mencampur keduanya dengan skala waktu berbeda akan
 * menghasilkan kesimpulan palsu -- misalnya "18 jam di atas 30 derajat" dari
 * sensor fisik yang baru menyala 2 menit. Karena itu `bangkitkanRiwayat`
 * hanya pernah dipanggil untuk node simulasi, dan setiap sampel yang
 * dibangkitkan bertanda `sumber: 'simulasi'`.
 *
 * Lingkup yang SENGAJA DITOLAK (dari spec): memanipulasi data nyata. Tidak
 * ada fungsi di sini yang menulis ulang sampel yang sudah terekam.
 */
import type { Metrik } from '@sigap/shared';
import type { EventBus } from './bus.ts';

/** Faktor yang tersedia di UI. 3600x berarti 1 detik = 1 jam. */
export const FAKTOR_PERCEPATAN: readonly number[] = [1, 60, 600, 3600];

export interface OpsiRiwayat {
  unitId: string;
  deviceId: string;
  /** Jam ke belakang dari `sampaiTs`. */
  jam: number;
  /** Interval antar sampel dalam detik waktu-simulasi. */
  intervalDetik: number;
  sampaiTs: number;
}

/**
 * Pola harian suhu dalam ruang rumah subsidi beratap metal tanpa insulasi.
 *
 * Bentuknya BUKAN sinus murni, dan itu disengaja (aturan 2: data datar atau
 * terlalu rapi akan membuat deteksi anomali kelihatan bodoh). Yang dimodelkan:
 *
 *  - puncak sekitar pukul 14-15, bukan tengah hari, karena massa atap dan
 *    plafon menyimpan panas dan melepasnya terlambat (lag termal);
 *  - penurunan malam yang lambat, karena panas terperangkap di rongga atap
 *    tanpa ventilasi -- inilah sebab suhu subuh tetap tinggi;
 *  - akhir pekan sedikit lebih panas di dalam, karena rumah lebih penuh dan
 *    dapur lebih sering dipakai.
 *
 * Angka-angka di sini adalah PROFIL SIMULASI, bukan hasil pengukuran
 * lapangan. Itu sebabnya ia hanya pernah dipakai untuk node simulasi, dan
 * tidak boleh dikutip sebagai temuan di deck.
 */
export function suhuPadaJam(jamDesimal: number, akhirPekan: boolean): number {
  const dasar = 27.5;
  const amplitudo = 5.2;
  // Lag termal: puncak digeser ke pukul ~14.5.
  const fase = ((jamDesimal - 14.5) / 24) * Math.PI * 2;
  // Pangkat ganjil membuat turunnya lebih lambat daripada naiknya.
  const bentuk = Math.cos(fase);
  const asimetris = bentuk >= 0 ? bentuk : bentuk * 0.55;
  return dasar + amplitudo * asimetris + (akhirPekan ? 0.6 : 0);
}

/**
 * Pola arus harian rumah subsidi.
 *
 * Yang dimodelkan: subuh pompa air menyala, siang rumah kosong, malam puncak
 * (lampu, TV, setrika). Pola inilah yang membuat baseline per jam berarti --
 * dan yang membuat 3,3 A pada tengah hari menyimpang walau 3,3 A pada malam
 * sama sekali biasa.
 *
 * Angka di sini PROFIL SIMULASI, bukan hasil pengukuran lapangan.
 */
export function arusPadaJam(jamDesimal: number, akhirPekan: boolean): number {
  const jam = Math.floor(jamDesimal);
  const dasar = jam >= 18 && jam < 22 ? 3.1
    : jam >= 5 && jam < 8 ? 2.0
    : jam >= 22 || jam < 5 ? 0.7
    : 1.1;
  // Akhir pekan rumah lebih penuh sepanjang siang.
  return dasar + (akhirPekan && jam >= 8 && jam < 18 ? 0.5 : 0);
}

export function kelembapanPadaJam(jamDesimal: number): number {
  // Kelembapan bergerak berlawanan dengan suhu, dan tidak pernah di bawah 55%
  // di iklim ini.
  const fase = ((jamDesimal - 14.5) / 24) * Math.PI * 2;
  return Math.max(55, Math.min(92, 76 - 11 * Math.cos(fase)));
}

export interface SampelRiwayat {
  ts: number;
  metrik: Metrik;
  nilai: number;
}

/**
 * Membangkitkan riwayat suhu dan kelembapan sintetis dengan pola harian dan
 * akhir pekan (aturan 2).
 *
 * Mengembalikan sampel, TIDAK menerbitkannya. Pemisahan itu disengaja supaya
 * fungsi ini bisa diuji tanpa bus, dan supaya penerbitannya hanya terjadi
 * lewat `isiRiwayatSimulasi` yang memeriksa sumber perangkat.
 */
export function bangkitkanRiwayat(o: OpsiRiwayat): SampelRiwayat[] {
  const out: SampelRiwayat[] = [];
  const total = Math.floor((o.jam * 3600) / o.intervalDetik);
  const mulaiTs = o.sampaiTs - o.jam * 3_600_000;

  for (let i = 0; i <= total; i += 1) {
    const ts = mulaiTs + i * o.intervalDetik * 1000;
    const d = new Date(ts);
    const jamDesimal = d.getUTCHours() + d.getUTCMinutes() / 60;
    const hari = d.getUTCDay();
    const akhirPekan = hari === 0 || hari === 6;

    // Derau kecil supaya tidak terlalu rapi, tapi jauh di bawah ambang
    // deteksi -- data sintetis tidak boleh memicu alarm palsu sendiri.
    const derau = (Math.random() - 0.5) * 0.3;
    out.push({ ts, metrik: 'suhu_c', nilai: Number((suhuPadaJam(jamDesimal, akhirPekan) + derau).toFixed(2)) });
    out.push({ ts, metrik: 'kelembapan_rh', nilai: Number(kelembapanPadaJam(jamDesimal).toFixed(1)) });
    // Arus ikut dibangkitkan supaya baseline F024 (72 jam) bisa terbentuk
    // dalam satu klik, bukan setelah menunggu tiga hari.
    const derauArus = (Math.random() - 0.5) * 0.12;
    out.push({ ts, metrik: 'arus_a', nilai: Number((arusPadaJam(jamDesimal, akhirPekan) + derauArus).toFixed(3)) });
    out.push({ ts, metrik: 'tegangan_v', nilai: Number((219 + (Math.random() - 0.5) * 3).toFixed(1)) });
  }
  return out;
}

export interface HasilIsiRiwayat {
  ok: boolean;
  jumlahSampel: number;
  alasan: string;
}

/**
 * Menerbitkan riwayat sintetis ke bus sebagai telemetri simulasi.
 *
 * ATURAN 1 DITEGAKKAN DI SINI: `sumberPerangkat` wajib `simulasi`. Perangkat
 * fisik ditolak, bukan diizinkan dengan peringatan. Satu-satunya cara
 * mendapat riwayat 24 jam dari ESP32 adalah menunggu 24 jam.
 */
export function isiRiwayatSimulasi(
  bus: EventBus,
  o: OpsiRiwayat & { sumberPerangkat: 'fisik' | 'simulasi' },
): HasilIsiRiwayat {
  if (o.sumberPerangkat !== 'simulasi') {
    return {
      ok: false, jumlahSampel: 0,
      alasan:
        'Percepatan waktu hanya berlaku untuk data simulasi (F113 aturan 1). ' +
        'Riwayat perangkat fisik tidak boleh dibangkitkan -- satu-satunya cara ' +
        'mendapat 24 jam data nyata adalah menunggu 24 jam.',
    };
  }

  const sampel = bangkitkanRiwayat(o);
  for (const s of sampel) {
    bus.terbitkan({
      ts: s.ts, unitId: o.unitId, deviceId: o.deviceId, sumber: 'simulasi',
      jenis: 'telemetry', metrik: s.metrik, nilai: s.nilai, mutu: 'ok',
    });
  }
  return { ok: true, jumlahSampel: sampel.length, alasan: '' };
}

/**
 * Pengontrol waktu demo.
 *
 * Tidak memakai `setInterval` sendiri: pemanggil tetap yang menggerakkan tick,
 * dan kelas ini hanya menerjemahkan waktu dinding jadi waktu simulasi. Itu
 * menjaga K017 -- semua waktu masuk sebagai argumen, dan state demo tidak
 * meninggalkan timer yang menyala sendiri setelah reset ke-50.
 */
export class JamDemo {
  private faktor = 1;
  private jangkarDinding: number;
  private jangkarSimulasi: number;

  constructor(sekarang = Date.now()) {
    this.jangkarDinding = sekarang;
    this.jangkarSimulasi = sekarang;
  }

  faktorAktif(): number { return this.faktor; }
  dipercepat(): boolean { return this.faktor > 1; }

  /**
   * Mengubah faktor tanpa melompatkan waktu simulasi: jangkar digeser ke
   * posisi sekarang dulu, sehingga tidak ada celah atau lompatan mundur.
   */
  setFaktor(faktor: number, sekarangDinding = Date.now()): void {
    this.jangkarSimulasi = this.waktuSimulasi(sekarangDinding);
    this.jangkarDinding = sekarangDinding;
    this.faktor = Math.max(1, faktor);
  }

  waktuSimulasi(sekarangDinding = Date.now()): number {
    return this.jangkarSimulasi + (sekarangDinding - this.jangkarDinding) * this.faktor;
  }

  /**
   * Aturan 5: keluar dari percepatan mengembalikan jam ke waktu nyata dan
   * MENANDAI CELAH DATA. Celah itu nyata -- waktu simulasi sudah berjalan
   * jauh di depan waktu dinding, dan diam-diam menariknya kembali akan
   * membuat sampel berikutnya terlihat mundur.
   */
  kembaliKeWaktuNyata(sekarangDinding = Date.now()): { celahMs: number } {
    const celahMs = Math.max(0, this.waktuSimulasi(sekarangDinding) - sekarangDinding);
    this.faktor = 1;
    this.jangkarDinding = sekarangDinding;
    this.jangkarSimulasi = sekarangDinding;
    return { celahMs };
  }

  /** Teks indikator. Aturan 4: tidak boleh ada ambiguitas di layar. */
  label(): string | null {
    return this.faktor > 1 ? `WAKTU DIPERCEPAT ${this.faktor}x` : null;
  }
}

export interface EventTerekam {
  ts: number;
  deviceId: string;
  metrik: Metrik;
  nilai: number;
}

export interface RekamanInsidenNyata {
  insidenId: string;
  nama: string;
  mulaiTs: number;
  selesaiTs: number;
  sampel: readonly EventTerekam[];
}

/**
 * F113 aturan 3: Replay insiden memakai data yang benar-benar terekam.
 * Memutar kembali runtutan telemetri insiden persis sesuai timestamp aslinya,
 * diproyeksikan ke waktu simulasi demo sekarang dengan faktor percepatan tertentu.
 */
export function putarUlangTelemetri(
  bus: EventBus,
  rekaman: RekamanInsidenNyata,
  t0Demo: number,
  faktorKecepatan = 1,
): { totalSampel: number; durasiSimulasiDetik: number } {
  if (rekaman.sampel.length === 0) return { totalSampel: 0, durasiSimulasiDetik: 0 };

  const awal = rekaman.mulaiTs;
  for (const s of rekaman.sampel) {
    const selisih = (s.ts - awal) / Math.max(1, faktorKecepatan);
    const tsDiterbitkan = t0Demo + selisih;
    bus.terbitkan({
      ts: tsDiterbitkan,
      unitId: 'BTN-CLS01-A014',
      deviceId: s.deviceId,
      sumber: 'simulasi',
      jenis: 'telemetry',
      metrik: s.metrik,
      nilai: s.nilai,
      mutu: 'ok',
    });
  }

  const durasiSimulasiDetik = (rekaman.selesaiTs - rekaman.mulaiTs) / 1000 / Math.max(1, faktorKecepatan);
  return { totalSampel: rekaman.sampel.length, durasiSimulasiDetik };
}
