/**
 * Mesin Hunian — menjembatani simulator perilaku (`shared/src/hunian.ts`)
 * dengan bidang perangkat.
 *
 * Aturan yang dijaga berkas ini, dan alasan ia tidak boleh dilanggar:
 *
 *   F114 (paritas): aktivitas rumah TIDAK ditulis langsung ke database atau
 *   ke ringkasan UI. Ia disuntikkan ke NODE SIMULASI lewat `suntik()`, lalu
 *   mengalir keluar sebagai telemetri biasa. Artinya jalur datanya sama
 *   persis dengan ESP32 fisik: kalau besok pompa air diganti perangkat nyata,
 *   tidak ada satu baris pun di hilir yang perlu diubah.
 *
 *   F113 aturan 1: pembangkitan riwayat hanya untuk node simulasi. Mesin ini
 *   tidak pernah menyentuh perangkat bersumber `fisik`.
 */
import {
  PERANGKAT_RUMAH,
  bangkitkanAktivitas, bebanPerSirkuit, perangkatRumah, profil24Jam,
  ringkasPemakaian, ringkasanAir, ringkasanListrik,
  type Metrik, type RingkasPerangkat, type RingkasanAir, type RingkasanListrik,
  type SesiPakai, type TitikJam, type UnitRumah,
} from '@sigap/shared';

export interface RingkasanHunian {
  unitId: string;
  sekarangTs: number;
  listrik: RingkasanListrik;
  air: RingkasanAir;
  pemakaian: readonly RingkasPerangkat[];
  profil: readonly TitikJam[];
  /** Watt yang sedang mengalir di tiap sirkuit as-built. */
  bebanSirkuitWatt: Readonly<Record<string, number>>;
  /** Kompor LPG sedang menyala — memasak, bukan bocor. */
  sedangMemasak: boolean;
  /** Jumlah alat yang menyala saat ini (termasuk kulkas). */
  jumlahAktif: number;
  narasi: string;
}

/** Tegangan nominal rumah tangga PLN 1 fasa, dipakai mengubah watt ke ampere. */
const TEGANGAN_NOMINAL = 220;

/** Gas latar dapur saat tidak memasak, ppm. Di bawah ambang waspada F031. */
const GAS_LATAR_PPM = 90;
/** Kenaikan gas saat kompor menyala — pembakaran tidak pernah 100% sempurna. */
const GAS_MEMASAK_PPM = 150;
/** CO naik saat memasak; tetap jauh di bawah ambang bahaya F033. */
const CO_LATAR_PPM = 3;
const CO_MEMASAK_PPM = 6;

/** Alat yang tidak pernah dimatikan. Dihitung sekali, bukan tiap tick. */
const SIAGA: readonly string[] = PERANGKAT_RUMAH.filter((p) => p.siaga).map((p) => p.id);

export class MesinHunian {
  private sesiPerUnit = new Map<string, SesiPakai[]>();
  private rentangJam: number;

  constructor(rentangJam = 72) {
    this.rentangJam = rentangJam;
  }

  /**
   * Membangkitkan (atau membangkitkan ulang) riwayat kebiasaan satu unit.
   *
   * `sisipkanKelalaian` menaruh satu keran taman yang lupa ditutup semalaman.
   * Itu disengaja: deteksi kebocoran butuh objek yang pasti ada untuk
   * ditunjukkan, dan sesi itu ditandai `anomali: true` sehingga tidak pernah
   * bisa disalahartikan sebagai kejadian yang ditemukan secara kebetulan.
   */
  siapkan(unitId: string, sampaiTs = Date.now(), sisipkanKelalaian = true): void {
    this.sesiPerUnit.set(unitId, bangkitkanAktivitas({
      unitId, jam: this.rentangJam, sampaiTs, sisipkanKelalaian,
    }));
  }

  sesi(unitId: string): readonly SesiPakai[] {
    return this.sesiPerUnit.get(unitId) ?? [];
  }

  /** Alat yang sedang menyala pada `ts`. Alat siaga selalu ikut. */
  aktifPada(unitId: string, ts: number): string[] {
    const dariSesi = this.sesi(unitId)
      .filter((s) => s.mulaiTs <= ts && s.selesaiTs > ts)
      .map((s) => s.perangkatId);
    return [...new Set([...SIAGA, ...dariSesi])];
  }

