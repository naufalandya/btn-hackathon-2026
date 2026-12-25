# F130 — Kabel/Pipa Benar-Benar Menempel Dinding

**Domain:** Twin Dasar · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F021, F063, F129, F128 · **Dibutuhkan oleh:** -

## Masalah
F129 menegakkan "setiap device tersambung ke suatu segmen". Itu tidak menjawab pertanyaan
yang lebih dasar yang muncul begitu dinding tembus pandang (F128): apakah segmen itu SENDIRI
menempel dinding, atau cuma melayang di tengah ruangan sambil kebetulan berlabel `jalur:
'dinding'`? Panel listrik ternyata dipatok 17,5 cm dari permukaan dinding barat (dinding
hanya setebal 0,15 m) — dan outlet ruang tamu 30 cm dari dinding timur. Keduanya tidak pernah
kelihatan selama dinding masih solid.

## Lingkup
**Termasuk:** audit dan perbaikan koordinat X/Y setiap titik yang diklaim `jalur: 'dinding'`
di `fixtures/tipe36-v1.ts` (posisi panel) dan `fixtures/tipe36-v1-mep.ts`; regresi test yang
menegakkan ini otomatis untuk template baku.
**Tidak termasuk:** jalur `lantai`/`plafon`/`tanam` (sengaja tidak menempel dinding tertentu
— itu memang cara kerjanya).

## Aturan
1. Untuk segmen berjalur `'dinding'`, titik `ke` (dan `dari` bila segmen itu akar/root
   langsung dari panel) wajib berada dalam ~0,16 m dari SALAH SATU dinding ruangan
   (`tepiDenah` dari F011) — longgar sedikit di atas tebal dinding (0,15 m) supaya kotak yang
   flush dengan permukaan tidak gagal karena pembulatan, tapi cukup ketat untuk menangkap
   "melayang di ruang kosong".
2. Titik `dari` pada segmen TAP (anak, bukan akar) tidak diperiksa sendiri — itu adalah titik
   sambung ke jalur induknya (sering `lantai`/`plafon`), bukan klaim berdiri sendiri bahwa
   titik itu ada di dalam dinding.
3. Perbaikan memakai pergeseran koordinat SERAGAM (bukan menambah segmen baru) di mana pun
   memungkinkan, supaya topologi F026 (indeks segmen, jumlah kandidat lokalisasi) tidak
   bergeser sama sekali — lihat catatan di F129 untuk kapan menambah segmen baru aman.

## Kriteria Penerimaan
- [x] Posisi panel menempel dinding barat (sebelumnya melayang 17,5 cm)
- [x] Outlet ruang tamu menempel dinding timur (sebelumnya melayang 30 cm)
- [x] Jalur dapur menempel dinding selatan, bukan melayang di tengah ruangan
- [x] Regresi otomatis untuk SEMUA segmen `'dinding'` di template baku
- [x] F026 (lokalisasi, indeks segmen, skenario korsleting) tidak berubah hasil
