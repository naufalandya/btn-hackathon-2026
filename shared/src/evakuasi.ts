/**
 * F035 — Panduan Evakuasi dalam Twin.
 *
 * Menghitung rute evakuasi teraman dan tercepat dari ruangan penghuni menuju pintu keluar luar:
 * 1. Menghitung rute dari ruangan asal (misal sensor gerak F041 atau kamar tidur).
 * 2. Menghindari ruangan yang berstatus bahaya atau kritis (bobot tak hingga).
 * 3. Instruksi teks sangat ringkas (maksimal 12 kata) agar dapat dipahami seketika saat darurat.
 * 4. Pembedaan instruksi khusus gas vs kebakaran (larangan menyalakan sakelar pada kebocoran gas).
 * 5. Menghasilkan daftar titik koordinat 3D lantai (waypoint) untuk render visual panah di Twin 3D.
 */

import type { Bukaan, Titik3D, UnitRumah } from './schema.ts';

export type JenisDaruratEvakuasi = 'gas' | 'kebakaran' | 'umum';

export interface TitikEvakuasi {
  ruanganId: string;
  posisi: Titik3D;
  keterangan: string;
}

export interface HasilPanduanEvakuasi {
  bisaKeluar: boolean;
  pintuKeluarId: string | null;
  namaPintuKeluar: string;
  jalurRuangan: string[];
  waypoint3D: Titik3D[];
  instruksiRingkas: string; // Maksimal 12 kata (Aturan 3)
  peringatanKhusus: string | null;
}

/**
 * Menghitung pusat poligon 2D untuk titik singgah ruangan (waypoint z di lantai = 0.15m).
 */
function pusatRuangan(unit: UnitRumah, ruanganId: string): Titik3D {
  const r = unit.ruangan.find((x) => x.id === ruanganId);
  if (!r || r.polygon.length === 0) return [0, 0, 0.15];
  let sx = 0;
  let sy = 0;
  for (const p of r.polygon) {
    sx += p[0];
    sy += p[1];
  }
  return [sx / r.polygon.length, sy / r.polygon.length, 0.15];
}

/**
 * Menghitung rute evakuasi darurat ke pintu keluar terdekat yang aman.
 */
