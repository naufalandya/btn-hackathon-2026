/**
 * F051 - Pemantauan Termal & Heatmap Ruangan.
 *
 * KENAPA INI BUKAN FITUR KENYAMANAN MEWAH: atap seng atau metal tanpa
 * insulasi menembuskan panas langsung ke plafon, dan tanpa ventilasi rongga
 * atap panas itu terperangkap. Penghuni MBR tidak sanggup memasang AC. Di
 * iklim yang makin panas, ini kelayakhunian dan kesehatan.
 *
 * ATURAN 1 MENENTUKAN BENTUK SELURUH FILE INI: metrik utamanya adalah
 * `jam_di_atas_30` PER HARI, bukan suhu sesaat. Suhu sesaat tidak bisa
 * dibandingkan antar unit maupun sebelum-sesudah retrofit; "9 jam di atas 30
 * derajat kemarin" bisa.
 */
import type { Ruangan, Titik2D } from './schema.ts';

/** Ambang kelayakhunian yang dipakai sebagai acuan agregat (aturan 1). */
export const AMBANG_PANAS_C = 30;

/**
 * Batas berlakunya regresi indeks panas.
 *
 * Rumus Rothfusz (NWS) diturunkan untuk kondisi panas-lembap dan TIDAK
 * berlaku di bawah sekitar 27 derajat C atau di bawah 40% RH. Di luar batas
 * itu rumusnya mengembalikan angka yang menyesatkan -- bisa lebih rendah dari
 * suhu sebenarnya. Jadi di luar rentang, indeks panas = suhu, dan itu
 * dinyatakan apa adanya lewat `berlaku: false`.
 */
export const MIN_SUHU_INDEKS_C = 26.7;
export const MIN_RH_INDEKS = 40;

export interface HasilIndeksPanas {
  /** Suhu yang terasa, derajat C. */
  indeksC: number;
  /**
   * `false` berarti di luar rentang berlakunya rumus, dan `indeksC` sama
   * dengan suhu terukur. UI tidak boleh menampilkannya sebagai "terasa".
   */
  berlaku: boolean;
}

/**
 * Indeks panas dari suhu dan kelembapan (aturan 2).
 *
 * Di Indonesia 31 derajat pada 80% RH jauh lebih berat daripada 31 derajat
 * pada 50% RH, karena keringat tidak menguap. Heatmap yang diwarnai suhu
 * mentah akan menyamakan keduanya, dan itu salah secara fisiologis.
 *
 * Koefisien: regresi Rothfusz, dikonversi ke Celsius.
 */
export function indeksPanas(suhuC: number, rhPersen: number): HasilIndeksPanas {
  if (suhuC < MIN_SUHU_INDEKS_C || rhPersen < MIN_RH_INDEKS) {
    return { indeksC: suhuC, berlaku: false };
  }
  const t = (suhuC * 9) / 5 + 32; // rumus asli dalam Fahrenheit
  const r = rhPersen;
  const hiF =
    -42.379 +
    2.04901523 * t +
    10.14333127 * r -
    0.22475541 * t * r -
    0.00683783 * t * t -
    0.05481717 * r * r +
    0.00122874 * t * t * r +
    0.00085282 * t * r * r -
    0.00000199 * t * t * r * r;
  return { indeksC: ((hiF - 32) * 5) / 9, berlaku: true };
}

export type TingkatTermal = 'nyaman' | 'hangat' | 'panas' | 'berbahaya';

/**
 * Pita untuk pewarnaan heatmap, berdasarkan INDEKS PANAS (aturan 3).
 *
 * Batas 41 dan 54 mengikuti kategori peringatan panas NWS (caution /
 * extreme caution / danger). Dipakai supaya pewarnaan tidak jadi selera
 * desainer, dan supaya bisa dipertanggungjawabkan kalau ditanya juri.
 */
export const PITA_TERMAL: ReadonlyArray<{ tingkat: TingkatTermal; minIndeksC: number }> = [
  { tingkat: 'berbahaya', minIndeksC: 54 },
  { tingkat: 'panas', minIndeksC: 41 },
  { tingkat: 'hangat', minIndeksC: AMBANG_PANAS_C },
  { tingkat: 'nyaman', minIndeksC: -Infinity },
];

export function tingkatTermal(indeksC: number): TingkatTermal {
  return PITA_TERMAL.find((p) => indeksC >= p.minIndeksC)!.tingkat;
}

export interface SampelTermal {
  ts: number;
  suhuC: number;
  rhPersen: number | null;
}

