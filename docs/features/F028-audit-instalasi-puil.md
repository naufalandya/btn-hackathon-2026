# F028 — Audit Instalasi & Kepatuhan PUIL

**Domain:** Kelistrikan · **Prioritas:** P2 · **Fase:** 3 · **Status:** ✅
**Depends:** F021 · **Dibutuhkan oleh:** F095
**Rubrik:** Kelayakan Bisnis 15%, Dampak 25%

## Masalah
Developer yang membangun 500 unit tidak punya cara memverifikasi instalasi listrik 500 unit itu
sesuai PUIL. Pemeriksaan hari ini bersifat sampel dan manual. Padahal data as-built (F021)
sudah memungkinkan audit otomatis.

## Lingkup
**Termasuk:** aturan pemeriksaan berbasis data as-built, laporan temuan per unit dan per cluster,
riwayat perbaikan temuan.
**Tidak termasuk:** sertifikasi resmi SLO — kita **membantu persiapan**, tidak menggantikan.

## Aturan Pemeriksaan
| Kode | Pemeriksaan | Tingkat |
|---|---|---|
| `E01` | MCB tidak boleh melebihi kapasitas hantar kabel | kritis |
| `E02` | Sirkuit dapur dan kamar mandi wajib terpisah dari penerangan | kritis |
| `E03` | Jumlah titik beban per sirkuit tidak melebihi batas | mayor |
| `E04` | Total daya titik beban tidak melebihi MCB | mayor |
| `E05` | Panel harus terjangkau dan tidak di area basah | mayor |
| `E06` | Setiap sirkuit punya jalur dan luas kabel terdefinisi | minor (data) |
| `E07` | Ada pembumian terdefinisi | kritis |

## Aturan
1. Temuan **kritis** memblokir status *lulus audit*. Mayor dan minor hanya menurunkan skor.
2. Audit berjalan otomatis setiap kali data as-built berubah, bukan sesuai jadwal.
3. Laporan untuk developer berisi agregat dan daftar unit bermasalah, **bukan** data penghuni.
4. Temuan `E01` adalah yang paling sering muncul dan paling berbahaya. Prioritaskan di laporan.
5. Dokumen aturan ini harus menyebut bahwa kita **bukan lembaga sertifikasi**. Cantumkan di laporan.

## Kriteria Penerimaan
- [x] 7 aturan berjalan otomatis atas data as-built
- [x] Unit dengan MCB 25A pada kabel 1,5 mm2 gagal `E01` sebagai kritis
- [x] Unit dengan MCB 16A pada kabel 1,5 mm2 ditandai `E01` marginal
- [x] Unit dengan MCB 16A pada kabel 2,5 mm2 **lulus** (itu konfigurasi normal)
- [x] Laporan cluster menampilkan jumlah unit per tingkat temuan
- [x] Disclaimer bukan lembaga sertifikasi tercantum di setiap laporan

## Catatan Deck
Ini fitur yang paling mudah dijual ke developer: *audit 500 unit dalam 1 detik, bukan sampel
10 unit dalam 2 minggu.*