export function hitungRuteEvakuasi(
  unit: UnitRumah,
  ruanganAsal: string,
  statusBahayaRuangan: Readonly<Record<string, 'normal' | 'waspada' | 'bahaya' | 'kritis'>>,
  jenisDarurat: JenisDaruratEvakuasi = 'umum',
): HasilPanduanEvakuasi {
  // Pintu yang mengarah ke luar
  const pintuKeLuar = unit.bukaan.filter(
    (b) => b.tipe === 'pintu' && (b.dariRuangan === 'luar' || b.keRuangan === 'luar'),
  );

  // Buat adjacency graph antar ruangan lewat bukaan bertipe pintu
  const tetangga = new Map<string, { ke: string; bukaan: Bukaan; jarak: number }[]>();

  for (const b of unit.bukaan) {
    if (b.tipe !== 'pintu') continue;
    const r1 = b.dariRuangan;
    const r2 = b.keRuangan;

    // Hitung bobot rute: jika ruangan tujuan berstatus bahaya atau kritis, beri penalti masif
    const bahaya1 = statusBahayaRuangan[r1] === 'bahaya' || statusBahayaRuangan[r1] === 'kritis';
    const bahaya2 = statusBahayaRuangan[r2] === 'bahaya' || statusBahayaRuangan[r2] === 'kritis';

    const bobotR2 = bahaya2 && r2 !== 'luar' ? 10000 : 1;
    const bobotR1 = bahaya1 && r1 !== 'luar' ? 10000 : 1;

    const list1 = tetangga.get(r1) ?? [];
    list1.push({ ke: r2, bukaan: b, jarak: bobotR2 });
    tetangga.set(r1, list1);

    const list2 = tetangga.get(r2) ?? [];
    list2.push({ ke: r1, bukaan: b, jarak: bobotR1 });
    tetangga.set(r2, list2);
  }

  // BFS / Dijkstra dari ruanganAsal mencari 'luar'
  const jarak = new Map<string, number>();
  const sebelumnya = new Map<string, { dari: string; bukaan: Bukaan }>();
  const antrean: { node: string; d: number }[] = [{ node: ruanganAsal, d: 0 }];
  jarak.set(ruanganAsal, 0);

  while (antrean.length > 0) {
    antrean.sort((a, b) => a.d - b.d);
    const curr = antrean.shift()!;
    if (curr.node === 'luar') break;

    const adj = tetangga.get(curr.node) ?? [];
    for (const e of adj) {
      const baru = curr.d + e.jarak;
      if (!jarak.has(e.ke) || baru < jarak.get(e.ke)!) {
        jarak.set(e.ke, baru);
        sebelumnya.set(e.ke, { dari: curr.node, bukaan: e.bukaan });
        antrean.push({ node: e.ke, d: baru });
      }
    }
  }

  if (!jarak.has('luar')) {
    return {
      bisaKeluar: false,
      pintuKeluarId: null,
      namaPintuKeluar: 'Tidak ada akses keluar',
      jalurRuangan: [ruanganAsal],
      waypoint3D: [pusatRuangan(unit, ruanganAsal)],
      instruksiRingkas: 'BAHAYA! Cari perlindungan darurat, pintu keluar terhalang.',
      peringatanKhusus: 'Tidak ditemukan jalur keluar yang dapat diakses.',
    };
  }

  // Rekonstruksi jalur
  const jalurRuangan: string[] = ['luar'];
  const bukaanDilalui: Bukaan[] = [];
  let step = 'luar';
  while (step !== ruanganAsal) {
    const prev = sebelumnya.get(step);
    if (!prev) break;
    bukaanDilalui.unshift(prev.bukaan);
    jalurRuangan.unshift(prev.dari);
    step = prev.dari;
  }

  const pintuKeluar = bukaanDilalui[bukaanDilalui.length - 1];
  const namaPintu = pintuKeluar?.id.includes('depan') ? 'pintu depan' : 'pintu luar';

  // Susun waypoint 3D untuk panah lantai di mode 3D
  const waypoint3D: Titik3D[] = [];
  for (let i = 0; i < jalurRuangan.length - 1; i++) {
    const rId = jalurRuangan[i]!;
    waypoint3D.push(pusatRuangan(unit, rId));
    const b = bukaanDilalui[i];
    if (b) {
      // Titik tengah bukaan di lantai
      waypoint3D.push([b.posisi[0], b.posisi[1], 0.15]);
    }
  }
  // Tambah titik akhir sedikit di luar pintu
  if (pintuKeluar) {
    waypoint3D.push([pintuKeluar.posisi[0], pintuKeluar.posisi[1], 0.15]);
  }

  // F035 Aturan 3 & 4: Instruksi maksimal 12 kata, dan instruksi gas berbeda eksplisit
  let instruksiRingkas = '';
  let peringatanKhusus: string | null = null;

  if (jenisDarurat === 'gas') {
    // Larangan sakelar wajib
    instruksiRingkas = `AWAS GAS! JANGAN NYALAKAN SAKELAR! Keluar lewat ${namaPintu}.`;
    peringatanKhusus = 'Percikan sakelar listrik dapat menyulut ledakan gas.';
  } else if (jenisDarurat === 'kebakaran') {
    instruksiRingkas = `KEBAKARAN! Segera keluar merunduk lewat ${namaPintu}.`;
    peringatanKhusus = 'Asap panas naik ke atas, merunduk saat bergerak menuju pintu.';
  } else {
    instruksiRingkas = `DARURAT! Segera evakuasi keluar melalui ${namaPintu}.`;
  }

  // Validasi jumlah kata <= 12 kata
  const kataCount = instruksiRingkas.trim().split(/\s+/).length;
  if (kataCount > 12) {
    instruksiRingkas = `BAHAYA! Segera keluar lewat ${namaPintu}.`;
  }

  return {
    bisaKeluar: true,
    pintuKeluarId: pintuKeluar ? pintuKeluar.id : null,
    namaPintuKeluar: namaPintu,
    jalurRuangan,
    waypoint3D,
    instruksiRingkas,
    peringatanKhusus,
  };
}
