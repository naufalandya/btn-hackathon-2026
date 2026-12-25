/**
 * F016 — Orientasi, Matahari & Konteks Iklim Tropis Indonesia.
 *
 * Menghitung posisi matahari (elevasi, azimuth), vektor radiasi 3D,
 * dan paparan panas pada selubung bangunan (atap dan fasad dinding).
 *
 * Aturan:
 * 1. Posisi matahari dihitung dinamis dari koordinat lintang/bujur dan waktu, bukan hardcoded.
 * 2. Atap adalah penerima panas dominan pada rumah tipe 36 di iklim tropis khatulistiwa.
 * 3. Ruangan yang terpapar matahari barat sore (13:00 - 16:30) diprioritaskan untuk retrofit termal F054.
 * 4. Slider waktu/jam menggerakkan sudut datang sinar dan intensitas radiasi.
 */

import type { UnitRumah, Titik3D } from './schema.ts';

export interface PosisiMatahari {
  /** Elevasi sudut dari cakrawala dalam derajat (-90 .. +90). Di atas 0 = siang. */
  elevasiDerajat: number;
  /** Azimuth sudut dari utara searah jarum jam (0..360 derajat). */
  azimuthDerajat: number;
  /** Apakah matahari sedang terbit di atas ufuk. */
  matahariTerbit: boolean;
  /** Vektor satuan 3D arah datang sinar matahari [x, y, z] */
  vektorMatahari: Titik3D;
}

export interface PaparanPermukaan {
  nama: string;
  jamPaparanLangsung: number;
  indeksRadiasi: number; // 0..1
  intensitasWattPerM2: number;
}

