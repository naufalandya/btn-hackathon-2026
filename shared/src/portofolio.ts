/**
 * F091 - Hierarki Portofolio.
 *
 * Satu rumah adalah demo. **Lima ratus rumah adalah produk.** BTN tidak
 * peduli pada satu rumah; BTN memegang agunan, dan yang bisa dibeli adalah
 * lapisan yang menjawab "rumah mana dari 500 yang perlu ditangani minggu ini".
 *
 * ATURAN 2 ADALAH YANG PALING MUDAH DILANGGAR TANPA SADAR:
 * agregat memakai DISTRIBUSI, bukan hanya rata-rata. Rata-rata indeks 78
 * menyembunyikan 12 unit berindeks 40, dan 12 itulah yang perlu ditindak.
 * Jadi tidak ada fungsi di file ini yang mengembalikan rata-rata saja.
 *
 * TEMUAN YANG MUNCUL DI FILE INI, DAN MENGUBAH BENTUK PRODUK:
 * pada cluster nyata, temuan jarak septic muncul di hampir SELURUH unit --
 * karena pada kavling 72 m2 kepatuhan SNI 10 m secara geometris tidak mungkin.
 * Temuan yang ada di 99% unit bukan daftar kerja per rumah; itu cacat standar
 * tata letak, dan alamatnya adalah pengembang, bukan tukang. Karena itu
 * agregat di sini MEMISAHKAN temuan sistemik dari temuan per unit, dan daftar
 * prioritas hanya memuat yang kedua. Daftar 500 baris yang semuanya berbunyi
 * sama adalah laporan, bukan prioritas (F092 aturan 3).
 */
import type { HasilIndeks } from './indeks.ts';
import type { Peran } from './pagar.ts';

/** Ambang proporsi unit sebelum satu temuan dianggap sistemik. */
export const AMBANG_SISTEMIK = 0.5;

export type TingkatTerburuk = HasilIndeks['tingkatTerburuk'];

export interface Distribusi {
  /** Jumlah unit per pita indeks 10 poin, dari 0-9 sampai 90-100. */
  pita: readonly { dari: number; sampai: number; jumlah: number }[];
  p10: number;
  median: number;
  p90: number;
  /** Rata-rata disertakan, tapi NEVER sendirian. Lihat aturan 2. */
  rata: number;
  terburuk: number;
}

export interface TemuanSistemik {
  sebab: string;
  jumlahUnit: number;
  proporsi: number;
}

export interface BarisPrioritas {
  unitId: string;
  indeks: number;
  kelengkapanPersen: number;
  tingkatTerburuk: TingkatTerburuk;
  /**
   * Aturan 4 F092: penyebab yang MEMBEDAKAN unit ini, bukan yang dibagi
   * seluruh cluster. "septic terlalu dekat" pada 496 unit tidak memberi tahu
   * tukang harus ke rumah mana.
   */
  sebabPembeda: string;
}

export interface AgregatTingkat {
  /** `cluster`, `blok`, `developer`, atau `bank`. */
  tingkat: 'bank' | 'developer' | 'cluster' | 'blok';
  id: string;
  jumlahUnit: number;
  distribusi: Distribusi;
  /**
   * Aturan 5: kelengkapan data tampil di SETIAP tingkat. Laporan yang
   * menyembunyikan ketidaklengkapan tidak akan lolos audit.
   */
  kelengkapanRataPersen: number;
  /** Unit yang indeksnya belum layak dibandingkan (kelengkapan terlalu rendah). */
  unitBelumSebanding: number;
  perTingkatTerburuk: Readonly<Record<TingkatTerburuk, number>>;
  temuanSistemik: readonly TemuanSistemik[];
}

function kuantil(urut: readonly number[], q: number): number {
  if (urut.length === 0) return 0;
  const i = Math.min(urut.length - 1, Math.max(0, Math.round(q * (urut.length - 1))));
  return urut[i]!;
}

export function distribusi(indeks: readonly number[]): Distribusi {
  const urut = [...indeks].sort((a, b) => a - b);
  const pita = Array.from({ length: 10 }, (_, i) => ({
    dari: i * 10,
    sampai: i === 9 ? 100 : i * 10 + 9,
    jumlah: 0,
  }));
  for (const n of urut) {
    const i = Math.min(9, Math.max(0, Math.floor(n / 10)));
    pita[i]!.jumlah += 1;
  }
  return {
    pita,
    p10: kuantil(urut, 0.1),
    median: kuantil(urut, 0.5),
    p90: kuantil(urut, 0.9),
    rata: urut.length === 0 ? 0 : Math.round(urut.reduce((s, n) => s + n, 0) / urut.length),
    terburuk: urut[0] ?? 0,
  };
}

