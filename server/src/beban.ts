/**
 * F023 - Pemantauan Beban (akumulasi), dan baseline F024 aturan 1.
 *
 * Perhitungannya murni di `shared/src/beban.ts`. Yang di sini hanya
 * mengumpulkan dari jalur telemetri dan melacak DURASI di atas ambang --
 * bagian yang tidak bisa murni, karena butuh ingatan antar sampel.
 *
 * Digerakkan event dan bebas `Date.now()` di jalur keputusan (K017).
 */
import {
  arusBatasRumah, bangunBaseline, bebanNominalSirkuit, periksaPenyimpangan,
  periksaTegangan, tingkatBebanTerukur,
  type Baseline, type BebanNominal, type HasilBebanTerukur, type HasilTegangan,
  type Penyimpangan, type SampelBeban, type UnitRumah,
} from '@sigap/shared';
import { AMBANG_KUNING, AMBANG_MERAH } from '@sigap/shared';
import type { Event, EventBus } from './bus.ts';

/**
 * Jendela riwayat beban, jam.
 *
 * 80 jam, bukan 72: baseline butuh 72 jam PENUH, dan jendela yang persis 72
 * akan kehilangan sampel paling awal tepat saat jumlahnya cukup. Alasan yang
 * sama dengan JENDELA_RIWAYAT_JAM di termal.ts.
 */
export const JENDELA_BEBAN_JAM = 80;

export interface StatusBeban {
  unitId: string;
  /** Dari as-built, tersedia tanpa sensor. */
  nominalPerSirkuit: readonly BebanNominal[];
  /** Dari sensor. Sekarang cakupannya rumah, bukan sirkuit. */
  terukur: HasilBebanTerukur | null;
  tegangan: HasilTegangan | null;
  /** F023 aturan 4: dicatat, TIDAK memicu alarm ke penghuni. */
  faktorDaya: number | null;
  baseline: Baseline | null;
  penyimpangan: Penyimpangan | null;
  narasi: string;
}

interface JejakAmbang {
  sejakKuningTs: number | null;
  sejakMerahTs: number | null;
}

export class MesinBeban {
  private bus: EventBus;
  private riwayat = new Map<string, SampelBeban[]>();
  private teganganTerakhir = new Map<string, number>();
  private faktorDayaTerakhir = new Map<string, number>();
  private jejak = new Map<string, JejakAmbang>();
  /** Batas arus per perangkat, diisi saat unit didaftarkan. */
  private batasA = new Map<string, number>();
  private lepas: (() => void) | null = null;

  constructor(bus: EventBus) {
    this.bus = bus;
  }

  mulai(): void {
    if (this.lepas) return;
    this.lepas = this.bus.langganan((e) => this.terima(e));
  }

  hentikan(): void { this.lepas?.(); this.lepas = null; }

  bersihkan(): void {
    this.riwayat.clear();
    this.teganganTerakhir.clear();
    this.faktorDayaTerakhir.clear();
    this.jejak.clear();
  }

  /** Batas arus perangkat pengukur, dari daya terpasang panel. */
  daftarkanBatas(deviceId: string, dayaTerpasangVA: number): void {
    this.batasA.set(deviceId, arusBatasRumah(dayaTerpasangVA));
  }

  private terima(e: Event): void {
    if (e.jenis !== 'telemetry' || e.nilai === undefined) return;
    if (e.metrik === 'tegangan_v') { this.teganganTerakhir.set(e.deviceId, e.nilai); return; }
    if (e.metrik === 'faktor_daya') { this.faktorDayaTerakhir.set(e.deviceId, e.nilai); return; }
    if (e.metrik !== 'arus_a') return;

    const daftar = this.riwayat.get(e.deviceId) ?? [];
    daftar.push({ ts: e.ts, arusA: e.nilai, mutu: e.mutu ?? 'ok' });
    const batas = e.ts - JENDELA_BEBAN_JAM * 3_600_000;
    while (daftar.length > 0 && daftar[0]!.ts < batas) daftar.shift();
    this.riwayat.set(e.deviceId, daftar);

    this.lacakAmbang(e.deviceId, e.nilai, e.ts);
  }

