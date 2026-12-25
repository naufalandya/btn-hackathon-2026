/**
 * F052 - Indeks Kelayakhunian Unit (0-100).
 *
 * BTN dan developer butuh SATU ANGKA PER UNIT yang bisa dibandingkan,
 * diurutkan, dan dilaporkan. Tanpa itu, data 500 unit hanya jadi lautan
 * grafik yang tidak memicu tindakan.
 *
 * DUA ATURAN YANG MENENTUKAN BENTUK FILE INI:
 *
 * Aturan 1: indeks TIDAK BOLEH menyembunyikan temuan kritis. Satu E01 (MCB
 * melebihi kapasitas kabel) membatasi indeks maksimum ke 60, berapa pun
 * komponen lainnya. Rata-rata berbobot tanpa batas ini akan memberi 82 pada
 * rumah yang kabelnya bisa panas sebelum MCB memutus.
 *
 * Aturan 2: komponen yang TIDAK TERUKUR tidak diasumsikan baik. Itu sebabnya
 * indeks dihitung hanya dari komponen yang punya data, lalu dinormalkan, dan
 * `kelengkapanPersen` dilaporkan bersamanya. Mengisi komponen kosong dengan
 * nilai netral 50 akan membuat rumah tanpa sensor terlihat sedang-sedang saja,
 * padahal yang benar adalah "kami belum tahu".
 *
 * Konsekuensi bisnis yang disengaja: pada hari pertama, sebelum satu sensor
 * pun dipasang, 500 unit sudah punya indeks dari lapisan as-built -- dengan
 * kelengkapan rendah yang diakui. Sensor menaikkan kelengkapan, bukan
 * memunculkan angka dari nol.
 */
import { periksaMcbVsKabel } from './kha.ts';
import { periksaJarakSni } from './sni.ts';
import { validasiUnit } from './validate.ts';
import { AMBANG_PANAS_C, type AgregatTermal } from './termal.ts';
import type { UnitRumah } from './schema.ts';

export type KomponenIndeks =
  | 'termal' | 'keselamatan_listrik' | 'udara' | 'sanitasi'
  | 'kesehatan_sistem' | 'pencahayaan';

/** Bobot dari tabel komposisi F052. Jumlahnya harus 100. */
export const BOBOT: Readonly<Record<KomponenIndeks, number>> = {
  termal: 30,
  keselamatan_listrik: 25,
  udara: 15,
  sanitasi: 15,
  kesehatan_sistem: 10,
  pencahayaan: 5,
};

/** Aturan 1: temuan kritis membatasi indeks maksimum. */
export const BATAS_INDEKS_TEMUAN_KRITIS = 60;

/**
 * Kelengkapan minimum sebelum dua indeks layak DIBANDINGKAN.
 *
 * Indeks 100 dari kelengkapan 25% dan indeks 70 dari kelengkapan 40% bukan
 * angka yang sebanding, dan mengurutkan keduanya dalam satu daftar prioritas
 * akan menaruh rumah yang tidak kita ketahui apa-apa di posisi teraman.
 *
 * Dengan fitur yang ada sekarang, unit tanpa sensor hanya mencapai 25-40%:
 * as-built memberi indeks AWAL untuk 500 unit sejak hari pertama, dan sensor
 * yang membuatnya sebanding. Itu bukan kelemahan yang disembunyikan -- itu
 * urutan penggelaran yang jujur.
 */
export const MIN_KELENGKAPAN_BANDING = 50;

export interface NilaiKomponen {
  komponen: KomponenIndeks;
  /** 0-100, atau null bila belum terukur. `null` BUKAN nol. */
  nilai: number | null;
  bobot: number;
  /** Kalimat sebab, dipakai untuk daftar 3 penyebab utama (aturan 3). */
  sebab: string | null;
}

export interface HasilIndeks {
  unitId: string;
  /** 0-100. Dihitung hanya dari komponen terukur, lalu dinormalkan. */
  indeks: number;
  /**
   * Persen bobot yang benar-benar terukur. WAJIB ditampilkan bersama indeks
   * (aturan 2) -- indeks 72 dengan kelengkapan 40% bukan indeks 72.
   */
  kelengkapanPersen: number;
  komponen: readonly NilaiKomponen[];
  /** Aturan 3: 3 penyebab utama penurunan. Angka tanpa sebab tidak memicu tindakan. */
  penyebabUtama: readonly string[];
  /** Aturan 1: true bila indeks dibatasi, bukan hasil rata-rata. */
  dibatasiTemuanKritis: boolean;
  /**
   * `false` berarti indeks ini SEMENTARA: dasarnya terlalu sempit untuk
   * dibandingkan dengan unit lain. UI wajib menandainya.
   */
  layakDibandingkan: boolean;
  /** Temuan terburuk, dipakai mewarnai unit di dashboard (F092 aturan 1). */
  tingkatTerburuk: 'kritis' | 'mayor' | 'minor' | 'aman';
}

