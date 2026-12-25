/**
 * Ikon garis 24x24, stroke 1.75 — satu bahasa visual untuk seluruh aplikasi.
 *
 * Kenapa bukan emoji: emoji dirender berbeda di tiap OS (Windows booth vs
 * MacBook juri), tidak bisa diwarnai mengikuti status, dan dibacakan screen
 * reader sebagai "wajah tersenyum". Semua ikon di sini `aria-hidden` dan
 * selalu didampingi teks — tidak pernah jadi satu-satunya penanda arti.
 */

export type NamaIkon = keyof typeof JALUR;

const JALUR = {
  // --- navigasi inti -------------------------------------------------------
  rumah: 'M3 10.8 12 4l9 6.8V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.8Z',
  studio: 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5M9.5 11h5',
  lapisan: 'M12 3 3 7.5 12 12l9-4.5L12 3ZM3 12.5 12 17l9-4.5M3 17 12 21.5 21 17',
  peta: 'M9 4 3 6.5v13L9 17m0-13 6 3m-6-3v13m6-10 6-2.5v13L15 20m0-13v13m-6-3 6 3',
  bank: 'M3 10h18M5 10v8m4-8v8m6-8v8m4-8v8M3 21h18M12 3 3 7.5h18L12 3Z',
  roda: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',

  // --- status --------------------------------------------------------------
  peringatan: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01',
  cek: 'M20 6 9 17l-5-5',
  cekLingkaran: 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14.01l-3-3',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01',
  perisai: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
  silang: 'M18 6 6 18M6 6l12 12',
  jam: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2',

  // --- domain rumah --------------------------------------------------------
  petir: 'm13 2-9 12h7l-1 8 9-12h-7l1-8Z',
  tetes: 'M12 22a7 7 0 0 0 7-7c0-5-7-13-7-13S5 10 5 15a7 7 0 0 0 7 7Z',
  api: 'M12 22c4 0 7-2.7 7-6.5 0-4.5-5-6.5-4-11.5-3 1-6 4.5-6 8 0 1.5.5 2.5 1 3 0-2 1-3.5 2-4.5-1 4-2 5-2 7a3 3 0 1 0 6 0',
  termometer: 'M14 14.76V4.5a2.5 2.5 0 0 0-5 0v10.26a4.5 4.5 0 1 0 5 0Z',
  angin: 'M12.8 19.6A2 2 0 1 0 14 16H2M17.5 8A2.5 2.5 0 1 1 19 12.5H2M9.6 4.6A2 2 0 1 1 11 8H2',
  matahari: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  kamera: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2v11ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  kunci: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2ZM7 11V7a5 5 0 0 1 10 0v4',
  pintu: 'M13 4v16M3 21h18M5 21V5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v16M10 12h.01',
  stekker: 'M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v5',
  gauge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 12l4-4',
  kubus: 'm21 16-9 5-9-5V8l9-5 9 5v8ZM3.3 7.3 12 12l8.7-4.7M12 22V12',

  // --- aksi ----------------------------------------------------------------
  obrolan: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 20.5l1.5-4.6A8.4 8.4 0 0 1 3.6 11.5 8.5 8.5 0 0 1 12 3h.5a8.5 8.5 0 0 1 8.5 8v.5Z',
  dokumen: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M16 13H8M16 17H8M10 9H8',
  unduh: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  simpan: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM17 21v-8H7v8M7 3v5h8',
  tambah: 'M12 5v14M5 12h14',
  sampah: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6',
  salin: 'M20 9H11a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2ZM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
  putar: 'M1 4v6h6M23 20v-6h-6M20.5 9A9 9 0 0 0 5.6 5.6L1 10m22 4-4.6 4.4A9 9 0 0 1 3.5 15',
  main: 'm5 3 14 9-14 9V3Z',
  jeda: 'M6 4h4v16H6zM14 4h4v16h-4z',
  mata: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  mataTutup: 'M17.9 17.9A10.1 10.1 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M1 1l22 22',
  panahKanan: 'M5 12h14M12 5l7 7-7 7',
  panahKiri: 'M19 12H5M12 19l-7-7 7-7',
  panahAtas: 'M12 19V5M5 12l7-7 7 7',
  panahBawah: 'M12 5v14M19 12l-7 7-7-7',
  orang: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  kelompok: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  cari: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
  saring: 'M22 3H2l8 9.5V19l4 2v-8.5L22 3Z',
  palu: 'm14 6-8.5 8.5a2.1 2.1 0 0 0 3 3L17 9M14 6l3-3 4 4-3 3M14 6l4 4',
  penggaris: 'm16 2 6 6L8 22l-6-6L16 2ZM7 17l1.5-1.5M10 14l1.5-1.5M13 11l1.5-1.5M16 8l1.5-1.5',
  grafik: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  kalender: 'M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM16 2v4M8 2v4M3 10h18',
  bintang: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z',
  sinyal: 'M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 20V4',
  perbesar: 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3',
  perkecil: 'M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3',
} as const;

export function Ikon({
  nama, ukuran = 18, tebal = 1.75, kelas,
}: { nama: NamaIkon; ukuran?: number; tebal?: number; kelas?: string }) {
  return (
    <svg
      className={kelas}
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={tebal}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={JALUR[nama]} />
    </svg>
  );
}
