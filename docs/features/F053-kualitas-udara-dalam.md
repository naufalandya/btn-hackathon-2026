# F053 — Kualitas Udara Dalam Ruang

**Domain:** Kelayakhunian · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F008, F033 · **Dibutuhkan oleh:** F052, F056
**Rubrik:** Dampak 25%

## Implementasi
- Modul: [`shared/src/udara.ts`](../../shared/src/udara.ts)
- Pengujian: [`shared/src/udara.test.ts`](../../shared/src/udara.test.ts) (F053 aturan 1-5)
- Fungsi: `evaluasiKualitasUdaraRuang`

## Masalah
Dapur menempel ruang tidur, ventilasi minim, memasak dengan LPG di ruang tertutup. Kombinasi
itu menghasilkan paparan partikulat dan CO2 tinggi setiap hari — kerusakan lambat yang tidak
pernah terdeteksi karena tidak ada yang mengukurnya.

## Metrik
| Metrik | Ambang perhatian | Catatan |
|---|---|---|
| `pm25_ugm3` | > 35 (24 jam) | sensor PMS5003, sekitar Rp150–250rb |
| `co2_ppm` | > 1000 | proksi ventilasi; sensor mahal, bisa diestimasi |
| `kelembapan_rh` | > 70% berkelanjutan | risiko jamur |
| `indeks_jamur` | turunan RH + suhu + durasi | prediktif |

## Aturan
1. PM2.5 saat memasak **wajar naik**. Yang ditandai adalah **lama kembali normal** — itu
   indikator ventilasi, dan ventilasi adalah masalah desainnya.
2. Kelembapan > 70% selama > 72 jam = risiko jamur. Jamur adalah keluhan nyata di rumah
   subsidi berdinding mudah rembes.
3. CO2 mahal diukur; bila tidak ada sensor, estimasi dari kelembapan, suhu, dan status bukaan.
   Tandai sebagai estimasi.
4. Jangan memberi saran medis. Hanya kondisi dan tindakan fisik (buka jendela, perbaiki exhaust).
5. Fitur ini menyentuh contoh karya resmi BTN, jadi **jangan jadikan judul** — jadikan layer.

## Kriteria Penerimaan
- [x] Waktu kembali normal setelah memasak terukur
- [x] Indeks jamur memicu peringatan setelah 72 jam RH tinggi
- [x] Nilai estimasi ditandai berbeda
- [x] Tidak ada istilah medis di teks