  /**
   * Nilai yang harus disuntikkan ke satu slot pada waktu `ts`.
   *
   * Pemetaan slot → metrik sengaja ditulis eksplisit, bukan ditebak dari nama
   * slot: slot adalah as-built, dan salah tebak di sini berarti dasbor
   * menampilkan aliran air di meteran listrik.
   */
  suntikanUntuk(unitId: string, slotId: string, ts: number): Partial<Record<Metrik, number>> {
    const aktif = new Set(this.aktifPada(unitId, ts));
    const alat = [...aktif].map((id) => perangkatRumah(id)).filter((p) => p !== undefined);

    const wattTotal = alat.reduce((a, p) => a + p.dayaWatt, 0);
    const lpmTotal = alat.reduce((a, p) => a + p.airLpm, 0);
    const memasak = aktif.has('kompor-lpg');

    switch (slotId) {
      case 's-panel':
        return {
          daya_w: Math.round(wattTotal),
          arus_a: Number((wattTotal / TEGANGAN_NOMINAL).toFixed(3)),
        };

      case 's-meteran-air':
        return { aliran_lpm: Number(lpmTotal.toFixed(2)) };

      case 's-dapur-utama':
        return {
          gas_lpg_ppm: GAS_LATAR_PPM + (memasak ? GAS_MEMASAK_PPM : 0),
          asap_ppm: memasak ? 68 : 38,
        };

      case 's-udara-tamu':
        return { co_ppm: memasak ? CO_MEMASAK_PPM : CO_LATAR_PPM };

      case 's-plug-ricecooker': return this.dayaAlat('rice-cooker', aktif);
      case 's-plug-pompa': return this.dayaAlat('pompa-air', aktif);
      case 's-plug-tv': return this.dayaAlat('tv', aktif);
      case 's-plug-ac': return this.dayaAlat('ac-kamar-1', aktif);

      // Gerak mengikuti keberadaan orang: ada alat menyala di ruangan itu.
      case 's-tamu': return { gerak: this.gerakDiRuangan('r-ruang-tamu', aktif) };
      case 's-kamar-2': return { gerak: this.gerakDiRuangan('r-kamar-2', aktif) };
      case 's-pir-luar': return { gerak: this.gerakDiRuangan('luar', aktif) };

      default:
        return {};
    }
  }

  private dayaAlat(perangkatId: string, aktif: Set<string>): Partial<Record<Metrik, number>> {
    const p = perangkatRumah(perangkatId);
    if (!p) return {};
    const watt = aktif.has(perangkatId) ? p.dayaWatt : 0;
    return { daya_w: watt, arus_a: Number((watt / TEGANGAN_NOMINAL).toFixed(3)) };
  }

  private gerakDiRuangan(ruanganId: string, aktif: Set<string>): number {
    for (const id of aktif) {
      const p = perangkatRumah(id);
      if (p && !p.siaga && p.ruanganId === ruanganId) return 1;
    }
    return 0;
  }

  /** Ringkasan lengkap untuk dasbor kondisi rumah. */
  ringkasan(unitId: string, sekarangTs = Date.now()): RingkasanHunian {
    const sesi = this.sesi(unitId);
    const listrik = ringkasanListrik(sesi, sekarangTs);
    const air = ringkasanAir(sesi, sekarangTs);
    const pemakaian = ringkasPemakaian(sesi, sekarangTs, this.rentangJam);
    const beban = bebanPerSirkuit(sesi, sekarangTs);
    const aktif = this.aktifPada(unitId, sekarangTs);

    return {
      unitId,
      sekarangTs,
      listrik,
      air,
      pemakaian,
      profil: profil24Jam(sesi, sekarangTs),
      bebanSirkuitWatt: Object.fromEntries(beban),
      sedangMemasak: aktif.includes('kompor-lpg'),
      jumlahAktif: aktif.length,
      narasi: `${aktif.length} alat menyala sekarang (${listrik.wattSekarang} W). ${air.narasi}`,
    };
  }
}

/**
 * Slot mana saja yang punya sumber data dari mesin hunian. Dipakai hub untuk
 * tidak mengganggu slot yang memang harus memakai derau bawaan node simulasi.
 */
export function slotDikendalikanHunian(unit: UnitRumah): string[] {
  const dikenal = new Set([
    's-panel', 's-meteran-air', 's-dapur-utama', 's-udara-tamu',
    's-plug-ricecooker', 's-plug-pompa', 's-plug-tv', 's-plug-ac',
    's-tamu', 's-kamar-2', 's-pir-luar',
  ]);
  return unit.slotPerangkat.map((s) => s.slotId).filter((id) => dikenal.has(id));
}
