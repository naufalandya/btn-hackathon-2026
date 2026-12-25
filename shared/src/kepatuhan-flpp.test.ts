import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluasiKepatuhanFlpp,
  evaluasiKepatuhanKlasterFlpp,
  DISCLAIMER_FLPP,
} from './kepatuhan-flpp.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { instansiasiUnit, type SpesifikasiUnit } from './instantiate.ts';
import type { UnitRumah } from './schema.ts';

const tpl = TIPE36_V1;

function buatSpec(id: string, nomor: number, override: SpesifikasiUnit['override'] = []): SpesifikasiUnit {
  return {
    unitId: id,
    templateId: 'tipe36-v1',
    templateVersi: '1.0.0',
    alamat: { cluster: 'Uji', blok: 'A', nomor, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
    orientasiUtaraDerajat: 135,
    cermin: false,
    override,
    catatanPenyimpangan: null,
    kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
  };
}

test('F057 kriteria: unit baku tipe 36 memenuhi kriteria kepatuhan kelayakhunian FLPP', () => {
  const { unit } = instansiasiUnit(tpl, buatSpec('unit-baku-flpp', 1));

  const hasil = evaluasiKepatuhanFlpp(unit);
  assert.equal(hasil.status, 'patuh');
  assert.equal(hasil.kelengkapanPersen >= 80, true);
  assert.equal(hasil.alasanKetidakpatuhan.length, 0);
  assert.equal(hasil.disclaimer, DISCLAIMER_FLPP);

  // Periksa pelacakan kriteria (Aturan 2)
  assert.equal(hasil.kriteria.length, 7);
  for (const k of hasil.kriteria) {
    assert.ok(k.dasarHukum, `Kriteria ${k.kode} harus memiliki rujukan dasar hukum`);
    assert.ok(k.metrikAcuan, `Kriteria ${k.kode} harus memiliki metrik acuan terukur`);
    assert.equal(k.status, 'lolos');
  }
});

test('F057 aturan 3: unit dengan kelengkapan data < 60% berstatus data_tidak_memadai', () => {
  // Buat unit minim data (tanpa sirkuit listrik lengkap, tanpa pipa, tanpa sumber air)
  const unitMinim: UnitRumah = {
    schemaVersion: '1.0.0',
    unitId: 'unit-minim-data',
    templateId: 'tipe36-v1',
    templateVersi: '1.0.0',
    alamat: { cluster: 'Uji', blok: 'B', nomor: 2, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
    orientasiUtaraDerajat: 0,
    cermin: false,
    luasBangunanM2: 36,
    luasTanahM2: 60,
    ruangan: [], // data kosong
    bukaan: [],
    panel: null,
    sirkuitListrik: [],
    jalurPipa: [],
    septicTank: null,
    sumberAir: null,
    slotPerangkat: [],
    kamera: [],
    kepemilikan: { statusSubsidi: null, tanggalAkad: null, lockTahun: null, jumlahPenghuni: null },
    catatanPenyimpangan: null,
  };

  const hasil = evaluasiKepatuhanFlpp(unitMinim);
  assert.equal(hasil.status, 'data_tidak_memadai');
  assert.equal(hasil.kelengkapanPersen < 60, true);
});

test('F057 kriteria: unit tanpa septic tank atau daya listrik < 900 VA berstatus tidak_patuh', () => {
  const { unit } = instansiasiUnit(tpl, buatSpec('unit-tanpa-septic', 3));
  // Simulasikan ketiadaan septic tank
  (unit as any).septicTank = null;

  const hasil = evaluasiKepatuhanFlpp(unit);
  assert.equal(hasil.status, 'tidak_patuh');
  assert.ok(hasil.alasanKetidakpatuhan.some((m) => m.toLowerCase().includes('septic')));
});

test('F057 aturan 4: laporan cluster menampilkan distribusi proporsi, bukan sekadar rata-rata', () => {
  const units: UnitRumah[] = [];
  for (let i = 1; i <= 20; i++) {
    const { unit } = instansiasiUnit(tpl, buatSpec(`unit-cls-${i}`, i));
    if (i === 1) {
      (unit as any).septicTank = null; // 1 unit gagal
    }
    units.push(unit);
  }

  const lap = evaluasiKepatuhanKlasterFlpp(units);
  assert.equal(lap.totalUnit, 20);
  assert.equal(lap.distribusiStatus.patuh, 19);
  assert.equal(lap.distribusiStatus.tidak_patuh, 1);
  assert.equal(lap.persenPatuh, 95);
  assert.equal(lap.daftarUnitTidakPatuh.length, 1);
  assert.equal(lap.disclaimer, DISCLAIMER_FLPP);

  // Periksa sebaran per kriteria
  assert.ok(lap.distribusiPerKriteria['K01']);
  assert.equal(lap.distribusiPerKriteria['K01'].lolos, 20);
  assert.ok(lap.distribusiPerKriteria['K04']);
  assert.equal(lap.distribusiPerKriteria['K04'].gagal, 1);
});
