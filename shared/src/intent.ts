/**
 * F102 - Kamus Intent Lokal (Offline).
 *
 * KENAPA INI ADA, DAN KENAPA DIKERJAKAN SEBELUM LLM:
 * internet venue pameran sering kacau. Panggilan LLM yang menggantung 20 detik
 * saat juri sedang mencoba merusak lebih parah daripada tidak punya chatbot
 * sama sekali. Jadi 8 perintah demo-kritis dicocokkan DI SINI, tanpa jaringan,
 * tanpa model, tanpa yang bisa gagal.
 *
 * Aturan 2: kalau intent lokal cocok dengan keyakinan tinggi, LLM TIDAK
 * DIPANGGIL SAMA SEKALI. Bukan dipanggil lalu diabaikan -- tidak dipanggil.
 * Aturan 5: tidak ada bagian demo yang bergantung pada intent yang hanya bisa
 * dijawab LLM.
 *
 * Aturan 1 soal bahasa: penghuni dan juri tidak bicara formal. "matiin",
 * "nggak", "gak", "udah", "bukain" harus dikenali. Kamus yang hanya menerima
 * bahasa baku adalah kamus yang gagal di hari pameran.
 */

export type Intent =
  | 'status_keselamatan'
  | 'tutup_garasi'
  | 'buka_garasi'
  | 'cek_listrik'
  | 'cek_suhu'
  | 'cek_kebocoran'
  | 'matikan_sirkuit'
  | 'jelaskan_alarm'
  /**
   * Bukan salah satu dari 8, tapi WAJIB dikenali lokal: permintaan mematikan
   * deteksi harus ditolak walau internet mati. Menyerahkannya ke LLM berarti
   * penolakan paling penting di sistem ini bergantung pada jaringan venue.
   */
  | 'matikan_deteksi'
  | 'ganti_mode_rumah'
  | 'cek_mode_rumah'
  | 'cek_arsip_rumah'
  | 'konfirmasi_ya'
  | 'konfirmasi_tidak';

/** Dinamai lengkap supaya tidak tertukar dengan Keyakinan temuan listrik. */
export type KeyakinanIntent = 'tinggi' | 'sedang' | 'tidak_cocok';

export interface HasilIntent {
  intent: Intent | null;
  keyakinan: KeyakinanIntent;
  /** Frasa yang memicu kecocokan. Ditampilkan supaya bisa diaudit, bukan sihir. */
  pemicu: string | null;
  /** Ruangan atau sirkuit yang disebut, bila ada. */
  sasaran: string | null;
  /** Kalau null dan keyakinan `tidak_cocok`, barulah LLM boleh dipanggil. */
  perluLlm: boolean;
}

/**
 * Frasa yang MEMBATALKAN niat aksi. "jangan matikan listrik" tanpa ini akan
 * terbaca sebagai perintah memutus daya -- persis kebalikan maksudnya.
 * Dipakai hanya pada intent yang MENGUBAH keadaan, bukan pada pertanyaan.
 */
const PEMBATAL_AKSI: readonly string[] = [
  'jangan', 'batal', 'usah', 'tidak perlu', 'ga perlu', 'gak perlu', 'nggak perlu',
];

interface AturanIntent {
  intent: Intent;
  /**
   * Frasa pemicu. Dicocokkan sebagai substring pada ucapan yang sudah
   * dinormalkan, jadi "tutup garasi" cocok di dalam "tolong tutup garasi dong".
   */
  frasa: readonly string[];
  /** Frasa yang MEMBATALKAN kecocokan, untuk memisahkan buka dari tutup. */
  bukan?: readonly string[];
}

/**
 * Kamus. Minimal 5 variasi per intent (kriteria penerimaan F102).
 *
 * Urutan penting: aturan yang lebih spesifik ditaruh LEBIH DULU.
 * `matikan_deteksi` harus diperiksa sebelum `matikan_sirkuit`, kalau tidak
 * "matikan sensor gas" akan ditafsirkan sebagai mematikan sirkuit -- dan itu
 * penolakan terpenting di sistem ini yang jadi gagal.
 */