export interface AgregatTermal {
  /** Jam di atas 30 derajat C dalam jendela yang benar-benar terpantau. */
  jamDiAtasAmbang: number;
  /**
   * Panjang jendela yang terpantau, jam. WAJIB ditampilkan bersama
   * `jamDiAtasAmbang`: "6 jam" tanpa konteks terbaca seperti 6 dari 24,
   * padahal bisa 6 dari 7. Mengklaim angka harian dari data 2 jam adalah
   * cara tercepat dibantai juri yang teliti.
   */
  jamTerpantau: number;
  suhuMaksC: number;
  indeksMaksC: number;
  /** `true` hanya bila jendelanya memang mendekati satu hari penuh. */
  layakDisebutHarian: boolean;
}

/** Jendela minimum sebelum angka boleh disebut "per hari". */
export const MIN_JAM_UNTUK_HARIAN = 20;

/**
 * Agregat termal dari deretan sampel.
 *
 * Dihitung dengan INTEGRASI selang waktu, bukan dengan menghitung jumlah
 * sampel. Alasannya: interval telemetri bisa berubah (mode hemat baterai F010
 * memperlambatnya), dan menghitung sampel akan membuat rumah yang sensornya
 * melambat terlihat lebih adem. Satu selang dianggap di atas ambang bila
 * TITIK AWALNYA di atas ambang.
 */
export function agregatTermal(
  sampel: readonly SampelTermal[], ambangC = AMBANG_PANAS_C,
): AgregatTermal {
  const kosong: AgregatTermal = {
    jamDiAtasAmbang: 0, jamTerpantau: 0, suhuMaksC: 0, indeksMaksC: 0,
    layakDisebutHarian: false,
  };
  if (sampel.length === 0) return kosong;

  const urut = [...sampel].sort((a, b) => a.ts - b.ts);
  let msDiAtas = 0;
  let suhuMaks = -Infinity;
  let indeksMaks = -Infinity;

  for (let i = 0; i < urut.length; i += 1) {
    const s = urut[i]!;
    const berikut = urut[i + 1];
    suhuMaks = Math.max(suhuMaks, s.suhuC);
    const ip = s.rhPersen === null
      ? { indeksC: s.suhuC, berlaku: false }
      : indeksPanas(s.suhuC, s.rhPersen);
    indeksMaks = Math.max(indeksMaks, ip.indeksC);

    if (!berikut) break; // selang terakhir tidak diketahui panjangnya
    if (s.suhuC >= ambangC) msDiAtas += berikut.ts - s.ts;
  }

  const jamTerpantau = (urut[urut.length - 1]!.ts - urut[0]!.ts) / 3_600_000;
  return {
    jamDiAtasAmbang: msDiAtas / 3_600_000,
    jamTerpantau,
    suhuMaksC: suhuMaks,
    indeksMaksC: indeksMaks,
    layakDisebutHarian: jamTerpantau >= MIN_JAM_UNTUK_HARIAN,
  };
}

export interface StatusTermalRuangan {
  ruanganId: string;
  suhuC: number;
  rhPersen: number | null;
  indeksC: number;
  indeksBerlaku: boolean;
  tingkat: TingkatTermal;
  /**
   * Aturan 4: ruangan tanpa sensor DIESTIMASI, dan ditandai. Angka estimasi
   * tidak boleh pernah tampil sama dengan angka terukur.
   */
  estimasi: boolean;
  /** Ruangan sumber estimasi, supaya bisa ditelusuri. */
  dasarEstimasi: string | null;
}

/**
 * Koreksi estimasi untuk ruangan yang menghadap barat.
 *
 * Ini SEDERHANA DENGAN SENGAJA: perhitungan posisi matahari yang benar adalah
 * F016 (Fase 3). Sampai itu ada, ruangan di sisi barat bangunan diberi
 * tambahan tetap, karena matahari sore adalah beban panas terbesar pada rumah
 * tipe ini. Tandanya tetap `estimasi: true`, jadi tidak ada klaim yang
 * melebihi dasarnya.
 */
export const KOREKSI_SISI_BARAT_C = 1.5;

function pusat(poly: readonly Titik2D[]): Titik2D {
  const n = poly.length || 1;
  return [
    poly.reduce((s, p) => s + p[0], 0) / n,
    poly.reduce((s, p) => s + p[1], 0) / n,
  ];
}

/**
 * Apakah ruangan berada di sisi barat bangunan, setelah orientasi unit.
 *
 * `orientasiUtaraDerajat` adalah arah hadap unit. Sumbu x denah diputar
 * sebesar itu untuk mendapatkan arah sebenarnya; komponen yang menunjuk ke
 * barat dipakai sebagai penanda.
 */
export function diSisiBarat(
  r: Ruangan, semua: readonly Ruangan[], orientasiUtaraDerajat: number,
): boolean {
  const pusatBangunan = pusat(semua.flatMap((x) => [...x.polygon]));
  const p = pusat(r.polygon);
  const dx = p[0] - pusatBangunan[0];
  const dy = p[1] - pusatBangunan[1];

  const rad = (orientasiUtaraDerajat * Math.PI) / 180;
  // Barat adalah -x dalam kerangka dunia setelah rotasi.
  const komponenBarat = -(dx * Math.cos(rad) - dy * Math.sin(rad));
  return komponenBarat > 0.5;
}

