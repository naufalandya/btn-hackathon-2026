/**
 * F026 - Topologi Sirkuit dan Lokalisasi Titik Gangguan.
 *
 * Inti nilai produk ada di file ini. Perangkat IoT konsumen bisa bilang
 * "ada anomali di rumah ini". Yang tidak bisa mereka lakukan adalah bilang
 * "gangguannya di segmen antara 2,65 m dan 5,45 m dari panel, di jalur lantai
 * ruang tamu" -- karena itu butuh peta as-built, bukan sensor yang lebih mahal.
 *
 * KEJUJURAN YANG MENENTUKAN DESAIN: rumah subsidi punya SATU titik ukur listrik,
 * yaitu panel. Dengan satu titik ukur, sensor hanya bisa menunjuk SIRKUIT.
 * Yang mempersempit dari sirkuit ke segmen adalah topologi as-built digabung
 * laporan titik beban mana yang terganggu. Jadi lokalisasi di sini TIDAK
 * mengklaim presisi sensor yang tidak kita miliki (F026 aturan 2), dan setiap
 * bukti membawa asalnya supaya UI bisa jujur soal itu.
 */
import type { Sirkuit, SegmenKabel, Titik3D } from './schema.ts';

/**
 * Toleransi pencocokan titik, meter.
 *
 * Koordinat as-built ditulis dengan ketelitian 0,1 m (sentimeter terdekat
 * dalam praktiknya tidak diketahui tukang). Toleransi 0,02 m cukup untuk
 * menyatakan dua titik sama tanpa menyatukan dua tap yang memang berbeda --
 * di `c-outlet` ada dua tap terpisah 0,2 m, dan keduanya harus tetap terpisah.
 */
export const TOLERANSI_TITIK_M = 0.02;

/** Jarak maksimum titik beban ke kabel yang memasoknya. */
const JARAK_MAKS_BEBAN_KE_KABEL_M = 1.2;

export function jarak3D(a: Titik3D, b: Titik3D): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Id segmen diturunkan dari indeks, bukan disimpan di skema. */
export function idSegmen(sirkuitId: string, indeks: number): string {
  return `${sirkuitId}#${indeks}`;
}

/** Proyeksi titik ke segmen garis `dari`-`ke`. `t` dijepit ke [0,1]. */
export function proyeksi(p: Titik3D, dari: Titik3D, ke: Titik3D): { t: number; jarak: number } {
  const dx = ke[0] - dari[0], dy = ke[1] - dari[1], dz = ke[2] - dari[2];
  const panjang = Math.hypot(dx, dy, dz);
  if (panjang < 1e-9) return { t: 0, jarak: jarak3D(p, dari) };
  const raw =
    ((p[0] - dari[0]) * dx + (p[1] - dari[1]) * dy + (p[2] - dari[2]) * dz) /
    (panjang * panjang);
  const t = Math.min(1, Math.max(0, raw));
  const dekat: Titik3D = [dari[0] + dx * t, dari[1] + dy * t, dari[2] + dz * t];
  return { t, jarak: jarak3D(p, dekat) };
}

export interface SegmenTopologi {
  id: string;
  indeks: number;
  sirkuitId: string;
  dari: Titik3D;
  ke: Titik3D;
  jalur: SegmenKabel['jalur'];
  ruangan: string;
  panjangM: number;
  /** Id segmen induk. `null` berarti tersambung langsung ke panel. */
  indukId: string | null;
  /** Panjang kabel dari panel sampai titik awal segmen ini. */
  jarakPanelMulaiM: number;
  /** Panjang kabel dari panel sampai titik akhir segmen ini. */
  jarakPanelAkhirM: number;
  /** Titik beban yang dipasok langsung dari segmen ini. */
  titikBebanId: readonly string[];
}

export interface TopologiSirkuit {
  sirkuitId: string;
  panel: Titik3D;
  segmen: readonly SegmenTopologi[];
  /**
   * Segmen yang tidak bisa dirunut ke panel. Bukan dibuang diam-diam:
   * data as-built yang tidak nyambung adalah temuan tentang datanya sendiri.
   */
  segmenTerputus: readonly string[];
  /** Titik beban yang tidak ada kabel di dekatnya. Juga temuan soal data. */
  bebanTanpaKabel: readonly string[];
}

