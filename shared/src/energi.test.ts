import test from 'node:test';
import assert from 'node:assert/strict';
import {
  disagregasiBebanListrik,
  analisisTandaTanganBeban,
  deteksiPemborosanEnergi,
  hitungProyeksiTagihan,
  evaluasiTokenPrabayar,
  getTarifPerKwh,
  type SampelDayaWaktu,
} from './energi.ts';
import { instansiasiUnit } from './instantiate.ts';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';

const specBaku = {
  unitId: 'unit-energi-01',
  templateId: 'tipe36-v1',
  templateVersi: '1.0.0',
  alamat: { cluster: 'Uji', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: -6.24, bujur: 106.99 },
  orientasiUtaraDerajat: 0,
  cermin: false,
  override: [],
  catatanPenyimpangan: null,
  kepemilikan: { statusSubsidi: 'FLPP' as const, tanggalAkad: '2024-03-11', lockTahun: 5, jumlahPenghuni: 4 },
};

// ============================================================================
// F071: DISAGREGASI BEBAN LISTRIK
// ============================================================================

test('F071 aturan 1 & 3: disagregasi sirkuit as-built akurat dan ditampilkan dalam rupiah', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specBaku);
  const totalWatt = 500;
  const durasiJam = 2; // 1 kWh

  const hasil = disagregasiBebanListrik(unit, totalWatt, durasiJam);

  assert.equal(hasil.totalEnergiKwh, 1.0, '500 W x 2 jam = 1 kWh');
  assert.equal(hasil.tarifPerKwh, 1444.7, 'Tarif 1300 VA nonsubsidi');
  assert.equal(hasil.totalBiayaRupiah, 1445, '1 kWh x 1444.7 = ~1445 Rp');
  assert.ok(hasil.perSirkuit.length >= 2, 'Memiliki minimal 2 sirkuit as-built');

  // Total biaya sirkuit mendekati total biaya rumah
  const totalBiayaSirkuit = hasil.perSirkuit.reduce((acc, s) => acc + s.biayaRupiah, 0);
  assert.ok(Math.abs(totalBiayaSirkuit - hasil.totalBiayaRupiah) <= 5);
});

test('F071 aturan 2 & 4: minimal 3 jenis alat dikenali dari tanda tangan beban & kulkas bermasalah', () => {
  const now = Date.now();
  // Simulasikan sampel: Kulkas 80W menyala terus menerus selama 70 menit (> 60 menit memanjang)
  const sampel: SampelDayaWaktu[] = [];
  for (let m = 0; m <= 70; m += 10) {
    sampel.push({ ts: now + m * 60 * 1000, watt: 85 });
  }
  // Tambah titik setrika (420W)
  sampel.push({ ts: now + 80 * 60 * 1000, watt: 420 });
  sampel.push({ ts: now + 85 * 60 * 1000, watt: 420 });

  // Tambah lonjakan pompa air (delta 180W mendadak mencapai 300W)
  sampel.push({ ts: now + 90 * 60 * 1000, watt: 100 });
  sampel.push({ ts: now + 91 * 60 * 1000, watt: 290 });

  const ttd = analisisTandaTanganBeban(sampel);
  assert.equal(ttd.kulkas.terdeteksi, true, 'Kulkas terdeteksi');
  assert.equal(ttd.kulkas.siklusMemanjang, true, 'Kulkas siklus memanjang > 60 menit terdeteksi');
  assert.equal(ttd.setrika.terdeteksi, true, 'Setrika terdeteksi');
  assert.equal(ttd.pompaAir.terdeteksi, true, 'Pompa air terdeteksi');

  // Tes disagregasi memastikan kategori 'lain_lain' ada dan tidak dipaksakan
  const { unit } = instansiasiUnit(TIPE36_V1, specBaku);
  const hasil = disagregasiBebanListrik(unit, 800, 1, sampel);
  assert.ok(hasil.perKategori.some((k) => k.kategori === 'kulkas'));
  assert.ok(hasil.perKategori.some((k) => k.kategori === 'setrika'));
  assert.ok(hasil.perKategori.some((k) => k.kategori === 'pompa_air'));
  assert.ok(hasil.perKategori.some((k) => k.kategori === 'lain_lain'), 'Kategori lain_lain tersedia');
});

