# Model Bisnis & Arsitektur Informasi

> Dokumen ini menjelaskan **kenapa aplikasi dipecah jadi tujuh halaman**, bukan
> cara memakainya. Fitur terkait: F009 (peran), F091/F092 (portofolio),
> F122 (demo), F125 (varian hunian), F132 (studio).

## 1. Masalah yang diperbaiki

Versi sebelumnya memuat seluruh produk di **satu layar**: 28 blok panel dalam
satu kolom gulir, ditambah empat kartu melayang di atas kanvas 3D yang saling
menimpa (legenda MEP, tooltip inspeksi, kapasitas PUIL, simulasi KPR), ditambah
overlay Mode Bangun yang menutupi semuanya.

Tiga akibatnya:

| Akibat | Buktinya di layar lama |
|---|---|
| **Tidak ada titik masuk** | Penghuni dan juri non-teknis melihat konsol teknisi sejak detik pertama |
| **Hierarki runtuh** | "Simulasi KPR" dan "rasio MCB" punya ukuran, warna, dan bobot yang sama |
| **Kode internal bocor ke pengguna** | Label berbunyi "Kamera Keamanan Privat (F125)" — F125 tidak berarti apa pun bagi penghuni |

## 2. Prinsip baru

1. **Satu halaman = satu tahap siklus hidup rumah.** Tidak ada halaman serbaguna.
2. **Peran menentukan halaman beranda seseorang**, bukan menentukan tombol mana
   yang disembunyikan di halaman yang sama.
3. **Kode fitur (F0xx) bukan label pengguna.** Ia hanya muncul saat *Mode Teknis*
   menyala — sakelar di bar atas, untuk juri dan pengembang.
4. **Tidak ada kartu melayang yang menimpa kartu lain.** Yang boleh berada di
   atas kanvas hanya: pil lokasi, pemilih sudut pandang, hint kontrol, dan
   tooltip hover. Apa pun yang perlu dibaca lama tinggal di panel samping.
5. **Satu lapis modal** untuk seluruh aplikasi, selalu di tengah, Esc menutup.

## 3. Siklus hidup → halaman

| # | Tahap | Halaman | Pemilik pekerjaan | Yang dihasilkan |
|---|---|---|---|---|
| 1 | Rancang | **Studio** | Pengembang | Denah, RAB, beban PUIL, ekspor as-built |
| 2 | Serah terima | *(hasil tahap 1)* | Pengembang → Bank | Paspor rumah as-built |
| 3 | Huni | **Rumah Saya** | Penghuni | Peringatan dini, tagihan jelas, kontrol harian |
| 4 | Rawat | **Twin** | Teknisi, admin | Jalur MEP, temuan PUIL/SNI, lembar kerja cetak |
| 5 | Kelola | **Kompleks** | Pengelola kawasan | Peta kluster, prioritas kunjungan, temuan berulang |
| 6 | Biayai | **Agunan** | Bank (BTN) | Indeks kondisi agunan, pembiayaan retrofit |
| — | Demo | **Panggung** | Admin | Skenario, percepatan waktu, mode pameran |

Pemetaan peran → halaman beranda ada di `app/src/rute.ts` (`RUTE_PERAN`),
satu tabel, bukan `if` yang tersebar.

## 4. Model bisnis: empat pembayar, satu basis data

Nilai produk ini bukan "rumah pintar". Nilainya adalah **satu rekam as-built
yang hidup selama tenor KPR**, dan rekam yang sama dijual berbeda nilainya ke
empat pihak.

| Pembayar | Yang dibeli | Model harga | Dipicu oleh |
|---|---|---|---|
| **Pengembang** | Digitalisasi as-built + bukti kepatuhan FLPP saat serah terima | Sekali bayar per unit | Kewajiban serah terima |
| **Bank (BTN)** | Paspor rumah, indeks kondisi agunan, audit FLPP portofolio | Langganan per unit per tahun | Risiko agunan 15–20 tahun |
| **Pengelola kawasan** | Konsol operasi, insiden, perawatan preventif | SaaS per unit per bulan | Biaya kunjungan lapangan |
| **Penghuni** | Aplikasi dasar gratis; retrofit dan KPR mikro renovasi berbayar | Bagi hasil rujukan | Rumah panas, tagihan naik |

