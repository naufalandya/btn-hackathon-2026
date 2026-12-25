/**
 * F002 - Sistem Template Tipe Rumah
 *
 * Ini fitur yang menjawab bobot Skalabilitas & Replikasi 25%:
 * developer unggah SATU denah, 500 unit langsung punya twin.
 *
 * Aturan:
 *  1. Template immutable per versi. Perubahan menaikkan versi, tidak menimpa.
 *  2. Unit menyimpan templateId + templateVersi. Upgrade tidak otomatis.
 *  3. Template boleh dicerminkan horizontal tanpa template baru.
 *  4. Orientasi utara adalah properti UNIT, bukan template.
 *  5. Template wajib punya minimal 1 slot perangkat.
 */
import type {
  Bukaan, KameraKeamanan, Pipa, PanelListrik, Ruangan, SepticTank,
  Sirkuit, SlotPerangkat, SumberAir, TandonAir,
} from './schema.ts';
import { ruanganBolehKameraDalam } from './kamera.ts';

export interface VariasiTemplate {
  cerminHorizontal: boolean;
  orientasiBebas: boolean;
}

export interface TemplateRumah {
  templateId: string;
  nama: string;
  versi: string;
  luasBangunanM2: number;
  luasTanahM2: number;
  ruangan: readonly Ruangan[];
  bukaan: readonly Bukaan[];
  panelBaku: PanelListrik | null;
  sirkuitBaku: readonly Sirkuit[];
  jalurPipaBaku: readonly Pipa[];
  septicBaku: SepticTank | null;
  sumberAirBaku: SumberAir | null;
  tandonBaku?: TandonAir | null;
  slotPerangkatBaku: readonly SlotPerangkat[];
  /** F125: kosong secara baku. Lihat fiturVarian di kamera.ts. */
  kameraBaku: readonly KameraKeamanan[];
  variasi: VariasiTemplate;
}

export interface HasilValidasiTemplate {
  valid: boolean;
  masalah: string[];
}

/** Aturan 5 dan prasyarat agar twin bisa hidup. */
export function validasiTemplate(tpl: TemplateRumah): HasilValidasiTemplate {
  const m: string[] = [];
  if (!tpl.templateId) m.push('templateId kosong');
  if (!/^\d+\.\d+\.\d+$/.test(tpl.versi)) m.push(`versi harus semver, dapat: ${tpl.versi}`);
  if (tpl.ruangan.length === 0) m.push('template tanpa ruangan');
  if (tpl.slotPerangkatBaku.length === 0) m.push('template tanpa slot perangkat, twin tidak bisa hidup (aturan 5)');
  if (tpl.sirkuitBaku.length === 0) m.push('template tanpa sirkuit listrik baku');

  const idRuangan = new Set(tpl.ruangan.map((r) => r.id));
  for (const s of tpl.slotPerangkatBaku) {
    if (s.ruangan !== 'luar' && !idRuangan.has(s.ruangan)) {
      m.push(`slot ${s.slotId} merujuk ruangan tidak ada: ${s.ruangan}`);
    }
  }
  for (const c of tpl.sirkuitBaku) {
    for (const tb of c.titikBeban) {
      if (tb.ruangan !== 'luar' && !idRuangan.has(tb.ruangan)) {
        m.push(`titik beban ${tb.id} merujuk ruangan tidak ada: ${tb.ruangan}`);
      }
    }
  }
  // F125 aturan 1: pagar lokasi kamera ditegakkan dari sumbernya, bukan hanya
  // saat ditambah lewat UI -- template yang salah pun tidak boleh lolos.
  for (const k of tpl.kameraBaku) {
    if (k.jenis !== 'dalam') continue;
    const r = tpl.ruangan.find((x) => x.id === k.ruangan);
    if (!r || !ruanganBolehKameraDalam(r.fungsi)) {
      m.push(`kamera dalam ${k.id} di luar ruang tamu/lobi (F125 aturan 1)`);
    }
  }
  return { valid: m.length === 0, masalah: m };
}

export interface PerubahanVersi {
  jenis: 'ruangan' | 'bukaan' | 'sirkuit' | 'pipa' | 'slot';
  aksi: 'ditambah' | 'dihapus' | 'diubah';
  id: string;
}

/** Diff antar versi template. Dipakai saat rekonsiliasi upgrade (F003). */
export function diffTemplate(lama: TemplateRumah, baru: TemplateRumah): PerubahanVersi[] {
  const hasil: PerubahanVersi[] = [];
  const bandingkan = (
    jenis: PerubahanVersi['jenis'],
    a: readonly { id: string }[],
    b: readonly { id: string }[],
  ) => {
    const idA = new Map(a.map((x) => [x.id, x]));
    const idB = new Map(b.map((x) => [x.id, x]));
    for (const id of idB.keys()) if (!idA.has(id)) hasil.push({ jenis, aksi: 'ditambah', id });
    for (const id of idA.keys()) if (!idB.has(id)) hasil.push({ jenis, aksi: 'dihapus', id });
    for (const [id, x] of idA) {
      const y = idB.get(id);
      if (y && JSON.stringify(x) !== JSON.stringify(y)) hasil.push({ jenis, aksi: 'diubah', id });
    }
  };
  bandingkan('ruangan', lama.ruangan, baru.ruangan);
  bandingkan('bukaan', lama.bukaan, baru.bukaan);
  bandingkan('sirkuit', lama.sirkuitBaku, baru.sirkuitBaku);
  bandingkan('pipa', lama.jalurPipaBaku, baru.jalurPipaBaku);
  bandingkan('slot', lama.slotPerangkatBaku.map((s) => ({ id: s.slotId })), baru.slotPerangkatBaku.map((s) => ({ id: s.slotId })));
  return hasil;
}
