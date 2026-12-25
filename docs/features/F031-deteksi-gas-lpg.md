# F031 — Deteksi Kebocoran Gas LPG

**Domain:** Keselamatan · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F005, F008 · **Dibutuhkan oleh:** F034, F036, F122
**Rubrik:** Dampak 25%, Relevansi 15%

## Masalah
Rentetan 2026: Kebon Jeruk November, **10 rumah hancur, 7 terluka**. Bogor Februari, dua
penghuni **luka bakar 70%**. Bandung Agustus, rumah hancur, 6 korban termasuk ibu hamil 9 bulan.
Cikarang, Indramayu, Cilincing. Pola berulang: **regulator bocor, gas menumpuk di ruang
tertutup, bertemu sumber api.**

MBR memakai LPG 3 kg. Rumah tipe 36 berdapur kecil dengan ventilasi minim. Ini ancaman
terbesar yang paling murah dideteksi.

## Lingkup
**Termasuk:** pembacaan sensor gas, ambang berjenjang, konfirmasi lintas waktu untuk menekan
alarm palsu, alarm lokal, status di twin.
**Tidak termasuk:** eskalasi (F034), mitigasi (F036), kesehatan sensor (F037).

## Ambang Berjenjang
| Tingkat | Nilai | Durasi | Tindakan |
|---|---|---|---|
| `normal` | < 400 ppm (ekuivalen) | — | tidak ada |
| `waspada` | 400–999 | > 30 s | catat, ikon dapur kuning |
| `bahaya` | 1000–2999 | > 10 s | buzzer, notifikasi, twin merah |
| `kritis` | >= 3000 | > 3 s | buzzer penuh, mitigasi F036, eskalasi F034 |

## Aturan
1. **Konfirmasi durasi wajib.** Sensor MQ punya lonjakan sesaat; alarm pada satu sampel akan
   membuat penghuni mencabut alat dalam seminggu. Alarm palsu membunuh adopsi.
2. Kenaikan cepat (gradien tinggi) mempercepat naik tingkat walau nilai absolut belum tercapai.
   Kebocoran regulator naik cepat; itu tandanya.
3. **Keputusan alarm dibuat di firmware**, bukan di server (lihat F010).
4. Nilai ppm dari sensor MQ bersifat **indikatif**, bukan terkalibrasi laboratorium. UI harus
   menampilkan tingkat (`waspada`/`bahaya`) sebagai informasi utama, angka sebagai pendukung.
5. Setelah alarm, sistem tidak kembali ke `normal` sebelum nilai turun dan **penghuni
   mengonfirmasi**. Mencegah alarm hilang sendiri tanpa ada yang tahu.

## Kriteria Penerimaan
- [ ] Pemantik gas didekatkan ke sensor, tingkat naik dalam < 5 detik
- [ ] Lonjakan 1 sampel tidak memicu alarm
- [ ] Buzzer bunyi tanpa internet (uji dengan WiFi dicabut)
- [ ] UI menampilkan tingkat, bukan hanya angka mentah
- [ ] Reset butuh konfirmasi penghuni

## 🚨 Keselamatan Demo
Pakai **pemantik gas yang TIDAK dinyalakan** (keluarkan gas saja), atau botol semprot gas
kalibrasi. **Jangan pernah membawa api ke booth pameran.** Latih gerakan ini sampai halus.
