# F052 — Indeks Kelayakhunian Unit

**Domain:** Kelayakhunian · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F051, F053, F065 · **Dibutuhkan oleh:** F057, F091, F092, F093
**Rubrik:** Dampak 25%, Skalabilitas 25%

## Masalah
BTN dan developer butuh **satu angka per unit** yang bisa dibandingkan, diurutkan, dan
dilaporkan. Tanpa itu, data 500 unit hanya jadi lautan grafik yang tidak memicu tindakan.

## Komposisi Indeks (0–100)
| Komponen | Bobot | Sumber |
|---|---|---|
| Termal (`jam_di_atas_30`) | 30% | F051 |
| Keselamatan listrik (temuan as-built + anomali) | 25% | F024, F028 |
| Kualitas udara | 15% | F053 |
| Sanitasi (kepatuhan jarak SNI, kondisi septic) | 15% | F064, F065 |
| Kesehatan sistem (sensor sehat, perangkat daring) | 10% | F037 |
| Pencahayaan dan ventilasi alami | 5% | F056 |

## Aturan
1. Indeks **tidak boleh** menyembunyikan temuan kritis. Satu temuan `E01` (MCB tidak sesuai
   kabel) membatasi indeks maksimum ke 60, berapa pun komponen lainnya.
2. Komponen yang tidak terukur **tidak diasumsikan baik**. Indeks dilaporkan dengan
   `kelengkapan: 70%` agar tidak menyesatkan.
3. Indeks selalu disertai **3 penyebab utama** penurunannya. Angka tanpa sebab tidak memicu tindakan.
4. Perubahan indeks dilacak bulanan. Tren lebih berguna dari nilai absolut.
5. Indeks adalah metrik agregat yang boleh dilihat developer dan bank (F009). Komponen
   mentahnya tidak boleh.

## Kriteria Penerimaan
- [x] Indeks terhitung untuk 500 unit simulasi (50 ms)
- [x] Temuan kritis membatasi indeks maksimum
- [x] Kelengkapan data dilaporkan bersama indeks
- [x] 3 penyebab utama muncul otomatis

## Catatan Implementasi (sesi 8)

**Aturan 2 ditegakkan lewat normalisasi, bukan nilai bawaan.** Komponen yang
tidak terukur bernilai `null`, dan indeks dihitung dari bobot yang terukur
saja lalu dinormalkan. Mengisi komponen kosong dengan 50 akan membuat rumah
tanpa sensor terlihat sedang-sedang saja, padahal yang benar adalah *kami
belum tahu*.

**Konsekuensinya disengaja dan justru jadi cerita bisnis:** pada hari pertama,
sebelum satu sensor pun dipasang, 500 unit sudah punya indeks dari lapisan
as-built — dengan kelengkapan 25–40% yang **diakui**. Sensor menaikkan
kelengkapan, bukan memunculkan angka dari nol.

Karena itu ada `MIN_KELENGKAPAN_BANDING = 50` dan tanda `layakDibandingkan`.
Indeks 100 dari kelengkapan 25% dan indeks 70 dari kelengkapan 40% bukan angka
yang sebanding, dan mengurutkan keduanya dalam satu daftar akan menaruh rumah
yang paling tidak kita ketahui di posisi teraman.

**F053 (udara) dan F056 (pencahayaan) belum ada**, jadi keduanya selalu `null`
dan kelengkapan 100% tidak akan pernah muncul selama itu masih benar. Ada test
yang menjaganya.

**Bug yang ketangkap:** `tingkatTerburuk` awalnya hanya diambil dari
`validasiUnit`, yang memeriksa kesahihan **skema** — dan unit dengan septic
3,4 m dari sumur lolos validasi skema dengan sempurna. Hasilnya 491 dari 500
unit tampil berstatus "aman". Kepatuhan SNI sekarang ikut menentukan tingkat
terburuk, dan ada test yang menolak bila ada satu pun unit berstatus aman.
