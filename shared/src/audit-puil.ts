/**
 * F028 — Audit Instalasi & Kepatuhan PUIL (SNI 0225).
 *
 * Memeriksa kesesuaian instalasi listrik as-built secara otomatis terhadap 7 aturan:
 * E01: MCB tidak boleh melebihi kapasitas hantar arus kabel (KHA) (kritis)
 * E02: Sirkuit dapur dan area basah wajib terpisah dari penerangan (kritis)
 * E03: Jumlah titik beban per sirkuit tidak melebihi batas maks 10 titik (mayor)
 * E04: Total daya terpasang titik beban tidak melebihi kapasitas MCB (mayor)
 * E05: Panel hubung bagi (PHB) harus terjangkau dan tidak di area basah (mayor)
 * E06: Setiap sirkuit memiliki jalur dan luas kabel terdefinisi (minor)
 * E07: Sistem pembumian (grounding) terpasang dengan tahanan aman (kritis)
 *
 * Aturan:
 * 1. Temuan kritis membatalkan kelulusan audit (lulus: false).
 * 2. Laporan cluster menampilkan agregat statistik dan distribusi tanpa mengekspos data pribadi penghuni.
 * 3. Disclaimer bahwa sistem ini bukan lembaga sertifikasi resmi (SLO) tercantum di setiap laporan.
 */

import { periksaMcbVsKabel } from './kha.ts';
import type { Sirkuit, UnitRumah } from './schema.ts';

export const DISCLAIMER_PUIL =
  'Bukan lembaga sertifikasi resmi (SLO). Hasil audit kelistrikan ini merupakan simulasi evaluasi otomatis berbasis data as-built dan acuan standar PUIL / SNI 0225 untuk mempermudah pra-inspeksi dan kendali mutu pengembang.';

export type KodeTemuanPuil = 'E01' | 'E02' | 'E03' | 'E04' | 'E05' | 'E06' | 'E07';
export type TingkatTemuanPuil = 'kritis' | 'mayor' | 'minor' | 'marginal';

export interface TemuanPuil {
  kode: KodeTemuanPuil;
  tingkat: TingkatTemuanPuil;
  sirkuitId?: string;
  pesan: string;
}

export interface HasilAuditPuilUnit {
  unitId: string;
  lulus: boolean;
  skor: number; // 0 - 100
  temuanKritis: TemuanPuil[];
  temuanMayor: TemuanPuil[];
  temuanMinor: TemuanPuil[];
  semuaTemuan: TemuanPuil[];
  disclaimer: string;
}

export interface RingkasanAuditKlasterPuil {
  totalUnit: number;
  unitLulus: number;
  unitGagal: number;
  persenKelulusan: number;
  rataSkor: number;
  distribusiTemuan: {
    E01_kritis: number;
    E01_marginal: number;
    E02: number;
    E03: number;
    E04: number;
    E05: number;
    E06: number;
    E07: number;
  };
  daftarUnitKritis: {
    unitId: string;
    blok: string;
    nomor: number;
    temuanKritis: string[];
  }[];
  disclaimer: string;
}

/**
 * Mengaudit kesesuaian instalasi listrik satu unit rumah dengan standar PUIL.
 */
