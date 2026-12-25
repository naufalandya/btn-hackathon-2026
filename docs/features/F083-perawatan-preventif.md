# F083 — Jadwal Perawatan Preventif

**Domain:** Perawatan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F064, F082 · **Dibutuhkan oleh:** F106
**Rubrik:** Kelayakan Bisnis 15%, Dampak 25%

## Implementasi
- Modul: [`shared/src/perawatan.ts`](../../shared/src/perawatan.ts)
- Pengujian: [`shared/src/perawatan.test.ts`](../../shared/src/perawatan.test.ts) (F083 aturan 1-4)
- Fungsi: `susunJadwalPerawatanPreventif`

## Masalah
Perawatan reaktif selalu lebih mahal dari preventif, tapi penghuni MBR tidak punya daftar
apa yang harus dirawat kapan. Hasilnya: septic meluap, pompa jebol, sensor mati, atap bocor
saat hujan pertama.

## Jadwal Dasar
| Tugas | Interval | Sumber |
|---|---|---|
| Periksa regulator dan selang LPG | 6 bulan | keselamatan, risiko tertinggi |
| Uji sensor gas | 3 bulan | F037 |
| Sedot septic tank | sesuai estimasi F064 | F064 |
| Periksa MCB dan panel | 12 bulan | F021 |
| Bersihkan saluran air | sebelum musim hujan | F067 |
| Periksa kebocoran keran dan pipa | 6 bulan | F062 |
| Periksa atap dan talang | sebelum musim hujan | F051 |
| Ganti sensor gas | 24 bulan | F082 |

## Aturan
1. **Periksa regulator LPG adalah tugas nomor satu**, karena itu penyebab berulang pada seluruh
   rentetan insiden 2026. Jangan letakkan di tengah daftar.
2. Jadwal menyesuaikan diri dari data: septic disedot berdasarkan estimasi penuh, bukan tanggal tetap.
3. Pengingat musiman (sebelum musim hujan) berbasis kalender wilayah, bukan tanggal nasional.
4. Tugas yang terlewat tidak hilang; menumpuk dengan penanda keterlambatan dan menaikkan
   skor risiko unit (F093).
5. Pengingat harus bisa dikirim lewat jalur yang dipakai penghuni MBR, bukan hanya notifikasi app.

## Kriteria Penerimaan
- [x] 8 tugas dasar terjadwal otomatis sejak unit dibuat
- [x] Jadwal septic menyesuaikan estimasi F064
- [x] Tugas terlewat menaikkan skor risiko
- [x] Pemeriksaan regulator LPG ada di prioritas teratas
