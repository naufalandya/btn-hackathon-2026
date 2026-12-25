/**
 * F056 — Pencahayaan Alami & Ventilasi Silang.
 *
 * Menganalisis pencahayaan alami dan ventilasi pasif berdasarkan geometri denah dan bukaan:
 * 1. Menghitung rasio luas bukaan terhadap luas lantai per ruangan (standar SNI 03-6575-2001 & PUPR ≥ 10%).
 * 2. Mendeteksi potensi ventilasi silang (cross-ventilation) dari sudut hadap dinding bukaan.
 * 3. Menghitung dampak override renovasi yang menutup bukaan (memicu risiko gabungan: termal, gas, jamur).
 * 4. Estimasi tingkat lux pencahayaan alami per jam menggunakan posisi elevasi matahari F016.
 * 5. Rekomendasi intervensi fisik murah dan realistis bagi rumah MBR (roster, jalusi, bovenlicht).
 */

import type { UnitRumah } from './schema.ts';
import { hitungPosisiMatahari } from './iklim.ts';

export interface EvaluasiRuanganVentilasi {
  ruanganId: string;
  namaRuangan: string;
  luasLantaiM2: number;
  totalLuasJendelaM2: number;
  rasioBukaanPersen: number; // (totalLuasJendela / luasLantai) * 100
  memenuhiStandarBukaan: boolean; // Standar ≥ 10%
  punyaVentilasiSilang: boolean;
  jumlahArahBukaan: number;
  perkiraanLuxSiang: number; // Lux alami pada tengah hari cerah
  hematLampuSiang: boolean; // Lux ≥ 150 lux sehingga lampu tidak perlu menyala
  catatanRisiko: string[];
  rekomendasiMbr: string[];
}

export interface HasilAuditPencahayaanVentilasi {
  unitId: string;
  skorVentilasiPencahayaan: number; // 0..100
  ruangan: EvaluasiRuanganVentilasi[];
  ruanganTanpaVentilasiSilang: string[];
  ruanganBukaanKurang: string[];
  adaRisikoBukaanDitutup: boolean;
  catatanRisikoGabungan: string[];
}

/**
 * Menghitung luas poligon 2D lantai ruangan dalam meter persegi.
 */
