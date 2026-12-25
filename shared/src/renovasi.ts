/**
 * F086 - Perencanaan Renovasi Digital Twin
 *
 * Menguji rencana renovasi rumah subsidi (tutup teras, tambah kamar, sekat dapur)
 * sebagai override simulasi sebelum dikerjakan secara fisik.
 *
 * Aturan:
 * 1. Setiap rencana dijalankan sebagai override percobaan tanpa mengubah data as-built nyata.
 * 2. Dampak wajib dihitung lintas layer: sirkuit listrik, ventilasi, termal, dan sanitasi.
 * 3. RAB perkiraan kasar dihasilkan dari katalog harga material & upah lokal.
 * 4. Penurunan indeks kelayakhunian diperingatkan secara eksplisit dengan angka delta.
 * 5. Rencana yang disetujui dapat diekspor menjadi panduan kerja tukang (F085) dan arsip (F081).
 */

export interface ItemRencanaRenovasi {
  id: string;
  jenis: 'tutup_ventilasi_dapur' | 'tambah_kamar_tidur' | 'perluas_dapur_ke_belakang' | 'pasang_kanopi_carport' | 'sekat_ruang_tamu';
  deskripsi: string;
  estimasiBiayaRp: number;
}

export interface DampakLintasLayer {
  kelistrikan: { aman: boolean; bebanTambahanVa: number; butuhSirkuitBaru: boolean; pesan: string };
  ventilasiTermal: { aman: boolean; penurunanRasioBukaanPersen: number; perkiraanSuhuNaikC: number; risikoJamur: boolean; pesan: string };
  sanitasi: { aman: boolean; risikoMenutupSaluran: boolean; pesan: string };
}

export interface HasilSimulasiRenovasi {
  rencanaId: string;
  unitId: string;
  skorKelayakhunianAwal: number;
  skorKelayakhunianPascaRenovasi: number;
  deltaSkor: number;
  penurunanSignifikan: boolean;
  dampak: DampakLintasLayer;
  totalEstimasiRabRp: number;
  rekomendasiPenyesuaian: string[];
  siapDieksekusiTukang: boolean;
}

export function simulasikanRencanaRenovasi(
  unitId: string,
  skorAwal: number,
  rencanaList: readonly ItemRencanaRenovasi[],
): HasilSimulasiRenovasi {
  let totalRab = 0;
  let deltaKelayakhunian = 0;
  let bebanVa = 0;
  let butuhSirkuit = false;
  let penurunanBukaan = 0;
  let kenaikanSuhu = 0;
  let risikoJamur = false;
  let risikoSanitasi = false;

  const saran: string[] = [];

  for (const item of rencanaList) {
    totalRab += item.estimasiBiayaRp;

    if (item.jenis === 'tutup_ventilasi_dapur') {
      penurunanBukaan += 35;
      kenaikanSuhu += 1.8;
      risikoJamur = true;
      deltaKelayakhunian -= 18;
      saran.push('PERINGATAN VENTILASI: Menutup ventilasi dapur mengurangi sirkulasi udara bersih dan menaikkan risiko penumpukan gas.');
    }

    if (item.jenis === 'tambah_kamar_tidur') {
      bebanVa += 450;
      butuhSirkuit = true;
      deltaKelayakhunian -= 8; // jika tanpa penambahan MCB
      saran.push('PERINGATAN KELISTRIKAN: Tambahan kamar tidur memerlukan tarikan sirkuit baru (kabel NYM 2.5mm2) agar MCB eksisting tidak trip.');
    }

    if (item.jenis === 'perluas_dapur_ke_belakang') {
      risikoSanitasi = true;
      deltaKelayakhunian -= 10;
      saran.push('PERINGATAN SANITASI: Pastikan pondasi dapur baru tidak menimpa jalur pipa air kotor dan tutup kontrol manhole septic tank.');
    }

    if (item.jenis === 'pasang_kanopi_carport') {
      deltaKelayakhunian += 4; // memberi keteduhan pada fasad barat
      saran.push('Kanopi carport mengurangi panas radiasi matahari langsung ke dinding ruang tamu.');
    }
  }

  const skorAkhir = Math.max(10, Math.min(100, skorAwal + deltaKelayakhunian));
  const penurunanSignifikan = deltaKelayakhunian <= -15;

  return {
    rencanaId: `renov-${unitId}-${Date.now()}`,
    unitId,
    skorKelayakhunianAwal: skorAwal,
    skorKelayakhunianPascaRenovasi: skorAkhir,
    deltaSkor: deltaKelayakhunian,
    penurunanSignifikan,
    dampak: {
      kelistrikan: {
        aman: !butuhSirkuit || bebanVa === 0,
        bebanTambahanVa: bebanVa,
        butuhSirkuitBaru: butuhSirkuit,
        pesan: butuhSirkuit ? `Beban listrik bertambah ${bebanVa} VA, wajib menambah 1 jalur MCB baru.` : 'Instalasi kelistrikan aman.',
      },
      ventilasiTermal: {
        aman: penurunanBukaan < 20 && !risikoJamur,
        penurunanRasioBukaanPersen: penurunanBukaan,
        perkiraanSuhuNaikC: kenaikanSuhu,
        risikoJamur,
        pesan: risikoJamur ? `Bukaan ventilasi turun ${penurunanBukaan}%, berpotensi menaikkan suhu +${kenaikanSuhu}°C.` : 'Ventilasi udara tetap memadai.',
      },
      sanitasi: {
        aman: !risikoSanitasi,
        risikoMenutupSaluran: risikoSanitasi,
        pesan: risikoSanitasi ? 'Berpotensi menutup akses pipa bawah tanah atau septic tank.' : 'Jalur pipa aman.',
      },
    },
    totalEstimasiRabRp: totalRab,
    rekomendasiPenyesuaian: saran,
    siapDieksekusiTukang: !penurunanSignifikan,
  };
}
