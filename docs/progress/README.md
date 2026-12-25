# Progress — Catatan Kerja

| Dokumen | Isi |
|---|---|
| [status.md](status.md) | status 88 fitur, diperbarui tiap selesai sesi kerja |
| [log.md](log.md) | catatan harian: apa dikerjakan, apa macet |
| [keputusan.md](keputusan.md) | keputusan arsitektur dan alasannya (ADR ringkas) |
| [risiko.md](risiko.md) | daftar risiko aktif + mitigasi |
| [metrik.md](metrik.md) | metrik kemajuan dan kesiapan demo |

## Cara Pakai
1. Setiap selesai sesi kerja, perbarui `status.md` dan tambah satu baris di `log.md`.
2. Setiap keputusan teknis yang tidak jelas benar, catat di `keputusan.md` beserta alasannya.
   Tiga minggu lagi kamu tidak akan ingat kenapa memilih itu.
3. Tinjau `risiko.md` setiap hari Senin dan setiap kali ada yang berubah.
4. `metrik.md` diperbarui setiap kali latihan demo.

## Konvensi Status
| Simbol | Arti |
|---|---|
| ⬜ | belum dimulai |
| 🟨 | sedang dikerjakan |
| ✅ | selesai, kriteria penerimaan terpenuhi |
| ⛔ | diblokir, ada alasan di log |
| ✂️ | dipotong dari fase ini (lihat scope-cut.md) |

⚠️ **Maksimal 3 fitur dalam status 🟨 sekaligus.** Lebih dari itu artinya tidak ada yang selesai.
