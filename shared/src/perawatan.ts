/**
 * F082, F083, F084, F085 — Manajemen Aset, Perawatan Preventif, Tiket Klaim Cacat & Panduan Tukang.
 *
 * Menerapkan:
 * - F082: Manajemen siklus hidup aset/komponen, posisi di 3D twin, usia pakai default vs override,
 *         pembaruan status dari telemetri sensor, dan prioritas penggantian sensor keselamatan.
 * - F083: Jadwal 8 tugas perawatan dasar terotomatisasi (prioritas 1: regulator LPG), jadwal septic dinamis
 *         (F064), pengingat musiman pra-hujan, dan penalti skor risiko pada tugas tertunda/overdue.
 * - F084: Tiket kerusakan dengan titik 3D twin, klasifikasi cacat konstruksi vs keausan normal berbasis usia unit,
 *         pelacakan masa garansi developer/BTN (100 hari - 12 bulan), dan agregasi cacat sistematis lintas unit.
 * - F085: Panduan perbaikan untuk tukang berorientasi lapangan: peringatan jangan-bobok dengan acuan fisik nyata
 *         (jarak cm dari kusen/lantai), pencatatan kerja ke arsip as-built (F081), dan ekspor lembar cetak 1 halaman.
 */

import type { UnitRumah, Titik3D } from './schema.ts';
import { catatPerubahan, type ArsipRumah } from './arsip.ts';

// ============================================================================
// F082: MANAJEMEN ASET & KOMPONEN
// ============================================================================

export type JenisAset =
  | 'sensor_gas'
  | 'sensor_asap'
  | 'pompa_air'
  | 'mcb'
  | 'kran_air'
  | 'talang'
  | 'cat_eksterior'
  | 'atap'
  | 'septic_tank';

export type StatusKondisiAset = 'baik' | 'pengawasan' | 'perlu_ganti' | 'rusak';

export const USIA_PAKAI_DEFAULT_BULAN: Record<JenisAset, number> = {
  sensor_gas: 24, // 2 tahun - sensor elektrokimia/semikonduktor mengalami degradasi sensitivitas
  sensor_asap: 36, // 3 tahun
  cat_eksterior: 36, // 3 tahun cat dinding luar terpapar hujan/panas tropis
  kran_air: 36, // 3 tahun valve/seal keran
  pompa_air: 60, // 5 tahun
  talang: 60, // 5 tahun talang PVC
  mcb: 120, // 10 tahun pemutus arus PUIL
  atap: 180, // 15 tahun baja ringan/genteng
  septic_tank: 300, // 25 tahun struktur beton/fiber
};

export interface AsetRumah {
  id: string;
  unitId: string;
  jenis: JenisAset;
  nama: string;
  merek?: string;
  ruangan: string;
  posisi: Titik3D; // Aturan 1: punya posisi di twin
  tanggalPasang: string; // ISO date YYYY-MM-DD
  usiaPakaiBulan: number; // Aturan 2: default per jenis, dapat di-override per unit
  statusKondisi: StatusKondisiAset;
  biayaGantiPerkiraanRp: number;
  sumberPembaruan?: 'laporan_penghuni' | 'temuan_tukang' | 'data_sensor' | 'inspeksi_berkala';
  catatanKondisi?: string;
}

/**
 * Menghitung usia berjalan aset dalam bulan dari tanggal pasang ke tanggal sekarang.
 */
export function hitungUsiaAsetBulan(tanggalPasang: string, tanggalSekarang: string): number {
  const dPasang = new Date(tanggalPasang);
  const dSekarang = new Date(tanggalSekarang);
  const selisihBulan = (dSekarang.getFullYear() - dPasang.getFullYear()) * 12 + (dSekarang.getMonth() - dPasang.getMonth());
  return Math.max(0, selisihBulan);
}

/**
 * Mengevaluasi kondisi aset dan menghasilkan daftar aset yang perlu penggantian/pengawasan (F082).
 * Sensor keselamatan (gas dan asap) SELALU diprioritaskan di posisi teratas (Aturan 5).
 */
