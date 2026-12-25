/**
 * Rute hash — tanpa dependensi baru.
 *
 * Kenapa bukan react-router: prinsip F101/F010 berlaku untuk build juga —
 * demo harus bisa dibangun dan dijalankan di booth tanpa menambah paket.
 * Hash routing juga membuat `index.html` statis bisa dibuka dari file://
 * tanpa server, yang berguna saat jaringan booth mati.
 *
 * URL membawa state yang layak dibagikan: halaman + unit.
 *   #/twin?unit=BTN-CLS01-A001
 */
import { useEffect, useState } from 'react';
import type { NamaIkon } from './ui/Ikon.tsx';
import type { Peran } from '@sigap/shared';

export type IdRute = 'beranda' | 'rumah' | 'studio' | 'twin' | 'kompleks' | 'bank' | 'panggung';

export interface DefRute {
  id: IdRute;
  jalur: string;
  label: string;        // label pendek di rel navigasi
  judul: string;        // judul di bar konteks
  sub: string;          // satu kalimat: halaman ini untuk apa
  ikon: NamaIkon;
  tahap: string;        // tahap siklus hidup rumah
  untuk: readonly Peran[];
}

export const RUTE: readonly DefRute[] = [
  {
    id: 'beranda', jalur: '/', label: 'Beranda', judul: 'Beranda',
    sub: 'Pilih peran, lalu masuk ke ruang kerja yang sesuai',
    ikon: 'rumah', tahap: 'Masuk', untuk: ['penghuni', 'admin', 'pengelola', 'tukang', 'developer', 'bank'],
  },
  {
    id: 'rumah', jalur: '/rumah', label: 'Rumah Saya', judul: 'Rumah Saya',
    sub: 'Kondisi rumah hari ini dalam bahasa sehari-hari',
    ikon: 'rumah', tahap: '3 · Huni', untuk: ['penghuni'],
  },
  {
    id: 'studio', jalur: '/studio', label: 'Studio', judul: 'Studio Rancang',
    sub: 'Tata denah dan perabot, lihat biaya dan daya seketika',
    ikon: 'penggaris', tahap: '1 · Rancang', untuk: ['developer', 'admin'],
  },
  {
    id: 'twin', jalur: '/twin', label: 'Twin', judul: 'Twin Teknis',
    sub: 'Jalur listrik, air, sensor, dan temuan as-built per unit',
    ikon: 'lapisan', tahap: '4 · Rawat', untuk: ['tukang', 'admin'],
  },
  {
    id: 'kompleks', jalur: '/kompleks', label: 'Kompleks', judul: 'Kompleks & Portofolio',
    sub: 'Peta kluster, prioritas kunjungan, dan temuan berulang',
    ikon: 'peta', tahap: '5 · Kelola', untuk: ['pengelola', 'developer', 'admin'],
  },
  {
    id: 'bank', jalur: '/bank', label: 'Agunan', judul: 'Agunan & Pembiayaan',
    sub: 'Paspor rumah, indeks kondisi agunan, dan pembiayaan retrofit',
    ikon: 'bank', tahap: '6 · Biayai', untuk: ['bank', 'admin'],
  },
  {
    id: 'panggung', jalur: '/panggung', label: 'Panggung', judul: 'Panggung Demo',
    sub: 'Skenario, percepatan waktu, dan mode pameran untuk presentasi',
    ikon: 'main', tahap: 'Demo', untuk: ['admin'],
  },
] as const;

export const RUTE_PERAN: Record<Peran, IdRute> = {
  penghuni: 'rumah',
  tukang: 'twin',
  admin: 'twin',
  pengelola: 'kompleks',
  developer: 'studio',
  bank: 'bank',
};

export function defRute(id: IdRute): DefRute {
  return RUTE.find((r) => r.id === id) ?? RUTE[0]!;
}

function bacaHash(): { id: IdRute; param: URLSearchParams } {
  const mentah = window.location.hash.replace(/^#/, '') || '/';
  const [jalur, kueri] = mentah.split('?');
  const cocok = RUTE.find((r) => r.jalur === (jalur || '/'));
  return { id: cocok?.id ?? 'beranda', param: new URLSearchParams(kueri ?? '') };
}

export function keRute(id: IdRute, param?: Record<string, string>) {
  const def = defRute(id);
  const q = param && Object.keys(param).length ? `?${new URLSearchParams(param)}` : '';
  window.location.hash = `#${def.jalur}${q}`;
}

/** Hook rute. Mengembalikan id halaman aktif + query param yang terbaca. */
export function useRute() {
  const [state, setState] = useState(bacaHash);
  useEffect(() => {
    const onHash = () => {
      setState(bacaHash());
      // Setiap pindah halaman, gulir balik ke atas -- perilaku yang
      // diharapkan orang dari "pindah halaman", bukan dari "ganti tab".
      document.querySelector('.hal-dok')?.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return state;
}
