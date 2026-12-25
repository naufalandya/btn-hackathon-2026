import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WARNA_PIPA,
  hitungPanjangPipa,
  ringkasanSanitasi,
  validasiJalurPipa,
} from './pipa.ts';
import type { UnitRumah, Pipa } from './schema.ts';
import { proyeksi } from './topologi.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';

const PIPA_SAMPLE: readonly Pipa[] = [
  {
    id: 'p-bersih-1',
    jenis: 'air_bersih',
    diameterInci: 0.5,
    bahan: 'PVC',
    menujuSeptic: null,
    segmen: [
      { dari: [0, 0, 0], ke: [3, 0, 0], jalur: 'lantai', ruangan: 'r-dapur' },
      { dari: [3, 0, 0], ke: [3, 4, 0], jalur: 'dinding', ruangan: 'r-dapur' },
    ],
    keluaran: [{ id: 'o-keran', jenis: 'keran', posisi: [3, 4, 0.9], ruangan: 'r-dapur' }],
  },
  {
    id: 'p-kotor-1',
    jenis: 'air_kotor',
    diameterInci: 4,
    bahan: 'PVC',
    menujuSeptic: 'st-01',
    segmen: [
      { dari: [2, 2, 0], ke: [2, 5, 0], jalur: 'tanam', ruangan: 'r-km' },
    ],
    keluaran: [{ id: 'o-kloset', jenis: 'kloset', posisi: [2, 2, 0], ruangan: 'r-km' }],
  },
];

const UNIT_MOCK: UnitRumah = {
  schemaVersion: '1.0.0',
  unitId: 'U-01',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'C', blok: 'A', nomor: 1, kota: 'B', lintang: null, bujur: null },
  orientasiUtaraDerajat: 0,
  cermin: false,
  luasBangunanM2: 36,
  luasTanahM2: 72,
  ruangan: [
    { id: 'r-dapur', nama: 'Dapur', fungsi: 'dapur', polygon: [[0, 0], [4, 0], [4, 4], [0, 4]], tinggiM: 2.8 },
    { id: 'r-km', nama: 'KM', fungsi: 'kamar_mandi', polygon: [[0, 0], [2, 0], [2, 2], [0, 2]], tinggiM: 2.8 },
  ],
  bukaan: [],
  panel: null,
  sirkuitListrik: [],
  jalurPipa: PIPA_SAMPLE,
  septicTank: { id: 'st-01', posisi: [5, 5, 0], volumeM3: 1.5, jenis: 'konvensional' },
  sumberAir: { jenis: 'sumur_bor', posisi: [1, -2, 0] },
  slotPerangkat: [],
  kamera: [],
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: null, lockTahun: null, jumlahPenghuni: null },
  catatanPenyimpangan: null,
};

test('F063 aturan 2: warna pipa membedakan air bersih dan air kotor', () => {
  assert.ok(WARNA_PIPA.air_bersih);
  assert.ok(WARNA_PIPA.air_kotor);
  assert.notEqual(WARNA_PIPA.air_bersih, WARNA_PIPA.air_kotor);
});

test('F063 aturan 4: panjang pipa dihitung dari koordinat 3D nyata', () => {
  const pnj = hitungPanjangPipa(PIPA_SAMPLE);
  // Bersih: [0,0,0]->[3,0,0] (3m) + [3,0,0]->[3,4,0] (4m) = 7m
  assert.equal(pnj.airBersihM, 7);
  // Kotor: [2,2,0]->[2,5,0] = 3m
  assert.equal(pnj.airKotorM, 3);
});

test('F063 aturan 1 & 3: posisi septic dan sumber air tersimpan dalam ringkasan', () => {
  const ringkas = ringkasanSanitasi(UNIT_MOCK);
  assert.equal(ringkas.totalJalur, 2);
  assert.equal(ringkas.totalSegmen, 3);
  assert.equal(ringkas.jumlahKeluaran, 2);
  assert.equal(ringkas.statusSeptic, 'lengkap');
  assert.equal(ringkas.statusSumberAir, 'lengkap');
});

test('F063 aturan 5: posisi septic null ditandai data_kurang, bukan dianggap valid', () => {
  const unitTanpaSeptic: UnitRumah = {
    ...UNIT_MOCK,
    septicTank: { id: 'st-01', posisi: null, volumeM3: null, jenis: null },
  };
  const ringkas = ringkasanSanitasi(unitTanpaSeptic);
  assert.equal(ringkas.statusSeptic, 'data_kurang');

  const validasi = validasiJalurPipa(unitTanpaSeptic);
  assert.equal(validasi.valid, false);
  assert.match(validasi.masalah[0]!, /data_kurang/);
});

// --- F129 --------------------------------------------------------------

test('F129: setiap keluaran pipa benar-benar disambung, bukan sekadar "dekat"', () => {
  // Sama seperti F129 di topologi.test.ts: mode jalur instalasi (F128)
  // membuat dinding tembus pandang justru supaya keran/shower/kloset yang
  // mengambang tanpa pipa kelihatan sebagai cacat, bukan cuma angka yang
  // masih lolos validasi data_kurang.
  const AMBANG_TERSAMBUNG_M = 0.03;
  for (const p of TIPE36_V1.jalurPipaBaku) {
    for (const k of p.keluaran) {
      const terdekat = Math.min(...p.segmen.map((s) => proyeksi(k.posisi, s.dari, s.ke).jarak));
      assert.ok(terdekat < AMBANG_TERSAMBUNG_M,
        `${p.id}/${k.id} mengambang ${terdekat.toFixed(2)} m dari segmen terdekat`);
    }
  }
});