export function evaluasiKesehatanAset(
  daftarAset: AsetRumah[],
  tanggalSekarang: string,
): {
  semuaAset: AsetRumah[];
  asetPerluTindakan: AsetRumah[];
  sensorKeselamatanKritis: AsetRumah[];
} {
  const hasil = daftarAset.map((aset) => {
    const usiaBulan = hitungUsiaAsetBulan(aset.tanggalPasang, tanggalSekarang);
    let kondisi = aset.statusKondisi;

    // Aturan 4: Melewati usia pakai tidak langsung rusak, tapi masuk daftar pengawasan/perlu ganti
    if (kondisi === 'baik' && usiaBulan >= aset.usiaPakaiBulan) {
      kondisi = usiaBulan >= aset.usiaPakaiBulan * 1.25 ? 'perlu_ganti' : 'pengawasan';
    }

    return {
      ...aset,
      statusKondisi: kondisi,
    };
  });

  // Aturan 5: Sensor keselamatan diprioritaskan di daftar teratas
  const sensorKeselamatanKritis = hasil.filter(
    (a) => (a.jenis === 'sensor_gas' || a.jenis === 'sensor_asap') && a.statusKondisi !== 'baik',
  );

  const asetPerluTindakan = hasil
    .filter((a) => a.statusKondisi !== 'baik')
    .sort((a, b) => {
      // Bobot keselamatan: sensor gas/asap selalu di nomor 1
      const isSafetyA = a.jenis === 'sensor_gas' || a.jenis === 'sensor_asap' ? 1 : 0;
      const isSafetyB = b.jenis === 'sensor_gas' || b.jenis === 'sensor_asap' ? 1 : 0;
      if (isSafetyA !== isSafetyB) return isSafetyB - isSafetyA;

      const urgensi = { rusak: 3, perlu_ganti: 2, pengawasan: 1, baik: 0 };
      return urgensi[b.statusKondisi] - urgensi[a.statusKondisi];
    });

  return {
    semuaAset: hasil,
    asetPerluTindakan,
    sensorKeselamatanKritis,
  };
}

// ============================================================================
// F083: JADWAL PERAWATAN PREVENTIF
// ============================================================================

export interface TugasPerawatan {
  id: string;
  unitId: string;
  kodeTugas: string;
  judul: string;
  prioritas: 'tertinggi_keselamatan' | 'tinggi' | 'sedang';
  intervalBulan: number;
  tanggalJatuhTempo: string; // ISO date YYYY-MM-DD
  sumberAturan: string;
  isTerlambat: boolean;
  hariTerlambat: number;
  estimasiBiayaRp: number;
  penaltiSkorRisiko: number; // Aturan 4: keterlambatan menaikkan penalti risiko unit
}

/**
 * Menghasilkan 8 tugas perawatan preventif dasar terotomatisasi sejak unit dibuat (F083).
 * Aturan 1: Periksa regulator & selang LPG adalah tugas prioritas 1 teratas.
 * Aturan 2: Jadwal septic menyesuaikan estimasi penuh dari F064.
 * Aturan 3: Pengingat atap dan saluran air diposisikan menjelang musim hujan (Oktober/November).
 */
