/**
 * F112 - Pustaka Skenario.
 *
 * Aturan 1: setiap skenario WAJIB punya dasar nyata yang bisa dirujuk ke
 * docs/referensi/angka-validasi.md. Skenario yang tidak mewakili masalah nyata
 * hanya menghabiskan waktu.
 * Aturan 2: skenario ALARM PALSU wajib ada. Menunjukkan sistem yang tidak
 * berbunyi pada pemicu palsu sama meyakinkannya dengan yang berbunyi benar.
 */
import type { LangkahSkenario, Skenario } from '../shared/src/skenario.ts';

const DAPUR = 's-dapur-utama';
const KAMAR = 's-kamar-1';
const TAMU = 's-tamu';
const PANEL = 's-panel';
const GARASI = 's-garasi';

/**
 * Osilasi arus dengan tegangan yang ikut anjlok saat arus tinggi -- tanda
 * sambungan berhambatan, bukan beban yang memang naik.
 *
 * Langkah dibangkitkan pada kelipatan 2 detik karena itu interval telemetri
 * slot `listrik`. Menyuntik lebih rapat tidak menambah sampel, hanya menimpa
 * nilai yang belum pernah terkirim.
 */
function langkahOsilasiPanel(mulaiDetik: number, siklus: number): LangkahSkenario[] {
  const out: LangkahSkenario[] = [];
  for (let i = 0; i < siklus; i += 1) {
    const t = mulaiDetik + i * 2;
    const tinggi = i % 2 === 1;
    out.push({ t, slotId: PANEL, metrik: 'arus_a', nilai: tinggi ? 3.4 : 1.2 });
    // 219 V -> 180 V saat arus tinggi = anjlok 17,8%, di atas ambang 15%.
    out.push({ t, slotId: PANEL, metrik: 'tegangan_v', nilai: tinggi ? 180 : 219 });
  }
  return out;
}

/**
 * Lonjakan arus berulang: spike pendek terisolasi (>1,8x rata-rata) dengan frekuensi > 5x/menit.
 * Normal 0.6 A, spike 4.8 A.
 */
function langkahLonjakanPanel(mulaiDetik: number, jumlahSpike: number): LangkahSkenario[] {
  const out: LangkahSkenario[] = [];
  let t = mulaiDetik;
  out.push({ t, slotId: PANEL, metrik: 'arus_a', nilai: 0.6 });
  for (let i = 0; i < jumlahSpike; i += 1) {
    t += 2;
    out.push({ t, slotId: PANEL, metrik: 'arus_a', nilai: 4.8 });
    t += 2;
    out.push({ t, slotId: PANEL, metrik: 'arus_a', nilai: 0.6 });
    t += 2;
    out.push({ t, slotId: PANEL, metrik: 'arus_a', nilai: 0.6 });
  }
  return out;
}

