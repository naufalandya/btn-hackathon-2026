# F064 — Septic Tank: Kapasitas & Jadwal Sedot

**Domain:** Air & Sanitasi · **Prioritas:** P2 · **Fase:** 3 · **Status:** ✅
**Depends:** F063 · **Dibutuhkan oleh:** F052, F083
**Rubrik:** Dampak 25%, Keberlanjutan

## Implementasi
- Modul: [`shared/src/septic.ts`](../../shared/src/septic.ts)
- Pengujian: [`shared/src/septic.test.ts`](../../shared/src/septic.test.ts) (5 pengujian unit)
- Standar Acuan: SNI 2398:2017 (laju lumpur 35 L/orang/tahun, ruang lumpur efektif 45% volume tangki).

## Masalah
Keluhan terdokumentasi pada rumah subsidi: **septic tank terlalu kecil**. Septic yang undersized
cepat penuh, meluap, dan mencemari air tanah — yang menyambung ke temuan **78,8% sampel air
sumur tercemar E. coli**.

## Lingkup
**Termasuk:** perhitungan kapasitas vs jumlah penghuni, estimasi waktu penuh, jadwal sedot,
peringatan undersized, riwayat penyedotan.
**Tidak termasuk:** pengadaan jasa sedot (Fase 4).

## Aturan
1. Kapasitas dibandingkan terhadap **jumlah penghuni**, bukan luas rumah. Rumah tipe 36 dengan
   6 penghuni punya beban jauh berbeda dari yang berpenghuni 2.
2. Septic yang undersized sejak dibangun adalah **temuan konstruksi**, bukan masalah perawatan.
   Masuk ke laporan kepatuhan developer (F095), bukan hanya ke tiket penghuni.
3. Estimasi waktu penuh memakai asumsi laju yang dinyatakan terbuka. Tandai sebagai estimasi.
4. Jadwal sedot masuk ke perawatan preventif (F083) dengan pengingat.
5. Septic yang diperkirakan penuh **dan** berjarak kurang dari ambang SNI ke sumur (F065)
   adalah kombinasi risiko tertinggi (`kritis_kontaminasi_air`). Naikkan prioritasnya.

## Kriteria Penerimaan
- [x] Kapasitas dibandingkan jumlah penghuni
- [x] Undersized masuk laporan kepatuhan developer
- [x] Estimasi penuh ditandai sebagai estimasi
- [x] Kombinasi penuh + jarak kurang naik prioritas
