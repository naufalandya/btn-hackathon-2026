/**
 * F026 Simulasi Korsleting & Lokalisasi Titik, dengan bagian F024 yang
 * benar-benar dibutuhkan untuknya.
 *
 * PEMBAGIAN KERJA YANG HARUS DIMENGERTI SEBELUM MEMBACA KODE INI.
 *
 * Rumah subsidi punya SATU titik ukur listrik, di panel. Satu titik ukur
 * mengukur SELURUH RUMAH, bukan per sirkuit. Jadi:
 *
 *   sensor       -> "ada pola arcing di rumah ini"         (bentuk gelombang)
 *   penghuni     -> "lampu kamar kedip, kulkas mati"       (titik beban mana)
 *   as-built     -> "berarti segmen ini, 4,05-6,85 m dari panel, di dinding"
 *
 * Sensor saja tidak bisa menyebut sirkuit, apalagi segmen. Yang mengubah
 * "rumahnya bermasalah" jadi "tukangnya harus membobok di sini" adalah lapisan
 * as-built, bukan sensor yang lebih mahal. Itu seluruh tesis produk ini, dan
 * kode ini disusun supaya tesis itu tidak bisa diklaim lebih dari yang benar.
 *
 * BATAS KLAIM (F024, wajib dipatuhi di UI dan narasi). Yang BOLEH dikatakan:
 * peringatan dini pola beban dan indikasi arcing, melengkapi proteksi yang ada.
 * Daftar frasa yang TIDAK boleh dipakai sengaja tidak dikutip ulang di sini --
 * tempatnya di docs/features/F024-deteksi-anomali-listrik.md, dan penegakannya
 * di scripts/check-frasa.mjs. Kita bukan AFDD: itu perangkat tersertifikasi,
 * dan juri teknis akan menguji klaim ini.
 */
import {
  arusBatasRumah, bangunTopologi, narasiLokalisasi, periksaKonsumsiHantu, rentangTersangka,
  type BuktiBeban, type ModeRumah, type RentangTersangka, type Sirkuit, type UnitRumah,
} from '@sigap/shared';
import type { Event, EventBus } from './bus.ts';

export type PolaListrik = 'lonjakan_berulang' | 'osilasi_arus' | 'tegangan_anjlok_berbeban' | 'beban_melebihi_mcb' | 'konsumsi_hantu';
export type Keyakinan = 'rendah' | 'sedang' | 'tinggi';

/**
 * Nama pola untuk manusia. Id teknis tidak pernah tampil ke penghuni maupun
 * ke juri: `tegangan_anjlok_berbeban` tidak memberi tahu siapa pun apa pun.
 */
export const LABEL_POLA: Readonly<Record<PolaListrik, string>> = {
  lonjakan_berulang: 'lonjakan arus berulang',
  osilasi_arus: 'arus naik-turun tanpa perubahan beban',
  tegangan_anjlok_berbeban: 'tegangan anjlok saat beban naik',
  beban_melebihi_mcb: 'beban melebihi 95% kapasitas MCB',
  konsumsi_hantu: 'konsumsi hantu saat rumah kosong',
};

/**
 * F024 aturan 1 mewajibkan baseline 72 jam sebelum deteksi penyimpangan aktif.
 * Tiga pola di bawah SENGAJA tidak butuh baseline: yang diperiksa adalah BENTUK
 * sinyal dalam satu jendela pendek (osilasi, lonjakan, korelasi arus-tegangan),
 * bukan perbandingan dengan kebiasaan rumah. Jadi aturan 1 tidak dilanggar,
 * dan keyakinannya pun tidak pernah 'tinggi' dari satu pola saja.
 */
export const JENDELA_POLA_DETIK = 60;

/** Minimum sampel sebelum bentuk sinyal boleh disimpulkan. Sama alasannya
 * dengan MIN_SAMPEL_LAJU di deteksi.ts: jendela pendek melahirkan alarm palsu. */
export const MIN_SAMPEL_POLA = 8;

/** Osilasi: pembalikan arah naik-turun minimal sebanyak ini dalam jendela. */
export const MIN_PEMBALIKAN_OSILASI = 5;
/** Dan amplitudonya minimal sebesar ini relatif rata-rata arus. */
export const MIN_AMPLITUDO_OSILASI_RELATIF = 0.5;
/** Osilasi berarti naik-turun TANPA perubahan beban bersih. */
export const MAKS_TREN_OSILASI_A_PER_MENIT = 1.5;

