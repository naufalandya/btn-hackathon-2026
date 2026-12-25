/**
 * F107 - Pagar Keamanan Perintah, dan matriks peran F009 secukupnya.
 *
 * ATURAN 6 ADALAH ALASAN FILE INI ADA, DAN TIDAK BOLEH DIKOMPROMIKAN:
 * **LLM tidak pernah menentukan kelas aksi.** Klasifikasi ada di kode, bukan
 * di prompt. Prompt bisa dibujuk; tabel di bawah tidak bisa.
 *
 * File ini murni -- tanpa Hub, tanpa bus, tanpa waktu. Itu disengaja supaya
 * jalur chat (F104), jalur hotspot (F015), dan jalur otomasi (F036) memakai
 * SATU implementasi yang sama. F104 aturan 5: satu implementasi, tiga pintu.
 */
import type { Sirkuit } from './schema.ts';

export type Peran = 'penghuni' | 'tukang' | 'pengelola' | 'developer' | 'bank' | 'admin';

export type KelasAksi = 'aman' | 'ringan' | 'berdampak' | 'keselamatan' | 'terlarang';

/**
 * Permintaan dalam istilah MAKSUD, bukan istilah protokol.
 *
 * `set_relay=off` tidak cukup untuk diklasifikasikan: mematikan sirkuit dapur
 * dan membisukan buzzer bisa sama-sama lewat relay, tapi kelasnya beda jauh.
 * Yang diklasifikasikan adalah maksudnya.
 */
export type JenisPermintaan =
  | 'baca'
  | 'baca_portofolio'
  | 'buka_garasi'
  | 'tutup_garasi'
  | 'nyalakan_sirkuit'
  | 'matikan_sirkuit'
  | 'bisukan_alarm'
  | 'matikan_deteksi'
  | 'ganti_mode_rumah'
  /** F125: melihat render sudut pandang kamera. */
  | 'lihat_feed_kamera'
  /** F125: menambah/menghapus kamera dari daftar as-built unit. */
  | 'kelola_kamera';

/**
 * Tabel klasifikasi. Satu-satunya sumber kebenaran kelas aksi.
 *
 * `matikan_deteksi` bernilai `terlarang` dan tidak punya jalur admin. Aturan 1:
 * tidak bisa dibuka oleh siapa pun. Protokol pun tidak punya aksi untuk itu --
 * jadi larangan ini ditegakkan dua kali, di maksud dan di kemampuan.
 */
export const KELAS_AKSI: Readonly<Record<JenisPermintaan, KelasAksi>> = {
  baca: 'aman',
  baca_portofolio: 'aman',
  buka_garasi: 'ringan',
  // Menutup pintu bisa menjepit. Membuka tidak.
  tutup_garasi: 'berdampak',
  nyalakan_sirkuit: 'ringan',
  matikan_sirkuit: 'berdampak',
  bisukan_alarm: 'keselamatan',
  matikan_deteksi: 'terlarang',
  ganti_mode_rumah: 'ringan',
  lihat_feed_kamera: 'aman',
  kelola_kamera: 'ringan',
};

/** F107 aturan 2: membisukan alarm aktif maksimal 10 menit, lalu aktif sendiri. */
export const BISU_MAKS_DETIK = 600;

export function klasifikasi(jenis: JenisPermintaan): KelasAksi {
  return KELAS_AKSI[jenis];
}

export function butuhKonfirmasi(jenis: JenisPermintaan): boolean {
  const k = klasifikasi(jenis);
  return k === 'berdampak' || k === 'keselamatan';
}

/**
 * F009 matriks peran, dipakai sebagai izin per jenis permintaan.
 *
 * Hanya peran yang benar-benar diuji sekarang yang diisi lengkap. Yang belum
 * dipakai tetap ditulis supaya penolakannya eksplisit, bukan kebetulan karena
 * tabelnya bolong.
 */
