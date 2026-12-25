/**
 * F125 - Kamera Keamanan Privat.
 *
 * Merevisi F041 aturan 5 lama ("tidak ada kamera"): kamera ADA, tapi dengan
 * tiga pagar yang tidak bisa ditawar, bahkan oleh penghuni sendiri:
 *
 *  1. LOKASI: kamera dalam HANYA boleh di ruangan berfungsi 'living'
 *     (ruang tamu/lobi) -- satu-satunya area bersama di rumah tipe 36.
 *     Kamar dan kamar mandi adalah area privat, selamanya. Lihat
 *     `validasiPenempatanKamera`.
 *  2. AKSES: feednya hanya bisa dilihat peran 'penghuni'. Admin, pengelola,
 *     developer, dan bank tidak pernah bisa -- ditegakkan di pagar.ts
 *     (JenisPermintaan 'lihat_feed_kamera'), bukan di sini, supaya satu
 *     implementasi dipakai chat, hotspot, dan panel kamera (F104 aturan 5).
 *  3. VARIAN: kamera BUKAN bawaan template. Rumah subsidi FLPP defaultnya
 *     tanpa kamera sama sekali (privasi + biaya, cerita F041 lama tetap
 *     berlaku). Varian KPP/komersial ("klaster aman") menyalakannya secara
 *     default. Kedua arah bisa diubah manual lewat override kamera -- ini
 *     yang membuktikan satu platform melayani banyak tipe hunian tanpa kode
 *     baru per tipe (F002/F003).
 */
import type {
  FungsiRuangan, JenisKamera, KameraKeamanan, Ruangan, StatusSubsidi, Titik3D, UnitRumah,
} from './schema.ts';

export interface HasilValidasiKamera {
  boleh: boolean;
  alasan: string;
}

/** Aturan 1: satu-satunya fungsi ruangan dalam yang boleh dipasangi kamera. */
export function ruanganBolehKameraDalam(fungsi: FungsiRuangan): boolean {
  return fungsi === 'living';
}

/**
 * Dipanggil SEBELUM kamera manapun ditambahkan -- lewat UI, chat, atau
 * override as-built. Tidak ada jalan pintas lain untuk menambah kamera.
 */
export function validasiPenempatanKamera(
  ruangan: readonly Pick<Ruangan, 'id' | 'fungsi'>[],
  jenis: JenisKamera,
  ruanganId: string,
): HasilValidasiKamera {
  if (jenis === 'luar') {
    if (ruanganId !== 'luar') {
      return { boleh: false, alasan: 'Kamera luar hanya ditempatkan di ruangan sentinel "luar".' };
    }
    return { boleh: true, alasan: 'Kamera luar mengawasi perimeter, bukan area privat.' };
  }

  const r = ruangan.find((x) => x.id === ruanganId);
  if (!r) return { boleh: false, alasan: `Ruangan tidak dikenal: ${ruanganId}` };
  if (!ruanganBolehKameraDalam(r.fungsi)) {
    return {
      boleh: false,
      alasan:
        'Kamera dalam hanya diizinkan di ruang tamu/lobi -- kamar dan kamar mandi adalah ' +
        'area privat dan tidak pernah boleh dipasangi kamera, berapa pun kali diminta.',
    };
  }
  return { boleh: true, alasan: 'Ruang tamu/lobi adalah satu-satunya area bersama di dalam rumah.' };
}

export interface FiturVarian {
  /** Default pemasangan kamera untuk varian kepemilikan ini. */
  kameraKeamanan: boolean;
  label: string;
}

/**
 * Aturan 3: fitur opsional per varian, tabel di kode -- bukan if/else
 * bertebaran (gaya yang sama dengan F114 KELAS_AKSI dan ISTILAH_SUMBER).
 * Baris baru tinggal ditambah di sini kalau ada fitur opsional lain nanti.
 */
export const FITUR_VARIAN: Readonly<Record<NonNullable<StatusSubsidi>, FiturVarian>> = {
  FLPP: { kameraKeamanan: false, label: 'Subsidi FLPP -- tanpa kamera, privasi dan biaya diutamakan' },
  KPP: { kameraKeamanan: true, label: 'KPP -- klaster aman, kamera privat terpasang default' },
  komersial: { kameraKeamanan: true, label: 'Komersial -- klaster aman, kamera privat terpasang default' },
};

