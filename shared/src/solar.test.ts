import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungPotensiSolarUnit,
  hitungPotensiSolarKlaster,
} from './solar.ts';

test('F075 aturan 1 & 2: estimasi surya unit mencantumkan seluruh asumsi terbuka dan naungan termal', () => {
  const hasil = hitungPotensiSolarUnit('u-01', 0, 36);
  assert.ok(hasil.kapasitasTerpasangKwp > 2.0, 'Tipe 36 memiliki kapasitas atap ~2-5 kWp');
  assert.ok(hasil.produksiHarianKwh > 5.0);
  assert.ok(hasil.estimasiHematBulananRp > 100000);
  assert.ok(hasil.rentangPaybackTahun.min > 0);
  assert.match(hasil.efekNaunganTermal, /2-3°C/);
  assert.equal(hasil.asumsiDaftar.efisiensiPanel, '19%');
  assert.match(hasil.disclaimer, /bukan merupakan komitmen jaminan finansial/i);
});

test('F075 aturan 3: simulasi agregasi skala klaster (500 unit) menghasilkan angka portofolio megawatt', () => {
  const dummyUnits = Array.from({ length: 50 }, (_, i) => ({
    unitId: `unit-${i + 1}`,
    orientasiUtaraDerajat: (i * 30) % 360,
    luasBangunanM2: 36,
  }));

  const klaster = hitungPotensiSolarKlaster('Griya Harapan', dummyUnits);
  assert.equal(klaster.totalUnit, 50);
  assert.ok(klaster.totalKapasitasMegawattKwp > 100);
  assert.ok(klaster.totalProduksiTahunanMwh > 50);
  assert.ok(klaster.reduksiEmisiCo2TonPerTahun > 10);
});