test('F071 aturan 5: konsumsi ruangan ditandai estimasi jika sirkuit melayani lebih dari satu ruangan', () => {
  const { unit } = instansiasiUnit(TIPE36_V1, specBaku);
  const hasil = disagregasiBebanListrik(unit, 600, 1);

  // Pada tipe 36, sirkuit penerangan biasanya melayani ruang tamu, dapur, kamar tidur
  const adaEstimasi = hasil.perRuangan.some((r) => r.isEstimasi);
  assert.equal(adaEstimasi, true, 'Ruangan dengan sirkuit bersama ditandai isEstimasi = true');
});

// ============================================================================
// F072: BASELINE & DETEKSI PEMBOROSAN
// ============================================================================

test('F072 pola 1 & 2: beban_saat_kosong dan standby_tinggi terdeteksi dengan estimasi rupiah', () => {
  // Mode pergi dengan beban 120 W
  const hasilPergi = deteksiPemborosanEnergi({
    dayaSaatIniWatt: 120,
    modeRumah: 'pergi',
    jamLokal: 14.0,
    hariHistorisTersedia: 15,
  });

  assert.equal(hasilPergi.adaPemborosan, true);
  assert.ok(hasilPergi.temuan.some((t) => t.pola === 'beban_saat_kosong'));
  assert.ok(hasilPergi.totalEstimasiRupiahPerBulan > 0);
  assert.equal(hasilPergi.statusBaseline, 'baseline_penuh_14_hari');
  assert.equal(hasilPergi.tenantOnly, true, 'Privasi penghuni terjaga');

  // Standby tinggi malam hari jam 02:00 beban 110 W
  const hasilMalam = deteksiPemborosanEnergi({
    dayaSaatIniWatt: 110,
    modeRumah: 'tidur',
    jamLokal: 2.5,
    hariHistorisTersedia: 5,
  });

  assert.equal(hasilMalam.statusBaseline, 'ambang_statis_sementara', 'Di bawah 14 hari memakai ambang statis');
  assert.ok(hasilMalam.temuan.some((t) => t.pola === 'standby_tinggi'));
});

test('F072 pola 3: pompa_sering_nyala diteruskan ke F062 kebocoran pipa', () => {
  const hasil = deteksiPemborosanEnergi({
    dayaSaatIniWatt: 300,
    modeRumah: 'di_rumah',
    jamLokal: 11.0,
    frekuensiPompaPerJam: 12, // 12 kali per jam
  });

  const temuanPompa = hasil.temuan.find((t) => t.pola === 'pompa_sering_nyala');
  assert.ok(temuanPompa !== undefined);
  assert.equal(temuanPompa?.forwardKeF062, true, 'Diteruskan ke F062 deteksi kebocoran pipa');
});

test('F072 pola 5: penerangan_siang ditandai sebagai cacat desain bukaan alami, bukan menyalahkan penghuni', () => {
  const hasil = deteksiPemborosanEnergi({
    dayaSaatIniWatt: 200,
    modeRumah: 'di_rumah',
    jamLokal: 12.0, // Tengah hari
    sirkuitPeneranganWatt: 60,
    luxPencahayaanAlami: 350, // Di luar terang
  });

  const temuanLampu = hasil.temuan.find((t) => t.pola === 'penerangan_siang');
  assert.ok(temuanLampu !== undefined);
  assert.equal(temuanLampu?.cacatDesainBukanPenghuni, true, 'Bukan menyalahkan kebiasaan penghuni');
  assert.match(temuanLampu!.rekomendasi, /roster|bovenlicht/i);
});

// ============================================================================
// F073: PROYEKSI TAGIHAN & ANGGARAN
// ============================================================================

