# F123 — Fallback & Ketahanan Demo

**Domain:** Demo · **Prioritas:** P0 · **Fase:** 2 · **Status:** 🟨
**Depends:** F010, F045, F102, F113, F115, F121 · **Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Pameran 3 hari, puluhan demo, venue penuh sinyal. Sesuatu **akan** gagal. Pertanyaannya bukan
apakah, tapi apakah kamu sudah punya jawabannya.

## Tingkat Fallback
| Tingkat | Kegagalan | Fallback |
|---|---|---|
| **1** | WiFi venue mati | ESP32 softAP, laptop konek langsung. **Default, jangan pakai WiFi venue sama sekali** |
| **2** | ESP32 utama mati | Tukar unit kedua yang sudah di-flash (< 30 detik) |
| **3** | Seluruh hardware mati | Node simulasi penuh. Twin tetap jalan, badge jadi biru semua. **Katakan terus terang.** |
| **4** | LLM tidak merespons | Intent lokal F102, 8 perintah tetap jalan |
| **5** | Laptop crash | Laptop kedua atau video rekaman demo live |
| **6** | Listrik booth mati | Laptop baterai + ESP32 baterai + powerbank |

## Checklist Tas Pameran
- [ ] Laptop utama + charger
- [ ] Laptop kedua atau tablet (minimal untuk memutar video)
- [ ] **ESP32 kedua sudah di-flash**
- [ ] Kotak demo + komponen cadangan (servo, sensor gas, kabel)
- [ ] Powerbank terisi penuh (2 buah)
- [ ] Kabel USB cadangan (3 buah, kualitas data bukan hanya charge)
- [ ] Hotspot HP + kuota cukup
- [ ] **Video rekaman demo live** di laptop dan di HP
- [ ] Skrip demo tercetak
- [ ] Pemantik gas (tidak dinyalakan) dan cadangannya
- [ ] Deck tercetak, untuk jika semua gagal
- [ ] Obeng kecil, lakban, kabel tie

## Aturan
1. **Tingkat 1 adalah default, bukan fallback.** Jangan pernah merancang demo yang bergantung
   WiFi venue. Rancang untuk softAP sejak awal.
2. Pada tingkat 3, **katakan apa adanya**: *hardware kami bermasalah, ini mode simulasi penuh,
   dan protokolnya identik.* Kejujuran di sini menyelamatkan kredibilitas; menyamarkan akan
   menghancurkannya.
3. Replay insiden terekam (F113) lebih baik daripada skenario sintetis saat fallback —
   tetap data nyata.
4. Video rekaman harus menampilkan **servo bergerak**, karena itu bagian yang tidak bisa
   disimulasikan di layar.
5. Uji seluruh 6 tingkat **sebelum** hari pameran. Fallback yang belum diuji bukan fallback.

## Kriteria Penerimaan
- [x] Demo berjalan penuh tanpa WiFi eksternal — diuji dengan `fetch` yang dibuat melempar error
- [ ] Tukar ESP32 cadangan < 30 detik — menunggu barang
- [x] Mode simulasi penuh berjalan dan badge semua biru (diuji)
- [ ] Video rekaman tersedia di dua perangkat — butuh kotak fisik dulu
- [ ] 6 tingkat fallback diuji dan dicatat hasilnya