/**
 * Pembeda sebenarnya antara osilasi dan DERAU SENSOR BIASA.
 *
 * Jumlah pembalikan arah ternyata tidak membedakan apa pun: derau acak juga
 * berbalik arah di hampir setiap sampel. Yang membedakan adalah BESAR LOMPATAN
 * antar sampel dibandingkan lebar sebaran keseluruhan:
 *
 *   derau acak        -> lompatan kecil, sebaran menumpuk di tengah; rasio ~0,35
 *   osilasi dua nilai -> setiap lompatan selebar sebarannya sendiri; rasio ~1,0
 *
 * Tanpa pemeriksaan ini, derau normal 1,4 +/- 0,25 A pada rumah yang sedang
 * tenang sudah cukup memicu peringatan arcing. Itu bukan hipotesis: test
 * regresi "derau sensor TANPA skenario tidak pernah memicu alarm" menangkapnya
 * pada percobaan pertama.
 */
export const MIN_RASIO_LOMPATAN = 0.6;

/** Lonjakan: di atas rata-rata sebesar ini, dan tetangganya kembali normal. */
export const AMBANG_LONJAKAN_RELATIF = 1.8;
export const MIN_LONJAKAN_PER_MENIT = 5;

/** F024: drop tegangan lebih dari 15 persen saat beban naik. */
export const AMBANG_ANJLOK_TEGANGAN = 0.15;

export interface TemuanListrik {
  id: string;
  unitId: string;
  /** Perangkat pengukur, yaitu panel. Bukan lokasi gangguan. */
  deviceId: string;
  sumber: Event['sumber'];
  pola: PolaListrik;
  keyakinan: Keyakinan;
  dugaan: string;
  nilai: number;
  mulaiTs: number;
  tsTerakhir: number;
}

interface Sampel { ts: number; nilai: number }

export interface DiagnosaSegmen {
  unitId: string;
  /** Pola yang terbaca di panel. Kosong berarti diagnosa murni dari laporan. */
  pola: readonly PolaListrik[];
  keyakinan: Keyakinan;
  /** Sirkuit yang memuat titik beban terganggu. */
  sirkuitId: string | null;
  rentang: RentangTersangka | null;
  /** Narasi penuh: lokasi + dasar + pola panel. */
  narasi: string;
  /**
   * Hanya bagian lokasinya. Dipisah karena chat dibatasi 3 kalimat (F101
   * aturan 5), dan menyebut pola dua kali memakan satu kalimat tanpa
   * menambah informasi.
   */
  narasiLokasi: string;
  /** Segmen yang harus disorot di twin. Sisanya diredupkan (F026 alur 5). */
  segmenTersorot: readonly string[];
}

/**
 * Mesin pola kelistrikan + diagnosa segmen.
 *
 * Digerakkan tick dan bebas dari `Date.now()` di jalur keputusan, sama seperti
 * MesinDeteksi (K017). Semua waktu masuk lewat event.
 */
export class MesinListrik {
  private bus: EventBus;
  private arus = new Map<string, Sampel[]>();
  private tegangan = new Map<string, Sampel[]>();
  private temuan = new Map<string, TemuanListrik>();
  private nomor = 0;
  private lepas: (() => void) | null = null;
  private batasA = new Map<string, number>();
  private modePerUnit = new Map<string, ModeRumah>();

  constructor(bus: EventBus) {
    this.bus = bus;
  }

  /** F008 aturan 5: baca lewat langganan, bukan penyimpanan. */
  mulai(): void {
    if (this.lepas) return;
    this.lepas = this.bus.langganan((e) => this.terima(e));
  }

  hentikan(): void { this.lepas?.(); this.lepas = null; }

  daftarkanBatas(deviceId: string, dayaTerpasangVA: number): void {
    this.batasA.set(deviceId, arusBatasRumah(dayaTerpasangVA));
  }

  setModeRumah(unitId: string, mode: ModeRumah): void {
    this.modePerUnit.set(unitId, mode);
  }

