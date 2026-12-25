# F075 — Potensi Solar & Simulasi PLTS

**Domain:** Energi · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F016, F071 · **Rubrik:** Keberlanjutan, Kelayakan Bisnis 15%

## Masalah
Atap rumah subsidi adalah luas permukaan menganggur yang terpapar matahari penuh — masalah
termal (F051) sekaligus aset energi. Twin sudah tahu luas atap, orientasi, kemiringan, dan
paparan per jam (F016). Itu semua input yang dibutuhkan perhitungan potensi PLTS.

## Lingkup
**Termasuk:** luas atap efektif, estimasi produksi harian dan bulanan, simulasi kapasitas,
estimasi penghematan, waktu pengembalian kasar, simulasi agregat skala cluster (`shared/src/solar.ts`).
**Tidak termasuk:** desain kelistrikan PLTS dan perizinan.

## Aturan
1. Estimasi produksi memakai paparan nyata dari F016, bukan angka rata-rata nasional.
2. Nyatakan **asumsi secara terbuka**: efisiensi panel, faktor kehilangan, tarif listrik.
   Perhitungan energi tanpa asumsi yang disebut tidak kredibel.
3. **Simulasi skala cluster jauh lebih menarik bagi BTN** daripada per rumah: 500 atap
   menganggur di satu cluster adalah proposisi yang berbeda ukurannya.
4. Jangan abaikan interaksi dengan termal: panel juga menaungi atap, jadi ada manfaat ganda.
   Sebutkan, tapi jangan dilebih-lebihkan tanpa pengukuran (-2.5°C efek peneduhan atap).
5. Waktu pengembalian dinyatakan sebagai rentang kasar, dengan peringatan bahwa ini bukan
   nasihat finansial.

## Kriteria Penerimaan
- [x] Estimasi memakai paparan nyata per unit (`hitungPotensiPltsUnit`)
- [x] Semua asumsi tercantum di hasil (`asumsiTerbuka`)
- [x] Agregasi cluster berfungsi (`agregasiPotensiPltsKlaster`)
- [x] Manfaat naungan disebut secara proporsional (`efekPeneduhanAtapDerajatC`)
