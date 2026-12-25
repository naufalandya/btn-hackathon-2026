import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buatKonfigurasiAwal,
  aktifkanOptInVerifikasi,
  tarikPartisipasiVerifikasi,
  evaluasiPolaHunianBulanan,
  setujuiDanKirimLaporanBank,
} from './verifikasi-hunian.ts';

test('F046 aturan 1: default verifikasi hunian selalu mati dan butuh 2 langkah opt-in', () => {
  const cfg = buatKonfigurasiAwal('u-01');
  assert.equal(cfg.optIn, false);

  assert.throws(() => aktifkanOptInVerifikasi(cfg, true, false), /dua langkah/);

  const aktif = aktifkanOptInVerifikasi(cfg, true, true);
  assert.equal(aktif.optIn, true);
  assert.equal(aktif.persetujuanLangkah1, true);
  assert.equal(aktif.konfirmasiLangkah2, true);
});

test('F046 aturan 2: output hanya boolean bulanan kasar, tanpa log jam atau detail aktivitas', () => {
  const cfg = aktifkanOptInVerifikasi(buatKonfigurasiAwal('u-01'), true, true);
  const bukti = evaluasiPolaHunianBulanan(cfg, '2026-11', {
    hariAktifKonsumsiListrik: 22,
    hariAktifAliranAir: 20,
    hariDalamBulan: 30,
  });

  assert.ok(bukti);
  assert.equal(bukti.statusHunian, 'terhuni');
  assert.equal((bukti as any).jamAktivitas, undefined);
  assert.equal((bukti as any).jumlahOrang, undefined);
});

test('F046 aturan 3 & 4: penghuni wajib menyetujui sebelum kirim, dan berhak menarik partisipasi kapan saja', () => {
  const cfg = aktifkanOptInVerifikasi(buatKonfigurasiAwal('u-01'), true, true);
  const bukti = evaluasiPolaHunianBulanan(cfg, '2026-11', {
    hariAktifKonsumsiListrik: 2,
    hariAktifAliranAir: 1,
    hariDalamBulan: 30,
  })!;

  // Tanpa konfirmasi penghuni, pengiriman ditolak
  assert.throws(() => setujuiDanKirimLaporanBank(bukti, 'Griya Harapan', false), /wajib melihat dan menyetujui/);

  // Dengan konfirmasi penghuni, laporan sah terbentuk
  const lap = setujuiDanKirimLaporanBank(bukti, 'Griya Harapan', true);
  assert.equal(lap.statusHunian, 'kosong');

  // Penarikan partisipasi
  const nonaktif = tarikPartisipasiVerifikasi(cfg);
  assert.equal(nonaktif.optIn, false);
  const hasilSetelahTarik = evaluasiPolaHunianBulanan(nonaktif, '2026-12', {
    hariAktifKonsumsiListrik: 25,
    hariAktifAliranAir: 25,
    hariDalamBulan: 31,
  });
  assert.equal(hasilSetelahTarik, null, 'Tidak boleh ada laporan saat optIn nonaktif');
});
