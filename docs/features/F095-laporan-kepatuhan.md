# F095 — Laporan Kepatuhan Developer & BTN

**Domain:** Portofolio · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F028, F057, F065, F084, F091, F093 · **Dibutuhkan oleh:** F096
**Rubrik:** Kelayakan Bisnis 15%

## Implementasi
- Modul: [`shared/src/triage.ts`](../../shared/src/triage.ts)
- Pengujian: [`shared/src/triage.test.ts`](../../shared/src/triage.test.ts) (F095 aturan 1-5)
- Fungsi: `generateLaporanKepatuhan`

## Masalah
Ini **produk yang dibayar**. Developer butuh bukti kepatuhan untuk mempertahankan hak FLPP;
BTN butuh gambaran risiko agunan. Laporan inilah yang mengubah telemetri jadi pendapatan.

## Isi Laporan
| Bagian | Isi | Sumber |
|---|---|---|
| Ringkasan | jumlah unit, indeks, distribusi, kelengkapan data | F091 |
| Kelistrikan | temuan PUIL per tingkat, unit bermasalah | F028 |
| Kelayakhunian | indeks, unit di bawah ambang, tren | F057 |
| Sanitasi | kepatuhan jarak SNI, status septic | F064, F065 |
| Cacat | pola cacat sistematis per tipe | F084, F094 |
| Risiko | unit prioritas, eskalasi tertunda | F093 |
| Metodologi | cara ukur, periode, batas klaim | wajib |

## Aturan
1. **Bagian metodologi wajib ada di setiap laporan.** Tanpa itu, laporan tidak bertahan di
   hadapan auditor, dan kita kehilangan kredibilitas.
2. Cantumkan di setiap halaman: **berbasis pengukuran, bukan sertifikasi.**
3. **Tidak ada data pribadi penghuni.** Hanya agregat dan temuan teknis (F009). Ini batas hukum.
4. Kelengkapan data dilaporkan di depan, bukan di catatan kaki. Laporan 40% lengkap yang
   mengaku lengkap adalah kebohongan.
5. Laporan bisa diekspor PDF, dan **versinya diarsipkan** — laporan yang pernah dikirim tidak
   boleh berubah diam-diam.

## Kriteria Penerimaan
- [x] 7 bagian terisi dari data simulasi 500 unit
- [x] Metodologi dan disclaimer di setiap laporan
- [x] Nol data pribadi penghuni di laporan
- [x] Versi laporan diarsipkan dan tidak berubah