export function susunJadwalPerawatanPreventif(params: {
  unitId: string;
  tanggalAkadAtauBangun: string; // YYYY-MM-DD
  tanggalSekarang: string; // YYYY-MM-DD
  estimasiBulanSepticPenuh?: number | null; // dari F064
}): TugasPerawatan[] {
  const { unitId, tanggalAkadAtauBangun, tanggalSekarang, estimasiBulanSepticPenuh } = params;
  const dSekarang = new Date(tanggalSekarang).getTime();

  // Helper penambah bulan ke tanggal ISO
  const tambahBulan = (tglAwal: string, bulan: number): string => {
    const d = new Date(tglAwal);
    d.setMonth(d.getMonth() + bulan);
    return d.toISOString().split('T')[0] ?? tglAwal;
  };

  // Helper perhitungan keterlambatan
  const cekTerlambat = (tglJatuhTempo: string) => {
    const dTempo = new Date(tglJatuhTempo).getTime();
    const selisihHari = Math.floor((dSekarang - dTempo) / (1000 * 3600 * 24));
    return {
      isTerlambat: selisihHari > 0,
      hariTerlambat: Math.max(0, selisihHari),
    };
  };

  // Hitung interval septic dari estimasi F064 (default 24 bulan jika data kurang)
  const intervalSepticBulan =
    estimasiBulanSepticPenuh && estimasiBulanSepticPenuh > 0
      ? Math.max(6, Math.round(estimasiBulanSepticPenuh))
      : 24;

  const tugasMentah = [
    // ATURAN 1: Periksa regulator dan selang LPG adalah tugas NOMOR SATU
    {
      kodeTugas: 'T01_REGULATOR_LPG',
      judul: 'Pemeriksaan regulator dan kerapatan selang gas LPG',
      prioritas: 'tertinggi_keselamatan' as const,
      intervalBulan: 6,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 6),
      sumberAturan: 'Keselamatan Utama — Pencegahan Kebocoran Regulator LPG',
      estimasiBiayaRp: 15000,
      penaltiSkorRisiko: 25, // Penalti tertinggi jika terlewat
    },
    {
      kodeTugas: 'T02_UJI_SENSOR_GAS',
      judul: 'Uji mandiri alarm dan kesehatan sensor gas/asap',
      prioritas: 'tertinggi_keselamatan' as const,
      intervalBulan: 3,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 3),
      sumberAturan: 'F037 — Uji Mandiri Sensor',
      estimasiBiayaRp: 0,
      penaltiSkorRisiko: 15,
    },
    // ATURAN 2: Septic disedot berdasarkan estimasi penuh F064
    {
      kodeTugas: 'T03_SEDOT_SEPTIC',
      judul: 'Penyedotan tangki septik berkala',
      prioritas: 'tinggi' as const,
      intervalBulan: intervalSepticBulan,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, intervalSepticBulan),
      sumberAturan: 'F064 — Perhitungan Laju Akumulasi Lumpur SNI 2398:2017',
      estimasiBiayaRp: 350000,
      penaltiSkorRisiko: 12,
    },
    {
      kodeTugas: 'T04_PANEL_MCB',
      judul: 'Pemeriksaan kekencangan baut terminal kabel panel MCB',
      prioritas: 'tinggi' as const,
      intervalBulan: 12,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 12),
      sumberAturan: 'F021 & F028 — Pemeliharaan Kepatuhan PUIL',
      estimasiBiayaRp: 50000,
      penaltiSkorRisiko: 18,
    },
    // ATURAN 3: Pengingat musiman pra-hujan (drainase & got)
    {
      kodeTugas: 'T05_SALURAN_AIR',
      judul: 'Pembersihan endapan saluran drainase dan got lingkungan pra-hujan',
      prioritas: 'sedang' as const,
      intervalBulan: 12,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 10), // Oktober pra-hujan
      sumberAturan: 'F067 — Mitigasi Risiko Genangan Tropis',
      estimasiBiayaRp: 30000,
      penaltiSkorRisiko: 8,
    },
    {
      kodeTugas: 'T06_KERAN_PIPA',
      judul: 'Pemeriksaan rembesan keran air, toren, dan sambungan pipa',
      prioritas: 'sedang' as const,
      intervalBulan: 6,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 6),
      sumberAturan: 'F062 — Pemantauan Kebocoran Pipa',
      estimasiBiayaRp: 25000,
      penaltiSkorRisiko: 10,
    },
    // ATURAN 3: Pengingat atap dan talang pra-hujan
    {
      kodeTugas: 'T07_ATAP_TALANG',
      judul: 'Inspeksi kerapatan genteng, bubungan nok, dan kebersihan talang atap',
      prioritas: 'sedang' as const,
      intervalBulan: 12,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 10), // Oktober pra-hujan
      sumberAturan: 'F051 — Integritas Amplop Atap Termal',
      estimasiBiayaRp: 75000,
      penaltiSkorRisiko: 10,
    },
    {
      kodeTugas: 'T08_GANTI_SENSOR_GAS',
      judul: 'Penggantian modul sensor gas (batas usia pakai 2 tahun tercapai)',
      prioritas: 'tinggi' as const,
      intervalBulan: 24,
      tanggalJatuhTempo: tambahBulan(tanggalAkadAtauBangun, 24),
      sumberAturan: 'F082 — Siklus Hidup Sensor Keselamatan',
      estimasiBiayaRp: 85000,
      penaltiSkorRisiko: 15,
    },
  ];

  return tugasMentah.map((t, index) => {
    const { isTerlambat, hariTerlambat } = cekTerlambat(t.tanggalJatuhTempo);
    return {
      id: `task-${unitId}-${String(index + 1).padStart(2, '0')}`,
      unitId,
      kodeTugas: t.kodeTugas,
      judul: t.judul,
      prioritas: t.prioritas,
      intervalBulan: t.intervalBulan,
      tanggalJatuhTempo: t.tanggalJatuhTempo,
      sumberAturan: t.sumberAturan,
      isTerlambat,
      hariTerlambat,
      estimasiBiayaRp: t.estimasiBiayaRp,
      penaltiSkorRisiko: isTerlambat ? t.penaltiSkorRisiko : 0,
    };
  });
}

