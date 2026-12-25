# F073 — Proyeksi Tagihan & Anggaran

**Domain:** Energi · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F061, F071, F072 · **Dibutuhkan oleh:** F074, F106
**Rubrik:** Dampak 25%, Keberlanjutan

## Implementasi
- Modul: [`shared/src/energi.ts`](../../shared/src/energi.ts)
- Pengujian: [`shared/src/energi.test.ts`](../../shared/src/energi.test.ts) (F073 aturan 1-5)
- Fungsi: `hitungProyeksiTagihan`

## Masalah
Tagihan yang datang di akhir bulan sudah tidak bisa diubah. Penghuni MBR butuh tahu **di tengah
bulan** bahwa dia sedang menuju tagihan yang tidak terjangkau, saat masih ada waktu menahan.

## Lingkup
**Termasuk:** proyeksi akhir bulan, penetapan anggaran oleh penghuni, peringatan ambang,
saran penghematan terurut, proyeksi air bila ada meter.
**Tidak termasuk:** pembayaran.

## Aturan
1. Proyeksi memakai **pola hari dalam seminggu**, bukan rata-rata datar. Akhir pekan berbeda
   dari hari kerja di rumah MBR.
2. Peringatan pada 50%, 75%, dan 90% anggaran — bukan hanya saat terlampaui. Peringatan setelah
   terlampaui tidak berguna.
3. Saran penghematan diurutkan berdasarkan **rupiah yang bisa dihemat**, dan hanya saran yang
   realistis untuk MBR. Jangan menyarankan mengganti kulkas.
4. Proyeksi disertai rentang, bukan satu angka.
5. Untuk rumah prabayar (F074), proyeksi dinyatakan sebagai **hari tersisa**, bukan rupiah.
   Itu satuan yang dipakai penghuni prabayar.

## Kriteria Penerimaan
- [x] Proyeksi memakai pola hari dalam seminggu
- [x] Peringatan di 50/75/90% anggaran
- [x] Saran terurut berdasarkan rupiah
- [x] Mode prabayar menampilkan hari tersisa
