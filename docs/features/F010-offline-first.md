# F010 — Offline-First & Degradasi Berjenjang

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F005 · **Dibutuhkan oleh:** F034, F036, F123
**Rubrik:** Dampak 25%, Kelayakan Bisnis 15%

## Masalah
WiFi di rumah MBR tidak andal, dan **kebocoran gas sering terjadi saat atau setelah listrik
mati**. Sistem keselamatan yang butuh internet untuk membunyikan alarm adalah sistem yang
gagal tepat pada saat dibutuhkan.

## Lingkup
**Termasuk:** aturan tingkat degradasi, logika lokal di perangkat, buffering telemetri,
sinkronisasi ulang, baterai cadangan.
**Tidak termasuk:** fallback demo pameran (F123).

## Tingkat Degradasi

| Tingkat | Kondisi | Yang tetap jalan |
|---|---|---|
| **L0 Normal** | internet + PLN ok | semua fitur |
| **L1 Tanpa internet** | WiFi mati, PLN ok | alarm lokal, buzzer, pemutusan daya, buffering data |
| **L2 Tanpa PLN** | listrik mati, baterai aktif | deteksi gas, buzzer, log lokal |
| **L3 Baterai kritis** | < 10% | hanya deteksi gas + buzzer, interval diperpanjang |

## Aturan
1. **Keputusan keselamatan dibuat di perangkat, bukan di server.** Ambang gas, ambang suhu,
   dan pemicu buzzer tersimpan di firmware.
2. Buzzer lokal tidak pernah menunggu konfirmasi server.
3. Telemetri saat offline di-buffer minimal 6 jam, dikirim ulang dengan timestamp asli.
4. Baterai cadangan menyangga minimal 4 jam pada L2.
5. Twin menandai periode offline sebagai **celah data**, bukan sebagai nilai nol. Nol dan
   tidak-ada-data adalah dua hal berbeda.

## Kriteria Penerimaan
- [ ] Cabut WiFi, picu gas, buzzer tetap bunyi
- [ ] Cabut daya, buzzer tetap bunyi dari baterai
- [ ] Sambung ulang, data 10 menit terakhir masuk dengan timestamp asli
- [ ] Grafik menampilkan celah data, bukan garis turun ke nol

## Catatan Demo
Ini demo cadangan yang sangat bagus: **cabut kabel WiFi di depan juri**, lalu picu gas.
Buzzer tetap bunyi. Itu membuktikan arsitekturnya serius soal keselamatan.