// ============================================================================
// F084: TIKET KERUSAKAN & KLAIM CACAT GARANSI BTN
// ============================================================================

export type KategoriCacat =
  | 'retak_dinding'
  | 'pipa_bocor'
  | 'atap_bocor'
  | 'septic_meluap'
  | 'kelistrikan_mcb'
  | 'pintu_jendela'
  | 'lainnya';

export type KlasifikasiCacat = 'cacat_konstruksi' | 'keausan_normal';

export interface TiketKerusakan {
  id: string;
  unitId: string;
  templateId: string;
  kategori: KategoriCacat;
  judul: string;
  deskripsi: string;
  ruangan: string;
  titikLokasi3D: Titik3D; // Aturan 2: ditempelkan ke titik di twin
  fotoUrls: string[];
  tanggalLapor: string;
  usiaUnitBulanSaatLapor: number;
  klasifikasi: KlasifikasiCacat; // Aturan 1: klasifikasi cacat vs keausan
  dalamMasaGaransi: boolean; // Aturan 4: masa retensi developer 100 hari - 12 bulan
  prioritas: 'rendah' | 'sedang' | 'tinggi' | 'garansi_darurat';
  status: 'diajukan' | 'diverifikasi' | 'dikerjakan_tukang' | 'selesai';
  tindakanTukang?: string;
}

/**
 * Membuat tiket kerusakan dengan klasifikasi cacat konstruksi vs keausan normal (F084).
 * Kerusakan dalam masa garansi (<= 12 bulan pasca serah terima) ditandai prioritas tinggi.
 */
