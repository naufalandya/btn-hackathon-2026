/**
 * F096 - Proteksi Agunan KPR & Integrasi Asuransi Properti Bank BTN
 *
 * Menghitung skor risiko fisik bangunan agunan (bukan orang) untuk mendukung
 * penurunan risiko kredit macet (NPL) dan negosiasi premi asuransi kebakaran/bencana.
 *
 * 🚨 Kepatuhan Hukum POJK 29/2024:
 * 1. Skor risiko selalu tentang BANGUNAN FISIK, TIDAK PERNAH tentang orang/debitur.
 * 2. Sistem TIDAK melakukan Alternative Credit Scoring individu.
 * 3. Menghasilkan berkas bukti mitigasi risiko fisik (PUIL E01 nihil, mitigasi gas aktif).
 * 4. Linimasa insiden (F045) dapat diekspor menjadi berkas bukti klaim asuransi berurutan waktu.
 * 5. Batas hukum dan disclaimer wajib tercantum di seluruh laporan.
 */

export interface MetrikRisikoFisikAgunan {
  unitId: string;
  cluster: string;
  skorRisikoListrikKebakaran: number; // 0-100 (dari F025 & F028)
  skorRisikoSanitasiSeptic: number;   // 0-100 (dari F064 & F065)
  skorRisikoGenanganBanjir: number;   // 0-100 (dari F067)
  skorKelayakhunianUnit: number;      // 0-100 (dari F052)
  mitigasiAktif: {
    pemutusGasOtomatis: boolean;
    sensorAsapAktif: boolean;
    puilE01BebasPelanggaran: boolean;
    smartLockTerpasang: boolean;
  };
}

export interface HasilEvaluasiAgunan {
  unitId: string;
  cluster: string;
  skorRisikoAgunanFisik: number; // 0 (sangat aman) s/d 100 (sangat berisiko)
  kategoriRisiko: 'rendah' | 'moderat' | 'tinggi';
  kelayakanDiskonPremiAsuransi: boolean;
  estimasiDiskonPremiPersen: number; // e.g. 15% - 25% diskon premi asuransi kebakaran
  faktorPemberat: string[];
  faktorPeringan: string[];
  disclaimerHukumPojk: string;
}

export interface BerkasKlaimAsuransi {
  nomorKlaim: string;
  unitId: string;
  jenisKejadian: 'kebakaran' | 'kebocoran_pipa_parah' | 'genangan_banjir';
  waktuKejadian: string;
  kronologiTelemetri: Array<{ ts: number; event: string; buktiFisik: string }>;
  kesimpulanTeknis: string;
}

export function hitungRisikoAgunanFisik(m: MetrikRisikoFisikAgunan): HasilEvaluasiAgunan {
  const pemicu: string[] = [];
  const peringan: string[] = [];

  // Bobot risiko fisik agunan properti:
  // Listrik/Kebakaran 40%, Sanitasi/Air 25%, Genangan 20%, Kelayakhunian 15%
  let skorKomposit =
    m.skorRisikoListrikKebakaran * 0.4 +
    m.skorRisikoSanitasiSeptic * 0.25 +
    m.skorRisikoGenanganBanjir * 0.2 +
    (100 - m.skorKelayakhunianUnit) * 0.15;

  // Faktor Peringan (Mitigasi Nyata)
  let diskon = 0;
  if (m.mitigasiAktif.pemutusGasOtomatis) {
    skorKomposit -= 8;
    diskon += 6;
    peringan.push('Aktuator pemutus aliran gas otomatis terpasang aktif.');
  }
  if (m.mitigasiAktif.sensorAsapAktif) {
    skorKomposit -= 7;
    diskon += 5;
    peringan.push('Sensor deteksi asap kebakaran dini aktif di area plafon.');
  }
  if (m.mitigasiAktif.puilE01BebasPelanggaran) {
    skorKomposit -= 10;
    diskon += 8;
    peringan.push('Instalasi kelistrikan 100% patuh batas KHA kabel PUIL E01.');
  }

  // Faktor Pemberat
  if (m.skorRisikoListrikKebakaran >= 70) {
    pemicu.push('Beban listrik mendekati batas kritis MCB atau kabel undersized.');
  }
  if (m.skorRisikoGenanganBanjir >= 50) {
    pemicu.push('Kavling berada pada zona rentan genangan air hujan.');
  }

  const skorFinal = Math.max(0, Math.min(100, Math.round(skorKomposit)));

  let kategori: HasilEvaluasiAgunan['kategoriRisiko'] = 'rendah';
  if (skorFinal >= 60) kategori = 'tinggi';
  else if (skorFinal >= 35) kategori = 'moderat';

  const layakDiskon = kategori === 'rendah' && diskon >= 10;

  return {
    unitId: m.unitId,
    cluster: m.cluster,
    skorRisikoAgunanFisik: skorFinal,
    kategoriRisiko: kategori,
    kelayakanDiskonPremiAsuransi: layakDiskon,
    estimasiDiskonPremiPersen: layakDiskon ? Math.min(25, diskon) : 0,
    faktorPemberat: pemicu,
    faktorPeringan: peringan,
    disclaimerHukumPojk:
      'Kepatuhan POJK 29/2024: Penilaian ini murni mencerminkan kondisi fisik dan teknis properti agunan, BUKAN penilaian kelayakan kredit personal debitur (Alternative Credit Scoring).',
  };
}

export function buatBerkasKlaimAsuransi(
  unitId: string,
  jenisKejadian: BerkasKlaimAsuransi['jenisKejadian'],
  kronologi: BerkasKlaimAsuransi['kronologiTelemetri'],
): BerkasKlaimAsuransi {
  return {
    nomorKlaim: `CLM-BTN-${unitId.toUpperCase()}-${Date.now()}`,
    unitId,
    jenisKejadian,
    waktuKejadian: new Date().toISOString(),
    kronologiTelemetri: kronologi,
    kesimpulanTeknis:
      'Berkas bukti linimasa telemetri objektif terlampir untuk verifikasi klaim perlindungan agunan.',
  };
}
