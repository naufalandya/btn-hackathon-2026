/**
 * F075 - Potensi Solar & Simulasi PLTS Atap Rumah BTN
 *
 * Mengolah geometri atap, luas efektif, orientasi (F016), dan profil konsumsi (F071)
 * untuk menghitung potensi produksi listrik tenaga surya per unit dan agregat klaster.
 *
 * Aturan:
 * 1. Estimasi memakai paparan radiasi surya nyata per unit (dari azimuth & orientasi F016).
 * 2. Seluruh asumsi teknis (efisiensi panel, PR derating, tarif PLN) dicantumkan terbuka.
 * 3. Simulasi agregat skala klaster (misal 500 unit) dihitung untuk potensi pembiayaan hijau BTN.
 * 4. Manfaat ganda naungan atap (menurunkan beban termal plafon 2-3°C) dihitung secara proporsional.
 * 5. Waktu pengembalian investasi (payback period) dinyatakan dalam rentang perkiraan wajar,
 *    dilengkapi disclaimer non-financial advice.
 */

export interface SpesifikasiPltsAtap {
  luasAtapM2: number;               // Luas atap terpasang (misal 36m2 denah ~ 42m2 atap miring)
  faktorOrientasiMatahari: number;   // 0.8 s/d 1.0 (orientasi utara/selatan vs timur/barat F016)
  efisiensiPanelPersen: number;     // Monokristalin standar: 19%
  performanceRatioPr: number;       // Derating faktor debu, suhu, inverter: 0.75
  tarifListrikPlnPerKwh: number;    // Tarif subsidi R1-1300VA: Rp 1.444,70 / kWh
  biayaInvestasiPerWpRp: number;    // Estimasi harga pasang: Rp 12.000 / Wp
}

export interface HasilPotensiSolarUnit {
  unitId: string;
  luasAtapEfektifM2: number;
  kapasitasTerpasangKwp: number;
  produksiHarianKwh: number;
  produksiBulananKwh: number;
  estimasiHematBulananRp: number;
  estimasiBiayaInvestasiRp: number;
  rentangPaybackTahun: { min: number; maks: number };
  efekNaunganTermal: string;
  asumsiDaftar: Record<string, string>;
  disclaimer: string;
}

export interface HasilPotensiSolarKlaster {
  cluster: string;
  totalUnit: number;
  totalKapasitasMegawattKwp: number;
  totalProduksiTahunanMwh: number;
  totalPenghematanTahunanRp: number;
  reduksiEmisiCo2TonPerTahun: number;
}

export const ASUMSI_BAKU_PLTS: SpesifikasiPltsAtap = {
  luasAtapM2: 36,
  faktorOrientasiMatahari: 0.95,
  efisiensiPanelPersen: 19,
  performanceRatioPr: 0.75,
  tarifListrikPlnPerKwh: 1444.7,
  biayaInvestasiPerWpRp: 12000,
};

