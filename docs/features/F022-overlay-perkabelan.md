# F022 — Overlay Perkabelan di Dinding

**Domain:** Kelistrikan · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F014, F021 · **Dibutuhkan oleh:** F026, F085, F086
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Data as-built yang tidak bisa dilihat tidak mengubah apa pun. Tukang dan penghuni butuh melihat
kabel **menembus dinding secara visual**, di tempat yang benar, dengan skala yang benar.

## Lingkup
**Termasuk:** render segmen kabel sebagai garis tebal di permukaan atau dalam dinding, pewarnaan
per sirkuit, label, mode x-ray, sorot satu sirkuit.
**Tidak termasuk:** heatmap beban (F025).

## Aturan
1. Kabel digambar sesuai `jalur`: di dalam dinding tampil **semi-transparan menembus dinding**
   (x-ray), di plafon tampil di atas, di lantai tampil di bawah.
2. Warna per sirkuit, konsisten di seluruh aplikasi dan di legenda. Sirkuit dapur selalu warna
   yang sama di semua unit.
3. Klik satu sirkuit = sirkuit lain meredup, yang dipilih menyala. Tanpa ini, 5 sirkuit jadi
   sarang benang.
4. Ketebalan garis mencerminkan luas kabel (mm2), bukan dekoratif.
5. Sirkuit dengan pelanggaran MCB-vs-kabel (F021 aturan 4) berkedip merah pelan.

## Kriteria Penerimaan
- [ ] Kabel tampil di posisi dinding yang benar, bukan melayang
- [ ] Mode x-ray bisa dinyalakan dan dimatikan
- [ ] Sorot satu sirkuit meredupkan yang lain
- [ ] Sirkuit pelanggaran berkedip merah
- [ ] Terbaca jelas di mode dollhouse (F013) untuk seluruh rumah sekaligus

## Catatan Demo
Ini momen **wow** nomor dua setelah servo. Urutannya: berdiri di dapur first-person, tekan
hotkey overlay kabel, dinding jadi transparan dan jalur kabel menyala. Lalu bilang:
*hari ini tukang yang mau pasang AC di rumah ini akan membobok sambil menebak.*
