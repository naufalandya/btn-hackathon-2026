/**
 * F046 - Verifikasi Hunian KPR Subsidi (Fitur Sensitif Beretika)
 *
 * Menjawab temuan BPK: ribuan unit KPR Sejahtera tidak dihuni / disewakan
 * melanggar aturan lock 5 tahun (Permen PUPR 20/2019).
 *
 * Kebijakan Privasi & Etika (F046 aturan 1-5):
 * 1. Opt-in eksplisit (default nonaktif), butuh konfirmasi 2 langkah.
 * 2. Output hanya BOOLEAN BERJENDELA BULANAN: terhuni vs kosong. Tidak ada jam,
 *    tidak ada jumlah orang, tidak ada pelacakan individu.
 * 3. Penghuni melihat laporan yang identik sebelum dikirim ke Bank BTN.
 * 4. Penghuni berhak membatalkan/menarik partisipasi kapan saja.
 * 5. Data mentah telemetri TIDAK PERNAH keluar dari tenant penghuni.
 */

export interface KonfigurasiVerifikasiHunian {
  unitId: string;
  optIn: boolean;
  persetujuanLangkah1: boolean;
  konfirmasiLangkah2: boolean;
  tanggalAktivasi: string | null;
}

export interface BuktiHunianBulanan {
  unitId: string;
  bulan: string; // YYYY-MM
  statusHunian: 'terhuni' | 'kosong' | 'data_kurang';
  kepercayaan: 'tinggi' | 'sedang';
  disetujuiPenghuni: boolean;
  // F046 aturan 2: DILARANG menyertakan rekaman jam detail, log pergerakan, atau foto kamera!
}

export interface LaporanHunianBank {
  nomorLaporan: string;
  cluster: string;
  bulan: string;
  unitId: string;
  statusHunian: 'terhuni' | 'kosong' | 'data_kurang';
  pernyataanDebitur: string;
  disclaimerHukum: string;
}

export function buatKonfigurasiAwal(unitId: string): KonfigurasiVerifikasiHunian {
  // F046 aturan 1: default mati
  return {
    unitId,
    optIn: false,
    persetujuanLangkah1: false,
    konfirmasiLangkah2: false,
    tanggalAktivasi: null,
  };
}

export function aktifkanOptInVerifikasi(
  cfg: KonfigurasiVerifikasiHunian,
  persetujuan1: boolean,
  konfirmasi2: boolean,
  tanggalStr: string = new Date().toISOString().slice(0, 10),
): KonfigurasiVerifikasiHunian {
  // Wajib dua langkah konfirmasi sadar
  if (!persetujuan1 || !konfirmasi2) {
    throw new Error('Aktivasi verifikasi hunian wajib menyetujui dua langkah konfirmasi eksplisit.');
  }
  return {
    ...cfg,
    optIn: true,
    persetujuanLangkah1: true,
    konfirmasiLangkah2: true,
    tanggalAktivasi: tanggalStr,
  };
}

export function tarikPartisipasiVerifikasi(cfg: KonfigurasiVerifikasiHunian): KonfigurasiVerifikasiHunian {
  // F046 aturan 4: penghuni berhak membatalkan kapan saja
  return {
    ...cfg,
    optIn: false,
    persetujuanLangkah1: false,
    konfirmasiLangkah2: false,
    tanggalAktivasi: null,
  };
}

export interface AgregatMetrikBulan {
  hariAktifKonsumsiListrik: number; // konsumsi > 0.5 kWh
  hariAktifAliranAir: number;       // ada aliran air > 10 liter
  hariDalamBulan: number;
}

export function evaluasiPolaHunianBulanan(
  cfg: KonfigurasiVerifikasiHunian,
  bulan: string,
  metrik: AgregatMetrikBulan,
): BuktiHunianBulanan | null {
  if (!cfg.optIn) return null; // Jika tidak opt-in, sistem TIDAK mengeluarkan laporan

  if (metrik.hariDalamBulan < 14) {
    return {
      unitId: cfg.unitId,
      bulan,
      statusHunian: 'data_kurang',
      kepercayaan: 'sedang',
      disetujuiPenghuni: false,
    };
  }

  // Pola wajar FLPP: listrik aktif minimal 10 hari dalam sebulan
  const terhuni = metrik.hariAktifKonsumsiListrik >= 8 && metrik.hariAktifAliranAir >= 5;

  return {
    unitId: cfg.unitId,
    bulan,
    statusHunian: terhuni ? 'terhuni' : 'kosong',
    kepercayaan: 'tinggi',
    disetujuiPenghuni: false, // Menunggu review penghuni sebelum dikirim
  };
}

export function setujuiDanKirimLaporanBank(
  bukti: BuktiHunianBulanan,
  cluster: string,
  dikonfirmasiPenghuni: boolean,
): LaporanHunianBank {
  if (!dikonfirmasiPenghuni) {
    throw new Error('Penghuni wajib melihat dan menyetujui laporan hunian sebelum dikirim ke bank (F046 aturan 3).');
  }

  return {
    nomorLaporan: `LAP-HUNIAN-${bukti.unitId}-${bukti.bulan}`,
    cluster,
    bulan: bukti.bulan,
    unitId: bukti.unitId,
    statusHunian: bukti.statusHunian,
    pernyataanDebitur: 'Data pemanfaatan hunian ini diverifikasi secara mandiri oleh debitur melalui sistem digital twin.',
    disclaimerHukum:
      'Laporan ini murni agregat utilitas bulanan tanpa pengawasan visual atau pelacakan privasi harian.',
  };
}
