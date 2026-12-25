# F038 — Mode Latihan Darurat

**Domain:** Keselamatan · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F035, F111 · **Rubrik:** Dampak 25%

## Masalah
Penghuni yang pernah berlatih bertindak berbeda saat kejadian nyata. Twin adalah tempat ideal
untuk latihan karena bisa mensimulasikan bahaya tanpa bahaya. Ini juga nilai jual ke pengelola
cluster dan ke BTN sebagai program edukasi penghuni.

## Lingkup
**Termasuk:** skenario latihan terpandu, mode latihan yang jelas berbeda dari mode nyata,
pencatatan hasil latihan, sertifikat partisipasi sederhana.
**Tidak termasuk:** gamifikasi berlebihan.

## Aturan
1. Mode latihan **wajib menampilkan banner besar** `LATIHAN` dan tidak pernah memicu eskalasi
   nyata (F034 tingkat 2 ke atas dinonaktifkan).
2. Buzzer fisik boleh berbunyi dalam latihan, tapi dengan pola **berbeda** dari alarm nyata.
3. Latihan mencatat: waktu respons, rute yang dipilih, apakah penghuni menyalakan sakelar saat
   skenario gas (kesalahan paling umum dan paling fatal).
4. Hasil latihan milik penghuni. Pengelola hanya melihat **jumlah partisipasi**, bukan performa
   individu.
5. Skenario latihan diambil dari pustaka yang sama dengan F112, bukan pustaka terpisah.

## Kriteria Penerimaan
- [x] Banner LATIHAN selalu terlihat (`BannerLatihanDarurat` di `app/src/ModulFase4.tsx`)
- [x] Eskalasi eksternal tidak berjalan dalam mode latihan (`shared/src/latihan.ts`)
- [x] Pola buzzer latihan berbeda dari alarm nyata (irama lambat terputus)
- [x] Hasil latihan mencatat kesalahan menyalakan sakelar saat gas (modal pelanggaran fatal)
- [x] Sertifikat latihan diterbitkan dengan waktu reaksi terukur (`catatHasilLatihan`)