export const PUSTAKA_SKENARIO: readonly Skenario[] = [
  {
    skenarioId: 'gas-dapur-regulator',
    nama: 'Kebocoran regulator LPG di dapur',
    kategori: 'gas',
    dasarNyata:
      'Rentetan insiden 2026: Kebon Jeruk 10 rumah hancur 7 terluka; Bogor luka bakar 70%; ' +
      'Bandung rumah hancur 6 korban. Pola berulang: regulator bocor, gas menumpuk, bertemu api.',
    utama: true,
    hotkey: 'KeyG',
    langkah: [
      { t: 0, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 120 },
      { t: 4, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 850 },
      { t: 8, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 2400 },
      { t: 14, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 3800 },
    ],
    harapan: [
      { jenis: 'bahaya', jenisBahaya: 'gas', tingkat: 'kritis' },
      { jenis: 'mitigasi', aksi: 'buzzer', nilai: 'on' },
      { jenis: 'eskalasi', tingkatEskalasi: 1 },
    ],
  },
  {
    skenarioId: 'gas-lambat-selang',
    nama: 'Kebocoran lambat dari selang',
    kategori: 'gas',
    dasarNyata: 'Pola umum pada selang karet yang menua; naik perlahan sehingga sering tak disadari.',
    utama: false,
    langkah: [
      { t: 0, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 300 },
      { t: 20, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 520 },
      { t: 60, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 700 },
    ],
    harapan: [{ jenis: 'bahaya', jenisBahaya: 'gas', tingkat: 'waspada' }],
  },
  {
    skenarioId: 'gas-lonjakan-sesaat',
    nama: 'Lonjakan sensor sesaat (ALARM PALSU, tidak boleh berbunyi)',
    kategori: 'sensor',
    dasarNyata:
      'Sensor MQ punya lonjakan sesaat. Alarm pada satu sampel akan membuat penghuni ' +
      'mencabut alat dalam seminggu. Alarm palsu membunuh adopsi.',
    utama: true,
    hotkey: 'KeyP',
    langkah: [
      { t: 0, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 2800 },
      { t: 2, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 110 },
    ],
    harapan: [{ jenis: 'tanpa_alarm' }],
  },
  {
    skenarioId: 'kebakaran-laju-suhu',
    nama: 'Laju kenaikan suhu cepat di kamar',
    kategori: 'kebakaran',
    dasarNyata:
      'Korsleting menyebabkan 741 dari 1.467 kebakaran Jakarta Jan-Sep 2026. ' +
      'Laju kenaikan suhu muncul lebih dini daripada asap.',
    utama: true,
    hotkey: 'KeyK',
    langkah: [
      { t: 0, slotId: KAMAR, metrik: 'suhu_c', nilai: 31 },
      { t: 10, slotId: KAMAR, metrik: 'suhu_c', nilai: 36 },
      { t: 20, slotId: KAMAR, metrik: 'suhu_c', nilai: 44 },
      { t: 30, slotId: KAMAR, metrik: 'suhu_c', nilai: 54 },
    ],
    harapan: [
      { jenis: 'bahaya', jenisBahaya: 'kebakaran', tingkat: 'kritis' },
      { jenis: 'mitigasi', aksi: 'buzzer', nilai: 'on' },
    ],
  },
  {
    skenarioId: 'termal-siang-ekstrem',
    nama: 'Suhu siang ekstrem, naik lambat (tidak boleh jadi alarm kebakaran)',
    kategori: 'termal',
    dasarNyata:
      'Studi mencatat suhu dalam ruang rumah subsidi melebihi 30 derajat C pada ' +
      'sebagian besar hari. Atap metal tanpa insulasi. Ini kelayakhunian, bukan kebakaran.',
    utama: true,
    hotkey: 'KeyT',
    langkah: [
      { t: 0, slotId: TAMU, metrik: 'suhu_c', nilai: 31 },
      { t: 60, slotId: TAMU, metrik: 'suhu_c', nilai: 33 },
      { t: 150, slotId: TAMU, metrik: 'suhu_c', nilai: 34.5 },
    ],
    harapan: [{ jenis: 'tanpa_alarm' }],
  },
  {
    skenarioId: 'listrik-mcb-salah',
    nama: 'MCB penerangan dinaikkan ke 25A pada kabel 1,5 mm2',
    kategori: 'listrik',
    dasarNyata:
      'Temuan murni dari data as-built, tanpa sensor dan tanpa menunggu baseline. ' +
      'Terjadi saat penghuni menaikkan MCB agar tidak sering jeglek.',
    utama: true,
    hotkey: 'KeyM',
    langkah: [],
    harapan: [{ jenis: 'temuan_data', kode: 'E01' }],
  },
  {
    skenarioId: 'korsleting-cabang-kamar',
    nama: 'Sambungan longgar di cabang outlet kamar 1',
    kategori: 'listrik',
    dasarNyata:
      'Sambungan longgar di kotak tap adalah penyebab arcing paling lazim pada ' +
      'instalasi rumah subsidi, karena tap cabang dikerjakan di lapangan tanpa ' +
      'dokumentasi. Tanpa peta kabel, yang diketahui hanya bahwa rumahnya bermasalah.',
    utama: true,
    hotkey: 'KeyL',
    langkah: langkahOsilasiPanel(0, 16),
    gangguanSegmen: {
      sirkuitId: 'c-outlet',
      // Cabang kamar 1, di-tap dari TENGAH jalur lantai ruang tamu.
      segmenId: 'c-outlet#2',
      bebanTerganggu: ['t-outlet-kamar-1'],
      // Outlet ruang tamu ada di HILIR titik tap dan masih normal. Itulah
      // bukti yang memotong jalur lantai dari daftar tersangka.
      bebanNormal: ['t-outlet-tamu-1', 't-outlet-kamar-2'],
    },
    harapan: [
      { jenis: 'pola_listrik', pola: 'osilasi_arus' },
      { jenis: 'pola_listrik', pola: 'tegangan_anjlok_berbeban' },
      // Rentang maksimum 3 m: panjang segmen cabang kamar 1 adalah 2,80 m,
      // jadi batas ini memaksa lokalisasi benar-benar menyempit ke satu segmen
      // dan tidak lolos dengan menunjuk seluruh sirkuit.
      { jenis: 'lokalisasi', memuatSegmen: 'c-outlet#2', maksRentangM: 3 },
    ],
  },
  {
    skenarioId: 'korsleting-tanpa-laporan',
    nama: 'Arcing terbaca di panel tapi penghuni tidak melaporkan apa pun',
    kategori: 'listrik',
    dasarNyata:
      'Satu titik ukur di panel mengukur seluruh rumah, bukan per sirkuit. ' +
      'Skenario ini memaksa sistem mengakui batasnya: ada pola, tapi segmen ' +
      'tidak bisa ditunjuk. Presisi palsu adalah yang paling cepat dibantai juri.',
    utama: false,
    langkah: langkahOsilasiPanel(0, 16),
    harapan: [{ jenis: 'pola_listrik', pola: 'osilasi_arus' }],
  },
  {
    skenarioId: 'septic-jarak-dekat',
    nama: 'Sumur kurang dari 2 m dari septic tank',
    kategori: 'sanitasi',
    dasarNyata:
      'Hanya 5% rumah tangga patuh jarak SNI 10 m; 78,8% sampel air sumur tercemar E. coli. ' +
      'Pada kavling 72 m2 kepatuhan bahkan tidak mungkin secara geometris (maksimum 8,49 m).',
    utama: true,
    hotkey: 'KeyS',
    langkah: [],
    harapan: [{ jenis: 'temuan_data', kode: 'SNI' }],
  },
  {
    skenarioId: 'sensor-macet',
    nama: 'Sensor macet, nilai berhenti berubah',
    kategori: 'sensor',
    dasarNyata:
      'Sensor keselamatan yang rusak tanpa ada yang tahu lebih berbahaya daripada ' +
      'tidak ada sensor, karena menciptakan rasa aman yang palsu.',
    utama: false,
    langkah: [],
    harapan: [{ jenis: 'temuan_data', kode: 'S01' }],
  },
  {
    skenarioId: 'offline-saat-gas',
    nama: 'Gas bocor saat WiFi dan PLN mati',
    kategori: 'offline',
    dasarNyata:
      'Kebocoran gas sering terjadi saat atau setelah listrik mati. Sistem keselamatan ' +
      'yang butuh internet untuk membunyikan alarm gagal tepat saat dibutuhkan.',
    utama: true,
    hotkey: 'KeyO',
    langkah: [
      { t: 0, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 1400 },
      { t: 6, slotId: DAPUR, metrik: 'gas_lpg_ppm', nilai: 3200 },
    ],
    harapan: [
      { jenis: 'bahaya', jenisBahaya: 'gas', tingkat: 'kritis' },
      { jenis: 'mitigasi', aksi: 'buzzer', nilai: 'on' },
    ],
  },
  {
    skenarioId: 'intrusi-rumah-kosong',
    nama: 'Pintu dicongkel lalu gerak di ruang tamu (rumah kosong)',
    kategori: 'intrusi',
    dasarNyata:
      'Pencurian rumah subsidi kosong saat ditinggal kerja; perumahan tanpa satpam. ' +
      'Korelasi kontak pintu terbuka lalu sensor PIR ruang tamu mendeteksi gerak.',
    utama: true,
    hotkey: 'KeyI',
    modeRumah: 'pergi',
    langkah: [
      { t: 0, slotId: GARASI, metrik: 'kontak', nilai: 1 },
      { t: 2, slotId: GARASI, metrik: 'kontak', nilai: 0 },
      { t: 4, slotId: TAMU, metrik: 'gerak', nilai: 1 },
    ],
    harapan: [
      { jenis: 'intrusi', tingkat: 'alarm', keyakinan: 'tinggi' },
    ],
  },
  {
    skenarioId: 'gerak-saat-renovasi',
    nama: 'Aktivitas tukang saat mode renovasi (tidak boleh alarm intrusi)',
    kategori: 'intrusi',
    dasarNyata:
      'Renovasi rumah subsidi oleh tukang sering memicu alarm palsu bila tidak ada mode khusus. ' +
      'Mode renovasi menekan alarm gerak agar penghuni tidak terganggu.',
    utama: false,
    modeRumah: 'renovasi',
    langkah: [
      { t: 2, slotId: TAMU, metrik: 'gerak', nilai: 1 },
      { t: 4, slotId: TAMU, metrik: 'gerak', nilai: 1 },
    ],
    harapan: [
      { jenis: 'tanpa_alarm' },
    ],
  },
  {
    skenarioId: 'listrik-lonjakan-berulang',
    nama: 'Lonjakan arus pendek berulang di panel (sambungan longgar)',
    kategori: 'listrik',
    dasarNyata:
      'Spike arus pendek berulang lebih dari 5 kali per menit tanpa perubahan beban bersih. ' +
      'Pola khas sambungan kendor atau kontak tidak stabil pada instalasi rumah.',
    utama: false,
    langkah: langkahLonjakanPanel(0, 6),
    harapan: [{ jenis: 'pola_listrik', pola: 'lonjakan_berulang' }],
  },
  {
    skenarioId: 'listrik-beban-lebih-mcb',
    nama: 'Beban listrik melebihi 95% kapasitas MCB secara berkelanjutan',
    kategori: 'listrik',
    dasarNyata:
      'Penggunaan beban berlebih secara bersamaan yang menarik arus di atas 95% batas MCB 6A ' +
      'secara berkelanjutan, memicu risiko kelebihan beban dan panas kabel.',
    utama: false,
    langkah: [
      { t: 0, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 2, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 4, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 6, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 8, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 10, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 12, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 14, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 16, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
      { t: 18, slotId: PANEL, metrik: 'arus_a', nilai: 5.8 },
    ],
    harapan: [{ jenis: 'pola_listrik', pola: 'beban_melebihi_mcb' }],
  },
  {
    skenarioId: 'listrik-konsumsi-hantu',
    nama: 'Beban listrik aktif saat rumah dalam mode pergi (konsumsi hantu)',
    kategori: 'listrik',
    dasarNyata:
      'Rumah ditinggal kosong seharian namun arus listrik tetap mengalir di atas 1,2 A. ' +
      'Indikasi alat listrik lupa dimatikan atau kebocoran isolasi jalur kabel.',
    utama: false,
    modeRumah: 'pergi',
    langkah: [
      { t: 0, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 2, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 4, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 6, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 8, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 10, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 12, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
      { t: 14, slotId: PANEL, metrik: 'arus_a', nilai: 1.8 },
    ],
    harapan: [{ jenis: 'pola_listrik', pola: 'konsumsi_hantu' }],
  },
];
