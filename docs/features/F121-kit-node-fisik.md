# F121 — Kit Node Fisik Referensi

**Domain:** Demo · **Prioritas:** P0 · **Fase:** 2 · **Status:** ⬜
**Depends:** F004, F005, F006, F031, F043, F051 · **Dibutuhkan oleh:** F122, F123
**Rubrik:** Orisinalitas & Kesiapan Wujud 25% — **TANPA INI SELURUH PROYEK TURUN KELAS**

## Masalah
Klaim *apa yang terjadi di twin terjadi di dunia nyata* adalah klaim terkuat sekaligus
terrapuh. Begitu juri bertanya **ini tersambung ke apa** dan jawabannya *belum*, seluruh
pitch jadi mockup dan 25% bobot Kesiapan Wujud hilang.

Kita tidak perlu membawa pintu. Kita perlu **satu kotak akrilik 15 cm**.

## Daftar Belanja
| Komponen | Fungsi | Perkiraan harga |
|---|---|---|
| ESP32 DevKit | otak, WiFi + BLE | Rp40–60rb |
| Servo SG90 | pintu garasi | Rp20–30rb |
| MQ-5 atau MQ-2 | sensor gas LPG | Rp25–40rb |
| DHT22 atau SHT31 | suhu + kelembapan | Rp30–80rb |
| Relay 1 channel + LED | daya sirkuit | Rp15–25rb |
| Buzzer aktif | alarm lokal | Rp5–10rb |
| PZEM-004T (opsional) | arus, tegangan, daya | Rp100–150rb |
| PIR HC-SR501 (opsional) | gerak | Rp15–25rb |
| Baterai 18650 + TP4056 | cadangan daya (F010) | Rp40–70rb |
| Kotak akrilik transparan | wadah, **harus bening** | Rp30–60rb |
| Kabel, breadboard, header | perakitan | Rp30–50rb |

**Total inti: sekitar Rp250–350rb. Lengkap: sekitar Rp450–700rb.**

## Aturan
1. **Kotak harus bening.** Juri harus bisa melihat isinya. Kotak tertutup mengundang kecurigaan
   bahwa di dalamnya tidak ada apa-apa.
2. Wajib ada **minimal satu aktuator dan satu sensor bahaya** — itu yang membuktikan dua arah.
   Kotak berisi sensor saja hanya membuktikan setengah klaim.
3. ESP32 dalam mode **softAP** sehingga laptop bisa terhubung langsung tanpa WiFi venue (F123).
4. Baterai cadangan wajib, karena demo `offline-saat-gas` (F112) adalah salah satu yang terkuat.
5. **Rakit dua unit.** Satu cadangan yang sudah di-flash, di tas. Satu titik kegagalan di
   pameran 3 hari adalah risiko yang tidak perlu diambil.

## Kriteria Penerimaan
- [ ] Servo bergerak dari perintah twin dalam < 500 ms
- [ ] Sensor gas memicu alarm di twin dalam < 5 detik
- [ ] Buzzer bunyi dengan WiFi dan daya utama dicabut
- [ ] softAP berfungsi tanpa WiFi eksternal
- [ ] Unit kedua siap dan sudah di-flash

## ⚠️ Tenggat
**Target selesai 6 Desember**, bukan Januari. Live Pitching 7–11 Des. Belanja komponen
minggu ini — pengiriman bisa memakan 3–5 hari.
