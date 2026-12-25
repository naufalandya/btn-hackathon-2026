# TEMUAN — Kepatuhan SNI Sanitasi Tidak Mungkin pada Kavling 72 m2

**Ditemukan:** 17 Nov 2026, saat membangun fixture `tipe36-v1` dan validator F065.
**Status:** terverifikasi secara aritmatika, bukan opini. Ada di test `sni.test.ts`.

---

## Klaim

> Pada kavling standar rumah subsidi 72 m2 dengan bangunan 36 m2, kepatuhan
> **SNI 2398:2017** (jarak minimal 10 m antara septic tank dan sumber air bersih)
> **secara geometris tidak mungkin dicapai** — berapa pun penempatannya.

## Perhitungan

| Besaran | Nilai |
|---|---|
| Luas tanah | 72 m2 (lebar 6 m, panjang 12 m) |
| Luas bangunan | 36 m2 (6 m x 6 m, di depan, y 0..6) |
| Halaman tersisa | 36 m2 (6 m x 6 m, y 6..12) |
| Jarak maksimum yang mungkin di halaman | diagonal 6x6 = **8,49 m** |
| Syarat SNI 2398:2017 | **10 m** |
| **Selisih** | **kurang 1,51 m** |

Septic tank dan sumur dua-duanya harus berada di halaman — tidak bisa di bawah
bangunan. Bahkan bila keduanya ditempatkan di dua ujung diagonal halaman yang
berseberangan, jaraknya hanya 8,49 m.

## Luas Tanah Minimum agar Kepatuhan Mungkin

Dihitung pada lebar kavling 6 m (lihat `scripts/cluster-report.ts`):

| Luas tanah | Jarak maksimum | Kepatuhan |
|---|---|---|
| **72 m2** (standar subsidi) | 8,49 m | ❌ tidak mungkin |
| **90 m2** | 10,82 m | ✅ mungkin |
| 100 m2 | 12,24 m | ✅ mungkin |
| 120 m2 | 15,23 m | ✅ mungkin |

**Ambang kritisnya sekitar 90 m2.** Di bawah itu, kepatuhan bukan soal pelaksanaan
yang buruk — kepatuhan tidak tersedia sebagai pilihan.

## Mengapa Ini Penting

Riset lapangan mencatat hanya **5% rumah tangga** di Surakarta yang punya sumur
lebih dari 10 m dari septic, dan **78,8% sampel air sumur tercemar E. coli**
(lihat `angka-validasi.md` bagian 4).

Angka itu biasanya dibaca sebagai **kelalaian pelaksana**. Perhitungan di atas
menunjukkan sebagian besarnya adalah **konsekuensi standar luas kavling**.

Itu memindahkan percakapan:

| Dari | Ke |
|---|---|
| Developer nakal menempatkan septic sembarangan | Standar kavling 72 m2 membuat kepatuhan tidak mungkin |
| Masalah pengawasan lapangan | Masalah standar perencanaan |
| Perbaikan per rumah | Perubahan kebijakan atau solusi teknis pengganti |

## Konsekuensi untuk Produk

1. **F065 tidak boleh berhenti di status tidak_patuh.** Kalau 99% unit tidak patuh,
   status itu tidak memicu tindakan apa pun. F065 harus juga melaporkan
   `kepatuhanMungkin` dari `batasGeometrisKavling()` — membedakan
   *tidak patuh padahal bisa* dari *tidak patuh karena tidak mungkin*.
2. **Rekomendasi harus berubah** untuk kavling di bawah 90 m2. Menyarankan
   "pindahkan sumur" pada kavling 72 m2 adalah saran yang tidak bisa dijalankan.
   Yang relevan: septic biofilter kedap, IPAL komunal, atau sambungan PDAM.
3. **Ini argumen kuat untuk septic biofilter**, yang tidak mengandalkan jarak
   sebagai mekanisme perlindungan. Masuk ke F064 dan F066.

## Cara Memakai di Deck

Slide 2, setelah angka sanitasi:

> Hanya 5% rumah memenuhi jarak SNI 10 m. Kami hitung ulang: pada kavling
> standar 72 m2, jarak maksimum yang mungkin dicapai adalah **8,49 m**.
> Kepatuhan bukan dilalaikan — kepatuhan tidak tersedia. Butuh kavling
> **90 m2** sebelum aturan itu bisa dipenuhi sama sekali.

⚠️ **Sebelum dipakai di deck, verifikasi dua hal:**
- [ ] Dimensi kavling 72 m2 yang lazim: benarkah 6 x 12 m? Bisa juga 7,2 x 10 m
      (jarak maks halaman 7,2 x 5 -> 8,74 m, kesimpulan tidak berubah) atau
      5 x 14,4 m (halaman 5 x 7,2 -> 8,77 m, juga tidak berubah).
      **Kesimpulan tahan terhadap variasi rasio**, tapi sebutkan asumsinya.
- [ ] Apakah SNI 2398:2017 mengizinkan jarak lebih pendek dengan konstruksi
      septic kedap air tertentu? Kalau ya, sebutkan — itu justru memperkuat
      rekomendasi biofilter.
