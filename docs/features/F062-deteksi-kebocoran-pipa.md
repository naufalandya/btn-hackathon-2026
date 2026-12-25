# F062 — Deteksi Kebocoran Pipa

**Domain:** Air & Sanitasi · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F061, F063 · **Dibutuhkan oleh:** F084, F093
**Rubrik:** Dampak 25%

## Masalah
Pipa yang mudah pecah adalah keluhan terdokumentasi pada rumah subsidi. Kebocoran dalam dinding
merusak struktur, menaikkan kelembapan (jamur, lihat F053), dan baru terlihat saat dindingnya
sudah rusak.

## Lingkup
**Termasuk:** klasifikasi pola aliran, deteksi kebocoran kecil berkelanjutan, lokalisasi kasar
berbasis jalur pipa, korelasi dengan kelembapan dinding.
**Tidak termasuk:** sensor kelembapan dinding khusus (Fase 4).

## Pola
| Pola | Ciri | Dugaan |
|---|---|---|
| `aliran_tetap_kecil` | 0,2–1 lpm berkelanjutan > 1 jam | kebocoran kecil atau keran menetes |
| `aliran_besar_tiba` | lonjakan tanpa pola penggunaan | pipa pecah |
| `aliran_saat_kosong` | ada aliran saat mode pergi | kebocoran pasti |
| `kelembapan_naik_lokal` | RH satu ruangan naik tanpa sebab lain | kebocoran dalam dinding |

## Aturan
1. **Korelasi dengan kelembapan adalah kuncinya.** Aliran kecil + RH naik di satu ruangan
   mengarah ke kebocoran dalam dinding di ruangan itu — dan jalur pipa (F063) menunjuk segmennya.
2. Lokalisasi dinyatakan sebagai **rentang segmen pipa**, sama seperti pendekatan korsleting
   (F026). Jangan klaim titik presisi.
3. Keran menetes dan pipa pecah butuh penanganan berbeda; narasi harus membedakannya.
4. Kebocoran bukan keadaan darurat keselamatan — eskalasinya lebih lambat dari gas, jangan
   pakai buzzer yang sama.
5. Temuan kebocoran otomatis membuka tiket perawatan (F084).

## Kriteria Penerimaan
- [x] 4 pola bisa dipicu lewat skenario (diuji otomatis)
- [x] Korelasi aliran + kelembapan menghasilkan lokalisasi segmen (diuji otomatis)
- [x] Narasi membedakan keran menetes dan pipa pecah (diuji otomatis)
- [x] Tiket perawatan terbuka otomatis (diuji otomatis)