  /**
   * Melacak SEJAK KAPAN arus berada di atas tiap ambang.
   *
   * Durasi dilacak dari penanda waktu, bukan dengan menghitung sampel, karena
   * interval telemetri bisa berubah -- alasan yang sama dengan integrasi jam
   * di F051.
   */
  private lacakAmbang(deviceId: string, arusA: number, ts: number): void {
    const batas = this.batasA.get(deviceId);
    if (batas === undefined || batas <= 0) return;
    const rasio = arusA / batas;
    const j = this.jejak.get(deviceId) ?? { sejakKuningTs: null, sejakMerahTs: null };

    j.sejakKuningTs = rasio >= AMBANG_KUNING ? (j.sejakKuningTs ?? ts) : null;
    j.sejakMerahTs = rasio >= AMBANG_MERAH ? (j.sejakMerahTs ?? ts) : null;
    this.jejak.set(deviceId, j);
  }

  /** Perangkat yang mengukur listrik di unit ini, bila ada. */
  private deviceListrik(unit: UnitRumah, unitId: string): string | null {
    const slot = unit.slotPerangkat.find((s) => s.kapabilitas.includes('listrik'));
    return slot ? `sim-${unitId}-${slot.slotId}` : null;
  }

  status(unit: UnitRumah): StatusBeban {
    const nominalPerSirkuit = unit.sirkuitListrik.map(bebanNominalSirkuit);
    const deviceId = this.deviceListrik(unit, unit.unitId);

    const kosong: StatusBeban = {
      unitId: unit.unitId, nominalPerSirkuit,
      terukur: null, tegangan: null, faktorDaya: null,
      baseline: null, penyimpangan: null,
      narasi: narasiNominal(nominalPerSirkuit) +
        ' Belum ada perangkat pengukur listrik, jadi beban nyatanya belum terbaca.',
    };
    if (!deviceId) return kosong;

    const daftar = this.riwayat.get(deviceId) ?? [];
    const akhir = daftar[daftar.length - 1];
    if (!akhir) return kosong;

    const batas = this.batasA.get(deviceId) ?? arusBatasRumah(unit.panel?.dayaTerpasangVA ?? 1300);
    const j = this.jejak.get(deviceId) ?? { sejakKuningTs: null, sejakMerahTs: null };
    const detik = (sejak: number | null) => (sejak === null ? 0 : (akhir.ts - sejak) / 1000);

    const terukur = tingkatBebanTerukur(
      akhir.arusA, batas, detik(j.sejakMerahTs), detik(j.sejakKuningTs), 'rumah');

    const voltTerakhir = this.teganganTerakhir.get(deviceId);
    const tegangan = voltTerakhir === undefined ? null : periksaTegangan(voltTerakhir);
    const baseline = bangunBaseline(daftar);
    const penyimpangan = periksaPenyimpangan(baseline, akhir.arusA, akhir.ts);

    return {
      unitId: unit.unitId,
      nominalPerSirkuit,
      terukur,
      tegangan,
      faktorDaya: this.faktorDayaTerakhir.get(deviceId) ?? null,
      baseline,
      penyimpangan,
      narasi: susunNarasi(nominalPerSirkuit, terukur, tegangan, baseline, penyimpangan),
    };
  }
}

function narasiNominal(nominal: readonly BebanNominal[]): string {
  const bermasalah = nominal.filter((n) => n.tingkat !== 'normal');
  if (bermasalah.length === 0) {
    return 'Beban terpasang semua sirkuit masih di bawah 80% MCB-nya, dari data as-built.';
  }
  return `${bermasalah.length} sirkuit bebannya sudah dekat MCB sebelum ada alat ` +
    `tambahan: ${bermasalah.map((n) => `${n.nama} ${Math.round(n.rasioMcb * 100)}%`).join(', ')}.`;
}

/**
 * Narasi beban. Dibatasi tiga kalimat seperti jawaban chat lain (F101 aturan
 * 5), dan selalu menyebut CAKUPAN pengukurannya -- "seluruh rumah", bukan
 * dibiarkan terbaca sebagai satu sirkuit.
 */
function susunNarasi(
  nominal: readonly BebanNominal[],
  terukur: HasilBebanTerukur,
  tegangan: HasilTegangan | null,
  baseline: Baseline,
  penyimpangan: Penyimpangan | null,
): string {
  const bagian: string[] = [terukur.catatan];

  if (penyimpangan) {
    bagian.push(penyimpangan.catatan);
  } else if (!baseline.siap) {
    // F024 aturan 1 diucapkan, bukan disembunyikan: tanpa 72 jam, yang
    // berlaku hanya ambang statis.
    bagian.push(
      `Baseline kebiasaan rumah belum terbentuk (${baseline.jamTerpantau.toFixed(1)} ` +
      'dari 72 jam), jadi yang berlaku baru ambang statis.');
  }

  if (tegangan?.rendah) bagian.push(tegangan.catatan!);
  else bagian.push(narasiNominal(nominal));

  return bagian.slice(0, 3).join(' ');
}