/**
 * Temuan yang muncul di lebih dari `AMBANG_SISTEMIK` unit.
 *
 * Dihitung dari kalimat penyebab, bukan dari kode temuan, karena kalimat
 * itulah yang dibaca manusia dan yang menentukan apakah dua unit punya
 * masalah yang sama.
 */
export function temuanSistemik(
  hasil: readonly HasilIndeks[], ambang = AMBANG_SISTEMIK,
): TemuanSistemik[] {
  const hitung = new Map<string, number>();
  for (const h of hasil) {
    // Satu unit menghitung satu kali per sebab, walau sebabnya berulang.
    for (const s of new Set(h.penyebabUtama)) hitung.set(s, (hitung.get(s) ?? 0) + 1);
  }
  return [...hitung]
    .filter(([, n]) => n / Math.max(1, hasil.length) > ambang)
    .map(([sebab, jumlahUnit]) => ({
      sebab, jumlahUnit, proporsi: jumlahUnit / Math.max(1, hasil.length),
    }))
    .sort((a, b) => b.jumlahUnit - a.jumlahUnit);
}

export function agregat(
  tingkat: AgregatTingkat['tingkat'], id: string, hasil: readonly HasilIndeks[],
): AgregatTingkat {
  const perTingkat: Record<TingkatTerburuk, number> = {
    kritis: 0, mayor: 0, minor: 0, aman: 0,
  };
  for (const h of hasil) perTingkat[h.tingkatTerburuk] += 1;

  return {
    tingkat, id,
    jumlahUnit: hasil.length,
    distribusi: distribusi(hasil.map((h) => h.indeks)),
    kelengkapanRataPersen: hasil.length === 0
      ? 0
      : Math.round(hasil.reduce((s, h) => s + h.kelengkapanPersen, 0) / hasil.length),
    unitBelumSebanding: hasil.filter((h) => !h.layakDibandingkan).length,
    perTingkatTerburuk: perTingkat,
    temuanSistemik: temuanSistemik(hasil),
  };
}

const URUTAN_TINGKAT: Readonly<Record<TingkatTerburuk, number>> = {
  kritis: 0, mayor: 1, minor: 2, aman: 3,
};

/**
 * Daftar prioritas: unit yang bisa dikerjakan, dengan sebab yang membedakan.
 *
 * Aturan 3 F092: maksimal 12 baris. Daftar yang tidak bisa dikerjakan minggu
 * ini bukan daftar prioritas, itu laporan.
 *
 * Unit yang SATU-SATUNYA masalahnya sistemik tidak masuk daftar ini -- bukan
 * karena tidak penting, tapi karena tindakannya bukan "kunjungi rumah ini".
 * Temuan sistemik tampil terpisah di `AgregatTingkat.temuanSistemik`.
 */
export function daftarPrioritas(
  hasil: readonly HasilIndeks[], batas = 12,
): BarisPrioritas[] {
  const sistemik = new Set(temuanSistemik(hasil).map((t) => t.sebab));

  const kandidat = hasil
    .map((h) => ({
      h,
      pembeda: h.penyebabUtama.find((s) => !sistemik.has(s)) ?? null,
    }))
    .filter((x) => x.pembeda !== null || x.h.tingkatTerburuk === 'kritis');

  kandidat.sort((a, b) =>
    URUTAN_TINGKAT[a.h.tingkatTerburuk] - URUTAN_TINGKAT[b.h.tingkatTerburuk] ||
    a.h.indeks - b.h.indeks ||
    a.h.unitId.localeCompare(b.h.unitId));

  return kandidat.slice(0, batas).map(({ h, pembeda }) => ({
    unitId: h.unitId,
    indeks: h.indeks,
    kelengkapanPersen: h.kelengkapanPersen,
    tingkatTerburuk: h.tingkatTerburuk,
    sebabPembeda: pembeda ?? h.penyebabUtama[0] ?? 'temuan kritis tanpa sebab terperinci',
  }));
}

/**
 * Hierarki F091: unit -> blok -> cluster. Agregasi berjalan KE ATAS secara
 * otomatis (aturan 1) -- tidak ada angka tingkat atas yang diisi manual.
 *
 * Tingkat developer dan bank memakai fungsi yang sama dengan masukan gabungan
 * beberapa cluster. Bentuknya sudah siap; datanya baru satu cluster.
 */
export interface HierarkiCluster {
  cluster: AgregatTingkat;
  blok: readonly AgregatTingkat[];
  prioritas: readonly BarisPrioritas[];
  /**
   * Indeks per unit, dipakai peta cluster di F092.
   *
   * Disertakan walau tingkat atas sudah membawa agregatnya, karena aturan 2
   * F092 menuntut unit diwarnai oleh temuan terburuknya MASING-MASING --
   * dan itu tidak bisa diturunkan dari agregat mana pun.
   */
  unit: readonly HasilIndeks[];
}

