/**
 * F024 / F071 / F072 / F061 — Simulator Perilaku Hunian.
 *
 * Dasbor "kondisi rumah" butuh pertanyaan yang tidak bisa dijawab oleh
 * pembacaan sesaat: *kapan terakhir air dipakai*, *alat mana yang paling
 * sering menyala*, *jam berapa listrik memuncak*, *apakah ada aliran air
 * yang tidak masuk akal*. Semua itu butuh RIWAYAT PEMAKAIAN, bukan sampel
 * terakhir.
 *
 * Berkas ini membangkitkan riwayat itu sebagai SESI PAKAI — "rice cooker
 * menyala 05:48–06:21" — lalu meringkasnya. Dua alasan ia hidup di `shared`
 * dan bukan di server:
 *
 *   1. Murni dan deterministik. Seed yang sama selalu menghasilkan hari yang
 *      sama, sehingga perilakunya bisa diuji dan demo bisa diulang.
 *   2. Tidak menyentuh bus. Penerbitan ke telemetri adalah urusan
 *      `server/src/hunian.ts`; di sini tidak ada efek samping.
 *
 * BATAS KLAIM: seluruh angka di sini adalah PROFIL SIMULASI rumah tangga
 * subsidi, bukan hasil pengukuran lapangan. Ia tidak boleh dikutip sebagai
 * temuan riset. Konsumennya selalu menandai hasilnya sebagai `simulasi`,
 * sama seperti `waktu.ts` menandai riwayat sintetisnya.
 */

export type KategoriPemakaian = 'listrik' | 'air' | 'gas';

/** Kapan sebuah alat biasanya dipakai dalam sehari. */
export interface JadwalPakai {
  /** Jam mulai (desimal, waktu lokal rumah). */
  jam: number;
  /** Lama pemakaian dalam menit. */
  menit: number;
  /** Peluang alat ini benar-benar dipakai pada hari itu (0..1). */
  peluang: number;
  /** `true` = hanya hari kerja, `false` = hanya akhir pekan, tak diisi = keduanya. */
  hariKerja?: boolean;
}

export interface PerangkatRumah {
  id: string;
  nama: string;
  kategori: KategoriPemakaian;
  ruanganId: string;
  /** Sirkuit as-built tempat alat ini tersambung. `null` untuk air dan gas. */
  sirkuitId: string | null;
  dayaWatt: number;
  /** Debit saat mengalir, liter per menit. 0 untuk alat non-air. */
  airLpm: number;
  /** Alat yang tidak pernah dimatikan (kulkas). Jadwalnya diabaikan. */
  siaga: boolean;
  /** Slot smart plug yang bisa memutusnya. `null` = hanya lewat MCB sirkuit. */
  slotKontrolId: string | null;
  /** Di luar paket FLPP standar — dipasang penghuni sendiri atau varian atas. */
  diLuarFlpp?: boolean;
}

interface ProfilPerangkat extends PerangkatRumah {
  jadwal: readonly JadwalPakai[];
}

/**
 * Isi rumah untuk unit demo "paket lengkap".
 *
 * Ini SENGAJA lebih kaya daripada rumah subsidi rata-rata: unit demo dipasangi
 * hampir semua yang bisa dipasang supaya tiap jenis deteksi punya sumber data
 * nyata untuk ditunjukkan. Alat bertanda `diLuarFlpp` bukan bawaan serah
 * terima — itu yang dibeli penghuni sendiri, dan justru alat-alat itulah yang
 * paling sering membuat sirkuit lewat batas.
 */