/**
 * Merunut topologi sirkuit dari panel.
 *
 * Skema tidak menyimpan hubungan induk-anak -- hanya kumpulan segmen dengan
 * koordinat. Hubungan dirunut dari geometri: segmen B adalah anak A bila titik
 * awal B berada pada A. Tap di TENGAH segmen ikut tertangani, dan itu bukan
 * kasus langka: di `c-outlet` dua kamar di-tap dari tengah jalur lantai ruang
 * tamu, persis seperti instalasi nyata.
 */
export function bangunTopologi(sirkuit: Sirkuit, panel: Titik3D): TopologiSirkuit {
  const hasil = new Map<string, SegmenTopologi>();
  const belum = sirkuit.segmen.map((s, i) => ({ s, i }));

  const buat = (
    s: SegmenKabel, i: number, indukId: string | null, jarakMulai: number,
  ): SegmenTopologi => ({
    id: idSegmen(sirkuit.id, i),
    indeks: i,
    sirkuitId: sirkuit.id,
    dari: s.dari,
    ke: s.ke,
    jalur: s.jalur,
    ruangan: s.ruangan,
    panjangM: jarak3D(s.dari, s.ke),
    indukId,
    jarakPanelMulaiM: jarakMulai,
    jarakPanelAkhirM: jarakMulai + jarak3D(s.dari, s.ke),
    titikBebanId: [],
  });

  // Akar: segmen yang titik awalnya di panel.
  for (let k = belum.length - 1; k >= 0; k -= 1) {
    const { s, i } = belum[k]!;
    if (jarak3D(s.dari, panel) > TOLERANSI_TITIK_M) continue;
    hasil.set(idSegmen(sirkuit.id, i), buat(s, i, null, 0));
    belum.splice(k, 1);
  }

  // Perluasan berlapis. Satu segmen bisa menempel setelah induknya diketahui,
  // jadi ulangi sampai tidak ada yang bertambah.
  let bertambah = true;
  while (bertambah && belum.length > 0) {
    bertambah = false;
    for (let k = belum.length - 1; k >= 0; k -= 1) {
      const { s, i } = belum[k]!;
      let induk: SegmenTopologi | null = null;
      let jarakMulai = 0;

      for (const kandidat of hasil.values()) {
        const p = proyeksi(s.dari, kandidat.dari, kandidat.ke);
        if (p.jarak > TOLERANSI_TITIK_M) continue;
        const sampaiTap = kandidat.jarakPanelMulaiM + p.t * kandidat.panjangM;
        // Induk terpilih adalah yang membuat jalur dari panel PALING PENDEK.
        // Dua sirkuit bisa berbagi koordinat awal; yang terdekat ke panel benar.
        if (induk === null || sampaiTap < jarakMulai) { induk = kandidat; jarakMulai = sampaiTap; }
      }

      if (!induk) continue;
      hasil.set(idSegmen(sirkuit.id, i), buat(s, i, induk.id, jarakMulai));
      belum.splice(k, 1);
      bertambah = true;
    }
  }

  // Titik beban ditempelkan ke segmen terdekat. Pada persimpangan, beban
  // dipasok oleh segmen yang LEBIH DEKAT panel, bukan oleh cabang sesudahnya:
  // lampu di titik percabangan menyala karena kabel yang sampai ke situ.
  const beban = new Map<string, string[]>();
  const bebanTanpaKabel: string[] = [];
  for (const tb of sirkuit.titikBeban) {
    let terpilih: SegmenTopologi | null = null;
    let terdekat = Number.POSITIVE_INFINITY;
    for (const seg of hasil.values()) {
      const { jarak } = proyeksi(tb.posisi, seg.dari, seg.ke);
      const lebihDekat = jarak < terdekat - TOLERANSI_TITIK_M;
      const seriDanLebihHulu =
        Math.abs(jarak - terdekat) <= TOLERANSI_TITIK_M &&
        terpilih !== null && seg.jarakPanelAkhirM < terpilih.jarakPanelAkhirM;
      if (lebihDekat || seriDanLebihHulu) { terdekat = jarak; terpilih = seg; }
    }
    if (!terpilih || terdekat > JARAK_MAKS_BEBAN_KE_KABEL_M) {
      bebanTanpaKabel.push(tb.id);
      continue;
    }
    beban.set(terpilih.id, [...(beban.get(terpilih.id) ?? []), tb.id]);
  }

  return {
    sirkuitId: sirkuit.id,
    panel,
    segmen: [...hasil.values()]
      .map((s) => ({ ...s, titikBebanId: beban.get(s.id) ?? [] }))
      .sort((a, b) => a.indeks - b.indeks),
    segmenTerputus: belum.map(({ i }) => idSegmen(sirkuit.id, i)),
    bebanTanpaKabel,
  };
}

