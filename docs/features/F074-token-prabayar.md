# F074 — Token Prabayar & Peringatan Habis

**Domain:** Energi · **Prioritas:** P2 · **Fase:** 3 · **Status:** ✅
**Depends:** F071, F073 · **Rubrik:** Dampak 25%

## Implementasi
- Modul: [`shared/src/energi.ts`](../../shared/src/energi.ts)
- Pengujian: [`shared/src/energi.test.ts`](../../shared/src/energi.test.ts) (F074 aturan 1-5)
- Fungsi: `evaluasiTokenPrabayar`

## Masalah
Banyak rumah subsidi memakai listrik prabayar. Token habis tengah malam berarti rumah gelap,
kulkas mati, dan **sistem keselamatan ikut mati** bila tidak ada baterai cadangan (F010).
Jadi ini bukan fitur kenyamanan — ini syarat agar lapisan keselamatan tetap hidup.

## Lingkup
**Termasuk:** estimasi sisa kWh, proyeksi hari tersisa, peringatan berjenjang, pencatatan
pengisian, koordinasi dengan baterai cadangan.
**Tidak termasuk:** pembelian token.

## Aturan
1. Peringatan pada **3 hari, 1 hari, dan 6 jam** tersisa. Prabayar butuh peringatan lebih awal
   dari pascabayar karena pemutusan terjadi langsung.
2. Saat sisa < 1 hari, sistem keselamatan **memindahkan diri ke mode hemat baterai** (F010 L3)
   secara proaktif, bukan reaktif.
3. Estimasi hari tersisa memakai konsumsi 7 hari terakhir, dengan rentang.
4. Riwayat pengisian membantu penghuni melihat pola pengeluaran bulanan.
5. Jangan pernah mengklaim membaca meter PLN langsung. Estimasi dari pengukuran sendiri +
   input pengisian manual oleh penghuni.

## Kriteria Penerimaan
- [x] Peringatan di 3 hari, 1 hari, 6 jam
- [x] Mode hemat baterai aktif proaktif saat sisa < 1 hari
- [x] Estimasi disertai rentang
- [x] Tidak ada klaim membaca meter PLN