  private terima(e: Event): void {
    if (e.jenis === 'state_change' && e.data?.peristiwa === 'ganti_mode_rumah' && e.unitId) {
      this.modePerUnit.set(e.unitId, e.data.modeBaru as ModeRumah);
      return;
    }
    if (e.jenis !== 'telemetry' || e.nilai === undefined) return;
    if (e.metrik === 'arus_a') { this.simpan(this.arus, e); this.periksaPola(e); }
    if (e.metrik === 'tegangan_v') { this.simpan(this.tegangan, e); }
  }

  private simpan(peta: Map<string, Sampel[]>, e: Event): void {
    const daftar = peta.get(e.deviceId) ?? [];
    daftar.push({ ts: e.ts, nilai: e.nilai! });
    const batas = e.ts - JENDELA_POLA_DETIK * 1000;
    while (daftar.length > 0 && daftar[0]!.ts < batas) daftar.shift();
    peta.set(e.deviceId, daftar);
  }

  private periksaPola(e: Event): void {
    const arus = this.arus.get(e.deviceId) ?? [];
    if (arus.length < MIN_SAMPEL_POLA) return;

    const nilai = arus.map((s) => s.nilai);
    const rata = nilai.reduce((a, b) => a + b, 0) / nilai.length;
    if (rata < 0.05) return; // rumah tanpa beban: tidak ada bentuk untuk dibaca

    const rentangMenit = (arus[arus.length - 1]!.ts - arus[0]!.ts) / 60_000;
    if (rentangMenit <= 0) return;

    // --- osilasi arus: naik-turun TANPA perubahan beban bersih ------------
    let pembalikan = 0;
    for (let i = 2; i < nilai.length; i += 1) {
      const a = nilai[i]! - nilai[i - 1]!;
      const b = nilai[i - 1]! - nilai[i - 2]!;
      if (a * b < 0) pembalikan += 1;
    }
    const sebaran = Math.max(...nilai) - Math.min(...nilai);
    const amplitudo = sebaran / rata;
    const tren = Math.abs((nilai[nilai.length - 1]! - nilai[0]!) / rentangMenit);

    let jumlahLompatan = 0;
    for (let i = 1; i < nilai.length; i += 1) jumlahLompatan += Math.abs(nilai[i]! - nilai[i - 1]!);
    const rasioLompatan = sebaran > 0 ? jumlahLompatan / (nilai.length - 1) / sebaran : 0;

    if (
      pembalikan >= MIN_PEMBALIKAN_OSILASI &&
      amplitudo >= MIN_AMPLITUDO_OSILASI_RELATIF &&
      rasioLompatan >= MIN_RASIO_LOMPATAN &&
      tren <= MAKS_TREN_OSILASI_A_PER_MENIT
    ) {
      this.catat(e, 'osilasi_arus', 'sedang', 'kontak tidak stabil atau sambungan longgar', amplitudo);
    }

    // --- lonjakan berulang: puncak terisolasi, tetangganya kembali normal --
    // CATATAN AKURASI: F024 menyebut lonjakan "< 1 detik". Telemetri kita 2
    // detik, jadi yang terbaca di sini adalah lonjakan selebar minimal satu
    // sampel. Keyakinan dibatasi 'sedang' karena itu, bukan karena malas.
    let lonjakan = 0;
    for (let i = 1; i < nilai.length - 1; i += 1) {
      const puncak = nilai[i]! >= rata * AMBANG_LONJAKAN_RELATIF;
      const tetanggaNormal =
        nilai[i - 1]! < rata * AMBANG_LONJAKAN_RELATIF &&
        nilai[i + 1]! < rata * AMBANG_LONJAKAN_RELATIF;
      if (puncak && tetanggaNormal) lonjakan += 1;
    }
    if (lonjakan / rentangMenit >= MIN_LONJAKAN_PER_MENIT) {
      this.catat(e, 'lonjakan_berulang', 'sedang', 'sambungan longgar', lonjakan / rentangMenit);
    }

    // --- tegangan anjlok saat berbeban ------------------------------------
    const anjlok = this.periksaAnjlok(e.deviceId, arus);
    if (anjlok !== null && anjlok >= AMBANG_ANJLOK_TEGANGAN) {
      this.catat(e, 'tegangan_anjlok_berbeban', 'sedang',
        'kabel undersized, jalur terlalu panjang, atau sambungan berhambatan', anjlok);
    }

    // --- beban melebihi MCB (>95% berkelanjutan) -------------------------
    const batas = this.batasA.get(e.deviceId) ?? 5.91;
    const ambangMcb95 = batas * 0.95;
    const sampelTinggi = nilai.filter((v) => v >= ambangMcb95).length;
    if (nilai.length >= MIN_SAMPEL_POLA && sampelTinggi >= Math.floor(nilai.length * 0.7) && e.nilai! >= ambangMcb95) {
      this.catat(e, 'beban_melebihi_mcb', 'tinggi', 'beban melebihi 95% kapasitas MCB secara berkelanjutan', rata);
    }

    // --- konsumsi hantu saat rumah kosong --------------------------------
    const mode = this.modePerUnit.get(e.unitId) ?? 'di_rumah';
    const hantu = periksaKonsumsiHantu(e.nilai!, mode);
    if (hantu && hantu.terdeteksi) {
      this.catat(e, 'konsumsi_hantu', 'rendah', hantu.narasi, e.nilai!);
    }
  }

