# F112 — Pustaka Skenario

**Domain:** Simulasi · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F111 · **Dibutuhkan oleh:** F038, F122
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%, Dampak 25%

## Masalah
Mesin skenario tanpa isi tidak berguna. Pustaka inilah yang menentukan apa yang bisa kamu
tunjukkan ke juri — dan sekaligus jadi suite tes regresi (F111 aturan 3).

## Pustaka Skenario
| ID | Nama | Dasar nyata | Demo |
|---|---|---|---|
| `gas-dapur-regulator` | Kebocoran regulator LPG | rentetan insiden 2026 | ⭐ utama |
| `gas-lambat-selang` | Kebocoran lambat dari selang | pola umum | |
| `listrik-arcing-plafon` | Pola arcing di plafon dapur | 741/1.467 kebakaran Jakarta | ⭐ utama |
| `listrik-beban-lebih` | Beban melebihi MCB berkelanjutan | AC ditambah tanpa sirkuit baru | ⭐ utama |
| `listrik-mcb-salah` | MCB penerangan dinaikkan ke 25A pada kabel 1,5 mm2 | temuan data, bukan sensor | ⭐ utama |
| `kebakaran-laju-suhu` | Laju suhu naik cepat di kamar | deteksi dini | |
| `kebakaran-fusi` | Laju suhu + anomali listrik bersamaan | keyakinan tertinggi | ⭐ utama |
| `intrusi-pintu-depan` | Reed terbuka lalu PIR | mode pergi | ⭐ utama |
| `intrusi-palsu-hewan` | PIR tunggal berulang | uji penekanan alarm palsu | ⭐ penting |
| `air-pipa-pecah` | Lonjakan aliran tiba-tiba | pipa mudah pecah | |
| `air-bocor-dinding` | Aliran kecil + RH naik | kebocoran dalam dinding | |
| `termal-siang-ekstrem` | Suhu > 34 derajat C siang | >30 derajat sebagian besar hari | ⭐ utama |
| `termal-setelah-retrofit` | Skenario sesudah insulasi | bukti F055 | ⭐ utama |
| `septic-jarak-dekat` | Sumur 5 m dari septic | hanya 5% patuh SNI | ⭐ utama |
| `sensor-drift` | Baseline sensor bergeser | F037 | ⭐ penting |
| `sensor-macet` | Nilai berhenti berubah | F037 | |
| `offline-saat-gas` | Gas bocor saat WiFi dan PLN mati | F010 | ⭐ utama |
| `prabayar-token-habis` | Token habis tengah malam | F074 | |

## Aturan
1. Setiap skenario wajib punya **dasar nyata yang bisa dirujuk** ke `referensi/angka-validasi.md`.
   Skenario yang tidak mewakili masalah nyata hanya menghabiskan waktu.
2. **Skenario alarm palsu wajib ada** (`intrusi-palsu-hewan`, `sensor-drift`). Menunjukkan
   sistem yang TIDAK berbunyi pada pemicu palsu sama meyakinkannya dengan yang berbunyi benar.
3. `listrik-mcb-salah` adalah skenario termurah dan terkuat: tidak butuh sensor, tidak butuh
   menunggu, langsung dari data as-built. Tempatkan awal di demo.
4. `offline-saat-gas` adalah skenario yang memenangkan kepercayaan insinyur. Jangan dilewatkan.
5. 10 skenario bertanda ⭐ wajib siap sebelum Live Pitching 11 Des.

## Kriteria Penerimaan
- [ ] 18 skenario terdefinisi, 10 bertanda ⭐ berjalan
- [ ] Setiap skenario merujuk dasar nyata
- [ ] Skenario alarm palsu tidak memicu alarm
- [ ] Semua skenario lulus pemeriksaan `harapan`
