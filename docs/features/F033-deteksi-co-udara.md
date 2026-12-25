# F033 — Deteksi CO & Udara Berbahaya

**Domain:** Keselamatan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F005, F008 · **Dibutuhkan oleh:** F034, F053
**Rubrik:** Dampak 25%

## Implementasi
- Modul: [`shared/src/udara.ts`](../../shared/src/udara.ts)
- Pengujian: [`shared/src/udara.test.ts`](../../shared/src/udara.test.ts) (F033 aturan 1-5)
- Fungsi: `hitungDosisKumulatifCo`, `evaluasiDeteksiCo`

## Masalah
Karbon monoksida tidak berbau dan membunuh saat orang tidur. Risikonya di rumah subsidi nyata
karena ventilasi minim, dapur menempel ruang tidur, dan pembakaran LPG tidak sempurna pada
kompor tua.

## Lingkup
**Termasuk:** pembacaan CO, ambang berbasis paparan kumulatif, peringatan malam, integrasi
dengan kualitas udara (F053).
**Tidak termasuk:** PM2.5 (F053).

## Ambang Berbasis Paparan
CO berbahaya karena **akumulasi**, bukan nilai sesaat. Jadi ambangnya kombinasi konsentrasi
dan waktu.

| Tingkat | Kondisi |
|---|---|
| `normal` | < 35 ppm |
| `waspada` | 35–69 ppm selama > 8 jam, atau 70–149 selama > 1 jam |
| `bahaya` | 150–399 ppm selama > 15 menit |
| `kritis` | >= 400 ppm |

## Aturan
1. Hitung **dosis kumulatif**, bukan hanya nilai sesaat. Simpan integral paparan 24 jam.
2. Antara 22:00 dan 06:00, ambang diturunkan satu tingkat. Orang tidur tidak bisa menyelamatkan diri.
3. CO terdeteksi bersama gas LPG menandakan pembakaran tidak sempurna, bukan dua masalah terpisah.
   Narasinya harus menyebut itu.
4. Sensor MQ-7 butuh siklus pemanasan. Interval pembacaan tidak boleh lebih cepat dari siklusnya.
5. Alarm CO tidak pernah bisa dibisukan lebih dari 10 menit.

## Kriteria Penerimaan
- [x] Dosis kumulatif dihitung dan tersimpan
- [x] Ambang malam lebih ketat, terbukti di tes
- [x] CO + LPG bersamaan menghasilkan narasi pembakaran tidak sempurna
- [x] Siklus pemanasan MQ-7 dihormati firmware