export function auditPuilUnit(unit: UnitRumah): HasilAuditPuilUnit {
  const temuan: TemuanPuil[] = [];

  const ruanganBasah = new Set(
    (unit.ruangan || [])
      .filter(
        (r) =>
          r.fungsi === 'kamar_mandi' ||
          r.nama.toLowerCase().includes('kamar mandi') ||
          r.nama.toLowerCase().includes('wc'),
      )
      .map((r) => r.id),
  );

  // E05: Panel Hubung Bagi (PHB) tidak boleh di area basah / kamar mandi
  if (unit.panel && ruanganBasah.has(unit.panel.ruangan)) {
    temuan.push({
      kode: 'E05',
      tingkat: 'mayor',
      pesan: `Panel hubung bagi (PHB) berada di area basah (${unit.panel.ruangan}), melanggar standar keselamatan PUIL.`,
    });
  }

  // E07: Sistem pembumian (grounding)
  if (!unit.panel || !unit.panel.pembumian) {
    temuan.push({
      kode: 'E07',
      tingkat: 'kritis',
      pesan: 'Sistem pembumian (grounding) panel tidak terpasang atau tidak terdefinisi aman.',
    });
  }

  for (const c of unit.sirkuitListrik || []) {
    // E01: MCB vs KHA Kabel
    const periksaKha = periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2);
    if (periksaKha.tingkat === 'pelanggaran') {
      temuan.push({
        kode: 'E01',
        tingkat: 'kritis',
        sirkuitId: c.id,
        pesan: `${c.nama}: ${periksaKha.pesan}`,
      });
    } else if (periksaKha.tingkat === 'marginal') {
      temuan.push({
        kode: 'E01',
        tingkat: 'marginal',
        sirkuitId: c.id,
        pesan: `${c.nama}: ${periksaKha.pesan}`,
      });
    }

    // E02: Sirkuit dapur dan area basah (stop kontak/beban daya) wajib terpisah dari penerangan
    if (c.penerangan) {
      const adaBebanDayaDapur = c.titikBeban.some(
        (tb) =>
          (tb.jenis === 'pompa' || tb.jenis === 'tetap' || tb.vaNominal > 250) &&
          (tb.ruangan === 'r-dapur' || tb.ruangan === 'dapur' || ruanganBasah.has(tb.ruangan)),
      );
      if (adaBebanDayaDapur) {
        temuan.push({
          kode: 'E02',
          tingkat: 'kritis',
          sirkuitId: c.id,
          pesan: `${c.nama}: Sirkuit penerangan tidak boleh digabung dengan stop kontak atau beban daya dapur/area basah.`,
        });
      }
    }

    // E03: Jumlah titik beban per sirkuit akhir cabang (maks 10 titik)
    if (c.titikBeban.length > 10) {
      temuan.push({
        kode: 'E03',
        tingkat: 'mayor',
        sirkuitId: c.id,
        pesan: `${c.nama}: Jumlah titik beban (${c.titikBeban.length}) melebihi batas rekomendasi 10 titik per sirkuit akhir.`,
      });
    }

    // E04: Total daya titik beban tidak boleh melebihi daya nominal MCB
    const kapasitasVa = c.mcbAmpere * 220;
    const totalDayaVa = c.titikBeban.reduce((sum, tb) => sum + (tb.vaNominal || 0), 0);
    if (totalDayaVa > kapasitasVa) {
      temuan.push({
        kode: 'E04',
        tingkat: 'mayor',
        sirkuitId: c.id,
        pesan: `${c.nama}: Total daya titik beban (${totalDayaVa} VA) melebihi kapasitas aman MCB (${kapasitasVa} VA).`,
      });
    }

    // E06: Jalur dan luas kabel terdefinisi
    if (!c.kabel.luasMm2 || c.kabel.luasMm2 <= 0 || !c.segmen || c.segmen.length === 0) {
      temuan.push({
        kode: 'E06',
        tingkat: 'minor',
        sirkuitId: c.id,
        pesan: `${c.nama}: Jalur kabel atau luas penampang kabel tidak terdefinisi lengkap.`,
      });
    }
  }

  const temuanKritis = temuan.filter((t) => t.tingkat === 'kritis');
  const temuanMayor = temuan.filter((t) => t.tingkat === 'mayor' || t.tingkat === 'marginal');
  const temuanMinor = temuan.filter((t) => t.tingkat === 'minor');

  // Perhitungan skor PUIL: mulai dari 100
  let skor = 100;
  skor -= temuanKritis.length * 35;
  skor -= temuanMayor.length * 15;
  skor -= temuanMinor.length * 5;
  if (skor < 0) skor = 0;
  if (temuanKritis.length > 0 && skor > 55) {
    // Aturan 1: Temuan kritis membatasi skor maksimal 55
    skor = 55;
  }

  const lulus = temuanKritis.length === 0;

  return {
    unitId: unit.unitId,
    lulus,
    skor,
    temuanKritis,
    temuanMayor,
    temuanMinor,
    semuaTemuan: temuan,
    disclaimer: DISCLAIMER_PUIL,
  };
}

/**
 * Menghasilkan ringkasan audit PUIL untuk seluruh unit dalam klaster portofolio.
 */
export function auditPuilKlaster(units: readonly UnitRumah[]): RingkasanAuditKlasterPuil {
  let unitLulus = 0;
  let totalSkor = 0;

  const distribusiTemuan = {
    E01_kritis: 0,
    E01_marginal: 0,
    E02: 0,
    E03: 0,
    E04: 0,
    E05: 0,
    E06: 0,
    E07: 0,
  };

  const daftarUnitKritis: {
    unitId: string;
    blok: string;
    nomor: number;
    temuanKritis: string[];
  }[] = [];

  for (const u of units) {
    const hasil = auditPuilUnit(u);
    totalSkor += hasil.skor;

    if (hasil.lulus) {
      unitLulus += 1;
    } else {
      daftarUnitKritis.push({
        unitId: u.unitId,
        blok: u.alamat.blok,
        nomor: u.alamat.nomor,
        temuanKritis: hasil.temuanKritis.map((t) => t.pesan),
      });
    }

    for (const t of hasil.semuaTemuan) {
      if (t.kode === 'E01') {
        if (t.tingkat === 'kritis') distribusiTemuan.E01_kritis += 1;
        else distribusiTemuan.E01_marginal += 1;
      } else if (t.kode === 'E02') distribusiTemuan.E02 += 1;
      else if (t.kode === 'E03') distribusiTemuan.E03 += 1;
      else if (t.kode === 'E04') distribusiTemuan.E04 += 1;
      else if (t.kode === 'E05') distribusiTemuan.E05 += 1;
      else if (t.kode === 'E06') distribusiTemuan.E06 += 1;
      else if (t.kode === 'E07') distribusiTemuan.E07 += 1;
    }
  }

  const total = units.length || 1;
  const unitGagal = units.length - unitLulus;
  const persenKelulusan = Math.round((unitLulus / total) * 100);
  const rataSkor = Math.round(totalSkor / total);

  return {
    totalUnit: units.length,
    unitLulus,
    unitGagal,
    persenKelulusan,
    rataSkor,
    distribusiTemuan,
    daftarUnitKritis,
    disclaimer: DISCLAIMER_PUIL,
  };
}
