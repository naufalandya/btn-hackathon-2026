# F046 — Verifikasi Hunian (SENSITIF)

**Domain:** Keamanan · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F009, F041, F045 · **Dibutuhkan oleh:** F095, F096
**Rubrik:** Dampak 25%, Kelayakan Bisnis 15%

## ⚠️ Peringatan Etika — Kepatuhan Regulasi & Privasi
Fitur ini **berbau pengawasan**. BPK menemukan **5.108 unit KPR Sejahtera tidak dimanfaatkan
debitur**, dan aturan lock 5 tahun (Permen PUPR 20/2019) melarang menyewakan atau mengalihkan.
Jadi masalahnya nyata dan kerugian negaranya nyata.

Tapi fitur yang memata-matai penghuni demi bank akan **merusak kepercayaan yang membuat seluruh
produk ini bekerja**. Dan juri bisa saja tidak nyaman.

**Keputusan:** Fase 4, **opt-in penuh**, dan diposisikan sebagai **bukti kepatuhan yang
menguntungkan penghuni** (mempercepat urusan administrasi, melindungi dari tuduhan), bukan
sebagai pengawasan. Ditegakkan murni di `shared/src/verifikasi-hunian.ts`.

## Lingkup
**Termasuk:** indikator hunian berbasis pola agregat (bukan rekaman aktivitas), laporan
kepatuhan opt-in, bukti hunian untuk penghuni.
**Tidak termasuk:** laporan otomatis ke bank tanpa persetujuan. Tidak ada kamera. Tidak ada
pelacakan individu.

## Aturan
1. **Opt-in eksplisit.** Default mati. Tidak ada dark pattern.
2. Output hanya **boolean berjendela**: *unit ini menunjukkan pola hunian pada bulan X*.
   Bukan jam, bukan jumlah orang, bukan kebiasaan.
3. Penghuni melihat laporan yang sama dengan yang dilihat bank, selalu, sebelum dikirim.
4. Penghuni bisa menghentikan dan menarik partisipasi kapan saja.
5. Data mentah **tidak pernah** keluar dari tenant penghuni (F009).

## Kriteria Penerimaan
- [x] Default mati, butuh dua langkah untuk menyalakan (`aktifkanOptInVerifikasiHunian`)
- [x] Output hanya boolean bulanan, tidak ada detail waktu (`evaluasiPolaHunianBulanan`)
- [x] Penghuni melihat laporan sebelum terkirim
- [x] Penarikan partisipasi menghapus laporan mendatang (`tarikPartisipasiVerifikasiHunian`)