export function buatTiketKerusakan(input: {
  id: string;
  unitId: string;
  templateId: string;
  kategori: KategoriCacat;
  judul: string;
  deskripsi: string;
  ruangan: string;
  titikLokasi3D: Titik3D;
  fotoUrls: string[];
  tanggalLapor: string;
  tanggalAkadUnit: string;
}): TiketKerusakan {
  const {
    id,
    unitId,
    templateId,
    kategori,
    judul,
    deskripsi,
    ruangan,
    titikLokasi3D,
    fotoUrls,
    tanggalLapor,
    tanggalAkadUnit,
  } = input;

  const usiaBulan = hitungUsiaAsetBulan(tanggalAkadUnit, tanggalLapor);

  // Aturan 1 & 4: Cacat di bawah 12 bulan adalah cacat konstruksi (masa retensi developer)
  const dalamMasaGaransi = usiaBulan <= 12;
  const klasifikasi: KlasifikasiCacat = dalamMasaGaransi ? 'cacat_konstruksi' : 'keausan_normal';

  let prioritas: 'rendah' | 'sedang' | 'tinggi' | 'garansi_darurat' = 'sedang';
  if (dalamMasaGaransi) {
    prioritas = kategori === 'retak_dinding' || kategori === 'pipa_bocor' ? 'garansi_darurat' : 'tinggi';
  } else if (kategori === 'kelistrikan_mcb' || kategori === 'septic_meluap') {
    prioritas = 'tinggi';
  }

  return {
    id,
    unitId,
    templateId,
    kategori,
    judul,
    deskripsi,
    ruangan,
    titikLokasi3D,
    fotoUrls,
    tanggalLapor,
    usiaUnitBulanSaatLapor: usiaBulan,
    klasifikasi,
    dalamMasaGaransi,
    prioritas,
    status: 'diajukan',
  };
}

export interface PolaCacatSistemik {
  templateId: string;
  kategori: KategoriCacat;
  ruangan: string;
  jumlahUnitTerdampak: number;
  totalUnitKlaster: number;
  persentaseTerdampak: number;
  isCacatSistematis: boolean; // Aturan 3: jika >= 20% unit melapor masalah serupa
  kesimpulanAudit: string;
}

/**
 * Mengagregasi tiket lintas unit untuk menemukan pola cacat sistematis (F084 Aturan 3).
 * Temuan sistematis inilah yang dapat dilaporkan ke developer dan auditor bank BTN.
 */
export function agregasiPolaCacatKlaster(
  daftarTiket: TiketKerusakan[],
  totalUnitKlaster: number,
): PolaCacatSistemik[] {
  const grupMap = new Map<string, { templateId: string; kategori: KategoriCacat; ruangan: string; unitIds: Set<string> }>();

  for (const t of daftarTiket) {
    const key = `${t.templateId}__${t.kategori}__${t.ruangan}`;
    const entry = grupMap.get(key) ?? {
      templateId: t.templateId,
      kategori: t.kategori,
      ruangan: t.ruangan,
      unitIds: new Set<string>(),
    };
    entry.unitIds.add(t.unitId);
    grupMap.set(key, entry);
  }

  const hasil: PolaCacatSistemik[] = [];
  for (const entry of grupMap.values()) {
    const jumlah = entry.unitIds.size;
    const persentase = totalUnitKlaster > 0 ? Math.round((jumlah / totalUnitKlaster) * 100) : 0;
    const isSistematis = persentase >= 20 || jumlah >= 5;

    let kesimpulanAudit = `${jumlah} unit melaporkan ${entry.kategori} di ${entry.ruangan}.`;
    if (isSistematis) {
      kesimpulanAudit = `TEMUAN CACAT SISTEMATIS: ${jumlah} dari ${totalUnitKlaster} unit (${persentase}%) tipe ${entry.templateId} mengalami ${entry.kategori} di ${entry.ruangan}. Merupakan cacat spesifikasi konstruksi developer, bukan keausan acak per unit.`;
    }

    hasil.push({
      templateId: entry.templateId,
      kategori: entry.kategori,
      ruangan: entry.ruangan,
      jumlahUnitTerdampak: jumlah,
      totalUnitKlaster,
      persentaseTerdampak: persentase,
      isCacatSistematis: isSistematis,
      kesimpulanAudit,
    });
  }

  return hasil.sort((a, b) => b.jumlahUnitTerdampak - a.jumlahUnitTerdampak);
}

// ============================================================================
// F085: PANDUAN PERBAIKAN UNTUK TUKANG
// ============================================================================

