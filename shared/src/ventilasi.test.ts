import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPencahayaanVentilasi, estimasiPencahayaanAlamiJam } from './ventilasi.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { instansiasiUnit } from './instantiate.ts';

const { unit } = instansiasiUnit(TIPE36_V1, {
  unitId: 'BTN-TEST-VENT',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
});

test('F056 aturan 1: rasio bukaan jendela terhitung per ruangan dari data denah', () => {
  const audit = auditPencahayaanVentilasi(unit);
  assert.ok(audit.ruangan.length >= 4);

  const ruangTamu = audit.ruangan.find((r) => r.ruanganId === 'r-ruang-tamu');
  assert.ok(ruangTamu);
  assert.ok(ruangTamu.luasLantaiM2 > 0);
  assert.ok(ruangTamu.rasioBukaanPersen >= 0);
  assert.equal(typeof ruangTamu.memenuhiStandarBukaan, 'boolean');
});

test('F056 aturan 2: ruangan tanpa ventilasi silang terdeteksi dan ditandai', () => {
  const audit = auditPencahayaanVentilasi(unit);
  assert.ok(audit.ruanganTanpaVentilasiSilang.length > 0);
  // Ruangan yang hanya punya 1 dinding bukaan ditandai
  const kamar = audit.ruangan.find((r) => r.ruanganId === 'r-kamar-1');
  assert.ok(kamar);
  assert.ok(kamar.rekomendasiMbr.length > 0, 'Harus ada rekomendasi MBR realistis');
});

test('F056 aturan 3: override yang menutup bukaan menurunkan skor dan memicu catatan risiko gabungan', () => {
  const unitTutup = {
    ...unit,
    catatanPenyimpangan: 'Penghuni renovasi tutup jendela belakang dan dapur untuk perluasan',
  };

  const audit = auditPencahayaanVentilasi(unitTutup);
  assert.equal(audit.adaRisikoBukaanDitutup, true);
  assert.ok(audit.skorVentilasiPencahayaan <= 60);
  assert.ok(audit.catatanRisikoGabungan.length >= 3);
  assert.ok(audit.catatanRisikoGabungan.some((c) => c.includes('Termal')));
  assert.ok(audit.catatanRisikoGabungan.some((c) => c.includes('Gas LPG')));
  assert.ok(audit.catatanRisikoGabungan.some((c) => c.includes('Jamur')));
});

test('F056 aturan 4: estimasi pencahayaan alami mengikuti jam dan posisi matahari', () => {
  const siang = estimasiPencahayaanAlamiJam(unit, 'r-ruang-tamu', 12.0);
  const malam = estimasiPencahayaanAlamiJam(unit, 'r-ruang-tamu', 21.0);

  assert.ok(siang.luxAlami > 100, 'Siang hari lux alami harus memadai');
  assert.equal(malam.luxAlami, 0, 'Malam hari lux alami nol');
  assert.equal(malam.butuhLampuListrik, true);
});