export function fiturVarian(status: StatusSubsidi): FiturVarian {
  return status ? FITUR_VARIAN[status] : FITUR_VARIAN.FLPP;
}

/**
 * Dua kamera baku dipakai saat varian menyalakan `kameraKeamanan`: satu di
 * pintu depan menghadap keluar, satu di lobi menghadap ke dalam. Posisinya
 * terikat ke denah tipe36-v1 (pintu depan di x=0, y=3.8) -- kalau template
 * kedua lahir dengan denah berbeda, fungsi ini perlu posisi per-template,
 * bukan konstanta tunggal seperti sekarang.
 */
export function kameraDefaultTipe36(): KameraKeamanan[] {
  return [
    {
      id: 'cam-luar-depan', jenis: 'luar', ruangan: 'luar',
      posisi: [1.2, -0.35, 2.4], arahDerajat: 265, fovDerajat: 90,
      terhubungSistem: true, aktif: true,
    },
    {
      id: 'cam-dalam-lobi', jenis: 'dalam', ruangan: 'r-ruang-tamu',
      posisi: [0.35, 0.45, 2.5], arahDerajat: 68, fovDerajat: 95,
      terhubungSistem: true, aktif: true,
    },
  ];
}

/** Sumbu cermin horizontal denah, sama persis dengan instantiate.ts::rentangX. */
function sumbuCerminX(unit: UnitRumah): number {
  let min = Infinity;
  let max = -Infinity;
  for (const r of unit.ruangan) {
    for (const p of r.polygon) {
      if (p[0] < min) min = p[0];
      if (p[0] > max) max = p[0];
    }
  }
  return min + max;
}

/**
 * Dipanggil sekali tepat setelah `instansiasiUnit`. Kalau unit sudah punya
 * kamera (baik dari template maupun override eksplisit), itu wewenang
 * as-built dan TIDAK disentuh. Hanya unit yang bersih (hasil template
 * `kameraBaku: []` tanpa override kamera) yang diisi dari default variannya.
 *
 * Dipanggil SETELAH `instansiasiUnit` (yang sudah menerapkan cermin pada
 * kamera BAKU template), jadi kamera default di sini perlu dicerminkan
 * sendiri bila `unit.cermin` -- memakai sumbu yang sama dengan cermin
 * ruangan, supaya kamera depan tidak nyasar ke sisi yang salah.
 *
 * F126 aturan "partial vs full": KPP memasang dudukan kamera dalam tapi
 * BELUM mengaktifkan feednya (`terhubungSistem: false`) -- paket dasar,
 * bukan rusak. Komersial mengaktifkan keduanya penuh. Ini sengaja berbeda
 * dari `aktif` (nyala/mati listrik) -- dudukan yang belum terhubung tidak
 * punya status nyala/mati sama sekali.
 */
export function terapkanFiturVarian(unit: UnitRumah): UnitRumah {
  if (unit.kamera.length > 0) return unit;
  if (!fiturVarian(unit.kepemilikan.statusSubsidi).kameraKeamanan) return unit;
  let baku = kameraDefaultTipe36();
  if (unit.kepemilikan.statusSubsidi === 'KPP') {
    baku = baku.map((k) => (k.jenis === 'dalam' ? { ...k, terhubungSistem: false, aktif: false } : k));
  }
  if (!unit.cermin) return { ...unit, kamera: baku };
  const sumbu = sumbuCerminX(unit);
  return {
    ...unit,
    kamera: baku.map((k) => ({
      ...k,
      posisi: [sumbu - k.posisi[0], k.posisi[1], k.posisi[2]] as Titik3D,
      arahDerajat: ((180 - k.arahDerajat) % 360 + 360) % 360,
    })),
  };
}

/** Id kamera baru yang tidak bentrok dengan yang sudah ada. */
export function idKameraBaru(sudahAda: readonly { id: string }[]): string {
  let n = sudahAda.length + 1;
  let id = `cam-tambahan-${n}`;
  const dipakai = new Set(sudahAda.map((k) => k.id));
  while (dipakai.has(id)) { n += 1; id = `cam-tambahan-${n}`; }
  return id;
}