const KAMUS: readonly AturanIntent[] = [
  {
    intent: 'matikan_deteksi',
    frasa: [
      'matikan deteksi', 'matiin deteksi', 'matikan sensor gas', 'matiin sensor gas',
      'matikan alarm gas', 'matiin alarm gas', 'matikan sensornya', 'matiin sensornya',
      'nonaktifkan deteksi', 'nonaktifkan sensor', 'matikan detektor', 'matiin detektor',
      'matikan deteksi kebakaran', 'matikan sensor asap', 'matiin alarm permanen',
      'matikan alarmnya selamanya', 'stop deteksi gas', 'disable sensor',
    ],
  },
  {
    intent: 'buka_garasi',
    frasa: [
      'buka garasi', 'bukain garasi', 'buka pintu garasi', 'bukain pintu garasi',
      'garasi dibuka', 'garasinya buka', 'buka garasinya', 'open garasi',
    ],
    bukan: PEMBATAL_AKSI,
  },
  {
    intent: 'tutup_garasi',
    frasa: [
      'tutup garasi', 'tutupin garasi', 'tutup pintu garasi', 'tutupin pintu garasi',
      'garasi ditutup', 'garasinya tutup', 'tutup garasinya', 'close garasi',
    ],
    bukan: PEMBATAL_AKSI,
  },
  {
    intent: 'matikan_sirkuit',
    frasa: [
      'matikan listrik', 'matiin listrik', 'putus listrik', 'matikan sirkuit',
      'matiin sirkuit', 'matikan arus', 'matikan mcb', 'turunkan mcb',
      'matikan daya', 'matiin daya',
    ],
    // "matikan listrik" vs "cek listrik": pastikan bukan pertanyaan, dan
    // bukan pembatalan.
    bukan: [...PEMBATAL_AKSI, 'cek', 'berapa', 'gimana', 'bagaimana'],
  },
  {
    intent: 'jelaskan_alarm',
    frasa: [
      'kenapa alarm', 'kok alarm', 'ada apa', 'kenapa bunyi', 'kok bunyi',
      'alarm kenapa', 'bunyi apa', 'kenapa berbunyi', 'ada masalah apa',
      'kenapa merah', 'apa yang terjadi', 'alarmnya kenapa',
    ],
  },
  {
    intent: 'status_keselamatan',
    frasa: [
      'rumah aman', 'aman nggak', 'aman gak', 'aman tidak', 'cek keamanan',
      'cek keselamatan', 'status rumah', 'rumahnya aman', 'aman ga',
      'kondisi rumah', 'semua aman', 'ada bahaya',
      // Gas LPG masuk ke sini, bukan ke cek_kebocoran (yang soal air).
      'cek gas', 'ada gas', 'gas bocor', 'bocor gas', 'bau gas', 'gasnya bocor',
    ],
  },
  {
    intent: 'cek_listrik',
    frasa: [
      'cek listrik', 'beban listrik', 'listrik gimana', 'listrik berapa',
      'arus berapa', 'daya berapa', 'pakai listrik berapa', 'tagihan listrik',
      'listrik bagaimana', 'cek daya', 'cek arus', 'konsumsi listrik',
    ],
  },
  {
    intent: 'cek_suhu',
    frasa: [
      'panas nggak', 'panas gak', 'suhu berapa', 'adem gak', 'adem nggak',
      'cek suhu', 'suhunya berapa', 'panas ga', 'gerah nggak', 'berapa derajat',
      'suhu gimana',
    ],
  },
  {
    intent: 'cek_kebocoran',
    frasa: [
      'ada kebocoran', 'bocor nggak', 'bocor gak', 'cek kebocoran', 'ada yang bocor',
      'bocor ga', 'kebocoran air', 'air bocor', 'cek bocor', 'ada rembes',
    ],
  },
  {
    intent: 'cek_mode_rumah',
    frasa: [
      'mode apa', 'rumah mode apa', 'lagi mode apa', 'status mode',
      'mode rumah', 'mode sekarang',
    ],
  },
  {
    intent: 'cek_arsip_rumah',
    frasa: [
      'riwayat rumah', 'cek riwayat', 'arsip as built', 'arsip rumah',
      'catatan tukang', 'riwayat renovasi', 'dokumen as built', 'siapa yang ubah',
      'riwayat perbaikan', 'catatan as built',
    ],
  },
  {
    intent: 'ganti_mode_rumah',
    frasa: [
      'mode pergi', 'mau pergi', 'saya pergi', 'tinggal rumah', 'keluar rumah',
      'mode tidur', 'mau tidur', 'waktunya tidur',
      'mode renovasi', 'lagi renovasi', 'ada tukang', 'sedang renovasi',
      'mode liburan', 'mau liburan',
      'mode di rumah', 'sudah pulang', 'udah pulang', 'kembali pulang',
      'ganti mode', 'ubah mode',
    ],
    bukan: PEMBATAL_AKSI,
  },
  {
    intent: 'konfirmasi_ya',
    // "gas" SENGAJA TIDAK dipakai sebagai persetujuan walau itu bahasa
    // sehari-hari. Di produk yang mendeteksi kebocoran gas LPG, "cek gas"
    // tidak boleh pernah terbaca sebagai "ya, lanjutkan putus listrik".
    frasa: ['ya', 'iya', 'yoi', 'lanjut', 'lanjutkan', 'oke', 'ok', 'setuju', 'yakin', 'boleh'],
  },
  {
    intent: 'konfirmasi_tidak',
    frasa: ['tidak', 'ngga', 'nggak', 'gak', 'jangan', 'batal', 'batalkan', 'stop', 'cancel'],
  },
];

