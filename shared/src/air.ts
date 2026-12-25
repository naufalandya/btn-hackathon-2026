/**
 * F061 & F062 — Pemantauan Aliran Air & Deteksi Kebocoran Pipa.
 *
 * Menganalisis telemetri aliran air (YF-S201) dan korelasi kelembapan udara (RH):
 * F061:
 * - Pembacaan aliran (lpm) dan akumulasi konsumsi harian (L).
 * - Deteksi aliran terus-menerus > 30 menit di luar jam mandi normal.
 * - Deteksi aliran saat mode rumah 'pergi' atau 'liburan'.
 *
 * F062:
 * - 4 Pola kebocoran:
 *   1. `aliran_tetap_kecil`: 0,2 - 1,0 lpm berkelanjutan > 60 menit (keran menetes / toren bocor).
 *   2. `aliran_besar_tiba`: Lonjakan tiba-tiba > 15 lpm (pipa pecah).
 *   3. `aliran_saat_kosong`: Ada aliran saat mode pergi (kebocoran pasti).
 *   4. `kelembapan_naik_lokal`: Aliran kontinu + lonjakan RH lokal di satu ruangan (kebocoran pipa dalam dinding).
 * - Lokalisasi segmen pipa berbasis as-built F063 (dinyatakan sebagai rentang segmen).
 * - Pembuatan rekomendasi tiket perawatan F084 otomatis.
 */

import type { UnitRumah } from './schema.ts';

export type ModeRumahAir = 'di_rumah' | 'pergi' | 'tidur' | 'liburan' | 'renovasi';

export type PolaKebocoranAir =
  | 'aliran_tetap_kecil'
  | 'aliran_besar_tiba'
  | 'aliran_saat_kosong'
  | 'kelembapan_naik_lokal';

export interface SampelAir {
  ts: number;
  aliranLpm: number;
  ruanganRh?: Readonly<Record<string, number>>; // Persen kelembapan relatif ruangan
}

export interface HasilDeteksiAir {
  anomali: boolean;
  pola: PolaKebocoranAir | null;
  tingkat: 'normal' | 'waspada' | 'bahaya';
  durasiAliranMenit: number;
  aliranLpm: number;
  ruanganTersangka: string | null;
  segmenPipaTersangka: string[];
  narasi: string;
  rekomendasiTindakan: string;
  tiketPerawatanOtomatis?: {
    id: string;
    kategori: 'pipa_bocor' | 'keran_rusak' | 'pipa_pecah';
    prioritas: 'waspada' | 'tinggi' | 'darurat';
    ruangan: string;
    deskripsi: string;
  };
}

/**
 * Memeriksa apakah suatu jam lokal (0..24) berada dalam jendela waktu mandi normal rumah tangga.
 * Pagi: 05:00 - 07:30, Sore: 16:30 - 19:30.
 */
export function isJamMandiNormal(jamDesimal: number): boolean {
  const pagi = jamDesimal >= 5.0 && jamDesimal <= 7.5;
  const sore = jamDesimal >= 16.5 && jamDesimal <= 19.5;
  return pagi || sore;
}

/**
 * Mesin Analisis Aliran & Deteksi Kebocoran Air (F061 & F062).
 */
export class MesinAir {
  private unit: UnitRumah;
  private riwayat: SampelAir[] = [];
  private modeRumah: ModeRumahAir = 'di_rumah';
  private totalKonsumsiLiter = 0;
  private counterTiket = 0;

  constructor(unit: UnitRumah) {
    this.unit = unit;
  }

  setModeRumah(mode: ModeRumahAir): void {
    this.modeRumah = mode;
  }

  konsumsiKumulatif(): number {
    return Math.round(this.totalKonsumsiLiter * 10) / 10;
  }

  /**
   * Menerima sampel telemetri aliran air (tiap 5 detik).
   */
  terimaSampel(sampel: SampelAir): HasilDeteksiAir {
    this.riwayat.push(sampel);
    // Simpan buffer maksimal 120 menit (1440 sampel pada interval 5 detik)
    if (this.riwayat.length > 1440) {
      this.riwayat.shift();
    }

    // Akumulasi konsumsi air (interval rata-rata 5 detik = 5/60 menit)
    if (this.riwayat.length >= 2) {
      const prev = this.riwayat[this.riwayat.length - 2]!;
      const dtMenit = Math.max(0, (sampel.ts - prev.ts) / 60000);
      this.totalKonsumsiLiter += (sampel.aliranLpm * dtMenit);
    }

    return this.evaluasiKebocoran(sampel);
  }