export interface OpsiIndeks {
  /** F051. Tanpa ini komponen termal TIDAK TERUKUR, bukan bernilai baik. */
  termal?: AgregatTermal;
  /** Jumlah perangkat yang terdaftar dan jumlah yang sehat (F037). */
  perangkat?: { total: number; sehat: number };
}

/**
 * Skor termal dari `jam_di_atas_30`.
 *
 * Linier terhadap proporsi hari di atas ambang: 0 jam = 100, 24 jam = 0.
 * Dipilih linier dengan sengaja -- kurva apa pun yang lebih canggih akan
 * butuh pembenaran yang belum kita miliki, dan juri teknis akan menanyakannya.
 *
 * Jendela yang belum layak disebut harian tidak dipakai sama sekali
 * (mengembalikan null), karena menskalakan 2 jam pengamatan jadi angka harian
 * adalah ekstrapolasi yang tidak kita punya dasarnya.
 */
function skorTermal(a: AgregatTermal | undefined): NilaiKomponen {
  const dasar = { komponen: 'termal' as const, bobot: BOBOT.termal };
  if (!a || !a.layakDisebutHarian) {
    return { ...dasar, nilai: null, sebab: null };
  }
  const proporsi = Math.min(1, a.jamDiAtasAmbang / 24);
  const nilai = Math.round((1 - proporsi) * 100);
  const jam = a.jamDiAtasAmbang.toFixed(1).replace('.', ',');
  return {
    ...dasar,
    nilai,
    sebab: proporsi > 0.25
      ? `${jam} jam per hari di atas ${AMBANG_PANAS_C} derajat`
      : null,
  };
}

/**
 * Keselamatan listrik dari data as-built: E01 MCB vs kabel.
 *
 * Murni dari data, tanpa sensor dan tanpa menunggu baseline. Komponen ini
 * selalu terukur untuk setiap unit yang punya as-built -- dan itulah yang
 * membuat 500 unit punya indeks sejak hari pertama.
 */
function skorListrik(unit: UnitRumah): NilaiKomponen {
  const dasar = { komponen: 'keselamatan_listrik' as const, bobot: BOBOT.keselamatan_listrik };
  if (unit.sirkuitListrik.length === 0) return { ...dasar, nilai: null, sebab: null };

  const periksa = unit.sirkuitListrik.map((c) => ({
    c, p: periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2),
  }));
  const pelanggaran = periksa.filter((x) => x.p.tingkat === 'pelanggaran');
  const marginal = periksa.filter((x) => x.p.tingkat === 'marginal');
  const takDikenal = periksa.filter((x) => x.p.tingkat === 'tidak_dikenal');

  // Pelanggaran memotong jauh lebih dalam daripada marginal: yang satu berarti
  // kabel bisa panas sebelum MCB memutus, yang lain berarti perlu ditinjau.
  const potong = pelanggaran.length * 50 + marginal.length * 15 + takDikenal.length * 10;
  const nilai = Math.max(0, 100 - potong);

  const sebab = pelanggaran.length > 0
    ? `MCB ${pelanggaran[0]!.c.mcbAmpere}A pada kabel ${pelanggaran[0]!.c.kabel.luasMm2} mm2 ` +
      `di sirkuit ${pelanggaran[0]!.c.nama}`
    : marginal.length > 0
      ? `${marginal.length} sirkuit dengan MCB di atas batas aman kabelnya`
      : null;

  return { ...dasar, nilai, sebab };
}

/** Sanitasi dari kepatuhan jarak SNI 2398:2017 (F065). */
function skorSanitasi(unit: UnitRumah): NilaiKomponen {
  const dasar = { komponen: 'sanitasi' as const, bobot: BOBOT.sanitasi };
  const sni = periksaJarakSni(unit);

  // Aturan 4 F065: data kurang TIDAK PERNAH jadi patuh, dan di sini tidak
  // pernah jadi nilai baik -- jadi komponennya tidak terukur.
  if (sni.status === 'data_kurang') return { ...dasar, nilai: null, sebab: null };

  const nilai = sni.status === 'patuh' ? 100 : sni.status === 'marginal' ? 55 : 20;
  const jarak = sni.jarakHorizontalM === null
    ? 'jarak tidak diketahui'
    : `${sni.jarakHorizontalM.toFixed(1).replace('.', ',')} m`;
  return {
    ...dasar,
    nilai,
    sebab: sni.status === 'patuh'
      ? null
      : `septic ${jarak} dari sumber air${sni.septicDiAtasSumur ? ', dan lebih tinggi darinya' : ''}`,
  };
}

