import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluasiKualitasAirUnit,
  type ParameterRisikoKontaminasi,
} from './kualitas-air.ts';

test('F066 aturan 1 & 2: uji lab resmi berotoritas tinggi menentukan tingkat risiko kritis', () => {
  const param: ParameterRisikoKontaminasi = {
    unitId: 'u-01',
    jarakSepticKeSumurM: 12.0, // aman > 10m
    septicUndersizedAtauPenuh: false,
    proksiTerkini: { ts: Date.now(), tdsPpm: 150, kekeruhanNtu: 1.2, ph: 7.2, suhuC: 27 },
    ujiLabTerakhir: {
      nomorLab: 'LAB-2026-99',
      tanggalUji: '2026-11-15',
      namaLab: 'Balai Laboratorium Kesehatan Lingkungan',
      eColiCfuPer100ml: 12,
      coliformTotal: 45,
      kesimpulan: 'tidak_memenuhi_syarat',
    },
  };

  const hasil = evaluasiKualitasAirUnit(param);
  assert.equal(hasil.tingkatRisiko, 'kritis');
  assert.match(hasil.faktorPemicu.join(' '), /Uji laboratorium/);
  assert.match(hasil.rekomendasiTindakan.join(' '), /merebus air/i);
});

test('F066 aturan 3 & 4: kombinasi jarak septic < 10m + septic penuh memicu risiko tinggi dan saran filter', () => {
  const param: ParameterRisikoKontaminasi = {
    unitId: 'u-02',
    jarakSepticKeSumurM: 4.2, // melanggar SNI
    septicUndersizedAtauPenuh: true,
    proksiTerkini: { ts: Date.now(), tdsPpm: 550, kekeruhanNtu: 6.5, ph: 6.8, suhuC: 28 },
    ujiLabTerakhir: null,
  };

  const hasil = evaluasiKualitasAirUnit(param);
  assert.ok(hasil.tingkatRisiko === 'tinggi' || hasil.tingkatRisiko === 'kritis');
  assert.ok(hasil.faktorPemicu.length >= 3);
  assert.match(hasil.rekomendasiTindakan.join(' '), /filter sedimen/i);
});
