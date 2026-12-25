/**
 * Fixture Cluster Kedua: "Permata Asri" (Karawang) - 200 unit tipe 36.
 *
 * Digunakan untuk menguji pemisahan akses multi-tenant F091:
 * - Developer A (dev-perkasa) memiliki "Griya Harapan" (500 unit di Bekasi).
 * - Developer B (dev-bumi-indah) memiliki "Permata Asri" (200 unit di Karawang).
 * - Bank BTN mengagregasi keduanya menjadi 700 unit total portofolio agunan.
 */
import type { SpesifikasiUnit } from '../shared/src/instantiate.ts';
import type { Alamat } from '../shared/src/schema.ts';

export const NAMA_CLUSTER_B = 'Permata Asri';
export const KOTA_B = 'Karawang';
export const JUMLAH_UNIT_B = 200;
export const DEVELOPER_B = 'dev-bumi-indah';

const LINTANG_B = -6.304;
const BUJUR_B = 107.307;
const BLOK_B = ['A', 'B'] as const;

function idUnitB(n: number): string {
  const blok = BLOK_B[Math.floor((n - 1) / 100)] ?? 'A';
  const nomor = ((n - 1) % 100) + 1;
  return `BTN-CLS02-${blok}${String(nomor).padStart(3, '0')}`;
}

export function alamatUnitB(n: number): Alamat {
  const blok = BLOK_B[Math.floor((n - 1) / 100)] ?? 'A';
  const nomor = ((n - 1) % 100) + 1;
  return {
    cluster: NAMA_CLUSTER_B,
    blok,
    nomor,
    kota: KOTA_B,
    lintang: LINTANG_B + (Math.floor((n - 1) / 20) * 0.00012),
    bujur: BUJUR_B + (((n - 1) % 20) * 0.00014),
  };
}

export function spesifikasiClusterB(): SpesifikasiUnit[] {
  const out: SpesifikasiUnit[] = [];
  for (let n = 1; n <= JUMLAH_UNIT_B; n++) {
    const unitId = idUnitB(n);
    const alamat = alamatUnitB(n);
    out.push({
      unitId,
      templateId: 'tipe36-v1',
      templateVersi: '1.0.0',
      alamat,
      orientasiUtaraDerajat: alamat.blok === 'A' ? 90 : 270,
      cermin: n % 2 === 0,
      override: [],
      catatanPenyimpangan: null,
      kepemilikan: {
        statusSubsidi: 'FLPP',
        tanggalAkad: '2024-06-15',
        lockTahun: 5,
        jumlahPenghuni: 3,
      },
    });
  }
  return out;
}
