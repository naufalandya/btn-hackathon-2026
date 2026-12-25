# F113 — Percepatan Waktu & Replay

**Domain:** Simulasi · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F008, F045, F111 · **Dibutuhkan oleh:** F123
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Baseline F024 butuh 72 jam data. Tren bulanan butuh 30 hari. Kita punya 13 hari sampai
pendaftaran ditutup. Percepatan waktu adalah satu-satunya cara menunjukkan fitur berbasis
riwayat dalam demo 90 detik.

## Lingkup
**Termasuk:** faktor percepatan simulasi, pembangkitan data historis sintetis, replay insiden
terekam, pengontrol waktu.
**Tidak termasuk:** memanipulasi data nyata. Jangan pernah.

## Aturan
1. Percepatan **hanya berlaku untuk data simulasi.** Data dari perangkat fisik selalu waktu
   nyata. Mencampur keduanya dengan skala waktu berbeda akan menghasilkan kesimpulan palsu.
2. Data historis sintetis harus **realistis**: pola harian, akhir pekan, cuaca, musim. Data
   datar akan membuat deteksi anomali kelihatan bodoh.
3. Replay insiden memakai **data yang benar-benar terekam**, bukan sintetis. Ini yang membuat
   replay sah dipakai sebagai fallback demo (F123).
4. Saat percepatan aktif, UI menampilkan indikator besar `WAKTU DIPERCEPAT 1000x`. Tidak boleh
   ada ambiguitas.
5. Keluar dari mode percepatan mengembalikan jam ke waktu nyata dan menandai celah data.

## Kriteria Penerimaan
- [x] 72 jam data terbentuk dalam < 1 menit
- [x] Data sintetis punya pola harian, lag termal, dan akhir pekan
- [x] Replay insiden memakai data terekam (`putarUlangTelemetri` & `putarUlangInsiden` di 3D twin)
- [x] Indikator percepatan selalu terlihat
