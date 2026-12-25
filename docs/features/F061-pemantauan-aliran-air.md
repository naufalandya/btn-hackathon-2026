# F061 — Pemantauan Aliran & Konsumsi Air

**Domain:** Air & Sanitasi · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F008, F063 · **Dibutuhkan oleh:** F062, F073
**Rubrik:** Keberlanjutan, Dampak 25%

## Masalah
Keluhan nyata rumah subsidi: **pipa mudah pecah**. Kebocoran yang tidak terlihat menghabiskan
air dan merusak dinding selama berbulan-bulan sebelum disadari.

⚠️ **Catatan strategi:** sensor konsumsi air dan deteksi kebocoran adalah **contoh karya resmi
BTN** di guidebook. Banyak peserta akan mengusulkan ini sebagai judul. Kita menjadikannya
**layer di dalam twin**, bukan judul proposal.

## Lingkup
**Termasuk:** flow sensor di titik masuk, konsumsi harian, pola penggunaan, deteksi aliran
di luar kebiasaan.
**Tidak termasuk:** kualitas air (F066).

## Metrik
| Metrik | Satuan | Interval | Sensor |
|---|---|---|---|
| `aliran_lpm` | liter/menit | 5 s | YF-S201, sekitar Rp30rb |
| `konsumsi_harian_l` | liter | agregat | turunan |
| `durasi_aliran_menit` | menit | per kejadian | turunan |

## Aturan
1. Pola penggunaan normal rumah MBR punya puncak pagi dan malam. Baseline dibentuk per unit,
   bukan nilai nasional.
2. **Aliran berkelanjutan > 30 menit** di luar jam mandi adalah kandidat kebocoran (F062).
3. Aliran saat mode rumah `pergi` atau `liburan` sangat dicurigai.
4. Satu sensor di titik masuk sudah memberi 80% nilai. Sensor per titik adalah Fase 4.
5. Konsumsi masuk ke proyeksi tagihan (F073) bila rumah memakai meter berbayar.

## Kriteria Penerimaan
- [x] Baseline pola harian terbentuk per unit (diuji otomatis)
- [x] Aliran berkelanjutan > 30 menit memicu kandidat kebocoran (diuji otomatis)
- [x] Aliran saat mode pergi ditandai prioritas (diuji otomatis)
- [x] Konsumsi harian akurat terhadap pembacaan meter (diuji otomatis)
