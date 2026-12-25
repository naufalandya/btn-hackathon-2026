import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  susunNarasiAnomali,
  type InputNarasiAnomali,
} from './narasi.ts';

test('F105: 4 bagian narasi selalu ada (APA, DI MANA, DUGAAN, TINDAKAN)', () => {
  const input: InputNarasiAnomali = {
    apa: 'Pola arus berosilasi naik-turun tanpa perubahan beban bersih',
    diMana: 'Sirkuit Dapur, di jalur dinding 4,05 m dari panel utama',
    dugaan: 'Sambungan longgar pada kotak terminal cabang',
    keyakinan: 'kemungkinan besar',
    tindakan: {
      instruksi: 'Periksa dan kencangkan baut terminal kabel di kotak cabang',
      oleh: 'tukang',
    },
    apakahKeselamatan: false,
  };

  const hasil = susunNarasiAnomali(input);

  // 1. Memuat seluruh 4 bagian
  assert.ok(hasil.paragrafPenuh.includes('KONDISI:'));
  assert.ok(hasil.paragrafPenuh.includes('LOKASI:'));
  assert.ok(hasil.paragrafPenuh.includes('DUGAAN:'));
  assert.ok(hasil.paragrafPenuh.includes('TINDAKAN:'));

  // 2. F105 aturan 1: Keyakinan dalam kata, bukan angka/probabilitas (misal 0.72)
  assert.ok(hasil.paragrafPenuh.includes('(kemungkinan besar)'));
  assert.equal(hasil.paragrafPenuh.includes('0.'), false);

  // 3. F105 aturan 2: Lokasi memakai acuan fisik nyata, bukan koordinat GPS/XYZ
  assert.ok(hasil.paragrafPenuh.includes('4,05 m dari panel utama'));

  // 4. F105 aturan 3: Menyebut siapa pelaku tindakan
  assert.ok(hasil.paragrafPenuh.includes('teknisi/tukang listrik berlisensi'));

  // 5. Non-darurat: APA muncul di awal
  assert.ok(hasil.paragrafPenuh.startsWith('KONDISI:'));
});

test('F105 aturan 4: Temuan keselamatan (gas/kebakaran) menaruh TINDAKAN di paling depan', () => {
  const inputDarurat: InputNarasiAnomali = {
    apa: 'Konsentrasi gas LPG melonjak drastis melebihi ambang batas aman',
    diMana: 'Dapur, area bawah meja kompor sekitar 1,2 m dari tabung',
    dugaan: 'Regulator atau klem selang gas terlepas/bocor',
    keyakinan: 'kemungkinan besar',
    tindakan: {
      instruksi: 'Segera keluar rumah, jangan nyalakan saklar listrik atau api, dan buka jendela',
      oleh: 'penghuni',
    },
    apakahKeselamatan: true,
  };

  const hasil = susunNarasiAnomali(inputDarurat);

  // TINDAKAN wajib berada di awal kalimat agar segera dibaca saat darurat
  assert.ok(hasil.paragrafPenuh.startsWith('TINDAKAN:'));
  assert.ok(hasil.paragrafPenuh.includes('penghuni sendiri'));
  assert.ok(hasil.ringkas.startsWith('Segera keluar rumah'));
});
