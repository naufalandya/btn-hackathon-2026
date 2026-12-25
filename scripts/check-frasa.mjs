/**
 * Pemeriksaan frasa terlarang. Daftar dan targetnya ada di
 * docs/progress/metrik.md: nol kecocokan, dijadikan pemeriksaan CI.
 *
 * Kenapa ini sebuah skrip dan bukan sekadar niat baik: klaim berlebihan adalah
 * risiko R11, dan satu kalimat yang lolos ke slide atau ke UI cukup untuk
 * dibantai juri teknis. Yang paling mudah terlanjur bukan kebohongan besar,
 * tapi frasa pemasaran yang kedengaran biasa. frasa-ok: menyebut contohnya dihindari
 * di baris ini justru supaya skrip ini tidak perlu mengecualikan dirinya sendiri.
 *
 * Yang DIPERIKSA: kode dan string yang dilihat pengguna. Yang TIDAK diperiksa:
 * docs/features/ dan docs/referensi/, karena di sanalah larangan itu memang
 * harus dituliskan lengkap dengan frasanya.
 *
 * Pengecualian ditandai `frasa-ok:` beserta alasannya, dan JUMLAHNYA ikut
 * dilaporkan. Pola yang sama dengan `paritas-ok:` (keputusan K016): penanda
 * yang bertambah harus terlihat, bukan diam-diam dimaafkan.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Dari docs/progress/metrik.md. Jangan menambah tanpa memperbarui dokumen itu.
 * Setiap baris ditandai karena daftar ini adalah ACUANNYA, bukan klaim produk.
 */
const TERLARANG = [
  'mencegah korsleting',   // frasa-ok: acuan
  'arc fault',             // frasa-ok: acuan
  'smart home',            // frasa-ok: acuan
  'jarvis',                // frasa-ok: acuan
  'mendeteksi bakteri',    // frasa-ok: acuan
  'menggantikan mcb',      // frasa-ok: acuan
];

const AKAR = ['app/src', 'server/src', 'shared/src', 'fixtures', 'scripts', 'README.md'];
const EKSTENSI = ['.ts', '.tsx', '.js', '.mjs', '.css', '.html', '.md'];
const PENANDA = 'frasa-ok:';

function berkas(jalur) {
  const info = statSync(jalur, { throwIfNoEntry: false });
  if (!info) return [];
  if (info.isFile()) return EKSTENSI.some((e) => jalur.endsWith(e)) ? [jalur] : [];
  return readdirSync(jalur)
    .filter((n) => n !== 'node_modules' && n !== 'dist')
    .flatMap((n) => berkas(join(jalur, n)));
}

const pelanggaran = [];
let dikecualikan = 0;

for (const f of AKAR.flatMap((a) => berkas(a))) {
  const baris = readFileSync(f, 'utf8').split(/\r?\n/);
  baris.forEach((isi, i) => {
    const rendah = isi.toLowerCase();
    const cocok = TERLARANG.filter((t) => rendah.includes(t));
    if (cocok.length === 0) return;
    if (rendah.includes(PENANDA)) { dikecualikan += cocok.length; return; }
    pelanggaran.push(`${relative(process.cwd(), f)}:${i + 1}  ${cocok.join(', ')}`);
  });
}

if (pelanggaran.length > 0) {
  console.error(`FRASA TERLARANG: ${pelanggaran.length} kecocokan\n`);
  for (const p of pelanggaran) console.error(`  ${p}`);
  console.error(
    '\nTarget metrik adalah NOL. Perbaiki kalimatnya, atau -- kalau baris itu memang ' +
    `sedang mendokumentasikan larangannya -- tandai dengan "${PENANDA} <alasan>".`,
  );
  process.exit(1);
}

console.log(
  `Frasa terlarang: 0 pelanggaran, ${dikecualikan} kecocokan dikecualikan dengan ` +
  `penanda "${PENANDA}". Daftar frasa: ${TERLARANG.length}.`,
);