/** Segmen itu sendiri dan seluruh keturunannya. */
export function segmenHilir(topo: TopologiSirkuit, segmenId: string): string[] {
  const anak = new Map<string, string[]>();
  for (const s of topo.segmen) {
    if (!s.indukId) continue;
    anak.set(s.indukId, [...(anak.get(s.indukId) ?? []), s.id]);
  }
  const keluar: string[] = [];
  const tumpukan = [segmenId];
  while (tumpukan.length > 0) {
    const id = tumpukan.pop()!;
    keluar.push(id);
    tumpukan.push(...(anak.get(id) ?? []));
  }
  return keluar;
}

/** Titik beban yang dipasok lewat segmen ini, termasuk lewat cabang di bawahnya. */
export function bebanHilir(topo: TopologiSirkuit, segmenId: string): string[] {
  const hilir = new Set(segmenHilir(topo, segmenId));
  return topo.segmen.filter((s) => hilir.has(s.id)).flatMap((s) => [...s.titikBebanId]);
}

export type StatusTitikBeban = 'terganggu' | 'normal' | 'tidak_terpantau';

/**
 * Asal bukti. Wajib ikut sampai ke UI.
 *
 * Rumah subsidi tidak punya sensor per titik beban, jadi sebagian besar bukti
 * datang dari `laporan_penghuni` -- "lampu kamar kedip, kulkas mati". Itu bukti
 * yang sah dan murah, tapi UI tidak boleh menampilkannya seolah hasil ukur.
 */
export type AsalBukti = 'sensor' | 'laporan_penghuni' | 'simulasi';

export interface BuktiBeban {
  titikBebanId: string;
  status: StatusTitikBeban;
  asal: AsalBukti;
}

export interface RentangTersangka {
  sirkuitId: string;
  /** Segmen yang konsisten dengan seluruh bukti. Bisa lebih dari satu. */
  segmenId: readonly string[];
  /** Jarak kabel dari panel, meter. Rentang, bukan satu titik (aturan 2). */
  jarakPanelMinM: number;
  jarakPanelMaksM: number;
  ruangan: readonly string[];
  jalur: readonly SegmenKabel['jalur'][];
  /** Bukti yang benar-benar menyempitkan, bukan seluruh bukti yang masuk. */
  buktiTerpakai: number;
  bebanTidakTerpantau: readonly string[];
  asalBukti: readonly AsalBukti[];
  /**
   * `konsisten: false` berarti tidak ada satu segmen pun yang bisa menjelaskan
   * bukti. Kita katakan itu, bukan menyodorkan tebakan terbaik.
   */
  konsisten: boolean;
  catatan: string;
}

/**
 * F026 aturan 1: lokalisasi berbasis topologi dan beban, bukan tebakan.
 *
 * Satu segmen bisa menjelaskan bukti bila:
 *   a. SELURUH titik beban terganggu berada di hilirnya -- gangguan seri
 *      memengaruhi semua yang dipasok lewatnya; dan
 *   b. TIDAK ADA titik beban normal di hilirnya -- yang masih normal
 *      membuktikan daya lewat segmen itu dengan baik.
 *
 * Titik beban `tidak_terpantau` tidak menyempitkan apa pun. Itu sengaja:
 * rumah tanpa sensor di tiap titik akan menghasilkan rentang yang lebar, dan
 * rentang lebar yang jujur lebih berguna daripada satu titik yang dikarang.
 */
