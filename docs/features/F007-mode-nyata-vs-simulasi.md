# F007 — Mode Nyata vs Tersimulasi

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F004, F006 · **Dibutuhkan oleh:** F122, F114
**Rubrik:** Orisinalitas & Kesiapan Wujud 25% — **fitur penyelamat kejujuran**

## Masalah
Di pameran kita bawa **satu** node fisik, sisanya tersimulasi. Kalau juri menemukan sendiri
perangkat yang tidak tersambung sementara UI diam saja, kita terbaca menutupi. Kalau kita
menandainya sendiri, kita terbaca rigorous.

> Menandai sendiri **menaikkan** nilai, bukan menurunkan. Ini keputusan strategis, bukan
> sekadar keputusan UI.

## Lingkup
**Termasuk:** badge visual per perangkat, panel ringkasan, mode presentasi yang menonjolkan
pembedaan, label pada setiap data yang berasal dari simulasi.
**Tidak termasuk:** mesin simulasi itu sendiri (F111).

## Aturan Visual
| Status | Warna | Ikon | Teks |
|---|---|---|---|
| Fisik, daring | hijau | ● | Perangkat nyata, live |
| Fisik, mati | merah | ○ | Perangkat nyata, tidak terhubung |
| Fisik, drift | kuning | ◐ | Menunggu konfirmasi |
| Simulasi | biru | ◆ | Tersimulasi |
| Slot kosong | abu | ◌ | Belum terpasang |

## Aturan
1. Badge tampil di **tiga tempat**: titik perangkat di 3D, daftar perangkat, dan grafik.
2. Grafik yang mencampur data fisik dan simulasi harus memberi pola berbeda pada garisnya
   (misalnya garis putus-putus untuk simulasi). Tidak boleh ambigu.
3. Panel ringkasan selalu terlihat: `1 fisik · 9 simulasi` — tanpa perlu dicari.
4. Chatbot wajib menyebut sumber data saat menjawab: *suhu dapur 31 derajat, dari sensor nyata*
   vs *suhu kamar 30 derajat, tersimulasi*.
5. Tidak ada mode yang menyembunyikan badge. Tidak ada pengecualian untuk demo.

## Kriteria Penerimaan
- [ ] Badge terlihat tanpa hover di ketiga tempat
- [ ] Grafik campuran punya pembeda visual yang jelas
- [ ] Chatbot menyebut sumber data di setiap jawaban numerik
- [ ] Tidak ada flag untuk menyembunyikan penandaan

## Catatan Demo
Kalimat pembuka demo: *yang hijau nyata di meja ini, yang biru tersimulasi, dan protokolnya
identik.* Ucapkan ini **sebelum** juri bertanya.
