/**
 * F105 - Diagnosis Naratif Anomali (Terjemahan Temuan Teknis ke Narasi Tindakan).
 *
 * Struktur narasi selalu 4 bagian:
 * 1. APA     : apa yang terdeteksi, dalam bahasa sehari-hari.
 * 2. DI MANA : ruangan, segmen, jarak dari acuan fisik (bukan koordinat).
 * 3. DUGAAN  : penyebab paling mungkin + keyakinan dalam KATA (bukan angka/probabilitas).
 * 4. TINDAKAN: apa yang harus dilakukan sekarang, dan oleh siapa (penghuni vs tukang).
 *
 * Aturan keselamatan:
 * Untuk temuan keselamatan (gas/kebakaran), TINDAKAN muncul PERTAMA, bukan terakhir (aturan 4).
 * Saat gas bocor, orang butuh tindakan penyelamatan langsung sebelum membaca penjelasan.
 */

export type TingkatKeyakinanKata = 'belum pasti' | 'mungkin' | 'kemungkinan besar';

export type PelakuTindakan = 'penghuni' | 'tukang' | 'keduanya';

export interface InputNarasiAnomali {
  /** 1. APA: Apa yang terdeteksi dalam bahasa sehari-hari. */
  apa: string;
  /** 2. DI MANA: Lokasi dengan acuan fisik nyata (nama ruangan, jarak dari panel/kusen). */
  diMana: string;
  /** 3. DUGAAN: Dugaan penyebab teknis. */
  dugaan: string;
  /** Keyakinan dinyatakan dalam kata, bukan angka (F105 aturan 1). */
  keyakinan: TingkatKeyakinanKata;
  /** 4. TINDAKAN: Apa yang harus dilakukan dan oleh siapa. */
  tindakan: {
    instruksi: string;
    oleh: PelakuTindakan;
  };
  /** Bila true (misal gas atau kebakaran), tindakan ditaruh di depan (F105 aturan 4). */
  apakahKeselamatan: boolean;
}

export interface HasilNarasiAnomali {
  paragrafPenuh: string;
  ringkas: string;
  bagian: {
    tindakan: string;
    apa: string;
    diMana: string;
    dugaan: string;
  };
}

/**
 * Menyusun diagnosis naratif 4 bagian sesuai aturan F105.
 */
export function susunNarasiAnomali(input: InputNarasiAnomali): HasilNarasiAnomali {
  const pelakuTeks =
    input.tindakan.oleh === 'penghuni'
      ? 'penghuni sendiri'
      : input.tindakan.oleh === 'tukang'
        ? 'teknisi/tukang listrik berlisensi'
        : 'penghuni dan teknisi';

  const teksTindakan = `TINDAKAN: ${input.tindakan.instruksi} (perlu dilakukan oleh: ${pelakuTeks}).`;
  const teksApa = `KONDISI: ${input.apa}.`;
  const teksDiMana = `LOKASI: ${input.diMana}.`;
  const teksDugaan = `DUGAAN: ${input.dugaan} (${input.keyakinan}).`;

  let urutan: string[];
  if (input.apakahKeselamatan) {
    // F105 aturan 4: Keselamatan darurat -> TINDAKAN di depan!
    urutan = [teksTindakan, teksApa, teksDiMana, teksDugaan];
  } else {
    // Standar non-darurat: APA -> DI MANA -> DUGAAN -> TINDAKAN
    urutan = [teksApa, teksDiMana, teksDugaan, teksTindakan];
  }

  const paragrafPenuh = urutan.join(' ');
  const ringkas = input.apakahKeselamatan
    ? `${input.tindakan.instruksi} (${input.diMana}).`
    : `${input.apa} di ${input.diMana}. ${input.dugaan} (${input.keyakinan}).`;

  return {
    paragrafPenuh,
    ringkas,
    bagian: {
      tindakan: teksTindakan,
      apa: teksApa,
      diMana: teksDiMana,
      dugaan: teksDugaan,
    },
  };
}
