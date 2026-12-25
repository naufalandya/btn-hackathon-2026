# F071 — Konsumsi & Disagregasi Beban

**Domain:** Energi · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F008, F023 · **Dibutuhkan oleh:** F072, F073
**Rubrik:** Keberlanjutan, Dampak 25%

## Implementasi
- Modul: [`shared/src/energi.ts`](../../shared/src/energi.ts)
- Pengujian: [`shared/src/energi.test.ts`](../../shared/src/energi.test.ts) (F071 aturan 1-5)
- Fungsi: `disagregasiBebanListrik`, `analisisTandaTanganBeban`, `getTarifPerKwh`

## Masalah
Penghuni MBR sangat sensitif terhadap tagihan listrik, tapi tidak tahu alat mana yang memakannya.
"Hemat listrik" tanpa data adalah nasihat kosong.

⚠️ **Catatan strategi:** IoT untuk energi adalah **contoh karya resmi BTN**. Akan ramai.
Posisi kita: ini **layer**, dan nilai tambahnya ada di disagregasi per sirkuit berbasis as-built
(F021) — bukan sekadar menampilkan angka watt.

## Lingkup
**Termasuk:** konsumsi per sirkuit, pembagian ke kategori alat berdasarkan tanda tangan beban,
konsumsi per ruangan, perbandingan antar periode.
**Tidak termasuk:** NILM penuh dengan machine learning berat (tidak realistis di Fase 3).

## Pendekatan Disagregasi
1. **Per sirkuit** (mudah, akurat): as-built (F021) sudah tahu sirkuit dapur vs penerangan.
   Ini sudah memberi 70% nilai tanpa algoritma rumit.
2. **Tanda tangan beban sederhana** (sedang): pola nyala-mati dan besaran watt mengenali
   kulkas (siklus teratur), setrika (puncak tinggi pendek), pompa air (puncak sangat pendek).
3. **NILM penuh:** jangan. Tidak sepadan dengan waktu yang ada.

## Aturan
1. Disagregasi berbasis sirkuit **selalu** lebih dipercaya daripada berbasis tanda tangan.
   Tampilkan sumber penentuannya.
2. Alat yang tidak teridentifikasi masuk kategori `lain-lain`, bukan dipaksa ke kategori terdekat.
3. Tampilkan dalam **rupiah**, bukan hanya kWh. Penghuni berpikir dalam rupiah.
4. Kulkas yang siklusnya memanjang menandakan kulkas bermasalah — temuan sampingan yang berguna.
5. Konsumsi per ruangan diturunkan dari sirkuit per ruangan, dan ditandai estimasi bila sirkuit
   melayani lebih dari satu ruangan.

## Kriteria Penerimaan
- [x] Konsumsi per sirkuit akurat terhadap pembacaan meter
- [x] Minimal 3 jenis alat dikenali dari tanda tangan beban
- [x] Tampilan dalam rupiah
- [x] Kategori `lain-lain` ada dan tidak dipaksakan
