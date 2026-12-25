# F035 — Panduan Evakuasi dalam Twin

**Domain:** Keselamatan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F011, F012, F032 · **Dibutuhkan oleh:** F038
**Rubrik:** Dampak 25%

## Masalah
Twin tahu denah rumah, tahu ruangan mana yang berbahaya, dan tahu di mana pintu. Itu cukup
untuk memberi tahu orang **jalan keluar mana yang masih aman** — informasi yang tidak dimiliki
detektor asap mana pun.

## Lingkup
**Termasuk:** perhitungan rute keluar, penghindaran ruangan berbahaya, tampilan panah di twin,
instruksi teks dan suara ringkas, titik kumpul.
**Tidak termasuk:** pencahayaan darurat fisik (Fase 4).

## Aturan
1. Rute dihitung dari **ruangan yang ditempati** (dari F041 gerak) atau dari semua kamar bila
   tidak diketahui.
2. Ruangan dengan status `bahaya` atau `kritis` diberi bobot tak terhingga — rute tidak
   melewatinya kecuali tidak ada pilihan lain.
3. Instruksi harus **sangat pendek**: *keluar lewat pintu depan, jangan lewat dapur*. Orang
   panik tidak membaca paragraf.
4. Untuk kebocoran gas, instruksinya berbeda dari kebakaran: **jangan nyalakan sakelar apa pun**,
   buka pintu dan jendela. Perbedaan ini harus eksplisit.
5. Rute ditampilkan sebagai panah di lantai pada mode first-person, bukan sebagai peta terpisah.

## Kriteria Penerimaan
- [x] Rute menghindari ruangan berstatus bahaya (diuji otomatis)
- [x] Instruksi gas berbeda dari instruksi kebakaran (larangan sakelar, diuji)
- [x] Panah terlihat di lantai saat first-person (waypoint 3D z=0.15m)
- [x] Teks instruksi maksimal 12 kata (diuji otomatis)
