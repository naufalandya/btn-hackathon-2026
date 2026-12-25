/**
 * F122 aturan 5: skrip demo ditempel FISIK di meja booth, tercetak.
 * Jangan mengandalkan ingatan di hari ketiga.
 *
 * Skrip ini mencetaknya dari tabel hotkey yang dipakai aplikasi, bukan dari
 * teks terpisah. Alasannya sederhana: kertas di meja dan kode harus mustahil
 * berbeda isi. Kalau hotkey diubah dan kertasnya tidak, yang terjadi di depan
 * juri adalah menekan tombol yang tidak melakukan apa pun.
 *
 * Jalankan: npm run skrip
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

// Tabel hotkey ada di TypeScript, jadi dibaca lewat node strip-types.
const keluaran = execFileSync(
  process.execPath,
  ['--experimental-strip-types', '-e', `
    import { HOTKEY_DEMO, skripDemo } from './shared/src/hotkey.ts';
    import { TINGKAT_FALLBACK, CEKLIS_TAS, KALIMAT_TINGKAT_3 } from './shared/src/fallback.ts';
    import { PUSTAKA_SKENARIO } from './fixtures/skenario.ts';
    process.stdout.write(JSON.stringify({
      hotkey: HOTKEY_DEMO,
      skrip: skripDemo(),
      fallback: TINGKAT_FALLBACK,
      ceklis: CEKLIS_TAS,
      kalimat3: KALIMAT_TINGKAT_3,
      skenario: PUSTAKA_SKENARIO.map((s) => ({
        hotkey: s.hotkey ?? null, nama: s.nama, utama: s.utama, dasar: s.dasarNyata,
      })),
    }));
  `],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);
const { hotkey, skrip, fallback, ceklis, kalimat3, skenario } = JSON.parse(keluaran);

const KALIMAT = {
  toggle_dollhouse:
    'Rumah subsidi tipe 36. Hijau nyata di meja ini, biru tersimulasi.',
  preset_kelistrikan:
    'Tidak ada rumah subsidi yang punya dokumentasi jalur kabel seperti ini.',
  preset_keselamatan:
    'Gas bocor: buzzer bunyi, twin merah, sirkuit dapur diputus. Penerangan TIDAK diputus.',
  skenario_korsleting:
    'Bukan sekadar rumahnya bermasalah. Segmen ini, sekian meter dari panel, '
    + 'di dinding kamar. Itu yang dibutuhkan tukang.',
  portofolio:
    'Ini yang dibeli BTN. Bukan satu rumah, tapi kesehatan seluruh agunan.',
};

const garis = (c = '=') => c.repeat(74);

/** Memotong kalimat panjang supaya kertas tercetak tetap terbaca. */
function bungkus(teks, lebar) {
  const keluar = [];
  let baris = '';
  for (const kata of teks.split(' ')) {
    if ((`${baris} ${kata}`).trim().length > lebar) { keluar.push(baris.trim()); baris = kata; }
    else baris += ` ${kata}`;
  }
  if (baris.trim()) keluar.push(baris.trim());
  return keluar;
}
const baris = [];
const tulis = (s = '') => baris.push(s);

tulis('SIGAP - SKRIP DEMO 90 DETIK');
tulis(garis());
tulis('Detik 25-60 adalah INTI. Kalau juri buru-buru, jalankan hanya itu.');
tulis();

for (const h of skrip) {
  const kalimat = KALIMAT[h.aksi] ?? '';
  tulis(`  [${h.label.padEnd(2)}]  detik ${String(h.detikSkrip).padStart(2)}  ${h.keterangan}`);
  if (kalimat) tulis(`        "${kalimat}"`);
  tulis();
}

tulis(garis('-'));
tulis('SEMUA HOTKEY');
tulis(garis('-'));
for (const h of hotkey) {
  tulis(`  [${h.label.padEnd(2)}]  ${h.keterangan}`);
}
tulis();
tulis('  Skenario (F112):');
for (const s of skenario.filter((x) => x.hotkey)) {
  tulis(`  [${s.hotkey.replace('Key', '').padEnd(2)}]  ${s.nama}`);
}

tulis();
tulis(garis('-'));
tulis('KALAU ADA YANG SALAH (F123)');
tulis(garis('-'));
tulis('  [R ]  Reset demo. State bersih, di bawah 3 detik. Pakai tanpa ragu.');
tulis();
for (const f of fallback) {
  const tanda = f.bisaDiujiSekarang ? 'SUDAH DIUJI' : 'butuh barang';
  tulis(`  Tingkat ${f.tingkat} - ${f.kegagalan}  [${tanda}]`);
  for (const baris of bungkus(f.tindakan, 66)) tulis(`        ${baris}`);
  tulis();
}
tulis('  KALAU HARDWARE MATI, BACAKAN INI -- jangan mengarang:');
{
  const potongan = bungkus(kalimat3, 66);
  potongan.forEach((baris, i) => {
    const buka = i === 0 ? '"' : ' ';
    const tutup = i === potongan.length - 1 ? '"' : '';
    tulis(`    ${buka}${baris}${tutup}`);
  });
}
tulis();
tulis(garis('-'));
tulis('CEKLIS TAS');
tulis(garis('-'));
for (const c of ceklis) {
  const tanda = c.tingkat === 'kritis' ? '[!]' : c.tingkat === 'penting' ? '[+]' : '[ ]';
  tulis(`  ${tanda} ${c.barang}  (tingkat ${c.untukTingkat.join(',')})`);
}
tulis();
tulis('  [!] kritis -- demo tidak bisa jalan tanpa ini.');
tulis();
tulis(garis('-'));
tulis('YANG TIDAK BOLEH DIKATAKAN');
tulis(garis('-'));
tulis('  Jangan pernah menyebut sistem ini mencegah kebakaran, mendeteksi');
tulis('  gangguan busur api, atau menggantikan proteksi listrik tersertifikasi.');
tulis('  Yang benar: peringatan dini pola beban, dan melengkapi proteksi yang ada.');
tulis('  Daftar lengkap: docs/features/F024-deteksi-anomali-listrik.md');
tulis('  Pemeriksa otomatis: npm run check:frasa');

const teks = `${baris.join('\n')}\n`;
process.stdout.write(teks);

const tujuan = 'docs/skrip-demo.txt';
writeFileSync(tujuan, teks, 'utf8');
console.log(`\n(tersimpan ke ${tujuan} -- cetak berkas ini dan tempel di meja booth)`);
