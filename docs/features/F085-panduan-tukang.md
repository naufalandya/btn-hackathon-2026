# F085 — Panduan Perbaikan untuk Tukang

**Domain:** Perawatan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F022, F042, F063, F081, F084 · **Dibutuhkan oleh:** F086
**Rubrik:** Dampak 25%, Orisinalitas 25%

## Implementasi
- Modul: [`shared/src/perawatan.ts`](../../shared/src/perawatan.ts)
- Pengujian: [`shared/src/perawatan.test.ts`](../../shared/src/perawatan.test.ts) (F085 aturan 2, 3, 5)
- Fungsi: `buatPanduanTukang`, `selesaikanTiketOlehTukang`

## Masalah
Ini **pengguna yang paling diabaikan** di seluruh rantai perumahan. Tukang datang, tidak tahu
kabel dan pipa lewat mana, lalu membobok sambil menebak. Hasilnya: kabel terpotong, pipa bocor
baru, dinding rusak lebih luas dari perlunya.

Padahal twin sudah punya seluruh informasinya. Tinggal disajikan dalam bentuk yang bisa dipakai
orang yang sedang berdiri di depan dinding dengan bodem di tangan.

## Lingkup
**Termasuk:** tampilan khusus tukang (sederhana, kontras tinggi, hemat data), overlay kabel dan
pipa di titik kerja, peringatan jangan-bobok, daftar langkah, pencatatan hasil kerja, ekspor cetak.
**Tidak termasuk:** marketplace tukang (Fase 4).

## Aturan
1. Antarmuka tukang **bukan antarmuka penghuni yang diperkecil.** Kontras tinggi (dipakai di
   luar ruangan di siang bolong), tombol besar (tangan kotor), hemat data (kuota terbatas).
2. **Peringatan jangan-bobok adalah fitur utamanya:** area dinding yang mengandung kabel atau
   pipa ditandai merah dengan jarak dari acuan yang mudah diukur (misalnya 40 cm dari kusen),
   karena tukang mengukur dengan meteran, bukan dengan koordinat.
3. Tukang **wajib** mencatat apa yang dikerjakan, dan itu masuk ke arsip as-built (F081). Ini
   yang menjaga twin tetap akurat seiring waktu — tanpa ini, twin membusuk.
4. Akses tukang berjangka waktu dan diberikan penghuni (F042).
5. Harus ada **versi cetak**. Banyak tukang tidak akan memakai aplikasi, dan itu bukan kegagalan
   mereka.

## Kriteria Penerimaan
- [x] Tampilan tukang kontras tinggi dan bertombol besar
- [x] Peringatan jangan-bobok menyebut jarak dari acuan fisik
- [x] Pencatatan hasil kerja masuk arsip as-built
- [x] Versi cetak satu halaman bisa dihasilkan

## Catatan Deck
Ini fitur yang paling mudah membuat juri tersenyum karena manusiawi dan konkret:
*twin ini bukan untuk bank. Twin ini supaya tukang tidak membobok kabel.*
