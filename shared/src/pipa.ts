/**
 * F063 - Model Jalur Pipa As-Built & Sanitasi
 *
 * Dokumentasi jalur pipa 3D as-built untuk air bersih dan air kotor,
 * posisi septic tank, dan sumber air (sumur/PDAM).
 *
 * Aturan (lihat docs/features/F063-model-jalur-pipa.md):
 * 1. Posisi septic tank dan sumber air wajib ada sebagai input validator SNI (F065).
 * 2. Jalur air bersih dan air kotor dipisah dan diwarnai berbeda di overlay visual.
 * 3. Volume septic tank disimpan untuk audit kecukupan kapasitas.
 * 4. Segmen pipa memiliki koordinat 3D nyata untuk ketepatan overlay.
 * 5. Data null ditandai sebagai 'data_kurang' -- JANGAN diperkirakan (aturan 5).
 */
import type { Pipa, JenisPipa, UnitRumah } from './schema.ts';

/** Warna konsisten overlay pipa (F063 aturan 2). */
export const WARNA_PIPA: Readonly<Record<JenisPipa, string>> = {
  air_bersih: '#0284c7', // Biru laut cerah SNI PVC AW air bersih
  air_kotor: '#8d6e63',  // Cokelat tanah/bata SNI PVC D pembuangan sanitasi
};

export const WARNA_SEPTIC = '#4e342e';
export const WARNA_SUMUR = '#0288d1';

export interface RingkasanPipa {
  totalJalur: number;
  totalSegmen: number;
  panjangAirBersihM: number;
  panjangAirKotorM: number;
  jumlahKeluaran: number;
  statusSeptic: 'lengkap' | 'data_kurang';
  statusSumberAir: 'lengkap' | 'data_kurang';
}

export interface HasilValidasiPipa {
  valid: boolean;
  masalah: string[];
}

/**
 * Menghitung panjang total segmen pipa 3D nyata dalam satuan meter.
 */
export function hitungPanjangPipa(pipa: readonly Pipa[]): { airBersihM: number; airKotorM: number } {
  let bersih = 0;
  let kotor = 0;

  for (const p of pipa) {
    let pnj = 0;
    for (const s of p.segmen) {
      const dx = s.ke[0] - s.dari[0];
      const dy = s.ke[1] - s.dari[1];
      const dz = s.ke[2] - s.dari[2];
      pnj += Math.hypot(dx, dy, dz);
    }
    if (p.jenis === 'air_bersih') bersih += pnj;
    else if (p.jenis === 'air_kotor') kotor += pnj;
  }

  return {
    airBersihM: Number(bersih.toFixed(2)),
    airKotorM: Number(kotor.toFixed(2)),
  };
}

/**
 * Menghasilkan ringkasan aset sanitasi dan kelengkapan data instalasi pipa.
 */
export function ringkasanSanitasi(unit: UnitRumah): RingkasanPipa {
  const pnj = hitungPanjangPipa(unit.jalurPipa);
  let segmenCount = 0;
  let keluaranCount = 0;

  for (const p of unit.jalurPipa) {
    segmenCount += p.segmen.length;
    keluaranCount += p.keluaran.length;
  }

  const statusSeptic =
    unit.septicTank && unit.septicTank.posisi !== null && unit.septicTank.volumeM3 !== null
      ? 'lengkap'
      : 'data_kurang';

  const statusSumberAir =
    unit.sumberAir && (unit.sumberAir.jenis === 'pdam' || unit.sumberAir.posisi !== null)
      ? 'lengkap'
      : 'data_kurang';

  return {
    totalJalur: unit.jalurPipa.length,
    totalSegmen: segmenCount,
    panjangAirBersihM: pnj.airBersihM,
    panjangAirKotorM: pnj.airKotorM,
    jumlahKeluaran: keluaranCount,
    statusSeptic,
    statusSumberAir,
  };
}

/**
 * F063: Memvalidasi konsistensi model pipa terhadap tata letak ruangan.
 */
export function validasiJalurPipa(unit: UnitRumah): HasilValidasiPipa {
  const masalah: string[] = [];
  const idRuangan = new Set(unit.ruangan.map((r) => r.id));
  idRuangan.add('luar');

  for (const p of unit.jalurPipa) {
    if (p.diameterInci <= 0) {
      masalah.push(`Pipa ${p.id}: diameter harus positif (> 0)`);
    }
    for (let i = 0; i < p.segmen.length; i++) {
      const s = p.segmen[i]!;
      if (!idRuangan.has(s.ruangan)) {
        masalah.push(`Pipa ${p.id} segmen ${i}: ruangan tidak dikenal (${s.ruangan})`);
      }
    }
    for (const k of p.keluaran) {
      if (!idRuangan.has(k.ruangan)) {
        masalah.push(`Keluaran ${k.id} pada pipa ${p.id}: ruangan tidak dikenal (${k.ruangan})`);
      }
    }
  }

  // F063 Aturan 5: null tidak boleh disamarkan jadi valid
  if (!unit.septicTank || unit.septicTank.posisi === null) {
    masalah.push('Septic tank belum memiliki posisi koordinat as-built (data_kurang)');
  }

  return {
    valid: masalah.length === 0,
    masalah,
  };
}
