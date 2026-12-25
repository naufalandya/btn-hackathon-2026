# F036 — Mitigasi Otomatis

**Domain:** Keselamatan · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F027, F031, F032, F107 · **Dibutuhkan oleh:** F122
**Rubrik:** Dampak 25%

## Masalah
Antara deteksi dan kedatangan manusia ada jeda beberapa menit. Tindakan otomatis di jeda itu
bisa menentukan. Tapi tindakan otomatis yang salah menciptakan bahaya baru.

## Matriks Tindakan
| Pemicu | Tindakan otomatis | TIDAK dilakukan |
|---|---|---|
| Gas `bahaya` | buzzer, putus sirkuit ruangan itu (kecuali penerangan) | tidak memutus penerangan |
| Gas `kritis` | di atas + eskalasi, instruksi ventilasi | tidak menyalakan kipas listrik |
| Suhu laju `kritis` | buzzer, putus sirkuit terkait, eskalasi | tidak memutus penerangan |
| Anomali listrik keyakinan tinggi | notifikasi, sarankan putus | **tidak memutus otomatis** |
| CO `kritis` | buzzer, eskalasi, instruksi keluar | tidak memutus daya |

## Aturan
1. **Jangan pernah menyalakan kipas atau alat listrik saat gas terdeteksi.** Motor listrik
   memercik. Ini kesalahan yang terlihat cerdas tapi membunuh. Instruksinya: buka jendela manual.
2. Penerangan tidak pernah diputus otomatis (konsisten dengan F027).
3. Anomali listrik **tidak memicu pemutusan otomatis** karena keyakinannya sedang. Sistem
   menyarankan, manusia memutuskan.
4. Setiap tindakan otomatis diberitahukan secara eksplisit: *sirkuit dapur diputus otomatis
   karena gas terdeteksi* — bukan terjadi diam-diam.
5. Ada tombol **batalkan semua otomasi** yang bisa diakses penghuni dalam 1 ketukan.

## Kriteria Penerimaan
- [ ] Skenario gas memutus relay dapur, tidak memutus penerangan
- [ ] Tidak ada jalur kode yang menyalakan aktuator saat status gas aktif
- [ ] Anomali listrik hanya menyarankan, tidak memutus
- [ ] Tombol batalkan otomasi berfungsi