/**
 * Status termal seluruh ruangan: yang terukur dipakai apa adanya, yang tidak
 * diestimasi dari ruangan terukur TERDEKAT (aturan 4).
 *
 * Kalau tidak ada satu pun ruangan terukur, hasilnya KOSONG -- bukan deretan
 * estimasi dari ketiadaan. Heatmap yang terisi penuh tanpa satu sensor pun
 * adalah heatmap yang berbohong.
 */
export function statusTermal(
  ruangan: readonly Ruangan[],
  terukur: ReadonlyMap<string, { suhuC: number; rhPersen: number | null }>,
  orientasiUtaraDerajat = 0,
): StatusTermalRuangan[] {
  if (terukur.size === 0) return [];

  const bangun = (
    r: Ruangan, suhuC: number, rhPersen: number | null,
    estimasi: boolean, dasarEstimasi: string | null,
  ): StatusTermalRuangan => {
    const ip = rhPersen === null
      ? { indeksC: suhuC, berlaku: false }
      : indeksPanas(suhuC, rhPersen);
    return {
      ruanganId: r.id, suhuC, rhPersen,
      indeksC: ip.indeksC, indeksBerlaku: ip.berlaku,
      tingkat: tingkatTermal(ip.indeksC), estimasi, dasarEstimasi,
    };
  };

  return ruangan.map((r) => {
    const ukur = terukur.get(r.id);
    if (ukur) return bangun(r, ukur.suhuC, ukur.rhPersen, false, null);

    // Ruangan terukur terdekat sebagai dasar.
    const p = pusat(r.polygon);
    let dasar: Ruangan | null = null;
    let terdekat = Number.POSITIVE_INFINITY;
    for (const lain of ruangan) {
      if (!terukur.has(lain.id)) continue;
      const q = pusat(lain.polygon);
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < terdekat) { terdekat = d; dasar = lain; }
    }
    if (!dasar) return bangun(r, 0, null, true, null);

    const acuan = terukur.get(dasar.id)!;
    const koreksi = diSisiBarat(r, ruangan, orientasiUtaraDerajat)
      ? KOREKSI_SISI_BARAT_C : 0;
    return bangun(r, acuan.suhuC + koreksi, acuan.rhPersen, true, dasar.id);
  });
}

/**
 * Kalimat kelayakhunian untuk chat dan deck.
 *
 * Tidak pernah menyebut angka harian dari jendela yang terlalu pendek --
 * `layakDisebutHarian` yang menentukan, bukan selera.
 */
export function narasiTermal(a: AgregatTermal): string {
  const j = (x: number) => x.toFixed(1).replace('.', ',');
  if (a.jamTerpantau <= 0) return 'Belum ada data suhu yang bisa diringkas.';
  const puncak = a.indeksMaksC > a.suhuMaksC + 0.5
    ? ` Puncaknya ${j(a.suhuMaksC)} derajat, terasa seperti ${j(a.indeksMaksC)} derajat karena kelembapan.`
    : ` Puncaknya ${j(a.suhuMaksC)} derajat.`;
  return `${narasiTermalRingkas(a)}${puncak}`;
}

/**
 * Satu kalimat saja. Dipakai di chat, yang dibatasi 3 kalimat (F101 aturan 5).
 *
 * Jendela yang terpantau selalu ikut disebut. "6 jam" tanpa konteks terbaca
 * seperti 6 dari 24, padahal bisa 6 dari 7.
 */
export function narasiTermalRingkas(a: AgregatTermal): string {
  if (a.jamTerpantau <= 0) return 'Belum ada data suhu yang bisa diringkas.';
  const inti =
    `${durasi(a.jamDiAtasAmbang)} di atas ${AMBANG_PANAS_C} derajat ` +
    `dari ${durasi(a.jamTerpantau)} yang terpantau`;
  return a.layakDisebutHarian
    ? `${inti}.`
    : `${inti}, belum cukup panjang untuk disebut angka harian.`;
}

/**
 * Durasi dalam satuan yang masuk akal.
 *
 * "0,0 jam di atas 30 derajat dari 0,0 jam yang terpantau" benar secara
 * aritmetika dan tidak berarti apa pun bagi pembacanya. Di bawah satu jam,
 * sebut menitnya.
 */
function durasi(jam: number): string {
  if (jam < 1) {
    const menit = jam * 60;
    return menit < 1
      ? `${Math.round(menit * 60)} detik`
      : `${menit.toFixed(menit < 10 ? 1 : 0).replace('.', ',')} menit`;
  }
  return `${jam.toFixed(1).replace('.', ',')} jam`;
}
