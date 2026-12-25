import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungDosisKumulatifCo,
  evaluasiDeteksiCo,
  evaluasiKualitasUdaraRuang,
  type SampelCo,
} from './udara.ts';

// ============================================================================
// F033: DETEKSI CO & UDARA BERBAHAYA
// ============================================================================

test('F033 aturan 1: dosis kumulatif ppm-jam dihitung dari deret waktu telemetri', () => {
  const now = Date.now();
  const satuJam = 1000 * 3600;
  const sampel: SampelCo[] = [
    { ts: now, coPpm: 50, jamLokal: 10 },
    { ts: now + satuJam, coPpm: 50, jamLokal: 11 },
    { ts: now + 2 * satuJam, coPpm: 80, jamLokal: 12 },
  ];

  // 1 jam @ 50 = 50 ppm-jam, 1 jam @ 65 = 65 ppm-jam -> total ~115 ppm-jam
  const dosis = hitungDosisKumulatifCo(sampel);
  assert.equal(dosis, 115);
});

test('F033 aturan 2: ambang batas malam (jam 23:00) lebih ketat daripada siang hari', () => {
  // Konsentrasi 80 ppm selama 20 menit
  // Di siang hari (jam 14:00): waspada
  const hasilSiang = evaluasiDeteksiCo({
    coPpm: 80,
    jamLokal: 14.0,
    durasiPpmTinggiMenit: 20,
  });
  assert.equal(hasilSiang.tingkat, 'waspada');
  assert.equal(hasilSiang.isModeMalam, false);

  // Di malam hari (jam 23:30): bahaya (karena penghuni sedang tidur)
  const hasilMalam = evaluasiDeteksiCo({
    coPpm: 80,
    jamLokal: 23.5,
    durasiPpmTinggiMenit: 20,
  });
  assert.equal(hasilMalam.tingkat, 'bahaya', 'Ambang malam lebih ketat 1 tingkat');
  assert.equal(hasilMalam.isModeMalam, true);
});

test('F033 aturan 3 & 5: CO + LPG bersamaan menghasilkan narasi pembakaran tidak sempurna dan batas bisu 10 mnt', () => {
  const hasil = evaluasiDeteksiCo({
    coPpm: 45,
    jamLokal: 18.0,
    gasLpgTerdeteksi: true,
  });

  assert.equal(hasil.pembakaranTidakSempurnaLpg, true);
  assert.match(hasil.narasi, /PEMBAKARAN TIDAK SEMPURNA/i);
  assert.match(hasil.tindakanDisarankan, /kompor gas/i);
  assert.equal(hasil.maksDurasiBisukanMenit, 10, 'Pembisuan tidak boleh > 10 menit');
});

// ============================================================================
// F053: KUALITAS UDARA DALAM RUANG (IAQ)
// ============================================================================

test('F053 aturan 1: waktu pemulihan PM2.5 pasca-masak terukur dan mendeteksi ventilasi buruk', () => {
  const now = Date.now();
  const waktuMasak = now - 50 * 60 * 1000; // 50 menit lalu

  // 50 menit pasca masak, PM2.5 masih 60 ug/m3 (> 35 ug/m3) -> ventilasi buruk
  const hasil = evaluasiKualitasUdaraRuang({
    ruanganId: 'r-dapur',
    pm25Ugm3: 60,
    kelembapanRhPersen: 65,
    suhuDerajatC: 30,
    adaBukaanJendelaTerbuka: false,
    waktuPuncakMasakMs: waktuMasak,
    waktuSaatIniMs: now,
  });

  assert.equal(hasil.waktuPemulihanPm25Menit, 50);
  assert.equal(hasil.ventilasiDapurMemadai, false, 'Ventilasi dapur tidak memadai karena > 45 mnt belum reda');
  assert.ok(hasil.rekomendasiFisik.some((r) => r.includes('exhaust fan')));
});

test('F053 aturan 2, 3, 4: peringatan risiko jamur setelah 72 jam RH tinggi, CO2 estimasi ditandai, tanpa istilah medis', () => {
  const hasil = evaluasiKualitasUdaraRuang({
    ruanganId: 'r-kamar-1',
    pm25Ugm3: 15,
    kelembapanRhPersen: 78,
    suhuDerajatC: 28,
    adaBukaanJendelaTerbuka: false,
    durasiRhDiAtas70Jam: 75, // > 72 jam
  });

  // Aturan 2: Risiko jamur tinggi setelah 72 jam
  assert.equal(hasil.risikoJamur, 'tinggi_peringatan_72_jam');

  // Aturan 3: Nilai estimasi CO2 ditandai berbeda
  assert.equal(hasil.isCo2Estimasi, true);
  assert.ok(hasil.co2PpmEstimasi >= 450);

  // Aturan 4: Rekomendasi fisik tanpa istilah medis (tidak ada kata 'infeksi', 'penyakit', 'paru')
  const teksRekomendasi = hasil.rekomendasiFisik.join(' ');
  assert.doesNotMatch(teksRekomendasi, /infeksi|penyakit|paru|bronkitis|asma/i);
  assert.match(teksRekomendasi, /jendela|ventilasi|exhaust|rembesan/i);
});