### Kenapa bank adalah pembeli utama

KPR subsidi berjalan 15–20 tahun. Setelah akad, bank praktis tidak pernah
melihat agunannya lagi — penilaian ulang mahal dan jarang dilakukan. TAPAK
mengubah agunan dari **foto saat akad** menjadi **rekam kondisi yang hidup**:
MCB yang tidak sesuai kabel (PUIL 2011), jarak septic tank yang melanggar
SNI 2398:2017, dan jam di atas 30 °C semuanya terbaca sebagai angka yang bisa
diagregasi ke tingkat portofolio.

### Batas yang tidak dilanggar

Model bisnis ini **tidak** menjual skor atas orang. Yang diskor adalah
bangunan. Rincian posisi hukumnya ada di [`keamanan-data.md`](keamanan-data.md).
Konsekuensinya di UI: halaman Agunan hanya menampilkan kondisi fisik dan
insiden keselamatan, tidak pernah pola aktivitas harian penghuni — pagar yang
sama (`periksaPagar`, `filterLinimasaPeran`) menegakkannya di kode.

## 5. Bahasa antarmuka

Satu istilah teknis diterjemahkan sekali, lalu dipakai konsisten:

| Di Twin (teknis) | Di Rumah Saya (penghuni) |
|---|---|
| Sirkuit cabang kamar, MCB 10 A | Colokan kamar |
| Rasio MCB 92% | Hampir penuh |
| Jam di atas ambang 30 °C | Jam rumah terasa panas |
| Node simulasi | Sensor belum terpasang fisik |
| Bukaan non-applicable | Pintu tanpa motor — tampilan saja |

Angka teknisnya tidak dihapus; ia pindah ke halaman yang memang dibaca orang
teknis. Mode Teknis mengembalikan kode fitur dan istilah standar ke seluruh
aplikasi dalam satu klik.

## 6. Sistem visual

Dasar visualnya kertas, bukan terminal — lima dari enam peran bukan orang
teknis, dan dokumen as-built memang hidup di dunia cetak.

| Aspek | Keputusan | Alasan |
|---|---|---|
| Mode | Terang (light) | Dibaca di lapangan, dicetak, dan diproyeksikan di booth |
| Warna merek | Navy `#0B2C5C` + emas `#E8A317` | Selaras BTN, cukup kontras di atas kertas |
| Status | aman/waspada/bahaya selalu + ikon atau teks | Tidak boleh bergantung warna saja |
| Huruf | Plus Jakarta Sans + IBM Plex Mono | Angka selalu `tabular-nums` agar kolom rata |
| Ikon | SVG garis 24×24, bukan emoji | Emoji dirender berbeda per OS dan tidak bisa diwarnai status |

Token ada di `app/src/ui/tema.css`; tata letak kerangka di
`app/src/ui/kerangka.css`; gaya per-fitur di `app/src/ui/komponen.css`.
Tidak ada hex mentah di komponen.

## 7. Peta berkas

```
app/src/
  Kerangka.tsx        rel navigasi, bar konteks, pemilih halaman, lapis modal
  rute.ts             definisi 7 rute + peta peran → halaman (hash routing)
  KonteksUi.tsx       state tampilan lintas halaman (sorotan, inspeksi, latihan)
  Kanvas3D.tsx        satu kanvas 3D dipakai tiga halaman, HUD tiga zona
  halaman/            Beranda, RumahSaya, Studio, Twin, Kompleks, Bank, Panggung
  panel/              PanelHuni (bahasa awam) · PanelTeknis (istilah penuh)
  ui/                 tema.css, kerangka.css, komponen.css, Ikon.tsx, Primitif.tsx
```

Rute memakai hash (`#/twin?unit=BTN-CLS01-A001`) tanpa dependensi router baru —
prinsip yang sama dengan F010/F101: demo tidak boleh bergantung pada apa pun
yang bisa gagal di booth, termasuk paket tambahan dan server statis.