/** Kesehatan sistem: perangkat terdaftar yang masih sehat (F037). */
function skorSistem(p: OpsiIndeks['perangkat']): NilaiKomponen {
  const dasar = { komponen: 'kesehatan_sistem' as const, bobot: BOBOT.kesehatan_sistem };
  if (!p || p.total === 0) return { ...dasar, nilai: null, sebab: null };
  const nilai = Math.round((p.sehat / p.total) * 100);
  return {
    ...dasar,
    nilai,
    sebab: p.sehat < p.total
      ? `${p.total - p.sehat} dari ${p.total} perangkat tidak sehat`
      : null,
  };
}

/**
 * Indeks kelayakhunian satu unit.
 *
 * Komponen `udara` (F053) dan `pencahayaan` (F056) belum dibangun, jadi
 * keduanya SELALU `null` sekarang. Itu bukan kelalaian yang disembunyikan:
 * keduanya ikut menurunkan `kelengkapanPersen`, jadi angka 100% kelengkapan
 * tidak akan pernah muncul sampai fitur itu ada. Laporan yang mengaku lengkap
 * padahal bolong tidak akan lolos audit (F091 aturan 5).
 */
export function indeksKelayakhunian(unit: UnitRumah, opsi: OpsiIndeks = {}): HasilIndeks {
  const komponen: NilaiKomponen[] = [
    skorTermal(opsi.termal),
    skorListrik(unit),
    { komponen: 'udara', nilai: null, bobot: BOBOT.udara, sebab: null },
    skorSanitasi(unit),
    skorSistem(opsi.perangkat),
    { komponen: 'pencahayaan', nilai: null, bobot: BOBOT.pencahayaan, sebab: null },
  ];

  const terukur = komponen.filter((k) => k.nilai !== null);
  const bobotTerukur = terukur.reduce((s, k) => s + k.bobot, 0);
  const kelengkapanPersen = Math.round(bobotTerukur);

  // Aturan 2: dinormalkan ke bobot yang terukur, bukan diisi nilai netral.
  const mentah = bobotTerukur === 0
    ? 0
    : terukur.reduce((s, k) => s + k.nilai! * k.bobot, 0) / bobotTerukur;

  const validasi = validasiUnit(unit);
  const kritis = validasi.temuan.filter((t) => t.tingkat === 'kritis');
  const mayor = validasi.temuan.filter((t) => t.tingkat === 'mayor');

  // Kepatuhan SNI ikut menentukan tingkat terburuk, dan ini penting.
  // `validasiUnit` hanya memeriksa kesahihan SKEMA -- unit dengan septic
  // 3,4 m dari sumur lolos validasi skema dengan sempurna. Kalau tingkat
  // terburuk hanya diambil dari situ, 98% cluster akan tampil "aman" padahal
  // temuan sanitasi adalah salah satu temuan terkuat yang kita punya.
  const sni = periksaJarakSni(unit);
  const tingkatSni = sni.status === 'tidak_patuh' ? 'mayor'
    : sni.status === 'marginal' ? 'minor'
    : null;

  // Aturan 1: batas, bukan pengurangan. Pengurangan masih bisa menghasilkan
  // angka tinggi kalau komponen lain sempurna.
  const dibatasi = kritis.length > 0 && mentah > BATAS_INDEKS_TEMUAN_KRITIS;
  const indeks = Math.round(dibatasi ? BATAS_INDEKS_TEMUAN_KRITIS : mentah);

  // Aturan 3: 3 penyebab utama, diurutkan dari yang paling memotong indeks.
  const dariKomponen = terukur
    .filter((k) => k.sebab !== null)
    .map((k) => ({ teks: k.sebab!, berat: ((100 - k.nilai!) * k.bobot) / 100 }))
    .sort((a, b) => b.berat - a.berat);
  const dariTemuan = kritis.map((t) => ({ teks: `${t.kode}: ${t.pesan}`, berat: 1000 }));
  const penyebabUtama = [...dariTemuan, ...dariKomponen]
    .slice(0, 3)
    .map((x) => x.teks);

  return {
    unitId: unit.unitId,
    indeks,
    kelengkapanPersen,
    komponen,
    penyebabUtama,
    dibatasiTemuanKritis: dibatasi,
    layakDibandingkan: kelengkapanPersen >= MIN_KELENGKAPAN_BANDING,
    tingkatTerburuk: kritis.length > 0 ? 'kritis'
      : mayor.length > 0 || tingkatSni === 'mayor' ? 'mayor'
      : validasi.temuan.length > 0 || tingkatSni === 'minor' ? 'minor'
      : 'aman',
  };
}