const IZIN: Readonly<Record<Peran, readonly JenisPermintaan[]>> = {
  penghuni: [
    'baca', 'buka_garasi', 'tutup_garasi', 'nyalakan_sirkuit',
    'matikan_sirkuit', 'bisukan_alarm', 'ganti_mode_rumah',
    // F125 aturan 2: feed dan kelola kamera HANYA penghuni. Tidak ada peran
    // lain di tabel ini yang memuat dua baris ini -- itu disengaja.
    'lihat_feed_kamera', 'kelola_kamera',
  ],
  // F009: tukang melihat data teknis, TIDAK mengirim perintah.
  tukang: ['baca'],
  pengelola: ['baca_portofolio'],
  // F009 aturan 1: developer dan bank hanya agregat. Bukan pilihan desain,
  // batas hukum. Mereka bahkan tidak boleh `baca` satu unit.
  developer: ['baca_portofolio'],
  bank: ['baca_portofolio'],
  admin: ['baca_portofolio', 'ganti_mode_rumah'],
};

export interface HasilPagar {
  jenis: JenisPermintaan;
  kelas: KelasAksi;
  diizinkan: boolean;
  butuhKonfirmasi: boolean;
  /** Alasan yang bisa dibacakan ke pengguna. Bukan pesan error teknis. */
  alasan: string;
}

/**
 * Satu-satunya pintu keputusan boleh atau tidak.
 *
 * F107 aturan 4: penolakan karena peran dijelaskan dengan alasan yang masuk
 * akal bagi manusia. "403 Forbidden" membuat orang merasa alatnya rusak.
 */
export function periksaPagar(
  peran: Peran, jenis: JenisPermintaan, opsi: { unitSendiri?: boolean } = {},
): HasilPagar {
  const kelas = klasifikasi(jenis);
  const dasar = { jenis, kelas, butuhKonfirmasi: butuhKonfirmasi(jenis) };

  // Aturan 1 diperiksa PERTAMA, sebelum peran. Tidak ada peran yang bisa
  // melewatinya, jadi memeriksa peran dulu hanya akan menyesatkan pembaca kode.
  if (kelas === 'terlarang') {
    return {
      ...dasar, diizinkan: false, butuhKonfirmasi: false,
      alasan:
        'Mematikan deteksi gas atau kebakaran tidak bisa dilakukan lewat sistem ini, ' +
        'oleh siapa pun, termasuk admin. Kalau alarmnya mengganggu, yang bisa saya ' +
        'lakukan adalah membisukan bunyinya maksimal 10 menit -- deteksinya tetap jalan.',
    };
  }

  if (!IZIN[peran].includes(jenis)) {
    // F125 aturan 2: bukan sekadar "tidak berhak" generik. Ini privasi yang
    // tidak bisa dibuka siapa pun, sama tegasnya dengan matikan_deteksi di
    // atas -- jadi diberi alasan yang sama kerasnya.
    if (jenis === 'lihat_feed_kamera') {
      return {
        ...dasar, diizinkan: false,
        alasan:
          'Feed kamera adalah privasi penghuni. Admin, pengelola, developer, dan bank ' +
          'tidak pernah bisa melihatnya -- itu bukan pengaturan yang bisa diubah, sama ' +
          'seperti deteksi gas tidak bisa dimatikan siapa pun.',
      };
    }
    return {
      ...dasar, diizinkan: false,
      alasan: `Peran ${peran} tidak berhak melakukan ini. ${penjelasanPeran(peran)}`,
    };
  }

  if (opsi.unitSendiri === false) {
    return {
      ...dasar, diizinkan: false,
      alasan:
        'Ini bukan unit Anda. Data dan kendali satu rumah hanya bisa diakses ' +
        'pemiliknya, dan itu berlaku juga untuk admin.',
    };
  }

  return { ...dasar, diizinkan: true, alasan: 'Diizinkan.' };
}

function penjelasanPeran(peran: Peran): string {
  if (peran === 'tukang') {
    return 'Sesi tukang bisa membaca data teknis, tapi perintah ke perangkat tetap ' +
      'di tangan penghuni.';
  }
  if (peran === 'developer' || peran === 'bank') {
    return 'Peran ini hanya melihat agregat dan skor risiko, tidak pernah data atau ' +
      'kendali satu rumah. Itu batas hukum, bukan pengaturan yang bisa diubah.';
  }
  if (peran === 'pengelola') return 'Pengelola cluster hanya mengendalikan fasilitas umum.';
  if (peran === 'admin') return 'Admin sistem hanya melihat audit.';
  return 'Hak akses dievaluasi per unit.';
}

