# F025 — Heatmap Beban & Sirkuit Berisiko

**Domain:** Kelistrikan · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F014, F022, F023, F024 · **Dibutuhkan oleh:** F092, F093
**Rubrik:** Dampak 25%

## Masalah
Angka 87% MCB di tabel tidak menakutkan siapa pun. Kabel yang **menyala merah menembus dinding
dapur** menakutkan semua orang. Terjemahan dari data ke rasa itu yang membuat orang bertindak.

## Lingkup
**Termasuk:** pewarnaan segmen kabel berdasarkan beban relatif, penandaan sirkuit berisiko,
riwayat titik panas, daftar peringkat sirkuit.
**Tidak termasuk:** simulasi kejadian korsleting (F026).

## Skala Warna
| Beban terhadap MCB | Warna | Arti |
|---|---|---|
| < 50% | biru | lapang |
| 50–79% | hijau | normal |
| 80–94% | kuning | mendekati batas |
| >= 95% | merah | berisiko |
| pelanggaran as-built | merah berkedip | instalasi tidak sesuai, apa pun bebannya |

## Aturan
1. Warna berdasarkan **beban relatif terhadap MCB**, bukan watt absolut. Sirkuit penerangan 6A
   pada 5A lebih berbahaya daripada sirkuit dapur 10A pada 6A.
2. Pelanggaran as-built selalu merah berkedip, **bahkan saat beban nol**. Bahayanya struktural,
   bukan situasional.
3. Riwayat titik panas: ruangan yang sering kuning atau merah dalam 30 hari diberi penanda tetap.
4. Daftar peringkat: 5 sirkuit paling berisiko di unit ini, bisa diklik untuk sorot (F022).
5. Di dashboard cluster (F092), unit diwarnai oleh sirkuit terburuknya, bukan rata-ratanya.

## Kriteria Penerimaan
- [ ] Warna berubah live saat beban uji dinaikkan di kotak fisik
- [ ] Pelanggaran as-built merah berkedip walau beban nol
- [ ] Daftar 5 sirkuit berisiko akurat dan bisa diklik
- [ ] Riwayat titik panas 30 hari muncul dari data simulasi

## Catatan Demo
Nyalakan hair dryer di kotak fisik, dan kabel dapur di twin berubah hijau ke kuning ke merah
di depan mata juri. Itu menutup lingkaran: sensor nyata, data nyata, visual yang bicara.
