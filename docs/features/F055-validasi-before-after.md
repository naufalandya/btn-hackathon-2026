# F055 — Validasi Before/After Retrofit

**Domain:** Kelayakhunian · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F051, F054 · **Dibutuhkan oleh:** F095, F096
**Rubrik:** Dampak 25%, Kelayakan Bisnis 15%

## Implementasi
- Modul: [`shared/src/retrofit.ts`](../../shared/src/retrofit.ts)
- Pengujian: [`shared/src/retrofit.test.ts`](../../shared/src/retrofit.test.ts) (F055 aturan 1-5)
- Fungsi: `validasiBeforeAfterRetrofit`

## Masalah
Developer tidak akan membeli paket retrofit berdasarkan janji. Mereka akan membeli berdasarkan
**bukti terukur**. Inilah yang mengubah produk dari pemantauan jadi alat penjualan.

## Lingkup
**Termasuk:** penandaan periode sebelum dan sesudah, normalisasi terhadap cuaca luar,
perhitungan selisih, laporan bukti, interval keyakinan.
**Tidak termasuk:** pengadaan material.

## Aturan
1. **Normalisasi wajib.** Membandingkan minggu panas sebelum retrofit dengan minggu hujan
   sesudahnya menghasilkan angka bohong. Normalisasi terhadap suhu luar dan radiasi.
2. Butuh minimal **14 hari** di tiap periode. Kurang dari itu, laporan ditandai tidak memadai.
3. Metrik pembanding utama: **`jam_di_atas_30` per hari**, bukan suhu puncak. Lebih stabil
   dan lebih relevan bagi penghuni.
4. Laporan menyertakan **rentang keyakinan**, bukan satu angka. Tanpa itu, laporan tidak
   akan bertahan di hadapan auditor.
5. Unit kontrol (tetangga tanpa retrofit) sangat meningkatkan kredibilitas. Kalau tersedia,
   gunakan dan sebutkan.

## Kriteria Penerimaan
- [x] Normalisasi cuaca luar diterapkan
- [x] Periode < 14 hari ditandai tidak memadai
- [x] Laporan memuat rentang keyakinan
- [x] Perbandingan dengan unit kontrol didukung

## Catatan Deck
Ini slide 6 yang bagus: grafik `jam_di_atas_30` turun dari 9 jam ke 4 jam setelah paket
retrofit seharga X. Itu angka yang bisa dibawa developer ke rapat internalnya.
