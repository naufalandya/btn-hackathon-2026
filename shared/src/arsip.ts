/**
 * F081 - Arsip As-Built & Riwayat Rumah
 *
 * Mengubah twin dari alat pemantauan menjadi arsip aset yang bertahan
 * selama masa KPR 15-20 tahun.
 *
 * Aturan (lihat docs/features/F081-arsip-as-built.md):
 * 1. Append-only: Data as-built tidak pernah ditimpa. Setiap perubahan jadi versi baru.
 * 2. Wajib ada alasan. Perubahan tanpa foto/bukti ditandai keyakinan 'rendah'.
 * 3. Ekspor format skema dan ringkasan yang bisa dicetak untuk tukang lapangan.
 * 4. Penghuni melihat riwayat sepenuhnya; pengembang dan bank hanya melihat bagian teknis.
 * 5. Perubahan oleh tukang tercatat dengan nama dan perannya secara eksplisit.
 */
import type { Peran } from './pagar.ts';
import type { Override } from './instantiate.ts';
import type { UnitRumah } from './schema.ts';

export type KategoriPerubahan =
  | 'listrik'
  | 'sanitasi'
  | 'struktur'
  | 'finishing'
  | 'perangkat';

export interface BuktiPerubahan {
  adaFoto: boolean;
  urlFoto?: string;
  catatan?: string;
  tandaTangan?: string;
}

export interface AktorPerubahan {
  peran: Peran;
  nama: string;
  id?: string;
}

export interface VersiAsBuilt {
  nomorVersi: number;
  timestamp: string;
  aktor: AktorPerubahan;
  kategori: KategoriPerubahan;
  alasan: string;
  perubahan: readonly Override[];
  bukti: BuktiPerubahan;
  /** Aturan 2: Tanpa foto ditandai keyakinan rendah. */
  keyakinan: 'tinggi' | 'rendah';
}

export interface ArsipRumah {
  unitId: string;
  templateAwal: {
    templateId: string;
    versi: string;
  };
  dibuatPada: string;
  riwayat: readonly VersiAsBuilt[];
}

export interface InputCatatPerubahan {
  aktor: AktorPerubahan;
  kategori: KategoriPerubahan;
  alasan: string;
  perubahan: readonly Override[];
  bukti: BuktiPerubahan;
}

/**
 * Membentuk arsip as-built awal dari spesifikasi unit pertama kali diterbitkan.
 */
export function inisialisasiArsip(unit: UnitRumah, waktu?: string): ArsipRumah {
  const ts = waktu ?? new Date().toISOString();
  const versiAwal: VersiAsBuilt = {
    nomorVersi: 1,
    timestamp: ts,
    aktor: { peran: 'developer', nama: 'Pengembang Baku' },
    kategori: 'struktur',
    alasan: 'Penerbitan spesifikasi as-built awal serah terima unit',
    perubahan: [],
    bukti: { adaFoto: true, catatan: 'Dokumen BAST serah terima kunci' },
    keyakinan: 'tinggi',
  };

  return {
    unitId: unit.unitId,
    templateAwal: {
      templateId: unit.templateId,
      versi: unit.templateVersi,
    },
    dibuatPada: ts,
    riwayat: [versiAwal],
  };
}

/**
 * F081 Aturan 1: Append-only. Versi baru ditambahkan ke akhir riwayat tanpa menimpa.
 * F081 Aturan 2: Wajib memiliki alasan; tanpa foto menghasilkan keyakinan 'rendah'.
 */
export function catatPerubahan(
  arsip: ArsipRumah,
  input: InputCatatPerubahan,
  waktu?: string,
): ArsipRumah {
  const alasanBersih = input.alasan?.trim();
  if (!alasanBersih) {
    throw new Error('F081 aturan 2: setiap perubahan as-built wajib mencantumkan alasan');
  }

  const ts = waktu ?? new Date().toISOString();
  const nomorBerikutnya = arsip.riwayat.length + 1;
  const keyakinan: 'tinggi' | 'rendah' = input.bukti.adaFoto ? 'tinggi' : 'rendah';

  const versiBaru: VersiAsBuilt = {
    nomorVersi: nomorBerikutnya,
    timestamp: ts,
    aktor: { ...input.aktor },
    kategori: input.kategori,
    alasan: alasanBersih,
    perubahan: [...input.perubahan],
    bukti: { ...input.bukti },
    keyakinan,
  };

  return {
    ...arsip,
    riwayat: [...arsip.riwayat, versiBaru],
  };
}

/**
 * F081 Aturan 4: Penghuni melihat seluruh riwayat; pengembang dan bank hanya melihat aspek teknis.
 */
