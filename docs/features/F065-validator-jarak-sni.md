# F065 — Validator Jarak SNI 2398:2017

**Domain:** Air & Sanitasi · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F063 · **Dibutuhkan oleh:** F052, F095
**Rubrik:** Dampak 25%, Orisinalitas 25%

## Masalah
**SNI 2398:2017 mewajibkan jarak minimal 10 m** antara septic tank dan sumber air bersih.
Kenyataan di Surakarta: **19% rumah tangga punya sumur kurang dari 7 m** dari septic, dan hanya
**5% yang lebih dari 10 m** — artinya 95% tidak patuh. Satu penelitian menemukan **78,8% sampel
tercemar E. coli**, dengan risiko diare dan tifus.

Ini pemeriksaan **geometris murni dari data denah**. Tidak butuh sensor, tidak butuh menunggu,
dan bisa dijalankan atas 500 unit dalam sekejap.

> Fitur termurah dengan dampak kesehatan terbesar di seluruh produk.

## Lingkup
**Termasuk:** perhitungan jarak septic ke semua sumber air (termasuk sumur tetangga bila
diketahui), status kepatuhan, tingkat risiko, laporan cluster.
**Tidak termasuk:** uji kualitas air aktual (F066).

## Aturan
1. Jarak diukur **tiga dimensi**, tapi yang menentukan adalah jarak horizontal dan perbedaan
   elevasi. Septic di atas sumur jauh lebih berbahaya daripada sebaliknya.
2. **Sumur tetangga ikut dihitung** bila posisinya diketahui. Di cluster padat, septic rumah A
   mencemari sumur rumah B — dan itu justru kasus yang paling sering terjadi.
3. Status: `patuh` (>= 10 m), `marginal` (7–10 m), `tidak_patuh` (< 7 m), `data_kurang`.
4. `data_kurang` **tidak pernah** dilaporkan sebagai patuh. Ini kesimpulan hukum dan kesehatan.
5. Unit yang pakai PDAM alih-alih sumur tetap dihitung terhadap sumur tetangga.

## Aturan Tambahan dari Implementasi (17 Nov 2026)

6. **Status `tidak_patuh` saja tidak cukup.** Saat diimplementasikan, ternyata 99,2%
   unit di cluster uji berstatus `tidak_patuh` — dan status yang berlaku untuk hampir
   semua unit tidak memicu tindakan apa pun.

   Penyebabnya ditemukan secara aritmatika: **pada kavling 72 m2 kepatuhan SNI 10 m
   secara geometris tidak mungkin** (jarak maksimum di halaman sisa hanya 8,49 m).
   Lihat `referensi/temuan-geometri-kavling.md`.

   Maka F065 wajib juga melaporkan `batasGeometrisKavling()`, untuk membedakan:
   - *tidak patuh padahal bisa patuh* → masalah pelaksanaan, bisa diperbaiki
   - *tidak patuh karena tidak mungkin* → masalah standar kavling, butuh solusi lain

7. **Rekomendasi harus berbeda untuk kavling di bawah 90 m2.** Menyarankan
   "pindahkan sumur" pada kavling 72 m2 adalah saran yang tidak bisa dijalankan.
   Yang relevan: septic biofilter kedap, IPAL komunal, atau sambungan PDAM (F064, F066).

## Kriteria Penerimaan
- [x] Jarak terhitung benar dari koordinat F063 — `shared/src/sni.ts`
- [x] `data_kurang` tidak pernah jadi `patuh` — diuji di `sni.test.ts`
- [x] Unit PDAM tanpa sumur sendiri berstatus `data_kurang`, bukan `patuh`
- [x] Septic lebih tinggi dari sumur ditandai lebih berbahaya
- [x] `batasGeometrisKavling()` melaporkan apakah kepatuhan mungkin dicapai
- [ ] Sumur tetangga dalam radius ikut dievaluasi (butuh data posisi antar unit)
- [ ] Laporan cluster menampilkan distribusi kepatuhan di UI (sudah ada di CLI `npm run report`)

## Catatan Deck
Angka untuk slide 2: *hanya 5% rumah memenuhi jarak SNI, dan 78,8% sampel air sumur tercemar
E. coli. Pemeriksaan ini butuh nol sensor — hanya denah yang tidak pernah didigitalkan.*
