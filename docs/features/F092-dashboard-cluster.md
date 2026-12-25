# F092 — Dashboard Kesehatan Cluster

**Domain:** Portofolio · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F013, F014, F052, F091 · **Dibutuhkan oleh:** F093, F122
**Rubrik:** Skalabilitas 25%, Dampak 25%

## Masalah
Juri harus melihat dengan satu tatapan bahwa ini bukan mainan satu rumah. Dan BTN harus melihat
**rumah mana dari 500 yang perlu ditangani minggu ini.**

## Lingkup
**Termasuk:** peta cluster dengan unit berwarna, filter, daftar unit prioritas, metrik ringkas,
penelusuran ke twin unit, tren.
**Tidak termasuk:** laporan formal (F095).

## Tata Letak
```
+--------------------------------------------------+
| Griya Harapan - 500 unit | Indeks rata 72 | 23 berisiko |
+------------------------+-------------------------+
| PETA CLUSTER           | 12 UNIT PRIORITAS       |
| (grid unit berwarna    | A014  38  MCB tdk sesuai|
|  oleh indeks /         | B102  41  gas sensor mati|
|  status terburuk)      | C007  44  septic <7m    |
|                        | ...                     |
+------------------------+-------------------------+
| Tren indeks 6 bulan    | Sebaran temuan per jenis|
+--------------------------------------------------+
```

## Aturan
1. Unit diwarnai oleh **temuan terburuknya**, bukan rata-ratanya. Satu temuan kritis membuat
   unit merah walau 9 metrik lain bagus.
2. Klik unit = masuk ke twin unit itu (F012/F013). Perpindahan skala harus satu klik.
3. Daftar prioritas maksimal 12 baris. Daftar yang tidak bisa dikerjakan minggu ini bukan
   daftar prioritas, itu laporan.
4. Setiap baris prioritas menyebut **penyebab utamanya**, bukan hanya skor.
5. Filter yang wajib ada: jenis temuan, tipe rumah, blok, rentang indeks, status perangkat.

## Kriteria Penerimaan
- [x] 500 unit tampil tanpa lag (hitung < 1 s, lalu dimemoizasi)
- [x] Warna unit mengikuti temuan terburuk
- [x] Klik unit masuk ke twin dalam 1 klik
- [x] Daftar prioritas maksimal 12 baris dengan penyebab yang MEMBEDAKAN

## Catatan Demo
Ini **slide penutup demo**: zoom out dari satu dapur ke 500 unit. Kalimatnya:
*ini yang dibeli BTN. Bukan satu rumah, tapi kesehatan seluruh agunan.*

## Catatan Implementasi (sesi 8)

**Temuan yang mengubah bentuk halaman ini.** Begitu 500 unit dihitung, daftar
prioritas berisi 12 baris yang semuanya berbunyi *"septic 3,4 m dari sumber
air"* — karena pada kavling 72 m2 kepatuhan SNI 10 m secara geometris tidak
mungkin, jadi temuan itu ada di **98% unit**. Daftar seperti itu melanggar
aturan 3 bukan karena panjangnya, tapi karena tidak bisa dikerjakan: tidak ada
rumah tertentu yang perlu dikunjungi.

Jadi dashboard **memisahkan dua hal yang sebelumnya tercampur**:

| | Alamatnya | Isinya |
|---|---|---|
| **Temuan sistemik** | pengembang | 98% unit, septic terlalu dekat → cacat standar tata letak, satu keputusan desain untuk cluster berikutnya |
| **Daftar prioritas** | tukang | 9 unit: 5 dengan MCB di atas batas kabel, 4 dengan septic 1,1 m (jauh lebih buruk dari yang sistemik) |

Daftar prioritas hanya memuat sebab yang **membedakan** unit itu dari cluster.
Ada test yang menjaganya: tidak satu pun baris prioritas boleh memakai sebab
yang sudah ditandai sistemik.

**Kelengkapan ditulis dengan warna peringatan di header**, bukan sebagai
catatan kaki — 500 dari 500 unit indeksnya masih *sementara* karena belum ada
sensor terpasang, dan menyembunyikan itu akan membuat seluruh angka tidak bisa
dipertanggungjawabkan.

**Unit sementara digambar pudar dan bergaris**, kosakata visual yang sama
dengan ruangan estimasi di heatmap termal (F051). Satu bahasa untuk satu
makna: *ini belum terukur.*