export function saringArsipPeran(arsip: ArsipRumah, peran: Peran): ArsipRumah {
  if (peran === 'penghuni' || peran === 'admin') {
    return arsip;
  }

  // Developer, pengelola, dan bank hanya melihat riwayat teknis keselamatan & instalasi
  const riwayatTeknis = arsip.riwayat.filter(
    (v) => v.kategori === 'listrik' || v.kategori === 'sanitasi' || v.kategori === 'struktur' || v.kategori === 'perangkat',
  );

  return {
    ...arsip,
    riwayat: riwayatTeknis,
  };
}

/**
 * F081 Aturan 3: Menghasilkan lembar ringkasan dan skema instalasi yang bisa dicetak
 * di kertas untuk tukang lapangan yang tidak membawa gawai pintar.
 */
export function cetakLembarSkemaTukang(unit: UnitRumah, arsip: ArsipRumah): string {
  const garisTebal = '='.repeat(64);
  const garisTipis = '-'.repeat(64);
  const versiTerakhir = arsip.riwayat[arsip.riwayat.length - 1];

  const baris: string[] = [
    garisTebal,
    ' LEMBAR AS-BUILT & PANDUAN INSTALASI TUKANG (SIGAP)',
    garisTebal,
    ` Unit ID        : ${unit.unitId}`,
    ` Alamat         : Blok ${unit.alamat.blok} No. ${unit.alamat.nomor}, ${unit.alamat.cluster}, ${unit.alamat.kota}`,
    ` Tipe Rumah     : ${unit.templateId} (LB ${unit.luasBangunanM2} m2 / LT ${unit.luasTanahM2} m2)`,
    ` Versi As-Built : v${versiTerakhir?.nomorVersi ?? 1} (${versiTerakhir?.timestamp.slice(0, 10) ?? '-'})`,
    garisTipis,
    ' [1] INSTALASI KELISTRIKAN (PANEL & SIRKUIT)',
  ];

  if (unit.panel) {
    baris.push(
      `     Panel Utama: Ruang ${unit.panel.ruangan} | Daya: ${unit.panel.dayaTerpasangVA} VA | Grounding: ${unit.panel.pembumian ? 'ADA (Sesuai PUIL)' : 'TIDAK ADA (BAHAYA)'}`,
    );
  }

  for (const s of unit.sirkuitListrik) {
    const outletInfo = s.titikBeban.map((t) => `${t.id} (${t.ruangan})`).join(', ');
    baris.push(
      `     - ${s.nama.padEnd(18)} (${s.id}) : MCB ${String(s.mcbAmpere).padStart(2)}A | Kabel ${s.kabel.tipe} ${s.kabel.luasMm2} mm2 | Titik: ${outletInfo || 'tidak ada'}`,
    );
  }

  baris.push(garisTipis);
  baris.push(' [2] INSTALASI AIR & SANITASI');

  const pipaBersih = unit.jalurPipa.filter((p) => p.jenis === 'air_bersih');
  const pipaKotor = unit.jalurPipa.filter((p) => p.jenis === 'air_kotor');

  baris.push(`     Pipa Air Bersih : ${pipaBersih.length} jalur (diameter baku 0.5 inci PVC)`);
  for (const p of pipaBersih) {
    const kran = p.keluaran.map((k) => `${k.jenis} (${k.ruangan})`).join(', ');
    baris.push(`       - ${p.id}: keluaran ${kran}`);
  }

  baris.push(`     Pipa Air Kotor  : ${pipaKotor.length} jalur (kloset/drain)`);
  if (unit.septicTank?.posisi) {
    baris.push(
      `     Septic Tank     : Koordinat [${unit.septicTank.posisi.join(', ')}] | Vol: ${unit.septicTank.volumeM3 ?? '-'} m3`,
    );
  } else {
    baris.push('     Septic Tank     : DATA KURANG (posisi belum terpetakan)');
  }

  if (unit.sumberAir?.posisi) {
    baris.push(
      `     Sumber Air      : ${unit.sumberAir.jenis} pada [${unit.sumberAir.posisi.join(', ')}]`,
    );
  } else {
    baris.push(`     Sumber Air      : ${unit.sumberAir?.jenis ?? 'DATA KURANG'}`);
  }

  baris.push(garisTipis);
  baris.push(' [3] RIWAYAT PERUBAHAN & TUKANG SEBELUMNYA');
  for (const v of arsip.riwayat) {
    const buktiTxt = v.bukti.adaFoto ? '[Foto Terlampir]' : '[Tanpa Foto: Keyakinan Rendah]';
    baris.push(
      `     v${v.nomorVersi} (${v.timestamp.slice(0, 10)}) oleh ${v.aktor.nama} (${v.aktor.peran}):`,
    );
    baris.push(`       Alasan: "${v.alasan}" ${buktiTxt}`);
  }

  baris.push(garisTipis);
  baris.push(' PENGESAHAN TUKANG PELAKSANA HARI INI:');
  baris.push(' Nama Tukang : ....................    Tanda Tangan: ....................');
  baris.push(' Pekerjaan   : ....................    Tanggal     : ...../...../20.....');
  baris.push(garisTebal);

  return baris.join('\n');
}
