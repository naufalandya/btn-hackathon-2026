import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  agregasiPortofolioBank,
  agregasiPortofolioDeveloper,
  filterClusterAksesPeran,
  type InfoCluster,
} from './portofolio.ts';
import { indeksKelayakhunian, type HasilIndeks } from './indeks.ts';
import { instansiasiUnit } from './instantiate.ts';
import { TIPE36_V1 } from '@sigap/fixtures';

// Buat mock data indeks untuk 2 cluster
function buatMockHasil(clusterId: string, jumlah: number, jumlahKritis = 0): HasilIndeks[] {
  const list: HasilIndeks[] = [];
  const dummyUnit = instansiasiUnit(TIPE36_V1, {
    unitId: `${clusterId}-A001`,
    templateId: 'tipe36-v1',
    templateVersi: '1.0.0',
    alamat: { cluster: clusterId, blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.2, bujur: 107.0 },
    orientasiUtaraDerajat: 0,
    cermin: false,
    override: [],
    catatanPenyimpangan: null,
    kepemilikan: {
      statusSubsidi: 'FLPP',
      tanggalAkad: '2024-03-11',
      lockTahun: 5,
      jumlahPenghuni: 3,
    },
  }).unit;

  const baseIndeks = indeksKelayakhunian(dummyUnit);

  for (let i = 1; i <= jumlah; i++) {
    const isKritis = i <= jumlahKritis;
    list.push({
      ...baseIndeks,
      unitId: `${clusterId}-A${String(i).padStart(3, '0')}`,
      indeks: isKritis ? 45 : 82,
      tingkatTerburuk: isKritis ? 'kritis' : 'aman',
      layakDibandingkan: true,
      penyebabUtama: isKritis ? ['MCB E01 pelanggaran'] : [],
    });
  }
  return list;
}

const clusterA: InfoCluster = {
  clusterId: 'CLS-01',
  nama: 'Griya Harapan',
  kota: 'Bekasi',
  developerId: 'dev-perkasa',
  hasilUnit: buatMockHasil('CLS-01', 500, 5), // 500 unit, 5 kritis
};

const clusterB: InfoCluster = {
  clusterId: 'CLS-02',
  nama: 'Permata Asri',
  kota: 'Karawang',
  developerId: 'dev-bumi-indah',
  hasilUnit: buatMockHasil('CLS-02', 200, 2), // 200 unit, 2 kritis
};

const daftarSemuaCluster = [clusterA, clusterB];

test('F091: agregasiPortofolioBank menggabungkan multi-cluster ke tingkat Bank BTN', () => {
  const bank = agregasiPortofolioBank(daftarSemuaCluster, 168_000_000);

  // 1. Agregasi jumlah unit & cluster
  assert.equal(bank.totalCluster, 2);
  assert.equal(bank.totalUnit, 700); // 500 + 200

  // 2. Eksposur KPR total: 700 unit * Rp 168 juta = Rp 117.600.000.000
  assert.equal(bank.totalEksposurKprRp, 700 * 168_000_000);

  // 3. Agunan bermasalah (kritis): 5 + 2 = 7 unit
  assert.equal(bank.eksposurBermasalahRp, 7 * 168_000_000);
  assert.equal(bank.proporsiAgunanBermasalahPersen, 1.0); // 7/700 = 1.0%

  // 4. Agregat Bank
  assert.equal(bank.bank.tingkat, 'bank');
  assert.equal(bank.bank.jumlahUnit, 700);
  assert.equal(bank.cluster.length, 2);
});

test('F091: agregasiPortofolioDeveloper mengagregasi cluster per developer secara terpisah', () => {
  const devPerkasa = agregasiPortofolioDeveloper('dev-perkasa', daftarSemuaCluster);
  assert.equal(devPerkasa.totalUnit, 500);
  assert.equal(devPerkasa.cluster.length, 1);
  assert.equal(devPerkasa.cluster[0]!.cluster.id, 'CLS-01');

  const devBumi = agregasiPortofolioDeveloper('dev-bumi-indah', daftarSemuaCluster);
  assert.equal(devBumi.totalUnit, 200);
  assert.equal(devBumi.cluster.length, 1);
  assert.equal(devBumi.cluster[0]!.cluster.id, 'CLS-02');
});

test('F091 kriteria: developer tidak bisa melihat cluster pihak lain (isolasi multi-tenant)', () => {
  // Developer 'dev-perkasa' HANYA boleh melihat 'Griya Harapan'
  const lihatDevA = filterClusterAksesPeran(daftarSemuaCluster, 'developer', 'dev-perkasa');
  assert.equal(lihatDevA.length, 1);
  assert.equal(lihatDevA[0]!.nama, 'Griya Harapan');
  assert.equal(lihatDevA.some((c) => c.nama === 'Permata Asri'), false);

  // Developer 'dev-bumi-indah' HANYA boleh melihat 'Permata Asri'
  const lihatDevB = filterClusterAksesPeran(daftarSemuaCluster, 'developer', 'dev-bumi-indah');
  assert.equal(lihatDevB.length, 1);
  assert.equal(lihatDevB[0]!.nama, 'Permata Asri');

  // Bank dan Admin melihat seluruh 2 cluster
  const lihatBank = filterClusterAksesPeran(daftarSemuaCluster, 'bank');
  assert.equal(lihatBank.length, 2);

  const lihatAdmin = filterClusterAksesPeran(daftarSemuaCluster, 'admin');
  assert.equal(lihatAdmin.length, 2);
});