function hitungLuasPolygonM2(polygon: readonly (readonly [number, number])[]): number {
  if (polygon.length < 3) return 0;
  let a = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i]!;
    const q = polygon[(i + 1) % polygon.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

/**
 * Melakukan audit pencahayaan alami dan ventilasi untuk seluruh ruangan di satu unit rumah.
 */
export function auditPencahayaanVentilasi(unit: UnitRumah): HasilAuditPencahayaanVentilasi {
  const hasilRuangan: EvaluasiRuanganVentilasi[] = [];
  const ruanganTanpaVentilasiSilang: string[] = [];
  const ruanganBukaanKurang: string[] = [];
  let totalSkor = 0;
  let ruanganTerhitung = 0;

  // Cek apakah ada bukaan yang ditutup oleh catatan penyimpangan / override
  const catatanBukaanDitutup =
    (unit.catatanPenyimpangan && /tutup.*jendela|hilang.*ventilasi|renovasi.*tembok/i.test(unit.catatanPenyimpangan)) ||
    false;

  for (const r of unit.ruangan) {
    if (r.fungsi === 'luar' || r.fungsi === 'teras') continue;

    const luasLantai = hitungLuasPolygonM2(r.polygon) || 1.0;

    // Cari seluruh bukaan (jendela dan pintu) yang terhubung ke ruangan ini
    const bukaanTerkait = unit.bukaan.filter(
      (b) => b.dariRuangan === r.id || b.keRuangan === r.id,
    );

    // Hitung total luas jendela eksternal (menghadap luar)
    let luasJendelaM2 = 0;
    const orientasiDindingBukaan = new Set<string>();

    for (const b of bukaanTerkait) {
      const keLuar = b.dariRuangan === 'luar' || b.keRuangan === 'luar';
      if (b.tipe === 'jendela') {
        const luas = b.lebarM * (b.tinggiM ?? 1.2);
        luasJendelaM2 += luas;
      }

      // Ventilasi silang mensyaratkan bukaan udara luar (jendela atau pintu ke luar)
      // Pintu dalam yang tertutup tidak memberi ventilasi silang tanpa roster
      if (keLuar || b.tipe === 'jendela') {
        const orientasi =
          b.posisi[0] <= 0.2
            ? 'barat'
            : b.posisi[0] >= 5.8
              ? 'timur'
              : b.posisi[1] <= 0.2
                ? 'selatan'
                : 'utara';
        orientasiDindingBukaan.add(orientasi);
      }
    }

    const rasioBukaanPersen = Math.round((luasJendelaM2 / luasLantai) * 1000) / 10;
    // Standar SNI 03-6575-2001: Minimal 10% luas lantai untuk ruang hunian
    const ambang = r.fungsi === 'kamar_mandi' ? 5.0 : 10.0;
    const memenuhiStandarBukaan = rasioBukaanPersen >= ambang;

    // Ventilasi silang membutuhkan minimal 2 arah bukaan berbeda
    const punyaVentilasiSilang = orientasiDindingBukaan.size >= 2;

    const catatanRisiko: string[] = [];
    const rekomendasiMbr: string[] = [];

    if (!memenuhiStandarBukaan) {
      ruanganBukaanKurang.push(r.id);
      catatanRisiko.push(`Rasio bukaan jendela (${rasioBukaanPersen}%) di bawah standar rekomendasi SNI (≥ 10%).`);
      rekomendasiMbr.push('Pasang roster beton/keramik tambahan di atas kosen pintu atau dinding atas.');
    }

    if (!punyaVentilasiSilang) {
      ruanganTanpaVentilasiSilang.push(r.id);
      catatanRisiko.push('Tidak memiliki ventilasi silang (aliran udara satu arah/stagnan).');
      rekomendasiMbr.push('Buka lubang kisi jalusi ventilasi silang ke koridor atau ruangan sebelah.');
    }

    if (r.fungsi === 'kamar_mandi' && !punyaVentilasiSilang) {
      rekomendasiMbr.push('Pasang exhaust fan dinding 20W untuk mencegah kelembapan tinggi dan jamur.');
    }

    // Estimasi lux siang (jam 12:00) menggunakan posisi matahari
    const posMatahari = hitungPosisiMatahari(unit.alamat.lintang ?? -6.24, unit.alamat.bujur ?? 106.99, 80, 12.0);
    const luxLuar = 70000 * Math.sin(posMatahari.elevasiDerajat * (Math.PI / 180));
    // Daylight factor penetrasi sederhana
    const daylightFactor = Math.min(0.08, (rasioBukaanPersen / 100) * 0.4);
    const perkiraanLuxSiang = Math.round(luxLuar * daylightFactor);
    const hematLampuSiang = perkiraanLuxSiang >= 150;

    // Hitung subskor ruangan (0..100)
    let skorRuangan = 100;
    if (!memenuhiStandarBukaan) skorRuangan -= 35;
    if (!punyaVentilasiSilang) skorRuangan -= 25;
    if (!hematLampuSiang) skorRuangan -= 15;
    if (skorRuangan < 0) skorRuangan = 0;

    totalSkor += skorRuangan;
    ruanganTerhitung += 1;

    hasilRuangan.push({
      ruanganId: r.id,
      namaRuangan: r.nama,
      luasLantaiM2: Math.round(luasLantai * 10) / 10,
      totalLuasJendelaM2: Math.round(luasJendelaM2 * 100) / 100,
      rasioBukaanPersen,
      memenuhiStandarBukaan,
      punyaVentilasiSilang,
      jumlahArahBukaan: orientasiDindingBukaan.size,
      perkiraanLuxSiang,
      hematLampuSiang,
      catatanRisiko,
      rekomendasiMbr,
    });
  }

  let skorTotal = ruanganTerhitung > 0 ? Math.round(totalSkor / ruanganTerhitung) : 50;
  const catatanRisikoGabungan: string[] = [];

  // Aturan 3: Override yang menutup bukaan menurunkan skor dan memicu risiko gabungan
  if (catatanBukaanDitutup) {
    skorTotal = Math.max(20, skorTotal - 30);
    catatanRisikoGabungan.push(
      'RISIKO GABUNGAN TERDETEKSI: Penutupan bukaan/jendela akibat penambahan bangunan tanpa perencanaan.',
      '- Risiko Termal (F051): Panas terperangkap tanpa pelepasan konvektif alami.',
      '- Risiko Gas LPG (F031): Akumulasi konsentrasi gas berbahaya saat regulator bocor.',
      '- Risiko Jamur & Kualitas Udara (F053): Kelembapan tinggi dan sirkulasi stagnan.',
    );
  }

  return {
    unitId: unit.unitId,
    skorVentilasiPencahayaan: skorTotal,
    ruangan: hasilRuangan,
    ruanganTanpaVentilasiSilang,
    ruanganBukaanKurang,
    adaRisikoBukaanDitutup: Boolean(catatanBukaanDitutup),
    catatanRisikoGabungan,
  };
}

/**
 * Estimasi lux pencahayaan alami ruangan pada jam tertentu (0..24).
 */
export function estimasiPencahayaanAlamiJam(
  unit: UnitRumah,
  ruanganId: string,
  jamDesimal: number,
): { jamDesimal: number; elevasiDerajat: number; luxAlami: number; butuhLampuListrik: boolean } {
  const r = unit.ruangan.find((x) => x.id === ruanganId);
  const luasLantai = r ? hitungLuasPolygonM2(r.polygon) : 10;
  const jendela = unit.bukaan.filter(
    (b) => (b.dariRuangan === ruanganId || b.keRuangan === ruanganId) && b.tipe === 'jendela',
  );

  let luasJendela = 0;
  for (const j of jendela) luasJendela += j.lebarM * (j.tinggiM ?? 1.2);

  const rasio = luasJendela / (luasLantai || 1);
  const pos = hitungPosisiMatahari(unit.alamat.lintang ?? -6.24, unit.alamat.bujur ?? 106.99, 80, jamDesimal);

  if (!pos.matahariTerbit || pos.elevasiDerajat <= 0) {
    return { jamDesimal, elevasiDerajat: pos.elevasiDerajat, luxAlami: 0, butuhLampuListrik: true };
  }

  const luxLuar = 70000 * Math.sin(pos.elevasiDerajat * (Math.PI / 180));
  const luxAlami = Math.round(luxLuar * Math.min(0.08, rasio * 0.4));
  const butuhLampuListrik = luxAlami < 150;

  return {
    jamDesimal,
    elevasiDerajat: pos.elevasiDerajat,
    luxAlami,
    butuhLampuListrik,
  };
}