  /**
   * Drop tegangan relatif antara sampel arus TINGGI dan arus RENDAH.
   *
   * Dipasangkan per waktu terdekat, bukan dirata-rata buta: tegangan dan arus
   * datang sebagai dua metrik terpisah dengan timestamp masing-masing.
   */
  private periksaAnjlok(deviceId: string, arus: Sampel[]): number | null {
    const tegangan = this.tegangan.get(deviceId) ?? [];
    if (tegangan.length < MIN_SAMPEL_POLA) return null;

    const pasangan = arus
      .map((a) => {
        const v = tegangan.reduce((best, t) =>
          Math.abs(t.ts - a.ts) < Math.abs(best.ts - a.ts) ? t : best, tegangan[0]!);
        return Math.abs(v.ts - a.ts) <= 3000 ? { arus: a.nilai, volt: v.nilai } : null;
      })
      .filter((x): x is { arus: number; volt: number } => x !== null);

    if (pasangan.length < MIN_SAMPEL_POLA) return null;

    const urut = [...pasangan].sort((a, b) => a.arus - b.arus);
    const n = Math.max(2, Math.floor(urut.length / 3));
    const rendah = urut.slice(0, n);
    const tinggi = urut.slice(-n);
    // Beban harus benar-benar berbeda, kalau tidak ini bukan "saat berbeban".
    const arusRendah = rendah.reduce((a, b) => a + b.arus, 0) / n;
    const arusTinggi = tinggi.reduce((a, b) => a + b.arus, 0) / n;
    if (arusTinggi <= arusRendah * 1.5) return null;

    const voltRendah = rendah.reduce((a, b) => a + b.volt, 0) / n;
    const voltTinggi = tinggi.reduce((a, b) => a + b.volt, 0) / n;
    if (voltRendah <= 0) return null;
    return (voltRendah - voltTinggi) / voltRendah;
  }

  private catat(
    e: Event, pola: PolaListrik, keyakinan: Keyakinan, dugaan: string, nilai: number,
  ): void {
    const kunci = `${e.deviceId}:${pola}`;
    const ada = this.temuan.get(kunci);
    if (ada) {
      ada.tsTerakhir = e.ts;
      ada.nilai = nilai;
      return; // F024 aturan 4: alarm yang sama tidak diulang
    }

    this.nomor += 1;
    const baru: TemuanListrik = {
      id: `tl-${this.nomor}`, unitId: e.unitId, deviceId: e.deviceId, sumber: e.sumber,
      pola, keyakinan, dugaan, nilai, mulaiTs: e.ts, tsTerakhir: e.ts,
    };
    this.temuan.set(kunci, baru);

    this.bus.terbitkan({
      ts: e.ts, unitId: e.unitId, deviceId: e.deviceId, sumber: e.sumber,
      jenis: 'alert',
      data: {
        peristiwa: 'pola_listrik', temuanId: baru.id, pola, keyakinan, dugaan, nilai,
        // Ditegaskan di muatan event supaya tidak ada UI yang salah membacanya.
        cakupanUkur: 'seluruh rumah dari satu titik ukur di panel',
      },
    });
  }

  temuanAktif(unitId?: string): TemuanListrik[] {
    const semua = [...this.temuan.values()];
    return unitId ? semua.filter((t) => t.unitId === unitId) : semua;
  }

  /** Aturan 5 skenario: state kembali bersih setelah demo di-reset. */
  bersihkan(): void {
    this.temuan.clear();
    this.arus.clear();
    this.tegangan.clear();
    this.modePerUnit.clear();
  }