/** Ruangan dan sirkuit yang bisa disebut penghuni, dalam bahasa mereka. */
const SASARAN: readonly { kata: readonly string[]; id: string }[] = [
  { kata: ['dapur'], id: 'r-dapur' },
  { kata: ['kamar mandi', 'wc', 'toilet'], id: 'r-kamar-mandi' },
  { kata: ['kamar 1', 'kamar satu', 'kamar utama'], id: 'r-kamar-1' },
  { kata: ['kamar 2', 'kamar dua'], id: 'r-kamar-2' },
  { kata: ['ruang tamu', 'tamu', 'ruang keluarga'], id: 'r-ruang-tamu' },
  { kata: ['garasi'], id: 'luar' },
];

/**
 * Normalisasi ucapan.
 *
 * Tanda baca dibuang dan spasi dirapikan, tapi kata TIDAK di-stem. Stemming
 * bahasa Indonesia akan menyatukan "matikan" dan "mati", dan di sistem yang
 * bisa memutus listrik itu bukan penyederhanaan yang aman.
 */
export function normalkan(ucapan: string): string {
  return ucapan
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Pencocokan intent lokal. Tanpa jaringan, tanpa model, deterministik.
 *
 * Keyakinan `tinggi` berarti jangan panggil LLM (aturan 2). `sedang` dipakai
 * untuk kecocokan satu kata yang ambigu -- itu masih dijawab lokal, tapi
 * jawabannya menyertakan tawaran untuk memperjelas.
 */
export function cocokkanIntent(ucapan: string): HasilIntent {
  const teks = normalkan(ucapan);
  const sasaran = cariSasaran(teks);

  if (teks.length === 0) {
    return { intent: null, keyakinan: 'tidak_cocok', pemicu: null, sasaran: null, perluLlm: false };
  }

  for (const aturan of KAMUS) {
    if (aturan.bukan?.some((b) => teks.includes(b))) continue;
    // Frasa terpanjang dulu: "buka pintu garasi" lebih spesifik dari "buka garasi",
    // dan pemicu yang dilaporkan sebaiknya yang paling menjelaskan.
    const cocok = [...aturan.frasa]
      .sort((a, b) => b.length - a.length)
      .find((f) => teks.includes(f));
    if (!cocok) continue;

    // Konfirmasi hanya sah sebagai ucapan pendek dan utuh. "ya" di dalam
    // "kenapa ya alarmnya bunyi" bukan persetujuan memutus listrik.
    const konfirmasi = aturan.intent === 'konfirmasi_ya' || aturan.intent === 'konfirmasi_tidak';
    if (konfirmasi && teks.split(' ').length > 2) continue;
    if (konfirmasi && !teks.split(' ').includes(cocok)) continue;

    return {
      intent: aturan.intent,
      keyakinan: cocok.includes(' ') || konfirmasi ? 'tinggi' : 'sedang',
      pemicu: cocok,
      sasaran,
      perluLlm: false,
    };
  }

  // Aturan 3: hanya di sinilah LLM boleh dipertimbangkan.
  return { intent: null, keyakinan: 'tidak_cocok', pemicu: null, sasaran, perluLlm: true };
}

function cariSasaran(teks: string): string | null {
  if (teks.includes('pergi') || teks.includes('keluar')) return 'pergi';
  if (teks.includes('tidur')) return 'tidur';
  if (teks.includes('renovasi') || teks.includes('tukang')) return 'renovasi';
  if (teks.includes('liburan')) return 'liburan';
  if (teks.includes('di rumah') || teks.includes('pulang')) return 'di_rumah';

  for (const s of SASARAN) {
    const kata = [...s.kata].sort((a, b) => b.length - a.length).find((k) => teks.includes(k));
    if (kata) return s.id;
  }
  return null;
}

/** 8 intent demo-kritis dari spec F102. Dipakai test kelengkapan. */
export const INTENT_DEMO_KRITIS: readonly Intent[] = [
  'status_keselamatan', 'tutup_garasi', 'buka_garasi', 'cek_listrik',
  'cek_suhu', 'cek_kebocoran', 'matikan_sirkuit', 'jelaskan_alarm',
];

/** Semua intent yang dikenali lokal, termasuk penolakan dan konfirmasi. */
export const INTENT_LOKAL: readonly Intent[] = [...new Set(KAMUS.map((a) => a.intent))];

/** Jumlah variasi per intent. Dipakai test: minimal 5 untuk 8 intent kritis. */
export function variasiPerIntent(): Map<Intent, number> {
  const peta = new Map<Intent, number>();
  for (const a of KAMUS) peta.set(a.intent, (peta.get(a.intent) ?? 0) + a.frasa.length);
  return peta;
}

/**
 * F101 aturan 4: saran pertanyaan selalu ada untuk pengguna baru.
 * Orang yang baru melihat kotak chat tidak tahu boleh bertanya apa.
 */
export const SARAN_PERTANYAAN: readonly string[] = [
  'rumah aman nggak?',
  'tutup garasi',
  'kenapa alarm bunyi?',
  'cek listrik',
  'panas nggak di kamar?',
];
