# F067 — Drainase & Risiko Genangan

**Domain:** Air & Sanitasi · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F016, F063 · **Rubrik:** Dampak 25%, Keberlanjutan

## Masalah
Banyak perumahan subsidi dibangun di lahan murah dengan drainase buruk. Genangan berulang
merusak struktur, menaikkan kelembapan, mencemari sumur saat septic terendam, dan merusak
instalasi listrik rendah.

## Lingkup
**Termasuk:** pencatatan kejadian genangan, elevasi lantai relatif, titik masuk air, korelasi
dengan hujan, risiko gabungan listrik-air (`shared/src/drainase.ts`).
**Tidak termasuk:** rekayasa drainase kawasan.

## Aturan
1. **Risiko gabungan adalah intinya:** genangan + outlet listrik rendah (dari F021) = risiko
   sengatan dan korsleting. Itu kombinasi yang tidak dilihat siapa pun sekarang.
2. Catat tinggi genangan historis per unit. Unit yang berulang kali tergenang masuk daftar
   prioritas cluster.
3. Genangan yang mencapai septic tank memicu peringatan kontaminasi (F066).
4. Rekomendasi realistis: naikkan outlet, tinggikan ambang pintu, bersihkan saluran, naikkan
   posisi panel listrik.
5. Data genangan bisa diisi penghuni (foto + tinggi), tidak harus sensor. Jangan menunggu
   hardware untuk fitur yang bisa jalan dengan laporan manusia.

## Kriteria Penerimaan
- [x] Penghuni bisa melaporkan genangan dengan tinggi dan foto (`catatKejadianGenangan`)
- [x] Risiko gabungan genangan + outlet rendah terdeteksi (`evaluasiRisikoGenanganUnit`)
- [x] Unit langganan genangan masuk prioritas cluster
- [x] Peringatan kontaminasi muncul bila septic terendam (>25cm genangan peil luar)
