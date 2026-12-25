/**
 * Template tipe36-v1 - Rumah subsidi tipe 36/72 standar FLPP.
 *
 * Denah 6 x 6 m, luas terbangun 36,0 m2 tepat.
 * Arsitektur modern proporsional standar perumahan FLPP Indonesia:
 * - Tampak Muka (Y=0, Z=0) menghadap jalan lingkungan & carport.
 * - Pintu Masuk Utama (b-pintu-depan) langsung keluar dari Ruang Tamu ke teras depan (x=1.0, y=0.0).
 * - Jendela Ruang Tamu dan Kamar 1 menghadap ke taman depan & carport.
 * - Kamar Mandi berada tertutup di dinding dalam (y=4.0), 100% privat di dalam rumah.
 * - Dapur memiliki akses langsung ke halaman servis belakang (b-pintu-belakang di y=6.0).
 *
 * Koordinat: Titik2D [x, y] denah. Titik3D [x, y, z] dengan z = ketinggian.
 */
import type { TemplateRumah } from '../shared/src/template.ts';
import { PIPA_BAKU_T36, SIRKUIT_BAKU_T36 } from './tipe36-v1-mep.ts';

const H = 2.8; // tinggi plafon

export const TIPE36_V1: TemplateRumah = {
  templateId: 'tipe36-v1',
  nama: 'Tipe 36/72 Standar FLPP',
  versi: '1.0.0',
  luasBangunanM2: 36,
  luasTanahM2: 72,

  ruangan: [
    { id: 'r-ruang-tamu', nama: 'Ruang Tamu & Keluarga', fungsi: 'living', tinggiM: H,
      polygon: [[0, 0], [3, 0], [3, 4], [0, 4]] },
    { id: 'r-kamar-1', nama: 'Kamar 1', fungsi: 'kamar', tinggiM: H,
      polygon: [[3, 0], [6, 0], [6, 3], [3, 3]] },
    { id: 'r-kamar-2', nama: 'Kamar Tidur 2', fungsi: 'kamar', tinggiM: H,
      polygon: [[3, 3], [6, 3], [6, 6], [3, 6]] },
    { id: 'r-dapur', nama: 'Dapur', fungsi: 'dapur', tinggiM: H,
      polygon: [[0, 4], [1.5, 4], [1.5, 6], [0, 6]] },
    { id: 'r-kamar-mandi', nama: 'Kamar Mandi', fungsi: 'kamar_mandi', tinggiM: H,
      polygon: [[1.5, 4], [3, 4], [3, 6], [1.5, 6]] },
  ],

  bukaan: [
    // F126: smart lock pintu depan (applicable).
    // Posisi di dinding depan y=0 (x=1.0, y=0.0) keluar langsung dari ruang tamu ke teras.
    { id: 'b-pintu-depan', tipe: 'pintu', dariRuangan: 'luar', keRuangan: 'r-ruang-tamu',
      posisi: [1.0, 0.0], lebarM: 0.9, tinggiM: 2.1, ambangM: 0, kontrolSlotId: 's-pintu-depan' },
    { id: 'b-jendela-tamu', tipe: 'jendela', dariRuangan: 'luar', keRuangan: 'r-ruang-tamu',
      posisi: [2.2, 0.0], lebarM: 1.2, tinggiM: 1.2, ambangM: 0.9, kontrolSlotId: null },
    { id: 'b-jendela-kamar-1', tipe: 'jendela', dariRuangan: 'luar', keRuangan: 'r-kamar-1',
      posisi: [4.5, 0.0], lebarM: 1.2, tinggiM: 1.2, ambangM: 0.9, kontrolSlotId: null },
    { id: 'b-pintu-kamar-1', tipe: 'pintu', dariRuangan: 'r-ruang-tamu', keRuangan: 'r-kamar-1',
      posisi: [3.0, 0.8], lebarM: 0.8, tinggiM: 2.0, ambangM: 0, kontrolSlotId: null },
    { id: 'b-pintu-kamar-2', tipe: 'pintu', dariRuangan: 'r-ruang-tamu', keRuangan: 'r-kamar-2',
      posisi: [3.0, 3.5], lebarM: 0.8, tinggiM: 2.0, ambangM: 0, kontrolSlotId: null },
    { id: 'b-jendela-kamar-2', tipe: 'jendela', dariRuangan: 'luar', keRuangan: 'r-kamar-2',
      posisi: [4.5, 6.0], lebarM: 1.2, tinggiM: 1.2, ambangM: 0.9, kontrolSlotId: null },
    // Pintu Kamar Mandi: di dinding dalam (y=4.0), tertutup privat dari ruang keluarga
    { id: 'b-pintu-km', tipe: 'pintu', dariRuangan: 'r-ruang-tamu', keRuangan: 'r-kamar-mandi',
      posisi: [1.9, 4.0], lebarM: 0.7, tinggiM: 2.0, ambangM: 0, kontrolSlotId: null },
    { id: 'b-ventilasi-km', tipe: 'ventilasi', dariRuangan: 'luar', keRuangan: 'r-kamar-mandi',
      posisi: [2.25, 6.0], lebarM: 0.4, tinggiM: 0.3, ambangM: 2.2, kontrolSlotId: null },
    // Dapur & Pintu Belakang ke Halaman Servis
    { id: 'b-pintu-dapur', tipe: 'pintu', dariRuangan: 'r-ruang-tamu', keRuangan: 'r-dapur',
      posisi: [1.1, 4.0], lebarM: 0.7, tinggiM: 2.0, ambangM: 0, kontrolSlotId: null },
    { id: 'b-pintu-belakang', tipe: 'pintu', dariRuangan: 'luar', keRuangan: 'r-dapur',
      posisi: [1.1, 6.0], lebarM: 0.7, tinggiM: 2.0, ambangM: 0, kontrolSlotId: null },
    { id: 'b-ventilasi-dapur', tipe: 'ventilasi', dariRuangan: 'luar', keRuangan: 'r-dapur',
      posisi: [0.0, 5.2], lebarM: 0.6, tinggiM: 0.3, ambangM: 2.2, kontrolSlotId: null },
  ],

  // F130: panel di dinding barat ruang tamu (x=0.08, y=2.0, z=1.5).
  panelBaku: {
    id: 'pnl-utama', posisi: [0.08, 2.0, 1.5], ruangan: 'r-ruang-tamu',
    dayaTerpasangVA: 1300, pembumian: true,
  },

  septicBaku: { id: 'st-01', posisi: [4.5, 8.2, -1.2], volumeM3: 1.2, jenis: 'konvensional' },
  sumberAirBaku: { jenis: 'sumur_gali', posisi: [1.2, 9.0, -0.5] },
  tandonBaku: { id: 'tk-01', posisi: [4.8, 5.2, 3.2], kapasitasLiter: 500, bahan: 'polyethylene' },

  slotPerangkatBaku: [
    { slotId: 's-dapur-utama', ruangan: 'r-dapur', posisi: [0.08, 5.2, 2.1],
      kapabilitas: ['gas', 'suhu', 'kelembapan', 'asap', 'buzzer'] },
    { slotId: 's-panel', ruangan: 'r-ruang-tamu', posisi: [0.08, 2.0, 1.5],
      kapabilitas: ['listrik', 'aktuator_relay'] },
    { slotId: 's-garasi', ruangan: 'luar', posisi: [3.4, -0.08, 1.2],
      kapabilitas: ['aktuator_servo', 'kontak'] },
    { slotId: 's-tamu', ruangan: 'r-ruang-tamu', posisi: [0.08, 2.2, 1.5],
      kapabilitas: ['suhu', 'kelembapan', 'gerak'] },
    { slotId: 's-kamar-1', ruangan: 'r-kamar-1', posisi: [5.92, 1.5, 1.5],
      kapabilitas: ['suhu', 'kelembapan'] },
    // F126: smart lock pintu depan -- satu-satunya pintu "applicable".
    { slotId: 's-pintu-depan', ruangan: 'r-ruang-tamu', posisi: [1.0, 0.0, 1.0],
      kapabilitas: ['aktuator_servo', 'kontak'] },
    // F126/F131: smart plug rice cooker -- di meja dapur dekat kompor.
    { slotId: 's-plug-ricecooker', ruangan: 'r-dapur', posisi: [0.08, 5.2, 1.1],
      kapabilitas: ['aktuator_relay', 'listrik'] },

    // ---- Paket instrumentasi lengkap unit demo -------------------------
    // Unit ini SENGAJA dipasangi hampir semua yang bisa dipasang: tiap jenis
    // deteksi di dasbor butuh sumber data nyata untuk ditunjukkan. Rumah
    // subsidi serah-terima standar hanya memakai tujuh slot di atas; sisanya
    // adalah paket tambahan (lihat `diLuarFlpp` di shared/src/hunian.ts).

    // Kamar 2 dan kamar mandi SENGAJA tidak dipasangi sensor suhu, walau
    // paket ini sudah lengkap. Dua ruangan tanpa pengukuran itulah yang
    // membuat kejujuran "angka ini ESTIMASI, bukan pengukuran" (F051 aturan 4)
    // punya objek nyata untuk ditunjukkan. Menambah sensor di sini akan
    // menghapus satu-satunya bukti bahwa sistem mengaku saat menebak.
    { slotId: 's-kamar-2', ruangan: 'r-kamar-2', posisi: [5.92, 4.5, 1.5],
      kapabilitas: ['gerak'] },
    { slotId: 's-kamar-mandi', ruangan: 'r-kamar-mandi', posisi: [2.9, 5.0, 1.8],
      kapabilitas: ['aliran_air'] },

    // Udara: CO dari pembakaran kompor yang tidak sempurna.
    //
    // PM2.5 SENGAJA tidak dipasang, walau paket ini lengkap. Penghitung
    // partikel laser adalah satu-satunya sensor di daftar ini yang harganya
    // tidak masuk akal untuk rumah subsidi. Menyisakannya kosong menjaga satu
    // kasus nyata di demo: saat ditanya PM2.5, sistem menjawab "saya tidak
    // punya angkanya" alih-alih mengarang (F103 aturan 1).
    { slotId: 's-udara-tamu', ruangan: 'r-ruang-tamu', posisi: [0.08, 1.2, 1.5],
      kapabilitas: ['co'] },
    { slotId: 's-asap-kamar-2', ruangan: 'r-kamar-2', posisi: [3.08, 4.0, 2.5],
      kapabilitas: ['asap'] },

    // F061: meteran air induk setelah tandon. Satu titik ini yang menjawab
    // "kapan terakhir air dipakai" dan "apakah ada yang lupa ditutup".
    { slotId: 's-meteran-air', ruangan: 'luar', posisi: [4.8, 5.2, 0.4],
      kapabilitas: ['aliran_air'] },

    // Smart plug beban besar. Tiga alat inilah yang paling sering membuat
    // sirkuit stop kontak lewat 80% MCB.
    { slotId: 's-plug-pompa', ruangan: 'luar', posisi: [1.2, 8.4, 0.6],
      kapabilitas: ['aktuator_relay', 'listrik'] },
    { slotId: 's-plug-tv', ruangan: 'r-ruang-tamu', posisi: [0.2, 2.6, 0.4],
      kapabilitas: ['aktuator_relay', 'listrik'] },
    { slotId: 's-plug-ac', ruangan: 'r-kamar-1', posisi: [5.9, 1.2, 0.4],
      kapabilitas: ['aktuator_relay', 'listrik'] },

    // Relay lampu teras: satu-satunya titik penerangan yang bisa dijadwalkan.
    { slotId: 's-relay-teras', ruangan: 'luar', posisi: [1.6, 0.08, 2.4],
      kapabilitas: ['aktuator_relay'] },

    // F041: gerak perimeter + kontak jendela ruang tamu.
    { slotId: 's-pir-luar', ruangan: 'luar', posisi: [2.92, 0.08, 2.4],
      kapabilitas: ['gerak'] },
    { slotId: 's-jendela-tamu', ruangan: 'r-ruang-tamu', posisi: [2.2, 0.08, 1.5],
      kapabilitas: ['kontak'] },
  ],

  kameraBaku: [],
  variasi: { cerminHorizontal: true, orientasiBebas: true },

  // As-built kelistrikan dan perpipaan: lihat tipe36-v1-mep.ts
  sirkuitBaku: SIRKUIT_BAKU_T36,
  jalurPipaBaku: PIPA_BAKU_T36,
};
