# SIGAP — Digital Twin Rumah Subsidi

> **SIGAP** = Sistem Informasi Griya Aman & Pantau
> *(nama kerja — bebas diganti, lihat `todo/kompetisi.md`)*

Digital twin **as-built** + konsol operasi untuk rumah subsidi: satu model hidup per unit
yang menyimpan denah, jalur kabel, jalur pipa, dan perangkat — dipakai untuk **memantau,
mengendalikan, mendiagnosis, dan merawat** rumah.

Mode simulasi adalah permukaan uji dan pelatihannya, **bukan produknya**.

---

## Posisi Produk (jangan sampai salah sebut)

| ❌ Jangan sebut | ✅ Sebut |
|---|---|
| "Simulator rumah" | "Digital twin as-built + konsol operasi" |
| "Smart home / Jarvis" | "Sistem keselamatan & kelayakhunian rumah subsidi" |
| "Mencegah korsleting" | "Peringatan dini anomali kelistrikan" |
| "Aplikasi IoT" | "Twin yang menjalankan dan mencatat rumah" |

**Tesis pemersatu:**
> Rumah subsidi dibangun dengan instalasi listrik spesifikasi minimum, memakai LPG 3 kg,
> beratap metal tanpa insulasi, di cluster padat tanpa pengelola. Risikonya **terkonsentrasi
> dan saling terkait** karena akarnya satu. Penghuninya adalah pihak yang paling tidak mampu
> menanggung konsekuensinya. Satu sistem, karena ancamannya satu paket.

**Pembeli institusional:** BTN memegang agunan KPR **Rp552 triliun**. Rumah yang terbakar
adalah agunan BTN yang terbakar.

---

## Struktur Dokumen

```
docs/
├── README.md                 ← kamu di sini
├── arsitektur/               keputusan teknis lintas fitur
│   ├── overview.md           peta sistem end-to-end
│   ├── stack.md              pilihan teknologi + alasan
│   ├── protokol.md           kontrak pesan twin ↔ perangkat
│   ├── template-sistem.md    1 denah → N unit (fondasi skalabilitas)
│   └── keamanan-data.md      PDP, consent, isolasi tenant
├── features/                 89 fitur, 1 file per fitur
│   └── README.md             indeks + matriks prioritas
├── mvp/                      batas ruang lingkup per fase
├── progress/                 catatan kerja, keputusan, risiko
├── todo/                     ceklis operasional (app, hardware, 3D, deck, lomba)
└── referensi/                angka tervalidasi + aturan lomba + regulasi
```

---

## Tiga Aturan yang Tidak Boleh Dilanggar

1. **Bawa kotak fisik.** Satu node ESP32 nyata (servo + sensor gas + DHT22) dalam kotak
   akrilik 15 cm. Tanpa itu, seluruh proyek turun kelas jadi mockup dan Kesiapan Wujud (25%)
   hilang. Lihat `features/F121-kit-node-fisik.md`.
2. **Tandai nyata vs tersimulasi di UI.** 🟢 live / 🔵 simulasi. Kalau juri menemukan sendiri
   perangkat tak tersambung yang kamu biarkan ambigu, kamu terbaca menutupi.
   Lihat `features/F007-mode-nyata-vs-simulasi.md`.
3. **Prosedural dari denah, bukan model manual.** 1 template tipe 36 → 500 unit otomatis.
   Ini jawaban Skalabilitas 25% yang muncul dari arsitektur, bukan dari klaim di slide.
   Lihat `arsitektur/template-sistem.md`.

---

## Tenggat Nyata

| Tanggal | Agenda | Yang harus siap |
|---|---|---|
| **30 Nov 2026** | Tutup pendaftaran | Deck 7 slide + pakta integritas bermaterai |
| 30 Nov – 4 Des | Initial screening | — |
| **7–11 Des 2026** | **Live Pitching** | Twin jalan + **kotak fisik** + skrip demo |
| 4–8 Jan 2027 | Capability development | — |
| **13–14 Jan 2027** | Grand Judging | Dashboard portofolio + skenario lengkap |
| **15–17 Jan 2027** | BTN Expo (3 hari) | Mode pameran + fallback + unit cadangan |
| 17 Jan 2027 | Awarding | — |

⚠️ **Kotak fisik targetnya 6 Desember, bukan Januari.** Live Pitching datang lebih cepat
dari yang terasa.

---

## Kategori Lomba

**BTN Housingpreneur Batch 3** → Business Ideation → **Umum (Non-Mahasiswa)** → **Housing Innovation**

Cakupan Housing Innovation yang kita penuhi (guidebook hal. 22):

- ✅ Orisinalitas ide dan kebaruan solusi
- ✅ Inovasi **proses, sistem, dan perangkat** perumahan
- ✅ **Digitalisasi ekosistem dan layanan hunian**
- ✅ **Teknologi untuk kesehatan, keamanan, dan kenyamanan penghuni**
- ✅ Inovasi transaksi dan kepemilikan properti *(via F087 Paspor Rumah)*

Detail aturan: `referensi/kompetisi-btn.md`
