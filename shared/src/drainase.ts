/**
 * F067 - Drainase & Risiko Genangan
 *
 * Memantau risiko genangan air hujan dan korelasi bahaya gabungan antara
 * air genangan dengan stop kontak listrik posisi rendah (F021/F027) serta
 * risiko rembesan air genangan ke septic tank dan sumur (F064/F066).
 *
 * Aturan:
 * 1. Risiko gabungan: tinggi genangan vs posisi titik stop kontak terendah (z=0.35m / 35 cm).
 * 2. Mencatat riwayat genangan per unit untuk prioritas mitigasi klaster.
 * 3. Genangan yang menenggelamkan tutup septic tank memicu bahaya kontaminasi sumur.
 * 4. Rekomendasi konkret: tinggikan stop kontak, tambah peninggian plinth/ambang pintu.
 * 5. Data bisa dilaporkan oleh penghuni (tinggi cm + foto) tanpa ketergantungan sensor khusus.
 */

export interface LaporanGenanganWarga {
  id: string;
  unitId: string;
  ts: number;
  tinggiGenanganCm: number;
  lokasi: 'halaman_depan' | 'halaman_belakang' | 'masuk_ke_dalam_rumah';
  durasiJam: number;
  adaFoto: boolean;
  catatanPenghuni: string;
}

export interface ParameterRisikoGenangan {
  unitId: string;
  elevasiLantaiRumahCm: number;        // Peil lantai rumah terhadap jalan (standar +12 cm)
  tinggiStopKontakTerendahCm: number; // Standar stop kontak rendah kamar/tamu (35 cm dari lantai)
  laporanTerbaru: LaporanGenanganWarga | null;
  frekuensiGenanganPerTahun: number;
}

export interface HasilEvaluasiDrainase {
  unitId: string;
  statusRisiko: 'aman' | 'waspada_genangan' | 'bahaya_listrik' | 'bahaya_kontaminasi_septic';
  skorKerentanan: number;
  bahayaListrikTerdeteksi: boolean;
  kontaminasiSepticTerdeteksi: boolean;
  daftarPeringatan: string[];
  rekomendasiMitigasi: string[];
}

export function evaluasiRisikoGenangan(param: ParameterRisikoGenangan): HasilEvaluasiDrainase {
  const peringatan: string[] = [];
  const mitigasi: string[] = [];

  let skor = 0;
  let bahayaListrik = false;
  let bahayaSeptic = false;

  const rep = param.laporanTerbaru;

  if (rep) {
    // 1. Apakah genangan mencapai atau masuk ke dalam rumah?
    if (rep.lokasi === 'masuk_ke_dalam_rumah' || rep.tinggiGenanganCm > param.elevasiLantaiRumahCm) {
      const tinggiAirDalamRumahCm = rep.tinggiGenanganCm - param.elevasiLantaiRumahCm;
      skor += 50;
      peringatan.push(`Air genangan meluap masuk ke dalam rumah setinggi ~${Math.max(1, tinggiAirDalamRumahCm)} cm.`);

      // F067 aturan 1: Risiko gabungan listrik-air
      // Jarak margin aman air ke lubang pin stop kontak
      if (tinggiAirDalamRumahCm >= param.tinggiStopKontakTerendahCm - 10) {
        bahayaListrik = true;
        skor += 40;
        peringatan.push(
          `BAHAYA SENGATAN LISTRIK: Permukaan air (${tinggiAirDalamRumahCm} cm) mendekati/merendam stop kontak dinding rendah (${param.tinggiStopKontakTerendahCm} cm).`,
        );
        mitigasi.push('Segera matikan sakelar MCB utama di panel listrik kWh untuk mengisolasi tegangan.');
        mitigasi.push(`Tinggikan posisi stop kontak kamar dan ruang tamu dari 35 cm menjadi 110 cm dari lantai.`);
      }
    }

    // 2. F067 aturan 3: Genangan di halaman belakang merendam septic tank
    if (rep.lokasi === 'halaman_belakang' || rep.tinggiGenanganCm >= 15) {
      bahayaSeptic = true;
      skor += 35;
      peringatan.push('Tutup manhole septic tank terendam genangan air, berisiko air kotor meluap dan mencemari sumur air terdekat.');
      mitigasi.push('Tutup rapat celah manhole septic tank dan jangan gunakan air sumur tanpa merebus hingga genangan surut total.');
    }
  }

  // Riwayat frekuensi
  if (param.frekuensiGenanganPerTahun >= 3) {
    skor += 25;
    peringatan.push(`Unit tergolong langganan genangan (${param.frekuensiGenanganPerTahun}x per tahun).`);
    mitigasi.push('Buat tanggul bibir ambang teras pintu depan minimal setinggi 15 cm dan bersihkan sedimentasi saluran drainase luar.');
  }

  let status: HasilEvaluasiDrainase['statusRisiko'] = 'aman';
  if (bahayaListrik) status = 'bahaya_listrik';
  else if (bahayaSeptic) status = 'bahaya_kontaminasi_septic';
  else if (skor >= 30) status = 'waspada_genangan';

  if (mitigasi.length === 0) {
    mitigasi.push('Kondisi drainase kavling saat ini terpantau lancar tanpa riwayat genangan kritis.');
  }

  return {
    unitId: param.unitId,
    statusRisiko: status,
    skorKerentanan: Math.min(100, skor),
    bahayaListrikTerdeteksi: bahayaListrik,
    kontaminasiSepticTerdeteksi: bahayaSeptic,
    daftarPeringatan: peringatan,
    rekomendasiMitigasi: mitigasi,
  };
}