const PROFIL: readonly ProfilPerangkat[] = [
  {
    id: 'kulkas', nama: 'Kulkas', kategori: 'listrik', ruanganId: 'r-dapur',
    sirkuitId: 'c-outlet', dayaWatt: 90, airLpm: 0, siaga: true, slotKontrolId: null,
    jadwal: [],
  },
  {
    id: 'rice-cooker', nama: 'Rice cooker', kategori: 'listrik', ruanganId: 'r-dapur',
    sirkuitId: 'c-dapur', dayaWatt: 350, airLpm: 0, siaga: false,
    slotKontrolId: 's-plug-ricecooker',
    jadwal: [{ jam: 5.6, menit: 35, peluang: 0.95 }, { jam: 16.8, menit: 30, peluang: 0.6 }],
  },
  {
    id: 'kompor-lpg', nama: 'Kompor LPG', kategori: 'gas', ruanganId: 'r-dapur',
    sirkuitId: null, dayaWatt: 0, airLpm: 0, siaga: false, slotKontrolId: null,
    jadwal: [
      { jam: 5.9, menit: 40, peluang: 0.9 },
      { jam: 11.8, menit: 25, peluang: 0.5 },
      { jam: 18.2, menit: 45, peluang: 0.85 },
    ],
  },
  {
    id: 'pompa-air', nama: 'Pompa air', kategori: 'listrik', ruanganId: 'luar',
    sirkuitId: 'c-pompa', dayaWatt: 370, airLpm: 0, siaga: false,
    slotKontrolId: 's-plug-pompa',
    jadwal: [
      { jam: 4.9, menit: 18, peluang: 0.95 },
      { jam: 17.4, menit: 15, peluang: 0.8 },
    ],
  },
  {
    id: 'shower-mandi', nama: 'Mandi', kategori: 'air', ruanganId: 'r-kamar-mandi',
    sirkuitId: null, dayaWatt: 0, airLpm: 7.5, siaga: false, slotKontrolId: null,
    jadwal: [
      { jam: 5.3, menit: 12, peluang: 0.95 },
      { jam: 6.1, menit: 10, peluang: 0.8 },
      { jam: 17.9, menit: 11, peluang: 0.85 },
    ],
  },
  {
    id: 'keran-dapur', nama: 'Keran dapur', kategori: 'air', ruanganId: 'r-dapur',
    sirkuitId: null, dayaWatt: 0, airLpm: 5.5, siaga: false, slotKontrolId: null,
    jadwal: [
      { jam: 6.7, menit: 7, peluang: 0.9 },
      { jam: 12.4, menit: 6, peluang: 0.6 },
      { jam: 19.3, menit: 9, peluang: 0.9 },
    ],
  },
  {
    id: 'mesin-cuci', nama: 'Mesin cuci', kategori: 'listrik', ruanganId: 'r-kamar-mandi',
    sirkuitId: 'c-outlet', dayaWatt: 330, airLpm: 4.2, siaga: false, slotKontrolId: null,
    jadwal: [{ jam: 7.2, menit: 55, peluang: 0.45 }, { jam: 8.0, menit: 60, peluang: 0.8, hariKerja: false }],
  },
  {
    id: 'keran-taman', nama: 'Keran taman', kategori: 'air', ruanganId: 'luar',
    sirkuitId: null, dayaWatt: 0, airLpm: 9, siaga: false, slotKontrolId: null,
    jadwal: [{ jam: 6.4, menit: 8, peluang: 0.5 }, { jam: 17.1, menit: 10, peluang: 0.45 }],
  },
  {
    id: 'tv', nama: 'TV LED', kategori: 'listrik', ruanganId: 'r-ruang-tamu',
    sirkuitId: 'c-outlet', dayaWatt: 60, airLpm: 0, siaga: false, slotKontrolId: 's-plug-tv',
    jadwal: [
      { jam: 6.3, menit: 50, peluang: 0.6 },
      { jam: 19.0, menit: 165, peluang: 0.9 },
      { jam: 13.0, menit: 120, peluang: 0.7, hariKerja: false },
    ],
  },
  {
    id: 'lampu-tamu', nama: 'Lampu ruang tamu', kategori: 'listrik', ruanganId: 'r-ruang-tamu',
    sirkuitId: 'c-penerangan', dayaWatt: 27, airLpm: 0, siaga: false, slotKontrolId: null,
    jadwal: [{ jam: 17.8, menit: 260, peluang: 0.98 }, { jam: 4.7, menit: 105, peluang: 0.9 }],
  },
  {
    id: 'lampu-teras', nama: 'Lampu teras', kategori: 'listrik', ruanganId: 'luar',
    sirkuitId: 'c-penerangan', dayaWatt: 18, airLpm: 0, siaga: false,
    slotKontrolId: 's-relay-teras',
    jadwal: [{ jam: 18.0, menit: 660, peluang: 1 }],
  },
  {
    id: 'kipas-kamar', nama: 'Kipas kamar', kategori: 'listrik', ruanganId: 'r-kamar-1',
    sirkuitId: 'c-outlet', dayaWatt: 45, airLpm: 0, siaga: false, slotKontrolId: null,
    jadwal: [{ jam: 21.0, menit: 450, peluang: 0.9 }, { jam: 13.5, menit: 150, peluang: 0.55 }],
  },
  {
    id: 'ac-kamar-1', nama: 'AC kamar 1', kategori: 'listrik', ruanganId: 'r-kamar-1',
    sirkuitId: 'c-outlet', dayaWatt: 660, airLpm: 0, siaga: false, slotKontrolId: 's-plug-ac',
    diLuarFlpp: true,
    jadwal: [{ jam: 21.6, menit: 400, peluang: 0.7 }],
  },
  {
    id: 'setrika', nama: 'Setrika', kategori: 'listrik', ruanganId: 'r-ruang-tamu',
    sirkuitId: 'c-outlet', dayaWatt: 300, airLpm: 0, siaga: false, slotKontrolId: null,
    jadwal: [{ jam: 19.8, menit: 32, peluang: 0.5 }],
  },
  {
    id: 'dispenser', nama: 'Dispenser air panas', kategori: 'listrik', ruanganId: 'r-dapur',
    sirkuitId: 'c-outlet', dayaWatt: 350, airLpm: 0, siaga: false, slotKontrolId: null,
    diLuarFlpp: true,
    jadwal: [{ jam: 5.7, menit: 14, peluang: 0.8 }, { jam: 20.2, menit: 12, peluang: 0.6 }],
  },
];

