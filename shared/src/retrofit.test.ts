import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '@sigap/fixtures';
import { instansiasiUnit, type SpesifikasiUnit } from './instantiate.ts';
import { rekomendasikanRetrofit, KATALOG_RETROFIT_TERMAL, validasiBeforeAfterRetrofit } from './retrofit.ts';

const specDasar: SpesifikasiUnit = {
  unitId: 'BTN-TEST-001',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.98 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP', tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

test('F054: katalog retrofit termal memuat opsi intervensi pasif tropis', () => {
  assert.ok(KATALOG_RETROFIT_TERMAL.length >= 6);
  for (const item of KATALOG_RETROFIT_TERMAL) {
    assert.ok(item.biayaEstimasiIdr > 0);
    assert.ok(item.penurunanSuhuMinC > 0);
    assert.ok(item.penurunanSuhuMaxC >= item.penurunanSuhuMinC);
    // Aturan 1: Catatan wajib memuat kata "perkiraan"
    assert.match(item.catatanPerkiraan.toLowerCase(), /perkiraan/);
  }
});

test('F054 aturan 2: rekomendasi diurutkan berdasarkan dampak per rupiah (efisiensi)', () => {
  const inst = instansiasiUnit(TIPE36_V1, { ...specDasar, orientasiUtaraDerajat: 90 });
  const hasil = rekomendasikanRetrofit(inst.unit, { orientasiDerajat: 90 });

  assert.ok(hasil.rekomendasi.length >= 4);

  // Periksa urutan efisiensi per rupiah (menurun)
  for (let i = 0; i < hasil.rekomendasi.length - 1; i++) {
    const curr = hasil.rekomendasi[i]!;
    const next = hasil.rekomendasi[i + 1]!;
    if (curr.id !== 'ret-pemulihan-ventilasi' && next.id !== 'ret-pemulihan-ventilasi') {
      assert.ok(
        curr.efisiensiPerRupiah >= next.efisiensiPerRupiah,
        `Efisiensi ${curr.nama} (${curr.efisiensiPerRupiah}) harus >= ${next.nama} (${next.efisiensiPerRupiah})`,
      );
    }
  }
});

test('F054 aturan 3: intervensi yang butuh izin struktur ditandai terpisah', () => {
  const silang = KATALOG_RETROFIT_TERMAL.find((i) => i.id === 'ret-ventilasi-silang')!;
  assert.equal(silang.butuhIzinStruktur, true);

  const coolRoof = KATALOG_RETROFIT_TERMAL.find((i) => i.id === 'ret-cool-roof')!;
  assert.equal(coolRoof.butuhIzinStruktur, false);
});

test('F054 aturan 4: unit dengan ventilasi dihapus/kurang mendapat prioritas teratas', () => {
  // Instansiasi unit dengan override menghapus 3 ventilasi
  const inst = instansiasiUnit(TIPE36_V1, {
    ...specDasar,
    override: [
      { op: 'hapus', path: 'bukaan/b-vent-tamu-1' },
      { op: 'hapus', path: 'bukaan/b-vent-tamu-2' },
      { op: 'hapus', path: 'bukaan/b-vent-km1' },
    ],
  });

  const hasil = rekomendasikanRetrofit(inst.unit, { orientasiDerajat: 0 });
  assert.ok(hasil.rekomendasi.length > 0);

  // Item pertama wajib pemulihan ventilasi
  assert.equal(hasil.rekomendasi[0]!.id, 'ret-pemulihan-ventilasi');
  assert.match(hasil.rekomendasi[0]!.alasanPrioritas ?? '', /Prioritas #1/);
});

test('F054 kriteria: orientasi fasad barat memicu rekomendasi sun shading', () => {
  // 1. Orientasi Barat (270 derajat) -> memicu shading
  const instBarat = instansiasiUnit(TIPE36_V1, { ...specDasar, orientasiUtaraDerajat: 270 });
  const hasilBarat = rekomendasikanRetrofit(instBarat.unit, { orientasiDerajat: 270 });
  const adaShading = hasilBarat.rekomendasi.some((r) => r.id === 'ret-shading-barat');
  assert.equal(adaShading, true);

  // 2. Orientasi Utara (0 derajat) -> tidak memicu shading barat
  const instUtara = instansiasiUnit(TIPE36_V1, { ...specDasar, orientasiUtaraDerajat: 0 });
  const hasilUtara = rekomendasikanRetrofit(instUtara.unit, { orientasiDerajat: 0 });
  const adaShadingUtara = hasilUtara.rekomendasi.some((r) => r.id === 'ret-shading-barat');
  assert.equal(adaShadingUtara, false);
});

test('F054 aturan 5: paket standar developer dan simulasi KPR BTN terbentuk', () => {
  const inst = instansiasiUnit(TIPE36_V1, specDasar);
  const hasil = rekomendasikanRetrofit(inst.unit);

  assert.ok(hasil.paketStandarDeveloper.biayaIdr > 0);
  assert.ok(hasil.paketStandarDeveloper.itemIds.length >= 2);
  assert.ok(hasil.simulasiKprRenovasiBtn.angsuranBulananIdr > 0);
  assert.equal(hasil.simulasiKprRenovasiBtn.tenorTahun, 5);
});

// ============================================================================
// F055: VALIDASI BEFORE/AFTER RETROFIT
// ============================================================================

test('F055 aturan 2: periode kurang dari 14 hari ditandai data_tidak_memadai', () => {
  const hasil = validasiBeforeAfterRetrofit({
    unitId: 'BTN-TEST-001',
    sebelum: { jumlahHari: 10, rataRataJamDiAtas30PerHari: 8.5, rataRataSuhuLuarC: 32.5 },
    sesudah: { jumlahHari: 14, rataRataJamDiAtas30PerHari: 4.0, rataRataSuhuLuarC: 32.0 },
  });

  assert.equal(hasil.statusValidasi, 'data_tidak_memadai');
  assert.match(hasil.alasanStatus!, /kurang dari ambang batas validasi 14 hari/i);
});

test('F055 aturan 1, 3, 4, 5: validasi 14 hari memuat normalisasi cuaca, rentang keyakinan, dan unit kontrol', () => {
  const hasil = validasiBeforeAfterRetrofit({
    unitId: 'BTN-TEST-001',
    sebelum: { jumlahHari: 15, rataRataJamDiAtas30PerHari: 8.2, rataRataSuhuLuarC: 33.0 },
    sesudah: { jumlahHari: 16, rataRataJamDiAtas30PerHari: 3.8, rataRataSuhuLuarC: 32.0 }, // Cuaca luar lebih sejuk 1°C
    unitKontrol: {
      unitId: 'BTN-TETANGGA-002',
      jamSebelum: 8.4,
      jamSesudah: 7.9, // Turun 0.5 jam semata karena cuaca
    },
  });

  assert.equal(hasil.statusValidasi, 'valid_memadai');
  // Aturan 3 & 4: Pengurangan jam di atas 30 per hari dalam rentang keyakinan
  assert.ok(hasil.penguranganJamDiAtas30PerHari.median > 0);
  assert.ok(hasil.penguranganJamDiAtas30PerHari.min < hasil.penguranganJamDiAtas30PerHari.median);
  assert.ok(hasil.penguranganJamDiAtas30PerHari.maks > hasil.penguranganJamDiAtas30PerHari.median);
  assert.ok(hasil.persentasePenurunan > 40);

  // Aturan 5: Analisis unit kontrol didukung
  assert.ok(hasil.efekUnitKontrol !== undefined);
  assert.equal(hasil.efekUnitKontrol?.unitKontrolId, 'BTN-TETANGGA-002');
  assert.ok(hasil.efekUnitKontrol!.penurunanBersihTerisolasi > 0);
  assert.match(hasil.kesimpulanAudit, /Paket retrofit terbukti menurunkan/i);
});
