/**
 * Generator cluster "Griya Harapan" - 500 unit dari 1 template.
 *
 * Ini bukti skalabilitas yang dipakai di deck (F002, F003):
 * satu denah menjadi 500 twin, dengan 20 unit yang punya penyimpangan nyata.
 */
import type { Override, SpesifikasiUnit } from '../shared/src/instantiate.ts';
import type { Alamat } from '../shared/src/schema.ts';

export const NAMA_CLUSTER = 'Griya Harapan';
export const KOTA = 'Bekasi';
export const JUMLAH_UNIT = 500;

/** Bekasi, dipakai F016 untuk posisi matahari. */
const LINTANG = -6.2383;
const BUJUR = 106.9756;

const BLOK = ['A', 'B', 'C', 'D', 'E'] as const;
/** Orientasi per blok. Dua unit berdenah sama bisa beda nasib termal. */
const ORIENTASI_BLOK: Record<string, number> = { A: 135, B: 225, C: 45, D: 315, E: 180 };

export interface PenyimpanganTerencana {
  unitId: string;
  override: Override[];
  catatan: string;
}

/**
 * 20 unit dengan penyimpangan nyata, sesuai docs/todo/data.md.
 * Masing-masing memicu temuan yang berbeda, supaya dashboard portofolio
 * punya isi yang bisa dipertanggungjawabkan, bukan angka acak.
 */
export function penyimpanganTerencana(): PenyimpanganTerencana[] {
  const p: PenyimpanganTerencana[] = [];

  // 5 unit: MCB penerangan dinaikkan 6A -> 16A pada kabel 1,5 mm2.
  // Ini pelanggaran E01 yang nyata: batas aman 1,5 mm2 adalah 10A.
  for (const n of [14, 37, 88, 142, 301]) {
    p.push({
      unitId: idUnit(n),
      catatan: 'Penghuni menaikkan MCB penerangan agar tidak jeglek, kabel tidak diganti.',
      override: [
        { op: 'ubah', path: 'sirkuitListrik/c-penerangan/mcbAmpere', nilai: 16,
          alasan: 'Dinaikkan penghuni 2025, kabel 1,5 mm2 tidak diganti' },
      ],
    });
  }

  // 4 unit: ventilasi dapur dihapus -> risiko termal + gas + jamur sekaligus.
  for (const n of [22, 115, 260, 410]) {
    p.push({
      unitId: idUnit(n),
      catatan: 'Ventilasi dapur ditutup permanen saat dapur diperluas.',
      override: [
        { op: 'hapus', path: 'bukaan/b-ventilasi-dapur',
          alasan: 'Ditutup penghuni saat memperluas dapur' },
      ],
    });
  }

  // 3 unit: kamar tambahan tanpa sirkuit baru -> kandidat kelebihan beban.
  for (const n of [55, 198, 377]) {
    p.push({
      unitId: idUnit(n),
      catatan: 'Kamar tambahan dibangun penghuni, menumpang sirkuit outlet lama.',
      override: [
        { op: 'tambah', path: 'ruangan',
          alasan: 'Kamar tambahan dibangun penghuni 2025',
          nilai: { id: 'r-kamar-3', nama: 'Kamar Tambahan', fungsi: 'kamar', tinggiM: 2.6,
                   polygon: [[0, 6], [3, 6], [3, 8.4], [0, 8.4]] } },
      ],
    });
  }

  // 4 unit: sumur digeser sangat dekat septic -> risiko sanitasi tertinggi (F065).
  // Catatan: template baku SUDAH tidak patuh SNI (3,40 m). Lihat
  // docs/referensi/temuan-geometri-kavling.md -- pada kavling 72 m2 kepatuhan
  // 10 m secara geometris tidak mungkin. Empat unit ini jauh lebih buruk lagi.
  for (const n of [9, 177, 288, 455]) {
    p.push({
      unitId: idUnit(n),
      catatan: 'Sumur gali digeser penghuni mendekat ke rumah, jarak ke septic jadi di bawah 2 m.',
      override: [
        { op: 'ubah', path: 'sumberAir/posisi', nilai: [3.8, 7.4, -0.5],
          alasan: 'Sumur dipindah penghuni 2025 agar dekat dapur' },
      ],
    });
  }

  // 4 unit: data as-built tidak lengkap -> harus berstatus data_kurang, bukan patuh.
  // Ini kesenjangan data yang paling sering terjadi di lapangan: posisi septic
  // tidak pernah didokumentasikan developer (F063 aturan 5).
  for (const n of [71, 206, 333, 489]) {
    p.push({
      unitId: idUnit(n),
      catatan: 'Developer tidak menyerahkan dokumentasi posisi septic tank dan sumur.',
      override: [
        { op: 'ubah', path: 'septicTank/posisi', nilai: null,
          alasan: 'Dokumentasi as-built tidak diserahkan developer' },
        { op: 'ubah', path: 'sumberAir/posisi', nilai: null,
          alasan: 'Dokumentasi as-built tidak diserahkan developer' },
        { op: 'hapus', path: 'sirkuitListrik/c-pompa',
          alasan: 'Data instalasi pompa tidak diserahkan' },
      ],
    });
  }

  return p;
}

function idUnit(n: number): string {
  const blok = BLOK[Math.floor((n - 1) / 100)] ?? 'A';
  const nomor = ((n - 1) % 100) + 1;
  return `BTN-CLS01-${blok}${String(nomor).padStart(3, '0')}`;
}

export function alamatUnit(n: number): Alamat {
  const blok = BLOK[Math.floor((n - 1) / 100)] ?? 'A';
  const nomor = ((n - 1) % 100) + 1;
  // Sebaran kecil supaya tiap unit punya koordinat sendiri (F016, F065).
  return {
    cluster: NAMA_CLUSTER, blok, nomor, kota: KOTA,
    lintang: LINTANG + (Math.floor((n - 1) / 20) * 0.00012),
    bujur: BUJUR + (((n - 1) % 20) * 0.00014),
  };
}

export function spesifikasiCluster(): SpesifikasiUnit[] {
  const peta = new Map(penyimpanganTerencana().map((p) => [p.unitId, p]));
  const out: SpesifikasiUnit[] = [];
  for (let n = 1; n <= JUMLAH_UNIT; n++) {
    const unitId = idUnit(n);
    const alamat = alamatUnit(n);
    const sim = peta.get(unitId);
    out.push({
      unitId,
      templateId: 'tipe36-v1',
      templateVersi: '1.0.0',
      alamat,
      orientasiUtaraDerajat: ORIENTASI_BLOK[alamat.blok] ?? 180,
      // Unit bernomor genap dicerminkan: pola rumah berhadapan (F002 aturan 3).
      cermin: n % 2 === 0,
      override: sim?.override ?? [],
      catatanPenyimpangan: sim?.catatan ?? null,
      kepemilikan: {
        // Unit pertama adalah unit PERAGA: varian KPP, dipasangi paket
        // instrumentasi lengkap. Satu unit non-subsidi di tengah kluster FLPP
        // itu lazim (pembeli umum di sisa kavling), dan ia yang membuat dua
        // keadaan kamera bisa ditunjukkan berdampingan: kamera luar terhubung,
        // kamera dalam baru dudukan (F126). Sisanya tetap FLPP murni.
        statusSubsidi: n === 1 ? 'KPP' : 'FLPP',
        tanggalAkad: '2024-03-11',
        lockTahun: 5,
        jumlahPenghuni: 2 + (n % 5),
      },
    });
  }
  return out;
}