export const PERANGKAT_RUMAH: readonly PerangkatRumah[] = PROFIL.map(
  ({ jadwal: _jadwal, ...sisa }) => sisa,
);

export function perangkatRumah(id: string): PerangkatRumah | undefined {
  return PERANGKAT_RUMAH.find((p) => p.id === id);
}

/* ==========================================================================
   Pembangkit sesi pakai
   ======================================================================== */

export interface SesiPakai {
  id: string;
  perangkatId: string;
  mulaiTs: number;
  selesaiTs: number;
  /** Ditandai saat sesi ini hasil kelalaian yang disuntikkan, bukan rutinitas. */
  anomali?: boolean;
}

/** PRNG deterministik (mulberry32). Seed sama -> hari yang sama persis. */
function acak(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Angka seed stabil dari string unitId, supaya tiap unit punya kebiasaan sendiri. */
export function seedDariUnit(unitId: string): number {
  let h = 2166136261;
  for (let i = 0; i < unitId.length; i += 1) {
    h ^= unitId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface OpsiAktivitas {
  unitId: string;
  /** Jam ke belakang dari `sampaiTs`. Baseline F024 memakai 72. */
  jam: number;
  sampaiTs: number;
  /**
   * Menyisipkan satu kelalaian yang bisa dideteksi (keran taman menyala
   * semalaman). Disengaja dan ditandai `anomali: true` — bukan kebetulan
   * statistik, supaya demo deteksi kebocoran punya objek yang pasti ada.
   */
  sisipkanKelalaian?: boolean;
}

const SEHARI_MS = 86_400_000;

/**
 * Membangkitkan sesi pakai untuk rentang waktu ke belakang.
 *
 * Yang dimodelkan dan tidak boleh hilang saat diubah:
 *  - rumah kosong siang hari di hari kerja (jadwal `hariKerja`);
 *  - akhir pekan memindahkan beban ke siang;
 *  - jitter mulai ±18 menit supaya pola tidak terlihat seperti cron;
 *  - alat `siaga` tidak pernah punya sesi — ia dihitung sebagai beban dasar.
 */
export function bangkitkanAktivitas(o: OpsiAktivitas): SesiPakai[] {
  const rng = acak(seedDariUnit(o.unitId));
  const mulaiRentang = o.sampaiTs - o.jam * 3_600_000;
  const hariPertama = Math.floor(mulaiRentang / SEHARI_MS);
  const hariTerakhir = Math.floor(o.sampaiTs / SEHARI_MS);
  const out: SesiPakai[] = [];
  let n = 0;

  for (let hari = hariPertama; hari <= hariTerakhir; hari += 1) {
    const tengahMalam = hari * SEHARI_MS;
    const hariMinggu = new Date(tengahMalam).getUTCDay();
    const akhirPekan = hariMinggu === 0 || hariMinggu === 6;

    for (const p of PROFIL) {
      if (p.siaga) continue;
      for (const j of p.jadwal) {
        if (j.hariKerja === true && akhirPekan) continue;
        if (j.hariKerja === false && !akhirPekan) continue;
        if (rng() > j.peluang) continue;

        const jitterMenit = (rng() - 0.5) * 36;
        const mulaiTs = tengahMalam + (j.jam * 60 + jitterMenit) * 60_000;
        const durasi = j.menit * (0.85 + rng() * 0.3);
        const selesaiTs = mulaiTs + durasi * 60_000;
        if (selesaiTs < mulaiRentang || mulaiTs > o.sampaiTs) continue;

        n += 1;
        out.push({
          id: `sp-${p.id}-${n}`,
          perangkatId: p.id,
          mulaiTs: Math.max(mulaiTs, mulaiRentang),
          selesaiTs: Math.min(selesaiTs, o.sampaiTs),
        });
      }
    }
  }

  if (o.sisipkanKelalaian && out.length > 0) {
    // Keran taman menyala pukul 22:40 dan baru ketahuan subuh. Inilah bentuk
    // kebocoran yang paling sering terjadi dan paling mahal: bukan pipa pecah,
    // tapi keran yang lupa ditutup.
    const malam = (hariTerakhir - 1) * SEHARI_MS + 22.67 * 3_600_000;
    if (malam > mulaiRentang && malam < o.sampaiTs) {
      out.push({
        id: 'sp-kelalaian-keran-taman',
        perangkatId: 'keran-taman',
        mulaiTs: malam,
        selesaiTs: Math.min(malam + 6.5 * 3_600_000, o.sampaiTs),
        anomali: true,
      });
    }
  }

  return out.sort((a, b) => a.mulaiTs - b.mulaiTs);
}

/* ==========================================================================
   Ringkasan untuk dasbor
   ======================================================================== */

export interface RingkasPerangkat {
  perangkat: PerangkatRumah;
  sedangAktif: boolean;
  /** Kapan pemakaian terakhir berakhir. `null` = belum pernah dalam rentang. */
  terakhirTs: number | null;
  jumlahHariIni: number;
  menitHariIni: number;
  kwhHariIni: number;
  literHariIni: number;
  /** Rata-rata menit per hari sepanjang rentang yang dianalisis. */
  menitPerHari: number;
}

function iris(s: SesiPakai, dariTs: number, sampaiTs: number): number {
  const a = Math.max(s.mulaiTs, dariTs);
  const b = Math.min(s.selesaiTs, sampaiTs);
  return b > a ? (b - a) / 60_000 : 0;
}

/**
 * Meringkas tiap alat: kapan terakhir dipakai, berapa kali hari ini, dan
 * berapa yang terpakai.
 *
 * "Hari ini" dihitung sebagai 24 jam terakhir, bukan sejak tengah malam.
 * Alasannya praktis: dasbor dibuka jam berapa pun, dan "0 kali" pada pukul
 * 00:30 hanya akan membingungkan.
 */
export function ringkasPemakaian(
  sesi: readonly SesiPakai[],
  sekarangTs: number,
  jamRentang = 72,
): RingkasPerangkat[] {
  const mulai24 = sekarangTs - SEHARI_MS;
  const hari = Math.max(1, jamRentang / 24);

  return PERANGKAT_RUMAH.map((p) => {
    const punya = sesi.filter((s) => s.perangkatId === p.id);
    const aktif = punya.some((s) => s.mulaiTs <= sekarangTs && s.selesaiTs > sekarangTs);
    const selesaiSebelumnya = punya
      .filter((s) => s.selesaiTs <= sekarangTs)
      .reduce<number | null>((akk, s) => (akk === null || s.selesaiTs > akk ? s.selesaiTs : akk), null);

    const menitHariIni = punya.reduce((akk, s) => akk + iris(s, mulai24, sekarangTs), 0);
    const menitTotal = punya.reduce((akk, s) => akk + iris(s, -Infinity, sekarangTs), 0);
    const jumlahHariIni = punya.filter((s) => s.selesaiTs > mulai24 && s.mulaiTs <= sekarangTs).length;

    // Alat siaga tidak punya sesi: bebannya dihitung penuh 24 jam.
    const menitSiaga = p.siaga ? 1440 : 0;
    const menitDipakai = p.siaga ? menitSiaga : menitHariIni;

    return {
      perangkat: p,
      sedangAktif: p.siaga ? true : aktif,
      terakhirTs: p.siaga ? sekarangTs : selesaiSebelumnya,
      jumlahHariIni: p.siaga ? 1 : jumlahHariIni,
      menitHariIni: Math.round(menitDipakai),
      kwhHariIni: Number(((p.dayaWatt * menitDipakai) / 60 / 1000).toFixed(3)),
      literHariIni: Math.round(p.airLpm * menitDipakai),
      menitPerHari: Math.round((p.siaga ? menitSiaga : menitTotal / hari)),
    };
  });
}

export interface TitikJam {
  /** Jam dinding 0..23 dari bucket ini. */
  jam: number;
  /** Awal bucket. */
  ts: number;
  /** Rata-rata daya pada jam itu, watt. */
  watt: number;
  /** Air yang mengalir pada jam itu, liter. */
  liter: number;
}

/**
 * Profil 24 jam terakhir, satu bucket per jam.
 *
 * Dipakai dasbor untuk grafik batang dan untuk menjawab "jam berapa listrik
 * paling boros" — pertanyaan yang tidak bisa dijawab angka sesaat.
 */
export function profil24Jam(sesi: readonly SesiPakai[], sampaiTs: number): TitikJam[] {
  const out: TitikJam[] = [];
  const bebanSiaga = PERANGKAT_RUMAH
    .filter((p) => p.siaga)
    .reduce((akk, p) => akk + p.dayaWatt, 0);

  for (let i = 23; i >= 0; i -= 1) {
    const akhir = sampaiTs - i * 3_600_000;
    const awal = akhir - 3_600_000;
    let wattMenit = 0;
    let liter = 0;

    for (const s of sesi) {
      const menit = iris(s, awal, akhir);
      if (menit === 0) continue;
      const p = perangkatRumah(s.perangkatId);
      if (!p) continue;
      wattMenit += p.dayaWatt * menit;
      liter += p.airLpm * menit;
    }

    out.push({
      jam: new Date(awal).getUTCHours(),
      ts: awal,
      watt: Math.round(wattMenit / 60 + bebanSiaga),
      liter: Math.round(liter),
    });
  }
  return out;
}

export interface RingkasanAir {
  literHariIni: number;
  /** Kapan air terakhir mengalir. `null` = tidak ada catatan dalam rentang. */
  terakhirTs: number | null;
  terakhirPerangkatId: string | null;
  sedangMengalir: boolean;
  /** Sesi air yang tidak masuk akal panjangnya atau terjadi saat rumah tidur. */
  dugaanBocor: readonly SesiPakai[];
  narasi: string;
}

/** Batas sesi air yang dianggap janggal. Di atas ini bukan lagi "lupa sebentar". */
export const AMBANG_SESI_AIR_MENIT = 75;
const JAM_TIDUR_MULAI = 23;
const JAM_TIDUR_SELESAI = 4;

/**
 * F062 pendekatan murah: kebocoran yang paling sering terjadi di rumah
 * subsidi bukan pipa pecah di dalam dinding, melainkan keran yang lupa
 * ditutup. Itu terdeteksi dari DURASI dan JAM, tanpa sensor tekanan.
 */
export function ringkasanAir(sesi: readonly SesiPakai[], sekarangTs: number): RingkasanAir {
  const air = sesi.filter((s) => (perangkatRumah(s.perangkatId)?.airLpm ?? 0) > 0);
  const mulai24 = sekarangTs - SEHARI_MS;

  let liter = 0;
  for (const s of air) {
    liter += (perangkatRumah(s.perangkatId)?.airLpm ?? 0) * iris(s, mulai24, sekarangTs);
  }

  const mengalir = air.find((s) => s.mulaiTs <= sekarangTs && s.selesaiTs > sekarangTs) ?? null;
  const terakhir = air
    .filter((s) => s.selesaiTs <= sekarangTs)
    .sort((a, b) => b.selesaiTs - a.selesaiTs)[0] ?? null;

  const dugaanBocor = air.filter((s) => {
    const menit = (Math.min(s.selesaiTs, sekarangTs) - s.mulaiTs) / 60_000;
    if (menit >= AMBANG_SESI_AIR_MENIT) return true;
    const jamMulai = new Date(s.mulaiTs).getUTCHours();
    return jamMulai >= JAM_TIDUR_MULAI || jamMulai < JAM_TIDUR_SELESAI;
  });

  const sumber = mengalir ?? terakhir;
  const narasi = dugaanBocor.length > 0
    ? `${dugaanBocor.length} aliran air janggal dalam 3 hari terakhir — `
      + `terpanjang ${Math.round(Math.max(...dugaanBocor.map((s) => (s.selesaiTs - s.mulaiTs) / 60_000)))} menit. `
      + 'Pola ini lebih cocok dengan keran yang lupa ditutup daripada pipa bocor.'
    : 'Tidak ada aliran air yang janggal: semua pemakaian berdurasi wajar dan terjadi di jam aktif.';

  return {
    literHariIni: Math.round(liter),
    terakhirTs: sumber ? Math.min(sumber.selesaiTs, sekarangTs) : null,
    terakhirPerangkatId: sumber?.perangkatId ?? null,
    sedangMengalir: mengalir !== null,
    dugaanBocor,
    narasi,
  };
}

export interface RingkasanListrik {
  wattSekarang: number;
  kwhHariIni: number;
  /** Jam dinding dengan konsumsi tertinggi dalam 24 jam terakhir. */
  jamPuncak: number;
  wattPuncak: number;
  /** Diurutkan dari penyumbang kWh terbesar hari ini. */
  penyumbang: readonly { perangkatId: string; nama: string; kwh: number; persen: number }[];
  narasi: string;
}

export function ringkasanListrik(
  sesi: readonly SesiPakai[],
  sekarangTs: number,
): RingkasanListrik {
  const profil = profil24Jam(sesi, sekarangTs);
  const puncak = profil.reduce((a, b) => (b.watt > a.watt ? b : a), profil[0]!);
  const ringkas = ringkasPemakaian(sesi, sekarangTs);

  const wattSekarang = ringkas
    .filter((r) => r.sedangAktif)
    .reduce((akk, r) => akk + r.perangkat.dayaWatt, 0);

  const kwhHariIni = ringkas.reduce((akk, r) => akk + r.kwhHariIni, 0);
  const penyumbang = ringkas
    .filter((r) => r.kwhHariIni > 0)
    .sort((a, b) => b.kwhHariIni - a.kwhHariIni)
    .slice(0, 5)
    .map((r) => ({
      perangkatId: r.perangkat.id,
      nama: r.perangkat.nama,
      kwh: r.kwhHariIni,
      persen: kwhHariIni > 0 ? Math.round((r.kwhHariIni / kwhHariIni) * 100) : 0,
    }));

  const teratas = penyumbang[0];
  return {
    wattSekarang,
    kwhHariIni: Number(kwhHariIni.toFixed(2)),
    jamPuncak: puncak.jam,
    wattPuncak: puncak.watt,
    penyumbang,
    narasi: teratas
      ? `Pemakaian memuncak sekitar pukul ${String(puncak.jam).padStart(2, '0')}.00 `
        + `(${puncak.watt} W). Penyumbang terbesar hari ini: ${teratas.nama} `
        + `(${teratas.persen}% dari ${kwhHariIni.toFixed(1)} kWh).`
      : 'Belum ada pemakaian tercatat dalam 24 jam terakhir.',
  };
}

/** Berapa alat yang menyala per sirkuit sekarang — dipakai panel beban. */
export function bebanPerSirkuit(
  sesi: readonly SesiPakai[],
  sekarangTs: number,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of ringkasPemakaian(sesi, sekarangTs)) {
    if (!r.sedangAktif || !r.perangkat.sirkuitId) continue;
    out.set(
      r.perangkat.sirkuitId,
      (out.get(r.perangkat.sirkuitId) ?? 0) + r.perangkat.dayaWatt,
    );
  }
  return out;
}
