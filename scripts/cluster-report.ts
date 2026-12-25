/**
 * Laporan portofolio cluster dari data as-built.
 * Dipakai untuk verifikasi cepat dan untuk bahan angka di deck.
 *
 * Jalankan: npm run report
 */
import { TIPE36_V1 } from '../fixtures/tipe36-v1.ts';
import { NAMA_CLUSTER, spesifikasiCluster } from '../fixtures/cluster.ts';
import { instansiasiUnit } from '../shared/src/instantiate.ts';
import { validasiUnit } from '../shared/src/validate.ts';
import { batasGeometrisKavling, periksaJarakSni } from '../shared/src/sni.ts';
import { periksaMcbVsKabel } from '../shared/src/kha.ts';

const t0 = performance.now();
const spesifikasi = spesifikasiCluster();
const hasil = spesifikasi.map((s) => instansiasiUnit(TIPE36_V1, s));
const durasi = performance.now() - t0;

const baris = (k: string, v: string | number) => console.log(`  ${k.padEnd(44)} ${v}`);
const judul = (s: string) => console.log(`\n${s}\n${'='.repeat(70)}`);

judul(`SIGAP - Laporan Portofolio: ${NAMA_CLUSTER}`);
baris('Template', `${TIPE36_V1.templateId} v${TIPE36_V1.versi}`);
baris('Jumlah unit digenerate', hasil.length);
baris('Waktu generate', `${durasi.toFixed(0)} ms (batas 5000 ms)`);
baris('Override gagal diterapkan', hasil.flatMap((h) => h.gagal).length);

judul('Risiko dari override penghuni (F003)');
const kodeRisiko = new Map<string, number>();
for (const h of hasil) for (const r of h.risiko) kodeRisiko.set(r.kode, (kodeRisiko.get(r.kode) ?? 0) + 1);
for (const [k, n] of [...kodeRisiko].sort()) baris(k, `${n} unit`);
const contohMcb = hasil.find((h) => h.risiko.some((r) => r.kode === 'R-MCB'));
if (contohMcb) {
  console.log(`\n  Contoh (${contohMcb.unit.unitId}):`);
  for (const r of contohMcb.risiko) console.log(`    - [${r.kode}] ${r.pesan}`);
}

judul('Kelistrikan: pemeriksaan E01 MCB vs kabel (F028)');
const tingkatE01 = new Map<string, number>();
for (const h of hasil) {
  for (const c of h.unit.sirkuitListrik) {
    const p = periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2).tingkat;
    tingkatE01.set(p, (tingkatE01.get(p) ?? 0) + 1);
  }
}
for (const [k, n] of [...tingkatE01].sort()) baris(k, `${n} sirkuit`);

judul('Validasi unit (F001)');
const validasi = hasil.map((h) => validasiUnit(h.unit));
baris('Unit valid (tanpa temuan kritis)', validasi.filter((v) => v.valid).length);
baris('Unit dengan temuan kritis', validasi.filter((v) => !v.valid).length);
baris('Kelengkapan data rata-rata', `${(validasi.reduce((s, v) => s + v.kelengkapanPersen, 0) / validasi.length).toFixed(1)}%`);
baris('Unit kelengkapan di bawah 100%', validasi.filter((v) => v.kelengkapanPersen < 100).length);

judul('Sanitasi: kepatuhan SNI 2398:2017 (F065)');
const sni = hasil.map((h) => periksaJarakSni(h.unit));
const statusSni = new Map<string, number>();
for (const s of sni) statusSni.set(s.status, (statusSni.get(s.status) ?? 0) + 1);
for (const [k, n] of [...statusSni].sort()) {
  baris(k, `${n} unit (${((n / sni.length) * 100).toFixed(1)}%)`);
}
const jarak = sni.map((s) => s.jarakHorizontalM).filter((x): x is number => x !== null).sort((a, b) => a - b);
if (jarak.length > 0) {
  baris('Jarak septic-sumur terdekat', `${jarak[0]!.toFixed(2)} m`);
  baris('Jarak septic-sumur terjauh', `${jarak[jarak.length - 1]!.toFixed(2)} m`);
}

judul('TEMUAN: batas geometris kavling');
const batas = batasGeometrisKavling(TIPE36_V1.luasTanahM2, TIPE36_V1.luasBangunanM2, 6);
baris('Luas tanah', `${batas.luasTanahM2} m2`);
baris('Luas bangunan', `${batas.luasBangunanM2} m2`);
baris('Halaman tersisa', `${batas.halamanTersisaM2} m2`);
baris('Jarak maksimum yang mungkin', `${batas.jarakMaksimumMungkinM} m`);
baris('Syarat SNI 2398:2017', '10 m');
baris('Kepatuhan mungkin dicapai', batas.kepatuhanMungkin ? 'YA' : 'TIDAK');
console.log(`\n  ${batas.pesan}`);
console.log('\n  Luas tanah minimum agar kepatuhan mungkin (lebar kavling 6 m):');
for (const luas of [72, 90, 100, 120, 150]) {
  const b = batasGeometrisKavling(luas, 36, 6);
  console.log(`    ${String(luas).padStart(3)} m2 -> jarak maks ${String(b.jarakMaksimumMungkinM).padStart(5)} m  ${b.kepatuhanMungkin ? 'PATUH MUNGKIN' : 'tidak mungkin'}`);
}
console.log('');
