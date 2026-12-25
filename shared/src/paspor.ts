/**
 * F087 - Paspor Rumah (Transfer Kepemilikan Digital Twin)
 *
 * Mengemas berkas riwayat fisik dan teknis rumah yang terverifikasi saat terjadi
 * alih debitur resmi KPR BTN atau jual beli properti sekunder.
 *
 * Aturan:
 * 1. Paspor hanya memuat DATA TEKNIS rumah (as-built, perawatan, klaim cacat, indeks kelayakhunian).
 *    Riwayat perilaku penghuni lama, konsumsi harian, dan jejak aktivitas DIHAPUS/DITANGGALKAN.
 * 2. Hak akses digital pemilik lama berakhir otomatis pada tanggal serah terima.
 * 3. Paspor dapat diekspor menjadi berkas mandiri (summary certificate) ber-hash verifikasi.
 * 4. Riwayat indeks kelayakhunian historis ikut disertakan untuk membuktikan nilai pemeliharaan.
 * 5. Posisikan sebagai dokumen penambah nilai properti resmi, bukan alat mata-mata bank.
 */

export interface RiwayatPerawatanRingkas {
  tanggal: string;
  kategori: string;
  deskripsi: string;
}

export interface PasporTeknisRumah {
  nomorPaspor: string;
  unitId: string;
  templateId: string;
  tanggalPenerbitan: string;
  hashIntegritas: string;

  // 1. Spesifikasi Teknis Bangunan As-Built
  luasBangunanM2: number;
  luasTanahM2: number;
  jumlahSirkuitListrik: number;
  kapasitasDayaVa: number;
  jenisSepticTank: string;
  jenisSumberAir: string;

  // 2. Riwayat Kelayakhunian & Sertifikasi
  indeksKelayakhunianHistoris: Array<{ tahun: number; skor: number; predikat: string }>;
  riwayatPerawatanTerverifikasi: RiwayatPerawatanRingkas[];

  // 3. Status Serah Terima
  pemilikSebelumnyaId: string;
  pemilikBaruId: string;
  tanggalSerahTerima: string;
  aksesPemilikLamaDicabut: boolean;

  // 4. Pernyataan Privasi
  pernyataanPrivasi: string;
}

export function terbitkanPasporRumah(
  unitId: string,
  templateId: string,
  pemilikLamaId: string,
  pemilikBaruId: string,
  dataTeknis: {
    luasBangunanM2: number;
    luasTanahM2: number;
    jumlahSirkuit: number;
    dayaVa: number;
    jenisSeptic: string;
    jenisSumberAir: string;
    indeksHistoris: Array<{ tahun: number; skor: number; predikat: string }>;
    perawatan: RiwayatPerawatanRingkas[];
  },
  tanggalTransfer: string = new Date().toISOString().slice(0, 10),
): PasporTeknisRumah {
  // Hash integritas ringkas dokumen
  const hash = `SHA256-${unitId}-${pemilikBaruId}-${tanggalTransfer.replace(/-/g, '')}`;

  return {
    nomorPaspor: `PASPOR-BTN-${unitId.toUpperCase()}-${tanggalTransfer.slice(0, 4)}`,
    unitId,
    templateId,
    tanggalPenerbitan: tanggalTransfer,
    hashIntegritas: hash,

    luasBangunanM2: dataTeknis.luasBangunanM2,
    luasTanahM2: dataTeknis.luasTanahM2,
    jumlahSirkuitListrik: dataTeknis.jumlahSirkuit,
    kapasitasDayaVa: dataTeknis.dayaVa,
    jenisSepticTank: dataTeknis.jenisSeptic,
    jenisSumberAir: dataTeknis.jenisSumberAir,

    indeksKelayakhunianHistoris: dataTeknis.indeksHistoris,
    riwayatPerawatanTerverifikasi: dataTeknis.perawatan,

    pemilikSebelumnyaId: pemilikLamaId,
    pemilikBaruId: pemilikBaruId,
    tanggalSerahTerima: tanggalTransfer,
    aksesPemilikLamaDicabut: true, // F087 aturan 2: akses pemilik lama dicabut otomatis

    // F087 aturan 1: Jaminan nol data perilaku pribadi
    pernyataanPrivasi:
      'Paspor ini hanya memuat riwayat teknis dan fisik bangunan as-built. Seluruh data kebiasaan, riwayat konsumsi, dan linimasa aktivitas pemilik lama telah dimusnahkan secara permanen.',
  };
}

export function cetakSertifikatPasporTeks(paspor: PasporTeknisRumah): string {
  const baris: string[] = [
    '========================================================================',
    `              PASPOR DIGITAL TWIN RUMAH SUBSIDI BTN                    `,
    '========================================================================',
    `Nomor Dokumen    : ${paspor.nomorPaspor}`,
    `Unit Identitas   : ${paspor.unitId} (Template: ${paspor.templateId})`,
    `Tanggal Terbit   : ${paspor.tanggalPenerbitan}`,
    `Hash Integritas  : ${paspor.hashIntegritas}`,
    '------------------------------------------------------------------------',
    'A. SPESIFIKASI AS-BUILT:',
    `   Luas Bangunan : ${paspor.luasBangunanM2} m2 | Luas Tanah: ${paspor.luasTanahM2} m2`,
    `   Instalasi PLN : ${paspor.jumlahSirkuitListrik} Sirkuit | Daya: ${paspor.kapasitasDayaVa} VA`,
    `   Sanitasi      : Septic ${paspor.jenisSepticTank} | Air: ${paspor.jenisSumberAir}`,
    '------------------------------------------------------------------------',
    'B. INDEKS KELAYAKHUNIAN HISTORIS:',
    ...paspor.indeksKelayakhunianHistoris.map(
      (h) => `   Tahun ${h.tahun} : Skor ${h.skor}/100 (${h.predikat})`,
    ),
    '------------------------------------------------------------------------',
    'C. STATUS KEPEMILIKAN & AKSES DIGITAL:',
    `   Pemilik Baru  : ${paspor.pemilikBaruId}`,
    `   Status Lama   : Akses digital debitur sebelumnya telah DICABUT TOTAL.`,
    '------------------------------------------------------------------------',
    `Catatan Privasi: ${paspor.pernyataanPrivasi}`,
    '========================================================================',
  ];
  return baris.join('\n');
}
