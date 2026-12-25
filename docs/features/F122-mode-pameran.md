# F122 — Mode Pameran & Skrip Demo

**Domain:** Demo · **Prioritas:** P0 · **Fase:** 2 · **Status:** 🟨
**Depends:** F007, F012, F014, F111, F112, F121 · **Dibutuhkan oleh:** F123
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Di booth pameran kamu akan mengulang demo puluhan kali selama 3 hari, sering sambil bicara,
dengan satu tangan. Mode pameran adalah yang membuat itu mungkin tanpa tergantung ingatan.

## Skrip Demo 90 Detik
| Detik | Aksi | Hotkey | Kalimat |
|---|---|---|---|
| 0–10 | Buka twin, dollhouse | `0` | Rumah subsidi tipe 36. Hijau nyata di meja ini, biru tersimulasi. |
| 10–25 | Overlay kabel | `2` | Tidak ada rumah subsidi yang punya dokumentasi ini. |
| 25–40 | Chat: tutup garasi | — | *(servo bergerak di meja)* |
| 40–60 | Pemantik ke sensor gas | — | *(buzzer, twin merah, sirkuit dapur diputus)* |
| 60–75 | Skenario korsleting | `4` | 741 dari 1.467 kebakaran Jakarta karena listrik. Ini titiknya. |
| 75–90 | Zoom ke 500 unit | `9` | Ini yang dibeli BTN. Bukan satu rumah, tapi seluruh agunan. |

Detik 25–60 adalah inti. Kalau juri buru-buru, jalankan hanya itu.

## Aturan
1. **Semua aksi demo punya hotkey.** Jangan pernah mencari menu di depan juri.
2. Mode pameran menonaktifkan semua notifikasi sistem operasi, pembaruan, dan screensaver.
3. Tombol **reset demo** mengembalikan seluruh state bersih dalam < 3 detik. Ini dipakai 50 kali
   per hari.
4. Teks di twin diperbesar untuk mode pameran — juri berdiri 1,5 m dari layar, bukan 50 cm.
5. Skrip ditempel fisik di meja booth, tercetak. Jangan mengandalkan ingatan di hari ketiga.

## Kriteria Penerimaan
- [x] Seluruh skrip 90 detik berjalan dengan hotkey saja (kecuali detik 25-60 yang butuh kotak fisik)
- [x] Reset demo < 3 detik dan state benar-benar bersih (diuji)
- [ ] Notifikasi OS dan screensaver mati — **bukan pekerjaan kode**, setelan laptop pameran
- [x] Teks diperbesar di mode pameran (`X`) — masih perlu diperiksa mata dari 1,5 m
- [ ] Skrip tercetak dan ada di meja — `npm run skrip` menghasilkan `docs/skrip-demo.txt`, tinggal dicetak