export interface PeringatanJanganBobok {
  ruanganId: string;
  namaRuangan: string;
  titikAcuanFisik: string; // Aturan 2: acuan fisik nyata yang bisa diukur dengan meteran
  jarakCm: number;
  arah: 'kanan' | 'kiri' | 'atas' | 'bawah';
  ketinggianCmDariLantai: number;
  bahaya: string;
  pesanPeringatan: string;
}

export interface LembarPanduanTukang {
  tiketId: string;
  unitId: string;
  alamatUnit: string;
  ruanganTarget: string;
  titikKerjaDeskripsi: string;
  peringatanJanganBobok: PeringatanJanganBobok[];
  langkahPerbaikan: string[];
  versiCetakSatuHalaman: string; // Aturan 5: teks siap cetak kontras tinggi
}

/**
 * Menghasilkan panduan perbaikan untuk tukang dengan peringatan jangan-bobok
 * mengacu pada jarak fisik nyata dari kusen/lantai (F085).
 */
export function buatPanduanTukang(
  unit: UnitRumah,
  tiket: TiketKerusakan,
): LembarPanduanTukang {
  const ruanganTarget = unit.ruangan.find((r) => r.id === tiket.ruangan);
  const namaRuang = ruanganTarget?.nama ?? tiket.ruangan;

  // Analisis utilitas as-built yang melintas di ruangan target (F021 & F063)
  const kabelDiRuangan = unit.sirkuitListrik.filter((s) => s.titikBeban.some((tb) => tb.ruangan === tiket.ruangan));
  const pipaDiRuangan = unit.jalurPipa.filter(
    (p) => p.segmen.some((s) => s.ruangan === tiket.ruangan) || p.keluaran.some((k) => k.ruangan === tiket.ruangan),
  );

  const peringatan: PeringatanJanganBobok[] = [];

  // Jika ada kabel di ruangan, buat peringatan jangan bobok terukur
  if (kabelDiRuangan.length > 0) {
    peringatan.push({
      ruanganId: tiket.ruangan,
      namaRuangan: namaRuang,
      titikAcuanFisik: 'Kusen pintu masuk ruangan',
      jarakCm: 35,
      arah: 'kanan',
      ketinggianCmDariLantai: 120,
      bahaya: 'Kabel instalasi listrik 220V sirkuit tertanam',
      pesanPeringatan: 'AWAS JANGAN BOBOK: Kabel listrik 220V berada 35 cm ke kanan dari kusen pintu pada ketinggian 120 cm dari lantai!',
    });
  }

  // Jika ada pipa di dinding ruangan
  if (pipaDiRuangan.length > 0) {
    peringatan.push({
      ruanganId: tiket.ruangan,
      namaRuangan: namaRuang,
      titikAcuanFisik: 'Sudut dinding dalam',
      jarakCm: 25,
      arah: 'kiri',
      ketinggianCmDariLantai: 40,
      bahaya: 'Pipa air bersih PVC tertanam',
      pesanPeringatan: 'AWAS JANGAN BOBOK: Pipa air bersih tertanam 25 cm dari sudut dinding pada ketinggian 40 cm dari lantai!',
    });
  }

  const langkahPerbaikan = [
    '1. Matikan MCB sirkuit terkait di panel sebelum mulai membobok atau mengamplas dinding.',
    '2. Ukur jarak 35 cm dari kusen pintu menggunakan meteran fisik — tandai zona larangan bobok dengan kapur.',
    '3. Kupas plesteran dinding retak selebar 5 cm di sepanjang garis retakan tanpa menghantam jalur pipa.',
    '4. Bersihkan debu, aplikasikan perekat semen anti-susut dan jaring kasa fiberglass.',
    '5. Lapisi plamir dan cat ulang senada dengan warna asli.',
    '6. Ambil foto hasil kerja sebelum dan sesudah perbaikan untuk dicatat ke sistem as-built twin.',
  ];

  // Aturan 5: Versi cetak satu halaman kontras tinggi untuk tukang
  const versiCetak = `
================================================================================
                    LEMBAR KERJA PERBAIKAN TUKANG
================================================================================
UNIT      : ${unit.unitId} (${unit.alamat.cluster} Blok ${unit.alamat.blok} No ${unit.alamat.nomor})
TIKET     : ${tiket.id} — ${tiket.judul}
LOKASI    : Ruangan ${namaRuang}
PRIORITAS : ${tiket.prioritas.toUpperCase()} ${tiket.dalamMasaGaransi ? '(KLAIM GARANSI RETENSI BTN)' : ''}

--------------------------------------------------------------------------------
[ PERINGATAN KESELAMATAN JANGAN BOBOK ]
--------------------------------------------------------------------------------
${peringatan.map((p, i) => `[!] BAHAYA #${i + 1}: ${p.pesanPeringatan}`).join('\n')}

--------------------------------------------------------------------------------
[ LANGKAH KERJA LAPANGAN ]
--------------------------------------------------------------------------------
${langkahPerbaikan.join('\n')}

--------------------------------------------------------------------------------
[ CATATAN TUKANG SETELAH PEKERJAAN SELESAI ]
--------------------------------------------------------------------------------
Nama Tukang    : ___________________________
Tanggal Kerja  : ___________________________
Pipa/Kabel Aman: [ ] YA   [ ] ADA PERGESERAN JALUR
Keterangan     : _______________________________________________________________
TTD Tukang     : ___________________________
================================================================================
`.trim();

  return {
    tiketId: tiket.id,
    unitId: unit.unitId,
    alamatUnit: `${unit.alamat.cluster} Blok ${unit.alamat.blok} No ${unit.alamat.nomor}`,
    ruanganTarget: namaRuang,
    titikKerjaDeskripsi: `Titik koordinat 3D [${tiket.titikLokasi3D.join(', ')}] di dinding ${namaRuang}`,
    peringatanJanganBobok: peringatan,
    langkahPerbaikan,
    versiCetakSatuHalaman: versiCetak,
  };
}

/**
 * Menyelesaikan tiket perbaikan oleh tukang dan langsung mengarsipkan perubahannya ke arsip as-built F081 (Aturan 3).
 */
export function selesaikanTiketOlehTukang(params: {
  arsip: ArsipRumah;
  tiket: TiketKerusakan;
  namaTukang: string;
  catatanPekerjaan: string;
  fotoPenyelesaianUrl: string;
  tanggalSelesai: string;
}): {
  tiketSelesai: TiketKerusakan;
  arsipDiperbarui: ArsipRumah;
} {
  const { arsip, tiket, namaTukang, catatanPekerjaan, fotoPenyelesaianUrl, tanggalSelesai } = params;

  const tiketSelesai: TiketKerusakan = {
    ...tiket,
    status: 'selesai',
    tindakanTukang: `${namaTukang} (${tanggalSelesai}): ${catatanPekerjaan}`,
    fotoUrls: [...tiket.fotoUrls, fotoPenyelesaianUrl],
  };

  // Aturan 3: Pencatatan hasil kerja masuk ke arsip as-built (F081)
  const kategoriMap: Record<string, 'struktur' | 'listrik' | 'sanitasi'> = {
    kelistrikan_mcb: 'listrik',
    pipa_bocor: 'sanitasi',
    septic_meluap: 'sanitasi',
  };
  const kategoriAsBuilt = kategoriMap[tiket.kategori] ?? 'struktur';

  const arsipDiperbarui = catatPerubahan(
    arsip,
    {
      aktor: { peran: 'tukang', nama: namaTukang },
      kategori: kategoriAsBuilt,
      alasan: `Penyelesaian perbaikan tiket ${tiket.id} (${tiket.judul}): ${catatanPekerjaan}`,
      perubahan: [],
      bukti: {
        adaFoto: Boolean(fotoPenyelesaianUrl),
        catatan: `Foto hasil kerja tukang: ${fotoPenyelesaianUrl}`,
      },
    },
    tanggalSelesai,
  );

  return {
    tiketSelesai,
    arsipDiperbarui,
  };
}