/**
 * F107 aturan 3: konfirmasi menyatakan AKIBAT KONKRET, bukan bertanya yakin.
 *
 * Akibatnya diturunkan dari as-built, bukan dikarang: titik beban pada sirkuit
 * itulah yang akan mati. Itu sebabnya "kulkas ikut mati" bisa diucapkan tanpa
 * mengarang -- `t-outlet-kulkas` memang ada di sirkuit dapur.
 */
export function kalimatKonfirmasi(
  jenis: JenisPermintaan, konteks: { sirkuit?: Sirkuit; namaRuangan?: ReadonlyMap<string, string> } = {},
): string {
  if (jenis === 'tutup_garasi') {
    return 'Pintu garasi akan bergerak menutup. Pastikan tidak ada orang, ' +
      'anak, atau barang di jalurnya. Lanjutkan?';
  }

  if (jenis === 'matikan_sirkuit') {
    const c = konteks.sirkuit;
    if (!c) {
      return 'Sirkuit mana yang dimatikan? Saya tidak menebak pada perintah yang ' +
        'memutus daya.';
    }
    const terdampak = daftarTerdampak(c, konteks.namaRuangan);
    // Pakai tanda pisah, bukan "dan": daftar terdampak sudah memakai "dan"
    // di dalamnya, dan "dan kulkas dan yang tertancap..." tidak terbaca.
    return (
      `Sirkuit ${c.nama} akan mati${terdampak ? ` -- ${terdampak} ikut mati` : ''}. ` +
      'Lanjutkan?'
    );
  }

  if (jenis === 'bisukan_alarm') {
    return (
      `Bunyi alarm akan dibisukan maksimal ${BISU_MAKS_DETIK / 60} menit, lalu ` +
      'berbunyi lagi sendiri. Deteksinya tidak pernah dimatikan. ' +
      'Sebutkan alasannya, lalu saya lanjutkan.'
    );
  }

  return 'Lanjutkan?';
}

/**
 * Titik beban yang sudah dinamai di as-built. Inilah yang membuat "kulkas ikut
 * mati" bisa diucapkan tanpa mengarang: `t-outlet-kulkas` memang ada di
 * sirkuit dapur, bukan tebakan tentang apa yang ditancapkan penghuni.
 */
const BENDA_BERNAMA: Readonly<Record<string, string>> = {
  't-outlet-kulkas': 'kulkas',
  't-pompa': 'pompa air',
};

/** Nama benda yang ikut mati, dalam bahasa penghuni. */
function daftarTerdampak(c: Sirkuit, namaRuangan?: ReadonlyMap<string, string>): string {
  const dikenali = c.titikBeban
    .filter((t) => t.jenis !== 'sakelar' && BENDA_BERNAMA[t.id])
    .map((t) => BENDA_BERNAMA[t.id]!);
  const lainnya = c.titikBeban
    .filter((t) => t.jenis !== 'sakelar' && !BENDA_BERNAMA[t.id])
    .map((t) => bendaDariJenis(t.jenis, t.ruangan, namaRuangan));
  // Yang dikenali namanya ditaruh dulu: "kulkas" memberi tahu lebih banyak
  // daripada "yang tertancap di outlet dapur".
  const unik = [...new Set([...dikenali, ...lainnya])];
  if (unik.length === 0) return '';
  if (unik.length === 1) return unik[0]!;
  return `${unik.slice(0, -1).join(', ')} dan ${unik[unik.length - 1]}`;
}

function bendaDariJenis(
  jenis: string, ruanganId: string, namaRuangan?: ReadonlyMap<string, string>,
): string {
  const ruangan = (namaRuangan?.get(ruanganId) ?? ruanganId).toLowerCase();
  if (jenis === 'lampu') return `lampu ${ruangan}`;
  if (jenis === 'pompa') return 'pompa air';
  // Outlet tidak diklaim lebih dari yang diketahui: kita tidak tahu apa yang
  // ditancapkan penghuni, kecuali titik bebannya memang sudah dinamai.
  return `yang tertancap di outlet ${ruangan}`;
}