test('F073 aturan 1 & 2: proyeksi tagihan memakai pola akhir pekan dan memberi peringatan bertingkat', () => {
  const hasil = hitungProyeksiTagihan({
    pengeluaranSampaiSaatIniRp: 115000,
    anggaranBulananRp: 150000, // Anggaran Rp 150.000
    hariKe: 20,
    rataRataHarianKerjaKwh: 3.0,
    rataRataHarianAkhirPekanKwh: 4.5, // Akhir pekan 1.5x lebih tinggi
    sisaHariKerja: 7,
    sisaHariAkhirPekan: 3,
  });

  // 115.000 / 150.000 = 76.6% -> ambang_75
  assert.equal(hasil.statusAmbangAnggaran, 'ambang_75');
  assert.ok(hasil.proyeksiAkhirBulan.medianRupiah > hasil.pengeluaranSampaiSaatIniRupiah);
  assert.ok(hasil.proyeksiAkhirBulan.minRupiah < hasil.proyeksiAkhirBulan.medianRupiah);
  assert.ok(hasil.proyeksiAkhirBulan.maksRupiah > hasil.proyeksiAkhirBulan.medianRupiah);

  // Saran terurut berdasarkan rupiah yang bisa dihemat
  for (let i = 0; i < hasil.saranPenghematanTerurut.length - 1; i++) {
    assert.ok(
      hasil.saranPenghematanTerurut[i]!.potensiHematRupiahPerBulan >=
        hasil.saranPenghematanTerurut[i + 1]!.potensiHematRupiahPerBulan,
      'Saran wajib terurut dari potensi hemat rupiah terbesar',
    );
  }
});

test('F073 aturan 5: mode prabayar menampilkan hari tersisa', () => {
  const hasil = hitungProyeksiTagihan({
    pengeluaranSampaiSaatIniRp: 50000,
    anggaranBulananRp: 150000,
    hariKe: 10,
    rataRataHarianKerjaKwh: 3.5,
    rataRataHarianAkhirPekanKwh: 4.2,
    sisaHariKerja: 14,
    sisaHariAkhirPekan: 6,
    isPrabayar: true,
    sisaSaldoKwh: 18.5,
  });

  assert.ok(hasil.hariTersisaPrabayar !== undefined);
  assert.ok(hasil.hariTersisaPrabayar! > 4 && hasil.hariTersisaPrabayar! < 6);
});

// ============================================================================
// F074: TOKEN PRABAYAR & PERINGATAN HABIS
// ============================================================================

test('F074 aturan 1, 2, 5: evaluasi token prabayar memicu peringatan berjenjang dan mode hemat baterai', () => {
  // Konsumsi harian rata-rata 3.5 kWh
  const konsumsi7Hari = [3.4, 3.6, 3.5, 3.2, 3.8, 3.5, 3.5];

  // Kasus 1: Sisa 9.0 kWh -> ~2.5 hari -> waspada_3_hari
  const res3Hari = evaluasiTokenPrabayar({ sisaKwh: 9.0, konsumsi7HariKwh: konsumsi7Hari });
  assert.equal(res3Hari.tingkatPeringatan, 'waspada_3_hari');
  assert.equal(res3Hari.aktifkanModeHematBateraiProaktif, false);

  // Kasus 2: Sisa 2.8 kWh -> ~0.8 hari (< 24 jam) -> siaga_1_hari & proaktif mode hemat baterai
  const res1Hari = evaluasiTokenPrabayar({ sisaKwh: 2.8, konsumsi7HariKwh: konsumsi7Hari });
  assert.equal(res1Hari.tingkatPeringatan, 'siaga_1_hari');
  assert.equal(res1Hari.aktifkanModeHematBateraiProaktif, true, 'Mode hemat baterai proaktif aktif');

  // Kasus 3: Sisa 0.7 kWh -> ~0.2 hari (~4.8 jam) -> darurat_6_jam
  const res6Jam = evaluasiTokenPrabayar({ sisaKwh: 0.7, konsumsi7HariKwh: konsumsi7Hari });
  assert.equal(res6Jam.tingkatPeringatan, 'darurat_6_jam');
  assert.equal(res6Jam.aktifkanModeHematBateraiProaktif, true);

  // Aturan 5: Disclaimer kejujuran metrik ada
  assert.ok(res6Jam.disclaimer.toLowerCase().includes('bukan pembacaan langsung'));
});