export function hierarkiCluster(
  clusterId: string,
  hasil: readonly HasilIndeks[],
  blokDariUnitId: (unitId: string) => string,
): HierarkiCluster {
  const perBlok = new Map<string, HasilIndeks[]>();
  for (const h of hasil) {
    const b = blokDariUnitId(h.unitId);
    perBlok.set(b, [...(perBlok.get(b) ?? []), h]);
  }

  return {
    cluster: agregat('cluster', clusterId, hasil),
    blok: [...perBlok]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, daftar]) => agregat('blok', id, daftar)),
    prioritas: daftarPrioritas(hasil),
    unit: hasil,
  };
}

export interface InfoCluster {
  clusterId: string;
  nama: string;
  kota: string;
  developerId: string;
  hasilUnit: readonly HasilIndeks[];
  blokDariUnitId?: (unitId: string) => string;
}

export interface RingkasanClusterPortofolio {
  clusterId: string;
  nama: string;
  kota: string;
  developerId: string;
  jumlahUnit: number;
  agregat: AgregatTingkat;
}

export interface PortofolioBank {
  bank: AgregatTingkat;
  totalCluster: number;
  totalUnit: number;
  totalEksposurKprRp: number;
  eksposurBermasalahRp: number;
  proporsiAgunanBermasalahPersen: number;
  cluster: RingkasanClusterPortofolio[];
}

export interface PortofolioDeveloper {
  developerId: string;
  agregat: AgregatTingkat;
  totalUnit: number;
  cluster: HierarkiCluster[];
}

/**
 * F091: Agregasi portofolio agunan tingkat Bank (BTN).
 * Menggabungkan seluruh cluster dari berbagai pengembang untuk pemantauan risiko agunan.
 */
export function agregasiPortofolioBank(
  daftarCluster: readonly InfoCluster[],
  nilaiKprPerUnitRp = 168_000_000,
): PortofolioBank {
  const seluruhUnit = daftarCluster.flatMap((c) => c.hasilUnit);
  const agregatBank = agregat('bank', 'BTN-PUSAT', seluruhUnit);

  const ringkasanCluster: RingkasanClusterPortofolio[] = daftarCluster.map((c) => ({
    clusterId: c.clusterId,
    nama: c.nama,
    kota: c.kota,
    developerId: c.developerId,
    jumlahUnit: c.hasilUnit.length,
    agregat: agregat('cluster', c.clusterId, c.hasilUnit),
  }));

  const totalUnit = seluruhUnit.length;
  const unitKritis = agregatBank.perTingkatTerburuk.kritis;
  const totalEksposurKprRp = totalUnit * nilaiKprPerUnitRp;
  const eksposurBermasalahRp = unitKritis * nilaiKprPerUnitRp;
  const proporsiAgunanBermasalahPersen = totalUnit === 0
    ? 0
    : Number(((unitKritis / totalUnit) * 100).toFixed(2));

  return {
    bank: agregatBank,
    totalCluster: daftarCluster.length,
    totalUnit,
    totalEksposurKprRp,
    eksposurBermasalahRp,
    proporsiAgunanBermasalahPersen,
    cluster: ringkasanCluster,
  };
}

/**
 * F091: Agregasi portofolio tingkat Pengembang (Developer).
 * Mengagregasi seluruh cluster yang dikembangkan oleh developer bersangkutan.
 */
export function agregasiPortofolioDeveloper(
  developerId: string,
  daftarCluster: readonly InfoCluster[],
): PortofolioDeveloper {
  const clusterMilik = daftarCluster.filter((c) => c.developerId === developerId);
  const seluruhUnit = clusterMilik.flatMap((c) => c.hasilUnit);
  const agregatDev = agregat('developer', developerId, seluruhUnit);

  const clusterHierarki: HierarkiCluster[] = clusterMilik.map((c) => {
    const blokFn = c.blokDariUnitId ?? ((id) => id.split('-')[2]?.[0] ?? 'A');
    return hierarkiCluster(c.clusterId, c.hasilUnit, blokFn);
  });

  return {
    developerId,
    agregat: agregatDev,
    totalUnit: seluruhUnit.length,
    cluster: clusterHierarki,
  };
}

/**
 * F091 Aturan 4: Pembatasan akses multi-tenant berdasarkan peran.
 * Developer hanya boleh melihat cluster miliknya sendiri.
 */
export function filterClusterAksesPeran(
  daftarCluster: readonly InfoCluster[],
  peran: Peran,
  developerId?: string,
): InfoCluster[] {
  if (peran === 'bank' || peran === 'admin') {
    return [...daftarCluster];
  }
  if (peran === 'developer') {
    if (!developerId) return [];
    return daftarCluster.filter((c) => c.developerId === developerId);
  }
  return daftarCluster.slice(0, 1);
}
