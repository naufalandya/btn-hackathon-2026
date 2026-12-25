import test from 'node:test';
import assert from 'node:assert/strict';
import { MesinAir, isJamMandiNormal } from './air.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { instansiasiUnit } from './instantiate.ts';

const { unit } = instansiasiUnit(TIPE36_V1, {
  unitId: 'BTN-TEST-AIR',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
});

test('F061 aturan 1: jendela jam mandi normal pagi dan sore teridentifikasi', () => {
  assert.equal(isJamMandiNormal(6.0), true, '06:00 pagi adalah jam mandi');
  assert.equal(isJamMandiNormal(18.0), true, '18:00 sore adalah jam mandi');
  assert.equal(isJamMandiNormal(2.0), false, '02:00 dini hari bukan jam mandi');
  assert.equal(isJamMandiNormal(14.0), false, '14:00 siang bukan jam mandi');
});

test('F062 pola 1: aliran_tetap_kecil (>30 menit) memicu indikasi rembesan dan tiket perawatan', () => {
  const mesin = new MesinAir(unit);
  let ts = 1732150000000;

  // Aliran kecil 0.5 LPM selama 35 menit (420 sampel @ 5 detik)
  let hasil;
  for (let i = 0; i < 420; i++) {
    hasil = mesin.terimaSampel({ ts, aliranLpm: 0.5 });
    ts += 5000;
  }

  assert.ok(hasil);
  assert.equal(hasil.anomali, true);
  assert.equal(hasil.pola, 'aliran_tetap_kecil');
  assert.equal(hasil.tingkat, 'waspada');
  assert.match(hasil.narasi, /INDIKASI REMBESAN/i);
  assert.ok(hasil.tiketPerawatanOtomatis, 'Tiket perawatan harus otomatis terbuat');
  assert.equal(hasil.tiketPerawatanOtomatis?.kategori, 'keran_rusak');
});

test('F062 pola 2: aliran_besar_tiba (>15 LPM) mendeteksi pipa pecah darurat', () => {
  const mesin = new MesinAir(unit);
  const ts = 1732150000000;

  const hasil = mesin.terimaSampel({ ts, aliranLpm: 18.5 });
  assert.equal(hasil.anomali, true);
  assert.equal(hasil.pola, 'aliran_besar_tiba');
  assert.equal(hasil.tingkat, 'bahaya');
  assert.match(hasil.narasi, /PIPA PECAH/i);
  assert.equal(hasil.tiketPerawatanOtomatis?.prioritas, 'darurat');
});

test('F062 pola 3: aliran_saat_kosong memicu kebocoran pasti saat mode pergi', () => {
  const mesin = new MesinAir(unit);
  mesin.setModeRumah('pergi');

  let ts = 1732150000000;
  let hasil;
  // Aliran 2.0 LPM selama 3 menit (36 sampel @ 5 detik)
  for (let i = 0; i < 36; i++) {
    hasil = mesin.terimaSampel({ ts, aliranLpm: 2.0 });
    ts += 5000;
  }

  assert.ok(hasil);
  assert.equal(hasil.anomali, true);
  assert.equal(hasil.pola, 'aliran_saat_kosong');
  assert.equal(hasil.tingkat, 'bahaya');
  assert.match(hasil.narasi, /KEBOCORAN PASTI/i);
});

test('F062 pola 4 & F063: korelasi aliran kontinu + kelembapan tinggi melokalisasi segmen pipa dalam dinding', () => {
  const mesin = new MesinAir(unit);
  let ts = 1732150000000;
  let hasil;

  // Aliran 1.2 LPM selama 20 menit berkorelasi dengan RH kamar mandi 85%
  for (let i = 0; i < 240; i++) {
    hasil = mesin.terimaSampel({
      ts,
      aliranLpm: 1.2,
      ruanganRh: { 'r-kamar-mandi': 85, 'r-dapur': 55 },
    });
    ts += 5000;
  }

  assert.ok(hasil);
  assert.equal(hasil.anomali, true);
  assert.equal(hasil.pola, 'kelembapan_naik_lokal');
  assert.equal(hasil.ruanganTersangka, 'r-kamar-mandi');
  assert.ok(hasil.segmenPipaTersangka.length > 0, 'Segmen pipa as-built harus terlokalisasi');
  assert.match(hasil.narasi, /KEBOCORAN DALAM DINDING/i);
});

test('F061 aturan 4: konsumsi air kumulatif terakumulasi akurat', () => {
  const mesin = new MesinAir(unit);
  let ts = 1732150000000;

  // Aliran 6.0 LPM selama 10 menit = 60 Liter
  for (let i = 0; i <= 120; i++) {
    mesin.terimaSampel({ ts, aliranLpm: 6.0 });
    ts += 5000;
  }

  const konsumsi = mesin.konsumsiKumulatif();
  assert.ok(Math.abs(konsumsi - 60) <= 1.0, `Konsumsi harus ~60 Liter, didapat ${konsumsi}`);
});
