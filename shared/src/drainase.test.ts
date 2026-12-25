import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluasiRisikoGenangan,
  type ParameterRisikoGenangan,
} from './drainase.ts';

test('F067 aturan 1: genangan yang mendekati stop kontak rendah memicu bahaya sengatan listrik', () => {
  const param: ParameterRisikoGenangan = {
    unitId: 'u-01',
    elevasiLantaiRumahCm: 12,
    tinggiStopKontakTerendahCm: 35, // stop kontak kamar z=0.35m
    laporanTerbaru: {
      id: 'gn-01',
      unitId: 'u-01',
      ts: Date.now(),
      tinggiGenanganCm: 40, // 40 - 12 = 28 cm di dalam rumah (mendekati 35 cm)
      lokasi: 'masuk_ke_dalam_rumah',
      durasiJam: 3,
      adaFoto: true,
      catatanPenghuni: 'Air meluap masuk ruang tamu',
    },
    frekuensiGenanganPerTahun: 2,
  };

  const hasil = evaluasiRisikoGenangan(param);
  assert.equal(hasil.statusRisiko, 'bahaya_listrik');
  assert.equal(hasil.bahayaListrikTerdeteksi, true);
  assert.match(hasil.daftarPeringatan.join(' '), /BAHAYA SENGATAN LISTRIK/);
  assert.match(hasil.rekomendasiMitigasi.join(' '), /matikan sakelar MCB/i);
});

test('F067 aturan 3: genangan halaman merendam septic tank memicu bahaya kontaminasi air', () => {
  const param: ParameterRisikoGenangan = {
    unitId: 'u-02',
    elevasiLantaiRumahCm: 15,
    tinggiStopKontakTerendahCm: 35,
    laporanTerbaru: {
      id: 'gn-02',
      unitId: 'u-02',
      ts: Date.now(),
      tinggiGenanganCm: 20,
      lokasi: 'halaman_belakang',
      durasiJam: 4,
      adaFoto: true,
      catatanPenghuni: 'Halaman belakang tergenang sampai menutup septic tank',
    },
    frekuensiGenanganPerTahun: 1,
  };

  const hasil = evaluasiRisikoGenangan(param);
  assert.equal(hasil.kontaminasiSepticTerdeteksi, true);
  assert.match(hasil.daftarPeringatan.join(' '), /manhole septic tank terendam/);
});