export function rentangTersangka(
  topo: TopologiSirkuit, bukti: readonly BuktiBeban[],
): RentangTersangka {
  const terganggu = bukti.filter((b) => b.status === 'terganggu').map((b) => b.titikBebanId);
  const normal = bukti.filter((b) => b.status === 'normal').map((b) => b.titikBebanId);
  const takTerpantau = bukti
    .filter((b) => b.status === 'tidak_terpantau').map((b) => b.titikBebanId);
  const asal = [...new Set(bukti.filter((b) => b.status !== 'tidak_terpantau').map((b) => b.asal))];

  const kosong = (catatan: string): RentangTersangka => ({
    sirkuitId: topo.sirkuitId, segmenId: [], jarakPanelMinM: 0, jarakPanelMaksM: 0,
    ruangan: [], jalur: [], buktiTerpakai: terganggu.length + normal.length,
    bebanTidakTerpantau: takTerpantau, asalBukti: asal, konsisten: false, catatan,
  });

  if (terganggu.length === 0) {
    return kosong(
      'Tidak ada titik beban yang dilaporkan terganggu. Sirkuit bisa ditunjuk, ' +
      'segmen tidak. Butuh minimal satu titik beban terganggu untuk menyempitkan.',
    );
  }

  const kandidat = topo.segmen.filter((s) => {
    const hilir = new Set(bebanHilir(topo, s.id));
    return terganggu.every((id) => hilir.has(id)) && !normal.some((id) => hilir.has(id));
  });

  if (kandidat.length === 0) {
    return kosong(
      'Bukti tidak konsisten dengan topologi as-built: tidak ada satu segmen pun ' +
      'yang bisa menjelaskan semuanya. Kemungkinan dua gangguan terpisah, atau ' +
      'peta as-built sirkuit ini salah. Perlu diverifikasi di lapangan.',
    );
  }

  const min = Math.min(...kandidat.map((s) => s.jarakPanelMulaiM));
  const maks = Math.max(...kandidat.map((s) => s.jarakPanelAkhirM));

  return {
    sirkuitId: topo.sirkuitId,
    segmenId: kandidat.map((s) => s.id),
    jarakPanelMinM: min,
    jarakPanelMaksM: maks,
    ruangan: [...new Set(kandidat.map((s) => s.ruangan))],
    jalur: [...new Set(kandidat.map((s) => s.jalur))],
    buktiTerpakai: terganggu.length + normal.length,
    bebanTidakTerpantau: takTerpantau,
    asalBukti: asal,
    konsisten: true,
    catatan:
      kandidat.length === 1
        ? 'Satu segmen menjelaskan seluruh bukti.'
        : `${kandidat.length} segmen sama-sama konsisten dengan bukti. ` +
          'Rentang tidak bisa dipersempit lagi tanpa bukti titik beban tambahan.',
  };
}

/**
 * F026 aturan 3: narasi WAJIB menyertakan jarak dari panel dalam meter dan
 * jalur kabel, karena itu yang dibutuhkan tukang untuk memutuskan harus
 * membobok di mana. "Ada masalah di sirkuit dapur" tidak menolong siapa pun.
 */
export function narasiLokalisasi(
  r: RentangTersangka,
  namaRuangan: ReadonlyMap<string, string> = new Map(),
  namaSirkuit = r.sirkuitId,
): string {
  if (!r.konsisten) return r.catatan;

  const m = (x: number) => x.toFixed(2).replace('.', ',');
  const lebar = r.jarakPanelMaksM - r.jarakPanelMinM;
  const jarak =
    lebar < 0.05
      ? `${m(r.jarakPanelMinM)} m dari panel`
      : `antara ${m(r.jarakPanelMinM)} m dan ${m(r.jarakPanelMaksM)} m dari panel ` +
        `(rentang ${m(lebar)} m)`;

  // Asal bukti disebut apa adanya. Yang paling mudah terlanjur adalah menyebut
  // laporan penghuni -- atau data skenario -- sebagai kalau itu hasil ukur.
  const sumber = r.asalBukti.includes('simulasi')
    ? 'data skenario simulasi, bukan hasil ukur'
    : r.asalBukti.includes('sensor')
      ? 'bukti sensor'
      : 'laporan penghuni, bukan hasil ukur';

  const takTerpantau = r.bebanTidakTerpantau.length > 0
    ? ` ${r.bebanTidakTerpantau.length} titik beban tidak terpantau, jadi rentang ini ` +
      'bisa dipersempit kalau titik-titik itu diperiksa.'
    : '';

  const ruangan = r.ruangan.map((id) => namaRuangan.get(id) ?? id).join(' dan ');

  return (
    `Sirkuit ${namaSirkuit}: gangguan diperkirakan ${jarak}, ` +
    `di jalur ${r.jalur.join(' dan ')} ${ruangan}. ` +
    `Dasar: topologi as-built + ${r.buktiTerpakai} bukti titik beban (${sumber}).` +
    takTerpantau
  );
}
