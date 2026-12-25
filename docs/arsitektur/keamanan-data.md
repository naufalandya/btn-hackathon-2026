# Keamanan & Privasi Data

> Rujukan regulasi: `referensi/regulasi.md`. Fitur terkait: F009, F046, F096.

## Posisi Hukum Kita
| Pertanyaan | Jawaban |
|---|---|
| Apakah kita penyedia skor kredit (PKA/ACS)? | **Tidak.** POJK 29/2024 mengatur itu dan kita tidak menerbitkan skor atas orang |
| Apa yang kita skor? | **Risiko bangunan**, bukan risiko orang |
| Siapa pemilik data telemetri? | **Penghuni** |
| Apa dasar pemrosesan? | **Consent eksplisit** (UU PDP 27/2022) |
| Apa yang diterima bank dan developer? | **Agregat dan temuan teknis saja** |

## Klasifikasi Data
| Kelas | Contoh | Boleh keluar tenant penghuni? |
|---|---|---|
| **Teknis bangunan** | as-built kabel, pipa, denah, temuan PUIL | ✅ ke developer dan bank |
| **Kondisi fisik** | indeks kelayakhunian, suhu agregat, kepatuhan SNI | ✅ agregat saja |
| **Keselamatan** | insiden gas, kebakaran | ✅ insiden saja, bukan pola harian |
| **Perilaku** | jejak gerak, jam aktivitas, konsumsi harian | ❌ **tidak pernah** |
| **Identitas** | nama, NIK, kontak | ❌ **tidak pernah** keluar |

## Aturan Tidak Boleh Dilanggar
1. Developer dan bank **tidak pernah** melihat data mentah perilaku. Tegakkan di lapisan akses
   (F009), bukan di konvensi tim.
2. Setiap akses lintas peran **dicatat** dan **bisa dilihat penghuni**.
3. F046 verifikasi hunian: **opt-in, default mati, dua langkah untuk menyalakan.** Penghuni
   melihat laporan sebelum terkirim.
4. Akses tukang berupa **sesi berjangka waktu** dari penghuni, bukan akun permanen (F042).
5. Penarikan consent berlaku ke depan dan menghentikan pelaporan.
6. Uji isolasi tenant ada di CI. Kebocoran lintas cluster = **test gagal**, bukan bug kecil.

## Yang Sengaja TIDAK Kita Bangun
| Tidak dibangun | Alasan |
|---|---|
| Kamera / pengenalan wajah | privasi, biaya, bandwidth tidak realistis di rumah MBR (F041) |
| Pelacakan individu dalam rumah | tidak ada manfaat yang sepadan dengan biaya kepercayaan |
| Skor kredit penghuni | terlarang tanpa lisensi, dan merusak posisi produk |
| Pelaporan otomatis ke bank tanpa consent | melanggar UU PDP dan membunuh adopsi |

Daftar ini **masuk ke deck**. Menyebut apa yang sengaja tidak dibangun menunjukkan pertimbangan
matang, dan sangat sedikit peserta akan melakukannya.

## Catatan untuk Pitch
Juri bankir bekerja di lingkungan yang sangat diatur. Satu slide berisi matriks peran (F009)
dan daftar *yang sengaja tidak dibangun* akan membedakan kita dari tim yang hanya memikirkan
fitur.