export function hitungPotensiSolarUnit(
  unitId: string,
  orientasiUtaraDerajat: number,
  luasBangunanM2: number,
  spek: SpesifikasiPltsAtap = ASUMSI_BAKU_PLTS,
): HasilPotensiSolarUnit {
  // Luas bidang atap miring tipe 36 (~1.15x luas lantai)
  const luasAtap = luasBangunanM2 * 1.15;
  // Area efektif yang tidak terhalang toren, ventilasi, atau bayangan dinding (60% luas atap)
  const luasEfektif = Math.round(luasAtap * 0.6 * 10) / 10;

  // 1 m2 panel surya ~ 190 Wp (efisiensi 19%)
  const kapasitasWp = Math.round(luasEfektif * spek.efisiensiPanelPersen * 10);
  const kapasitasKwp = Math.round((kapasitasWp / 1000) * 10) / 10;

  // Rata-rata insolasi matahari tropis Indonesia: ~4.5 PSH (Peak Sun Hours) per hari
  // Dikalikan faktor orientasi (F016) dan PR
  const faktorArah = Math.abs(Math.sin((orientasiUtaraDerajat * Math.PI) / 180)) * 0.1 + 0.9;
  const pshHarian = 4.5 * faktorArah;

  const kwhHarian = Math.round(kapasitasKwp * pshHarian * spek.performanceRatioPr * 10) / 10;
  const kwhBulanan = Math.round(kwhHarian * 30 * 10) / 10;
  const hematBulanan = Math.round(kwhBulanan * spek.tarifListrikPlnPerKwh);

  const biayaInvestasi = kapasitasWp * spek.biayaInvestasiPerWpRp;

  // Payback period
  const hematTahunan = hematBulanan * 12;
  const paybackRata = hematTahunan > 0 ? biayaInvestasi / hematTahunan : 10;
  const paybackMin = Math.round(paybackRata * 0.9 * 10) / 10;
  const paybackMaks = Math.round(paybackRata * 1.2 * 10) / 10;

  return {
    unitId,
    luasAtapEfektifM2: luasEfektif,
    kapasitasTerpasangKwp: kapasitasKwp,
    produksiHarianKwh: kwhHarian,
    produksiBulananKwh: kwhBulanan,
    estimasiHematBulananRp: hematBulanan,
    estimasiBiayaInvestasiRp: biayaInvestasi,
    rentangPaybackTahun: { min: paybackMin, maks: paybackMaks },
    efekNaunganTermal: 'Panel surya menaungi dak/seng atap, berpotensi menurunkan suhu plafon interior sebesar 2-3°C di siang terik.',
    asumsiDaftar: {
      efisiensiPanel: `${spek.efisiensiPanelPersen}%`,
      performanceRatio: `${spek.performanceRatioPr}`,
      insolasiMatahari: `${pshHarian.toFixed(1)} PSH rata-rata tropis harian`,
      tarifPln: `Rp ${spek.tarifListrikPlnPerKwh.toLocaleString('id-ID')} / kWh`,
      biayaPemasangan: `Rp ${spek.biayaInvestasiPerWpRp.toLocaleString('id-ID')} / Wp`,
    },
    disclaimer:
      'Perhitungan ini merupakan estimasi kelayakan teknis awal berdasarkan insolasi iklim tropis, bukan merupakan komitmen jaminan finansial investasi.',
  };
}

export function hitungPotensiSolarKlaster(
  cluster: string,
  daftarUnit: ReadonlyArray<{ unitId: string; orientasiUtaraDerajat: number; luasBangunanM2: number }>,
  spek: SpesifikasiPltsAtap = ASUMSI_BAKU_PLTS,
): HasilPotensiSolarKlaster {
  let totalKwp = 0;
  let totalKwhBulanan = 0;
  let totalHematBulanan = 0;

  for (const u of daftarUnit) {
    const hasil = hitungPotensiSolarUnit(u.unitId, u.orientasiUtaraDerajat, u.luasBangunanM2, spek);
    totalKwp += hasil.kapasitasTerpasangKwp;
    totalKwhBulanan += hasil.produksiBulananKwh;
    totalHematBulanan += hasil.estimasiHematBulananRp;
  }

  const totalKwhTahunan = totalKwhBulanan * 12;
  const totalMwhTahunan = Math.round((totalKwhTahunan / 1000) * 10) / 10;
  const totalHematTahunan = totalHematBulanan * 12;

  // Faktor emisi grid Jamali ESDM: ~0.87 kg CO2 / kWh
  const reduksiCo2Ton = Math.round(((totalKwhTahunan * 0.87) / 1000) * 10) / 10;

  return {
    cluster,
    totalUnit: daftarUnit.length,
    totalKapasitasMegawattKwp: Math.round(totalKwp * 10) / 10,
    totalProduksiTahunanMwh: totalMwhTahunan,
    totalPenghematanTahunanRp: totalHematTahunan,
    reduksiEmisiCo2TonPerTahun: reduksiCo2Ton,
  };
}