  /**
   * F026 alur 4-6: gabungkan pola dari panel + bukti titik beban + as-built
   * menjadi satu segmen tersangka beserta narasinya.
   */
  diagnosa(unit: UnitRumah, bukti: readonly BuktiBeban[]): DiagnosaSegmen {
    const pola = this.temuanAktif(unit.unitId).map((t) => t.pola);
    const namaRuangan = new Map(unit.ruangan.map((r) => [r.id, r.nama]));

    const kosong = (narasi: string): DiagnosaSegmen => ({
      unitId: unit.unitId, pola, keyakinan: 'rendah',
      sirkuitId: null, rentang: null, narasi, narasiLokasi: narasi, segmenTersorot: [],
    });

    const terganggu = bukti.filter((b) => b.status === 'terganggu').map((b) => b.titikBebanId);
    if (terganggu.length === 0) {
      return kosong(
        pola.length > 0
          ? 'Pola arcing terbaca di panel, tapi belum ada titik beban yang dilaporkan ' +
            'terganggu. Yang bisa dikatakan sejauh ini: ada sesuatu di rumah ini. ' +
            'Untuk menunjuk segmen, perlu tahu lampu atau outlet mana yang terpengaruh.'
          : 'Tidak ada pola di panel dan tidak ada laporan titik beban. Tidak ada ' +
            'yang bisa didiagnosis, dan itu kabar baik.',
      );
    }

    // Sirkuit ditentukan oleh titik beban terganggu, bukan oleh sensor.
    const sirkuitTerlibat = unit.sirkuitListrik.filter((c: Sirkuit) =>
      c.titikBeban.some((tb) => terganggu.includes(tb.id)));

    if (sirkuitTerlibat.length === 0) {
      return kosong(
        'Titik beban yang dilaporkan tidak ada di peta as-built unit ini. ' +
        'Datanya yang perlu diperbaiki, bukan diagnosisnya yang dipaksakan.',
      );
    }
    if (sirkuitTerlibat.length > 1) {
      return kosong(
        `Titik beban terganggu tersebar di ${sirkuitTerlibat.length} sirkuit ` +
        `(${sirkuitTerlibat.map((c) => c.nama).join(', ')}). Satu gangguan segmen ` +
        'tidak bisa menjelaskan itu. Dugaan beralih ke sisi panel atau ke suplai ' +
        'masuk, dan itu perlu diperiksa teknisi, bukan ditunjuk oleh sistem.',
      );
    }

    const c = sirkuitTerlibat[0]!;
    const panel = unit.panel?.posisi ?? c.segmen[0]?.dari;
    if (!panel) return kosong('Posisi panel tidak ada di data as-built unit ini.');

    const topo = bangunTopologi(c, panel);
    // Titik beban sirkuit ini yang tidak disebut dalam bukti: tidak terpantau,
    // bukan normal. Menganggapnya normal akan MEMPERSEMPIT rentang secara palsu.
    const disebut = new Set(bukti.map((b) => b.titikBebanId));
    const lengkap: BuktiBeban[] = [
      ...bukti.filter((b) => c.titikBeban.some((tb) => tb.id === b.titikBebanId)),
      ...c.titikBeban
        .filter((tb) => !disebut.has(tb.id))
        .map((tb): BuktiBeban => ({
          titikBebanId: tb.id, status: 'tidak_terpantau', asal: 'laporan_penghuni',
        })),
    ];

    const rentang = rentangTersangka(topo, lengkap);
    const narasiLokasi = narasiLokalisasi(rentang, namaRuangan, c.nama);
    const narasiPola = pola.length > 0
      ? ` Pola di panel: ${pola.map((p) => LABEL_POLA[p]).join('; ')}.`
      : ' Tidak ada pola terbaca di panel, jadi dasarnya hanya laporan dan as-built.';

    return {
      unitId: unit.unitId,
      pola,
      // Keyakinan naik hanya kalau DUA jenis bukti sejalan: pola terukur di
      // panel DAN rentang yang konsisten. Satu saja tidak pernah 'tinggi'.
      keyakinan: rentang.konsisten && pola.length > 0 ? 'sedang' : 'rendah',
      sirkuitId: c.id,
      rentang,
      narasi: narasiLokasi + narasiPola,
      narasiLokasi,
      segmenTersorot: rentang.segmenId,
    };
  }
}
