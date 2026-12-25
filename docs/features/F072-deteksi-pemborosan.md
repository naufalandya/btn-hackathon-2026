# F072 — Baseline & Deteksi Pemborosan

**Domain:** Energi · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F044, F071 · **Dibutuhkan oleh:** F073
**Rubrik:** Keberlanjutan

## Implementasi
- Modul: [`shared/src/energi.ts`](../../shared/src/energi.ts)
- Pengujian: [`shared/src/energi.test.ts`](../../shared/src/energi.test.ts) (F072 pola 1-5)
- Fungsi: `deteksiPemborosanEnergi`

## Masalah
Konsumsi hantu (alat menyala di rumah kosong, charger menancap, pompa bocor yang terus hidup)
memakan tagihan tanpa ada yang menyadari. Twin tahu rumah sedang kosong (F044) — itu informasi
yang tidak dimiliki meteran biasa.

## Pola Pemborosan
| Pola | Ciri | Dugaan |
|---|---|---|
| `beban_saat_kosong` | > 50 W saat mode pergi | alat lupa dimatikan |
| `standby_tinggi` | beban dasar malam > ambang | banyak alat standby |
| `pompa_sering_nyala` | pompa air siklus naik tajam | kebocoran pipa (sambung F062) |
| `kulkas_boros` | siklus memanjang, konsumsi naik | karet pintu atau kompresor |
| `penerangan_siang` | penerangan nyala saat terang (F056) | ruangan tanpa cahaya alami |

## Aturan
1. **Pompa air yang makin sering menyala adalah indikator kebocoran**, bukan sekadar pemborosan.
   Kirim ke F062. Ini contoh bagus lintas-layer yang layak masuk deck.
2. Temuan disajikan dengan **estimasi rupiah per bulan**, bukan watt. Itu yang memicu tindakan.
3. `penerangan_siang` berulang menandakan masalah desain (F056), bukan kebiasaan penghuni.
   Jangan menyalahkan penghuni untuk cacat desain.
4. Baseline butuh 14 hari. Sebelum itu hanya ambang statis.
5. Temuan tidak pernah dikirim ke pengelola atau bank. Ini data pribadi penghuni (F009).

## Kriteria Penerimaan
- [x] 5 pola bisa dipicu lewat skenario
- [x] Temuan pompa diteruskan ke deteksi kebocoran
- [x] Estimasi rupiah per bulan ditampilkan
- [x] Temuan tidak keluar dari tenant penghuni