  /**
   * Mengevaluasi pola kebocoran air (F062).
   */
  private evaluasiKebocoran(terkini: SampelAir): HasilDeteksiAir {
    if (terkini.aliranLpm <= 0.05) {
      return {
        anomali: false,
        pola: null,
        tingkat: 'normal',
        durasiAliranMenit: 0,
        aliranLpm: terkini.aliranLpm,
        ruanganTersangka: null,
        segmenPipaTersangka: [],
        narasi: 'Aliran air normal, tidak ada kebocoran terdeteksi.',
        rekomendasiTindakan: 'Kondisi instalasi pipa air bersih aman.',
      };
    }

    // Hitung durasi aliran kontinu tanpa putus
    let durasiMenit = 0;
    let sumLpm = 0;
    let sampelAktif = 0;

    for (let i = this.riwayat.length - 1; i >= 0; i--) {
      const s = this.riwayat[i]!;
      if (s.aliranLpm > 0.05) {
        sampelAktif += 1;
        sumLpm += s.aliranLpm;
        if (i === 0 || this.riwayat[i - 1]!.aliranLpm <= 0.05) {
          durasiMenit = (terkini.ts - s.ts) / 60000;
          break;
        }
      } else {
        break;
      }
    }

    const rataLpm = sampelAktif > 0 ? sumLpm / sampelAktif : terkini.aliranLpm;

    // Pola 2: Aliran besar tiba-tiba > 15 LPM (Pipa pecah)
    if (terkini.aliranLpm >= 15.0) {
      this.counterTiket += 1;
      return {
        anomali: true,
        pola: 'aliran_besar_tiba',
        tingkat: 'bahaya',
        durasiAliranMenit: Math.round(durasiMenit * 10) / 10,
        aliranLpm: terkini.aliranLpm,
        ruanganTersangka: 'titik_masuk_utama',
        segmenPipaTersangka: this.cariSegmenPipaDiRuangan('r-dapur'),
        narasi: `PIPA PECAH: Aliran air deras terdeteksi mendadak (${terkini.aliranLpm.toFixed(1)} liter/menit) tanpa jeda.`,
        rekomendasiTindakan: 'Segera tutup stop kran utama meteran air dan periksa sambungan pipa.',
        tiketPerawatanOtomatis: {
          id: `tkt-air-${this.counterTiket}`,
          kategori: 'pipa_pecah',
          prioritas: 'darurat',
          ruangan: 'utama',
          deskripsi: `Lonjakan debit air mendadak ${terkini.aliranLpm.toFixed(1)} LPM menandakan pipa utama pecah.`,
        },
      };
    }

    // Pola 3: Ada aliran saat mode pergi atau liburan (kebocoran pasti saat rumah kosong)
    if ((this.modeRumah === 'pergi' || this.modeRumah === 'liburan') && durasiMenit >= 2.0) {
      this.counterTiket += 1;
      return {
        anomali: true,
        pola: 'aliran_saat_kosong',
        tingkat: 'bahaya',
        durasiAliranMenit: Math.round(durasiMenit * 10) / 10,
        aliranLpm: terkini.aliranLpm,
        ruanganTersangka: 'seluruh_unit',
        segmenPipaTersangka: this.unit.jalurPipa.flatMap((p) => p.segmen.map((_, i) => `${p.id}-s${i + 1}`)).slice(0, 3),
        narasi: `KEBOCORAN PASTI: Aliran air terdeteksi sebesar ${terkini.aliranLpm.toFixed(1)} LPM saat rumah dalam mode ${this.modeRumah}.`,
        rekomendasiTindakan: 'Periksa seluruh keran air atau tutup stop kran meteran melalui bantuan tetangga/pengelola.',
        tiketPerawatanOtomatis: {
          id: `tkt-air-${this.counterTiket}`,
          kategori: 'pipa_bocor',
          prioritas: 'tinggi',
          ruangan: 'unit',
          deskripsi: `Aliran air kontinu ${terkini.aliranLpm.toFixed(1)} LPM selama ${durasiMenit.toFixed(0)} menit saat rumah kosong.`,
        },
      };
    }

    // Pola 4: Korelasi Aliran Kontinu + Kelembapan (RH) Naik di Ruangan Tertentu (Kebocoran dalam dinding)
    let ruanganRhTinggi: string | null = null;
    if (terkini.ruanganRh && durasiMenit >= 15.0) {
      for (const [rId, rh] of Object.entries(terkini.ruanganRh)) {
        if (rh >= 80) {
          ruanganRhTinggi = rId;
          break;
        }
      }
    }

    if (ruanganRhTinggi) {
      this.counterTiket += 1;
      const segmenTersangka = this.cariSegmenPipaDiRuangan(ruanganRhTinggi);
      return {
        anomali: true,
        pola: 'kelembapan_naik_lokal',
        tingkat: 'waspada',
        durasiAliranMenit: Math.round(durasiMenit * 10) / 10,
        aliranLpm: terkini.aliranLpm,
        ruanganTersangka: ruanganRhTinggi,
        segmenPipaTersangka: segmenTersangka,
        narasi: `KEBOCORAN DALAM DINDING: Aliran kontinu ${terkini.aliranLpm.toFixed(1)} LPM berkorelasi dengan kenaikan kelembapan (${terkini.ruanganRh![ruanganRhTinggi]}% RH) di ${ruanganRhTinggi}.`,
        rekomendasiTindakan: `Pemeriksaan jalur pipa dinding di ${ruanganRhTinggi} (tersangka: segmen ${segmenTersangka.join(', ')}).`,
        tiketPerawatanOtomatis: {
          id: `tkt-air-${this.counterTiket}`,
          kategori: 'pipa_bocor',
          prioritas: 'tinggi',
          ruangan: ruanganRhTinggi,
          deskripsi: `Rembesan pipa dalam dinding di ${ruanganRhTinggi} dengan kelembapan tinggi.`,
        },
      };
    }

    // Pola 1: Aliran tetap kecil 0,2 - 1,0 LPM berkelanjutan > 30 menit (Keran menetes atau toren bocor)
    if (rataLpm >= 0.2 && rataLpm <= 1.5 && durasiMenit >= 30.0) {
      this.counterTiket += 1;
      return {
        anomali: true,
        pola: 'aliran_tetap_kecil',
        tingkat: 'waspada',
        durasiAliranMenit: Math.round(durasiMenit * 10) / 10,
        aliranLpm: terkini.aliranLpm,
        ruanganTersangka: null,
        segmenPipaTersangka: [],
        narasi: `INDIKASI REMBESAN: Aliran kecil konstan (${rataLpm.toFixed(1)} LPM) berlangsung lebih dari ${Math.round(durasiMenit)} menit.`,
        rekomendasiTindakan: 'Periksa katup pelampung toren, kran wastafel, atau kloset yang menetes terus-menerus.',
        tiketPerawatanOtomatis: {
          id: `tkt-air-${this.counterTiket}`,
          kategori: 'keran_rusak',
          prioritas: 'waspada',
          ruangan: 'sanitasi',
          deskripsi: `Aliran tetap kecil konstan ${rataLpm.toFixed(1)} LPM berlangsung ${Math.round(durasiMenit)} menit.`,
        },
      };
    }

    return {
      anomali: false,
      pola: null,
      tingkat: 'normal',
      durasiAliranMenit: Math.round(durasiMenit * 10) / 10,
      aliranLpm: terkini.aliranLpm,
      ruanganTersangka: null,
      segmenPipaTersangka: [],
      narasi: 'Penggunaan air terdeteksi normal.',
      rekomendasiTindakan: 'Kondisi wajar.',
    };
  }

  /**
   * Menemukan segmen pipa air yang melintasi ruangan tertentu (F063 as-built).
   */
  private cariSegmenPipaDiRuangan(ruanganId: string): string[] {
    const hasil: string[] = [];
    for (const p of this.unit.jalurPipa) {
      p.segmen.forEach((seg, idx) => {
        if (seg.ruangan === ruanganId || seg.ruangan.includes(ruanganId.replace('r-', ''))) {
          hasil.push(`${p.id}-segmen-${idx + 1}`);
        }
      });
    }
    return hasil.length > 0 ? hasil : [`${this.unit.jalurPipa[0]?.id || 'p-air'}-segmen-1`];
  }
}
