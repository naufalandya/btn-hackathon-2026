import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPuilUnit, auditPuilKlaster, DISCLAIMER_PUIL } from './audit-puil.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import { instansiasiUnit, type SpesifikasiUnit } from './instantiate.ts';
import type { UnitRumah } from './schema.ts';

const tpl = TIPE36_V1;

function buatSpec(id: string, nomor: number, override: SpesifikasiUnit['override'] = []): SpesifikasiUnit {
  return {
    unitId: id,
    templateId: 'tipe36-v1',
    templateVersi: '1.0.0',
    alamat: { cluster: 'Uji', blok: 'A', nomor, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
    orientasiUtaraDerajat: 135,
    cermin: false,
    override,
    catatanPenyimpangan: null,
    kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
  };
}

test('F028 kriteria: unit normal dengan MCB 16A pada kabel 2,5 mm2 lulus E01', () => {
  const { unit } = instansiasiUnit(tpl, buatSpec('unit-normal', 1));

  const hasil = auditPuilUnit(unit);
  assert.equal(hasil.lulus, true);
  assert.equal(hasil.temuanKritis.length, 0);
  assert.equal(hasil.skor >= 85, true);
  assert.equal(hasil.disclaimer, DISCLAIMER_PUIL);
});

test('F028 kriteria: unit dengan MCB 25A pada kabel 1,5 mm2 gagal E01 sebagai kritis', () => {
  const { unit } = instansiasiUnit(
    tpl,
    buatSpec('unit-bahaya', 2, [
      {
        op: 'ubah',
        path: 'sirkuitListrik/c-penerangan/mcbAmpere',
        nilai: 25,
        alasan: 'Penghuni ganti MCB tanpa ganti kabel',
      },
    ]),
  );

  const hasil = auditPuilUnit(unit);
  assert.equal(hasil.lulus, false);
  const e01Kritis = hasil.temuanKritis.find((t) => t.kode === 'E01');
  assert.ok(e01Kritis, 'E01 kritis harus ditemukan');
  assert.equal(e01Kritis.tingkat, 'kritis');
  assert.match(e01Kritis.pesan, /melebihi batas/i);
});

test('F028 kriteria: unit dengan MCB 16A pada kabel 1,5 mm2 ditandai E01 marginal', () => {
  const { unit } = instansiasiUnit(
    tpl,
    buatSpec('unit-marginal', 3, [
      {
        op: 'ubah',
        path: 'sirkuitListrik/c-penerangan/mcbAmpere',
        nilai: 16,
        alasan: 'MCB penerangan dinaikkan ke 16A',
      },
    ]),
  );

  const hasil = auditPuilUnit(unit);
  const e01Marginal = hasil.semuaTemuan.find((t) => t.kode === 'E01');
  assert.ok(e01Marginal);
  assert.equal(e01Marginal.tingkat, 'marginal');
});

test('F028 aturan 1: E02 sirkuit penerangan yang dicampur beban dapur ditandai kritis', () => {
  const { unit } = instansiasiUnit(tpl, buatSpec('unit-campur-dapur', 4));

  // Tambahkan titik beban dapur ke sirkuit penerangan
  const sirkuitPenerangan = unit.sirkuitListrik.find((c) => c.penerangan);
  assert.ok(sirkuitPenerangan);
  (sirkuitPenerangan.titikBeban as any[]).push({
    id: 'tb-dapur-ilegal',
    jenis: 'outlet',
    ruangan: 'r-dapur',
    vaNominal: 1200,
    posisi: [1, 1, 1],
    kontrolSlotId: null,
  });

  const hasil = auditPuilUnit(unit);
  assert.equal(hasil.lulus, false);
  const e02 = hasil.temuanKritis.find((t) => t.kode === 'E02');
  assert.ok(e02, 'E02 harus muncul sebagai kritis');
});

test('F028 kriteria: audit klaster menghasilkan statistik distribusi dan berjalan < 200ms untuk 50 unit', () => {
  const units: UnitRumah[] = [];
  for (let i = 1; i <= 50; i++) {
    const overrides: SpesifikasiUnit['override'] =
      i === 5
        ? [
            {
              op: 'ubah',
              path: 'sirkuitListrik/c-penerangan/mcbAmpere',
              nilai: 25,
              alasan: 'test',
            },
          ]
        : [];
    const { unit } = instansiasiUnit(tpl, buatSpec(`unit-${i}`, i, overrides));
    units.push(unit);
  }

  const t0 = performance.now();
  const laporan = auditPuilKlaster(units);
  const t1 = performance.now();

  assert.equal(laporan.totalUnit, 50);
  assert.equal(laporan.unitGagal, 1);
  assert.equal(laporan.unitLulus, 49);
  assert.equal(laporan.distribusiTemuan.E01_kritis, 1);
  assert.equal(laporan.disclaimer, DISCLAIMER_PUIL);
  assert.equal(t1 - t0 < 200, true, `Audit 50 unit harus cepat, memakan waktu ${(t1 - t0).toFixed(1)} ms`);
});