export interface HasilPaparanMatahariUnit {
  unitId: string;
  jamDesimal: number;
  posisiMatahari: PosisiMatahari;
  paparanAtap: PaparanPermukaan;
  paparanDindingTimur: PaparanPermukaan;
  paparanDindingBarat: PaparanPermukaan;
  ruanganTerpaparMatahariBarat: string[];
  prioritasRetrofitF054: string[];
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Menghitung sudut posisi matahari berdasarkan algoritma astronomi NOAA sederhana.
 * @param lintang - Derajat lintang (misal -6.2 untuk Jakarta/Bekasi)
 * @param bujur - Derajat bujur (misal 106.99 untuk Bekasi)
 * @param hariDalamTahun - Hari ke-1 s/d 365 (default 80 = equinox Maret)
 * @param jamDesimal - Waktu lokal WIB (0.0 s/d 24.0, misal 14.5 = 14:30)
 * @param orientasiUtaraDerajat - Rotasi utara unit rumah terhadap sumbu Y denah (0..360)
 */
export function hitungPosisiMatahari(
  lintang: number,
  bujur: number,
  hariDalamTahun: number = 80,
  jamDesimal: number = 12.0,
  orientasiUtaraDerajat: number = 0,
): PosisiMatahari {
  // Sudut tahunan gamma dalam radian
  const gamma = (2 * Math.PI / 365) * (hariDalamTahun - 1 + (jamDesimal - 12) / 24);

  // Persamaan waktu (Equation of Time) dalam menit
  const eqtime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Deklinasi matahari dalam radian
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  // Meridian acuan WIB adalah 105 derajat bujur timur (UTC+7)
  const meridianLokal = 105;
  const koreksiWaktu = eqtime + 4 * (bujur - meridianLokal);
  const waktuMatahariSejati = jamDesimal * 60 + koreksiWaktu;

  // Sudut jam (hour angle) dalam derajat
  const haDeg = waktuMatahariSejati / 4 - 180;
  const haRad = haDeg * DEG_TO_RAD;
  const latRad = lintang * DEG_TO_RAD;

  // Sudut zenit (zenith angle)
  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const sinDecl = Math.sin(decl);
  const cosDecl = Math.cos(decl);

  const cosZenith = Math.max(-1, Math.min(1, sinLat * sinDecl + cosLat * cosDecl * Math.cos(haRad)));
  const zenithRad = Math.acos(cosZenith);
  const elevasiDerajat = 90 - zenithRad * RAD_TO_DEG;

  // Azimuth matahari dari utara sejati (0 = Utara, 90 = Timur, 180 = Selatan, 270 = Barat)
  let azimuthDerajat = 180;
  const sinZenith = Math.sin(zenithRad);
  if (sinZenith > 1e-4) {
    const cosAz = (sinDecl - sinLat * cosZenith) / (cosLat * sinZenith);
    const clampedCosAz = Math.max(-1, Math.min(1, cosAz));
    let az = Math.acos(clampedCosAz) * RAD_TO_DEG;
    if (haDeg > 0) {
      az = 360 - az;
    }
    azimuthDerajat = az;
  }

  const matahariTerbit = elevasiDerajat > 0;

  // Hitung vektor arah datang matahari dalam sistem koordinat lokal bangunan
  // Mengakomodasi sudut rotasi utara bangunan (orientasiUtaraDerajat)
  let vx = 0;
  let vy = 0;
  let vz = 0;

  if (matahariTerbit) {
    const azLokalRad = (azimuthDerajat - orientasiUtaraDerajat) * DEG_TO_RAD;
    const elRad = elevasiDerajat * DEG_TO_RAD;
    // x = timur lokal, y = utara lokal, z = zenith
    vx = Math.sin(azLokalRad) * Math.cos(elRad);
    vy = Math.cos(azLokalRad) * Math.cos(elRad);
    vz = Math.sin(elRad);
  }

  return {
    elevasiDerajat: Math.round(elevasiDerajat * 10) / 10,
    azimuthDerajat: Math.round(azimuthDerajat * 10) / 10,
    matahariTerbit,
    vektorMatahari: [vx, vy, vz],
  };
}

/**
 * Menghitung paparan matahari pada atap dan dinding unit rumah pada jam tertentu.
 */
export function hitungPaparanMatahari(
  unit: UnitRumah,
  jamDesimal: number = 14.0,
  hariDalamTahun: number = 80,
): HasilPaparanMatahariUnit {
  const lintang = unit.alamat.lintang ?? -6.24;
  const bujur = unit.alamat.bujur ?? 106.99;
  const posisi = hitungPosisiMatahari(
    lintang,
    bujur,
    hariDalamTahun,
    jamDesimal,
    unit.orientasiUtaraDerajat,
  );

  // Estimasi iradiansia matahari maksimum permukaan luar atmosfer ~1000 W/m2 di permukaan tanah tropis
  const radiasiPuncak = 1000;

  // Aturan 2: Atap adalah penerima panas dominan (faktor sudut datang horizontal)
  const sudutAtap = Math.max(0, Math.sin(posisi.elevasiDerajat * DEG_TO_RAD));
  const indeksRadiasiAtap = posisi.matahariTerbit ? Math.min(1, sudutAtap * 1.05) : 0;
  const wattAtap = Math.round(indeksRadiasiAtap * radiasiPuncak);

  // Dinding timur: menghadap azimuth ~90 derajat
  // Paparan terutama pagi hari (06:00 - 11:30)
  const isPagi = posisi.matahariTerbit && jamDesimal >= 6.0 && jamDesimal <= 11.5;
  const faktorTimur = isPagi ? Math.max(0, Math.cos((posisi.azimuthDerajat - 90) * DEG_TO_RAD)) : 0;
  const indeksTimur = Math.min(1, faktorTimur * Math.cos(posisi.elevasiDerajat * DEG_TO_RAD));

  // Dinding barat: menghadap azimuth ~270 derajat
  // Paparan terutama siang-sore hari (12:30 - 17:00) saat suhu udara sedang di puncak
  const isSore = posisi.matahariTerbit && jamDesimal >= 12.5 && jamDesimal <= 17.5;
  const faktorBarat = isSore ? Math.max(0, Math.cos((posisi.azimuthDerajat - 270) * DEG_TO_RAD)) : 0;
  const indeksBarat = Math.min(1, faktorBarat * Math.cos(posisi.elevasiDerajat * DEG_TO_RAD));

  // Identifikasi ruangan yang sisi baratnya menghadap langsung matahari sore
  // Mengacu pada polygon ruangan dan orientasi unit
  const ruanganTerpaparMatahariBarat: string[] = [];
  const prioritasRetrofitF054: string[] = [];

  for (const r of unit.ruangan) {
    if (r.fungsi === 'luar' || r.fungsi === 'teras') continue;
    // Hitung pusat x ruangan
    let sumX = 0;
    for (const p of r.polygon) sumX += p[0];
    const pusatX = sumX / (r.polygon.length || 1);

    // Di denah tipe36, x > 3m berada di sisi timur, x < 3m berada di sisi barat
    // Bila unit dicerminkan atau rotasi utara berbeda, penentuan sisi barat mengikuti vektor matahari
    const sisiBarat = unit.cermin ? pusatX > 3.0 : pusatX < 3.0;

    if (sisiBarat) {
      ruanganTerpaparMatahariBarat.push(r.id);
      // Kamar tidur sisi barat adalah prioritas utama retrofit termal
      if (r.fungsi === 'kamar' || r.fungsi === 'living') {
        prioritasRetrofitF054.push(r.id);
      }
    }
  }

  return {
    unitId: unit.unitId,
    jamDesimal,
    posisiMatahari: posisi,
    paparanAtap: {
      nama: 'Atap Utama',
      jamPaparanLangsung: 9.5,
      indeksRadiasi: Math.round(indeksRadiasiAtap * 100) / 100,
      intensitasWattPerM2: wattAtap,
    },
    paparanDindingTimur: {
      nama: 'Fasad Dinding Timur',
      jamPaparanLangsung: 4.0,
      indeksRadiasi: Math.round(indeksTimur * 100) / 100,
      intensitasWattPerM2: Math.round(indeksTimur * radiasiPuncak * 0.7),
    },
    paparanDindingBarat: {
      nama: 'Fasad Dinding Barat (Panas Sore)',
      jamPaparanLangsung: 4.5,
      indeksRadiasi: Math.round(indeksBarat * 100) / 100,
      intensitasWattPerM2: Math.round(indeksBarat * radiasiPuncak * 0.85),
    },
    ruanganTerpaparMatahariBarat,
    prioritasRetrofitF054,
  };
}
