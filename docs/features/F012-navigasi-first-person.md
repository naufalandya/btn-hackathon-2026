# F012 — Navigasi First-Person

**Domain:** Geometri · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F011 · **Dibutuhkan oleh:** F015, F035, F122
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Juri harus bisa **masuk ke rumah itu sendiri**. Orang percaya pada apa yang bisa mereka
jelajahi sendiri, bukan pada tangkapan layar. Ini yang membuat twin terasa nyata tanpa
membawa rumah ke pameran.

## Lingkup
**Termasuk:** kontrol jalan WASD, mouse look, tinggi mata, tabrakan dinding, naik tangga
(kalau ada), teleport antar ruangan, mode tur otomatis.
**Tidak termasuk:** VR, mobile gyro (Fase 4).

## Aturan
1. Tinggi mata 1,6 m. Kecepatan jalan 1,4 m/s. Jangan lebih cepat — rumah tipe 36 kecil, dan
   gerakan cepat membuat orang mual.
2. Tabrakan dinding wajib. Juri yang tembus dinding langsung kehilangan rasa percaya.
3. **Teleport antar ruangan** lewat daftar atau minimap, karena di booth pameran orang tidak
   mau belajar WASD. Satu klik ke dapur harus selalu tersedia.
4. **Mode tur otomatis**: kamera berjalan sendiri melewati rute yang sudah ditentukan. Ini
   jaring penyelamat kalau tangan kamu gemetar saat presentasi.
5. Kontrol harus bisa dipakai dengan satu tangan (mouse saja), karena tangan satunya memegang
   kotak fisik atau mikrofon.

## Kriteria Penerimaan
- [ ] Jalan dari ruang tamu ke dapur tanpa tembus dinding
- [ ] Teleport ke setiap ruangan dalam 1 klik
- [ ] Mode tur otomatis berjalan penuh tanpa macet
- [ ] Bisa dioperasikan hanya dengan mouse
- [ ] 60 fps di laptop yang akan dipakai di pameran (uji di perangkat asli)

## Catatan Demo
**Uji di laptop yang benar-benar akan dibawa**, bukan di mesin pengembangan. Frame rate
rendah di depan juri lebih merusak daripada fitur yang kurang.
