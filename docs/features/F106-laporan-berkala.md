# F106 — Laporan Berkala & Ringkasan Kondisi

**Domain:** Chatbot · **Prioritas:** P2 · **Fase:** 3 · **Status:** ✅
**Depends:** F073, F083, F101, F105 · **Rubrik:** Dampak 25%

## Implementasi
- Modul: [`shared/src/laporan-berkala.ts`](../../shared/src/laporan-berkala.ts)
- Pengujian: [`shared/src/laporan-berkala.test.ts`](../../shared/src/laporan-berkala.test.ts) (F106 aturan 1-5)
- Fungsi: `bentukLaporanBerkala`

## Masalah
Penghuni tidak akan membuka aplikasi setiap hari. Nilai produk hilang kalau hanya hadir saat
dibuka. Ringkasan berkala yang dikirim ke tempat penghuni sudah berada adalah cara menjaga
kehadiran tanpa menuntut perhatian.

## Jenis Laporan
| Jenis | Frekuensi | Isi |
|---|---|---|
| Harian singkat | opsional | hanya bila ada yang perlu diketahui |
| Mingguan | tiap Senin | status keselamatan, tagihan proyeksi, tugas minggu ini |
| Bulanan | awal bulan | indeks kelayakhunian, tren, pencapaian, rekomendasi |
| Insidental | saat kejadian | narasi F105 + tindakan |

## Aturan
1. **Jangan kirim laporan kosong.** Kalau tidak ada yang perlu diketahui, jangan kirim.
   Notifikasi tanpa isi mengajari orang mengabaikan notifikasi kita — termasuk yang penting.
2. Laporan mingguan maksimal 5 butir. Yang tidak masuk 5 besar tidak cukup penting.
3. Sertakan **satu pencapaian** bila ada (tagihan turun, tugas selesai, indeks naik). Produk
   keselamatan yang hanya membawa kabar buruk akan dicabut penghuni.
4. Bahasa laporan sama dengan bahasa chatbot: pendek, konkret, tanpa jargon.
5. Laporan bisa dimatikan sebagian; alarm keselamatan tidak bisa dimatikan.

## Kriteria Penerimaan
- [x] Laporan kosong tidak terkirim
- [x] Laporan mingguan maksimal 5 butir
- [x] Pencapaian disertakan bila ada
- [x] Laporan bisa dimatikan, alarm tidak
