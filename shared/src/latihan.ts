/**
 * F038 - Mode Latihan Darurat
 *
 * Mengizinkan penghuni melatih respons darurat kebakaran, gempa, dan kebocoran gas
 * di dalam digital twin tanpa memicu kepanikan warga atau eskalasi ke pemadam/RT.
 *
 * Aturan:
 * 1. Mode latihan WAJIB menampilkan banner besar "LATIHAN" dan tidak pernah
 *    memicu eskalasi nyata (F034 tingkat 2 ke atas dinonaktifkan).
 * 2. Pola buzzer latihan berbeda tegas dari alarm nyata (misal beep lambat 2 detik).
 * 3. Latihan mencatat: waktu respons, rute evakuasi, dan kesalahan fatal menyalakan sakelar saat gas.
 * 4. Hasil latihan milik penghuni. Pengelola hanya melihat jumlah partisipasi agregat.
 * 5. Menggunakan skenario yang sama dengan F112.
 */

export type JenisSkenarioLatihan = 'gas_lpg' | 'asap_kebakaran' | 'korsleting_listrik' | 'gempa';

export interface AksiLatihan {
  ts: number;
  jenis: 'evakuasi_pintu_depan' | 'evakuasi_pintu_belakang' | 'buka_ventilasi' | 'nyalakan_sakelar' | 'matikan_kompor' | 'tekan_tombol_uji';
  ruangan?: string;
}

export interface SesiLatihan {
  sesiId: string;
  unitId: string;
  skenarioId: string;
  jenisSkenario: JenisSkenarioLatihan;
  waktuMulai: number;
  bannerLatihan: string;
  eskalasiEksternalAktif: boolean;
  polaBuzzer: 'latihan_beep_intermiten_lambat';
  selesai: boolean;
  waktuSelesai: number | null;
  aksiList: AksiLatihan[];
  kesalahanFatalMenyalakanSakelarGas: boolean;
  waktuResponsDetik: number | null;
  ruteEvakuasi: 'pintu_depan' | 'pintu_belakang' | 'tidak_evakuasi' | null;
}

export interface HasilLatihanPenghuni {
  sesiId: string;
  unitId: string;
  skenarioId: string;
  lulus: boolean;
  waktuResponsDetik: number;
  ruteEvakuasi: string;
  kesalahanFatal: boolean;
  catatanEdukasi: string[];
  sertifikatPartisipasi: {
    nomor: string;
    tanggal: string;
    predikat: 'Sangat Baik' | 'Perlu Perbaikan';
  };
}

export interface RingkasanPartisipasiPengelola {
  cluster: string;
  bulan: string;
  totalPesertaLatihan: number;
  // Pengelola DILARANG melihat performa / nilai individual (F038 aturan 4)
}

export function mulaiSesiLatihan(
  unitId: string,
  skenarioId: string,
  jenisSkenario: JenisSkenarioLatihan,
  waktuMulai: number = Date.now(),
): SesiLatihan {
  return {
    sesiId: `lat-${unitId}-${waktuMulai}`,
    unitId,
    skenarioId,
    jenisSkenario,
    waktuMulai,
    bannerLatihan: 'LATIHAN DARURAT — SIMULASI TERPANDU (BUKAN KEJADIAN NYATA)',
    eskalasiEksternalAktif: false, // F038 aturan 1: eskalasi eksternal selalu nonaktif
    polaBuzzer: 'latihan_beep_intermiten_lambat', // F038 aturan 2: nada latihan khusus
    selesai: false,
    waktuSelesai: null,
    aksiList: [],
    kesalahanFatalMenyalakanSakelarGas: false,
    waktuResponsDetik: null,
    ruteEvakuasi: null,
  };
}

export function catatAksiLatihan(sesi: SesiLatihan, aksi: AksiLatihan): SesiLatihan {
  if (sesi.selesai) return sesi;
  const list = [...sesi.aksiList, aksi];
  let kesalahanFatal = sesi.kesalahanFatalMenyalakanSakelarGas;

  // F038 aturan 3: jika skenario gas dan penghuni menyalakan sakelar listrik
  if (sesi.jenisSkenario === 'gas_lpg' && aksi.jenis === 'nyalakan_sakelar') {
    kesalahanFatal = true;
  }

  let rute = sesi.ruteEvakuasi;
  if (aksi.jenis === 'evakuasi_pintu_depan') rute = 'pintu_depan';
  if (aksi.jenis === 'evakuasi_pintu_belakang') rute = 'pintu_belakang';

  return {
    ...sesi,
    aksiList: list,
    kesalahanFatalMenyalakanSakelarGas: kesalahanFatal,
    ruteEvakuasi: rute,
  };
}

export function selesaikanSesiLatihan(sesi: SesiLatihan, waktuSelesai: number = Date.now()): HasilLatihanPenghuni {
  const durasiDetik = Math.max(1, Math.round((waktuSelesai - sesi.waktuMulai) / 1000));
  const catatan: string[] = [];

  let lulus = true;

  if (sesi.kesalahanFatalMenyalakanSakelarGas) {
    lulus = false;
    catatan.push(
      'KESALAHAN FATAL: Menyalakan sakelar listrik saat kebocoran gas LPG memicu percikan bunga api kontak listrik yang dapat menyulut ledakan gas.',
    );
  }

  if (durasiDetik > 120) {
    catatan.push(`Waktu evakuasi (${durasiDetik} detik) melebihi standar aman 2 menit.`);
    if (durasiDetik > 180) lulus = false;
  } else {
    catatan.push(`Waktu evakuasi cepat dan sigap (${durasiDetik} detik).`);
  }

  if (!sesi.ruteEvakuasi) {
    catatan.push('Penghuni tidak menyelesaikan rute evakuasi ke titik kumpul aman luar rumah.');
    lulus = false;
  } else {
    catatan.push(`Evakuasi berhasil melalui rute ${sesi.ruteEvakuasi === 'pintu_depan' ? 'Pintu Depan' : 'Pintu Belakang'}.`);
  }

  const tanggalStr = new Date(waktuSelesai).toISOString().slice(0, 10);

  return {
    sesiId: sesi.sesiId,
    unitId: sesi.unitId,
    skenarioId: sesi.skenarioId,
    lulus,
    waktuResponsDetik: durasiDetik,
    ruteEvakuasi: sesi.ruteEvakuasi ?? 'tidak_evakuasi',
    kesalahanFatal: sesi.kesalahanFatalMenyalakanSakelarGas,
    catatanEdukasi: catatan,
    sertifikatPartisipasi: {
      nomor: `CERT-LAT-${sesi.unitId}-${tanggalStr.replace(/-/g, '')}`,
      tanggal: tanggalStr,
      predikat: lulus ? 'Sangat Baik' : 'Perlu Perbaikan',
    },
  };
}

export function agregatPartisipasiKlaster(
  cluster: string,
  bulan: string,
  daftarSesiSelesai: readonly SesiLatihan[],
): RingkasanPartisipasiPengelola {
  // F038 aturan 4: pengelola hanya melihat jumlah partisipasi tanpa melihat nama/performa individual
  return {
    cluster,
    bulan,
    totalPesertaLatihan: daftarSesiSelesai.length,
  };
}
