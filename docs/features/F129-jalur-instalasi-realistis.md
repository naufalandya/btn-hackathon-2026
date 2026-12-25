# F129 — Jalur Instalasi yang Benar-Benar Tersambung

**Domain:** Twin Dasar · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F021, F022, F063, F026, F128 · **Dibutuhkan oleh:** -

## Masalah
F128 membuat dinding tembus pandang supaya jalur kabel/pipa kelihatan — dan begitu kelihatan,
jadi jelas beberapa titik beban dan keluaran pipa cuma "cukup dekat" ke segmen terdekat
(dalam toleransi diagnosa F026 1,2 m), bukan benar-benar disambung oleh kabel/pipa sampai ke
kotaknya. Yang paling parah: kepala shower di kamar mandi (`o-shower-km`) tidak punya satu
pun segmen pipa menuju ke sana — 1,47 m dari pipa terdekat, benar-benar mengambang.

## Lingkup
**Termasuk:** audit dan perbaikan koordinat segmen kabel (`SIRKUIT_BAKU_T36`) dan pipa
(`PIPA_BAKU_T36`) di `fixtures/tipe36-v1-mep.ts` supaya setiap titik beban/keluaran punya
segmen yang berakhir tepat di posisinya; regresi test yang menegakkan ini otomatis.
**Tidak termasuk:** menambah titik beban/keluaran baru (itu kerja fixture lain) — ini murni
memperbaiki jalur yang SUDAH ada agar benar-benar nyambung.

## Aturan
1. Setiap `TitikBeban` dan `KeluaranAir` wajib punya segmen (kabel/pipa) yang salah satu
   ujungnya (`dari` atau `ke`) berada dalam 0,03 m dari posisinya — jauh lebih ketat dari
   toleransi diagnosa F026 (1,2 m), karena ini soal apa yang KELIHATAN di mode jalur, bukan
   apa yang masih bisa didiagnosis sensor.
2. Perbaikan memakai DUA teknik berbeda tergantung risikonya:
   - **Perpanjang segmen yang sudah ada** (ubah `ke`/`dari` in-place) untuk segmen yang
     memang khusus milik satu titik itu sendiri (leaf, tidak ditap siapa pun).
   - **Tambah segmen anak baru di akhir array** untuk titik yang berbagi induk dengan titik
     lain (trunk/shared segment) — supaya indeks segmen yang sudah diuji (F026, skenario
     korsleting) tidak pernah bergeser, dan supaya kandidat lokalisasi tidak berganda.
3. Shower kamar mandi mendapat cabang pipa baru dari manifold yang sama dengan keran kamar
   mandi (naik ke tinggi valve campur, lalu riser tegak ke kepala shower) -- bukan diagram
   templimer, mengikuti cara pipa cabang nyata bekerja.
4. Regresi otomatis (`F129` di `topologi.test.ts` dan `pipa.test.ts`) menyapu SEMUA titik
   beban/keluaran di template baku — bukan hanya yang baru diperbaiki — supaya penambahan
   titik baru di masa depan (seperti kesalahan smart-plug TV di sesi sebelumnya) tertangkap
   sebelum sampai ke build, bukan ditemukan lewat mata di mode jalur.

## Kriteria Penerimaan
- [x] Semua titik beban kabel tersambung dalam 0,03 m (diuji otomatis)
- [x] Semua keluaran pipa tersambung dalam 0,03 m (diuji otomatis)
- [x] Shower kamar mandi punya jalur pipa nyata, bukan titik tanpa pipa
- [x] Indeks segmen `c-outlet#2`/`#3` (dipakai skenario korsleting) tidak bergeser
- [x] Lokalisasi F026 tidak berganda kandidat akibat segmen baru (diuji `korsleting-cabang-kamar`)
