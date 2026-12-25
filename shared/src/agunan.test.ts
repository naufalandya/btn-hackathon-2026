import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungRisikoAgunanFisik,
  buatBerkasKlaimAsuransi,
  type MetrikRisikoFisikAgunan,
} from './agunan.ts';

test('F096 aturan 1 & 5: skor agunan murni risiko fisik bangunan dengan disclaimer POJK 29/2024', () => {
  const metrik: MetrikRisikoFisikAgunan = {
    unitId: 'u-01',
    cluster: 'Griya Harapan',
    skorRisikoListrikKebakaran: 20,
    skorRisikoSanitasiSeptic: 15,
    skorRisikoGenanganBanjir: 10,
    skorKelayakhunianUnit: 88,
    mitigasiAktif: {
      pemutusGasOtomatis: true,
      sensorAsapAktif: true,
      puilE01BebasPelanggaran: true,
      smartLockTerpasang: false,
    },
  };

  const hasil = hitungRisikoAgunanFisik(metrik);
  assert.equal(hasil.kategoriRisiko, 'rendah');
  assert.equal(hasil.kelayakanDiskonPremiAsuransi, true);
  assert.ok(hasil.estimasiDiskonPremiPersen >= 15);
  assert.match(hasil.disclaimerHukumPojk, /POJK 29\/2024/);
  assert.match(hasil.disclaimerHukumPojk, /BUKAN.*Alternative Credit Scoring/i);
});

test('F096 aturan 3: linimasa insiden dapat diekspor menjadi berkas bukti klaim asuransi berurutan', () => {
  const klaim = buatBerkasKlaimAsuransi('u-02', 'kebocoran_pipa_parah', [
    { ts: 1732150000000, event: 'Aliran 16.5 LPM mendadak', buktiFisik: 'Sensor aliran air F061' },
    { ts: 1732150060000, event: 'Kelembapan dinding naik 88%', buktiFisik: 'Sensor RH kamar mandi' },
  ]);

  assert.match(klaim.nomorKlaim, /CLM-BTN-U-02/);
  assert.equal(klaim.kronologiTelemetri.length, 2);
  assert.match(klaim.kesimpulanTeknis, /linimasa telemetri objektif/);
});
