/**
 * F042 — Kontrol Akses & Kunci Sementara.
 *
 * Menerapkan:
 * - Otorisasi akses sementara berjangka waktu untuk tukang/tamu yang terikat pada tiket perawatan (F085).
 * - Aturan 1: Akses selalu berjangka waktu dan otomatis kedaluwarsa setelah jendela waktu habis.
 * - Aturan 2: Setiap aktivitas pembukaan/pemberian tercatat dalam log audit terikat tiket.
 * - Aturan 3: Penghuni dapat mencabut izin akses seketika dengan efek langsung.
 * - Aturan 4: Hak memberi akses eksklusif milik penghuni unit; pengelola dan developer ditolak.
 * - Aturan 5: Otorisasi digital & audit transparan, tanpa klaim membuka kunci pintar fisik di Fase 3.
 */

export type PeranPenerimaAkses = 'tukang' | 'tamu' | 'inspektur';
export type StatusIzinAkses = 'aktif' | 'kedaluwarsa' | 'dicabut' | 'digunakan';

export interface IzinAksesSementara {
  id: string;
  unitId: string;
  tiketId?: string; // Aturan 2: terikat tiket perawatan bila untuk tukang
  namaPenerima: string;
  peran: PeranPenerimaAkses;
  waktuMulai: string; // ISO date-time
  waktuSelesai: string; // ISO date-time
  kodeAksesSekaliPakai: string; // token/PIN 6 digit
  status: StatusIzinAkses;
  diberikanOlehPeran: 'penghuni' | 'pengelola' | 'developer';
  diberikanPada: string;
  dicabutPada?: string;
  catatanKeperluan: string;
}

export interface LogAktivitasAkses {
  id: string;
  izinId: string;
  unitId: string;
  tiketId?: string;
  namaAktor: string;
  peranAktor: PeranPenerimaAkses;
  waktuAkses: string; // ISO date-time
  statusPercobaan: 'berhasil' | 'ditolak_kedaluwarsa' | 'ditolak_dicabut' | 'ditolak_kode_salah';
  keterangan: string;
}

/**
 * Membuat izin akses sementara baru (F042).
 * Aturan 4: Hanya peran 'penghuni' yang berhak menerbitkan akses. Pengelola/developer ditolak!
 */
export function buatIzinAksesSementara(input: {
  id: string;
  unitId: string;
  tiketId?: string;
  namaPenerima: string;
  peran: PeranPenerimaAkses;
  waktuMulai: string;
  waktuSelesai: string;
  pemberiAksesPeran: 'penghuni' | 'pengelola' | 'developer';
  catatanKeperluan: string;
  waktuSekarang?: string;
}): IzinAksesSementara {
  const {
    id,
    unitId,
    tiketId,
    namaPenerima,
    peran,
    waktuMulai,
    waktuSelesai,
    pemberiAksesPeran,
    catatanKeperluan,
    waktuSekarang = new Date().toISOString(),
  } = input;

  // Aturan 4: Akses HANYA bisa diberikan oleh penghuni. Pengelola/developer tidak punya hak.
  if (pemberiAksesPeran !== 'penghuni') {
    throw new Error(
      `F042 aturan 4: Akses rumah hanya boleh diberikan oleh penghuni. Peran '${pemberiAksesPeran}' dilarang menerbitkan izin akses.`,
    );
  }

  // Generate kode unik sekali pakai 6-digit (deterministik berbasis id)
  const kodeAksesSekaliPakai = String(Math.abs(id.split('').reduce((acc, c) => (acc << 5) - acc + c.charCodeAt(0), 0)) % 900000 + 100000);

  return {
    id,
    unitId,
    tiketId,
    namaPenerima,
    peran,
    waktuMulai,
    waktuSelesai,
    kodeAksesSekaliPakai,
    status: 'aktif',
    diberikanOlehPeran: 'penghuni',
    diberikanPada: waktuSekarang,
    catatanKeperluan,
  };
}

/**
 * Memvalidasi penggunaan kode akses sementara dan mencatat log audit (F042 Aturan 1 & 2).
 */
export function validasiPenggunaanAkses(params: {
  izin: IzinAksesSementara;
  kodeInput: string;
  waktuAkses: string;
}): {
  statusPercobaan: 'berhasil' | 'ditolak_kedaluwarsa' | 'ditolak_dicabut' | 'ditolak_kode_salah';
  log: LogAktivitasAkses;
  izinTerbaru: IzinAksesSementara;
} {
  const { izin, kodeInput, waktuAkses } = params;
  const tAkses = new Date(waktuAkses).getTime();
  const tMulai = new Date(izin.waktuMulai).getTime();
  const tSelesai = new Date(izin.waktuSelesai).getTime();

  let statusPercobaan: LogAktivitasAkses['statusPercobaan'] = 'berhasil';
  let keterangan = `Akses digital terverifikasi untuk ${izin.namaPenerima} (${izin.catatanKeperluan}).`;
  let statusIzin = izin.status;

  // Cek pencabutan (Aturan 3)
  if (izin.status === 'dicabut') {
    statusPercobaan = 'ditolak_dicabut';
    keterangan = 'Akses ditolak: izin telah dicabut oleh penghuni.';
  }
  // Cek kedaluwarsa waktu (Aturan 1)
  else if (tAkses > tSelesai || tAkses < tMulai) {
    statusPercobaan = 'ditolak_kedaluwarsa';
    statusIzin = 'kedaluwarsa';
    keterangan = `Akses ditolak: di luar rentang waktu yang diizinkan (${izin.waktuMulai} s/d ${izin.waktuSelesai}).`;
  }
  // Cek kecocokan kode
  else if (kodeInput !== izin.kodeAksesSekaliPakai) {
    statusPercobaan = 'ditolak_kode_salah';
    keterangan = 'Akses ditolak: kode sekali pakai salah.';
  } else {
    statusIzin = 'digunakan';
  }

  const log: LogAktivitasAkses = {
    id: `log-${izin.id}-${Date.now()}`,
    izinId: izin.id,
    unitId: izin.unitId,
    tiketId: izin.tiketId,
    namaAktor: izin.namaPenerima,
    peranAktor: izin.peran,
    waktuAkses,
    statusPercobaan,
    keterangan,
  };

  const izinTerbaru: IzinAksesSementara = {
    ...izin,
    status: statusIzin,
  };

  return {
    statusPercobaan,
    log,
    izinTerbaru,
  };
}

/**
 * Mencabut izin akses secara langsung oleh penghuni (F042 Aturan 3).
 */
export function cabutIzinAkses(izin: IzinAksesSementara, waktuCabut: string): IzinAksesSementara {
  return {
    ...izin,
    status: 'dicabut',
    dicabutPada: waktuCabut,
  };
}
