# Aturan Pemotongan Ruang Lingkup

> Baca dokumen ini **sebelum** menambah fitur ke fase yang sedang berjalan.

## Lima Pertanyaan Penjaga
Sebelum menambah fitur apa pun ke fase aktif, jawab semuanya. Satu **tidak** = jangan tambahkan.

1. Apakah fitur ini muncul di **skrip demo 90 detik** (F122)?
2. Apakah ada **kriteria penerimaan** yang bisa diuji sebelum tenggat?
3. Apakah fitur ini menambah **nilai rubrik** yang belum tercakup fitur lain?
4. Apakah ini bisa selesai **tanpa mengorbankan** fitur yang sudah dijanjikan?
5. Kalau fitur ini gagal di depan juri, apakah demo masih bisa lanjut?

## Yang TIDAK Bisa Dipotong
| Hal | Alasan |
|---|---|
| **F121 kotak node fisik** | tanpa ini seluruh proyek turun kelas jadi mockup |
| **F007 badge nyata vs simulasi** | kejujuran; kalau juri menemukan sendiri, kredibilitas habis |
| **F114 paritas simulasi-nyata** | klaim teknis utama kita; kalau bohong, mudah dibongkar |
| **F102 intent lokal** | internet venue akan mengecewakan |
| **F123 fallback demo** | pameran 3 hari, sesuatu akan gagal |
| **Pakta integritas bermaterai** | syarat administratif, proses offline, tidak bisa dikebut |

## Yang Boleh Dipotong Tanpa Penyesalan
- Fotorealisme 3D. Low-poly yang jelas mengalahkan realistis yang lambat.
- Perabot dan dekorasi. Juri menilai sistem, bukan interior.
- Animasi transisi yang tidak menjelaskan apa pun.
- NILM penuh (F071). Disagregasi per sirkuit sudah 70% nilai.
- Simulasi CFD aliran udara. Rasio bukaan dari denah sudah cukup (F056).
- Mobile app. Web responsif cukup untuk Fase 1–3.
- Autentikasi produksi. Peran berfungsi cukup untuk demo.

## Tanda Bahaya
Hentikan dan potong ruang lingkup kalau salah satu terjadi:
- Skrip demo belum bisa jalan utuh padahal tenggat kurang 3 hari
- Kotak fisik belum dirakit padahal sudah 1 Desember
- Lebih dari 3 fitur dalam status 🟨 jalan sekaligus
- Ada fitur di fase aktif tanpa kriteria penerimaan
- Frame rate di laptop pameran di bawah 30 fps

## Prinsip Terakhir
> Rubrik menilai **Kesiapan Wujud 25%**, bukan jumlah fitur. Satu fitur yang bekerja mulus di
> depan juri bernilai lebih dari lima fitur yang ditunjukkan lewat tangkapan layar.
