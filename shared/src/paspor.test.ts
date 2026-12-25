import test from 'node:test';
import assert from 'node:assert/strict';
import {
  terbitkanPasporRumah,
  cetakSertifikatPasporTeks,
} from './paspor.ts';

test('F087 aturan 1 & 2: paspor memuat data teknis, menghapus data perilaku, dan mencabut akses pemilik lama', () => {
  const paspor = terbitkanPasporRumah('u-01', 'tipe36-v1', 'debitur-lama-123', 'debitur-baru-456', {
    luasBangunanM2: 36,
    luasTanahM2: 72,
    jumlahSirkuit: 4,
    dayaVa: 1300,
    jenisSeptic: 'biofilter',
    jenisSumberAir: 'sumur_gali',
    indeksHistoris: [
      { tahun: 2024, skor: 82, predikat: 'Baik' },
      { tahun: 2025, skor: 85, predikat: 'Sangat Baik' },
    ],
    perawatan: [
      { tanggal: '2025-06-10', kategori: 'listrik', deskripsi: 'Ganti MCB 6A sirkuit dapur' },
    ],
  });

  assert.equal(paspor.pemilikBaruId, 'debitur-baru-456');
  assert.equal(paspor.aksesPemilikLamaDicabut, true);
  assert.equal(paspor.indeksKelayakhunianHistoris.length, 2);

  // Verifikasi nol data kebiasaan perilaku
  assert.equal((paspor as any).riwayatKonsumsiListrik, undefined);
  assert.equal((paspor as any).linimasaAktivitasPribadi, undefined);
  assert.match(paspor.pernyataanPrivasi, /kebiasaan.*telah dimusnahkan/i);
});

test('F087 aturan 3: paspor menghasilkan teks sertifikat mandiri ber-hash verifikasi', () => {
  const paspor = terbitkanPasporRumah('u-01', 'tipe36-v1', 'lama', 'baru', {
    luasBangunanM2: 36, luasTanahM2: 72, jumlahSirkuit: 4, dayaVa: 1300,
    jenisSeptic: 'konvensional', jenisSumberAir: 'pdam', indeksHistoris: [], perawatan: [],
  });

  const teks = cetakSertifikatPasporTeks(paspor);
  assert.match(teks, /PASPOR DIGITAL TWIN RUMAH SUBSIDI BTN/);
  assert.match(teks, /SHA256-u-01/);
  assert.match(teks, /Akses digital debitur sebelumnya telah DICABUT/);
});
