# F043 — Kontrol Garasi & Aktuator

**Domain:** Keamanan · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F005, F006, F015, F107 · **Dibutuhkan oleh:** F104, F121, F122
**Rubrik:** Orisinalitas & Kesiapan Wujud 25% — **inti pembuktian dua arah**

## Masalah
Ini fitur yang **membuktikan twin bukan animasi**. Juri mengetik atau mengklik di twin, dan
benda fisik di meja bergerak. Sepuluh detik itu mengubah seluruh persepsi proyek.

## Lingkup
**Termasuk:** perintah buka dan tutup, status posisi, deteksi macet, batas waktu, konfirmasi.
**Tidak termasuk:** motor garasi sungguhan (di kotak demo diwakili servo kecil).

## Aturan
1. Perintah melewati F107 (pagar keamanan) lalu F006 (shadow). UI menampilkan `reported`.
2. **Deteksi macet:** servo diperintah ke 0 derajat, tapi posisi terlapor tetap 90 setelah
   batas waktu = status `drift`, UI kuning, pesan *perintah dikirim, belum terkonfirmasi*.
3. Perintah tutup garasi saat ada gerak terdeteksi di area garasi harus **meminta konfirmasi
   kedua**. Jangan menutup pintu ke arah orang.
4. Posisi menengah (setengah terbuka) harus bisa ditampilkan, bukan hanya biner.
5. Aksi ini tersedia dari tiga jalur: hotspot (F015), chatbot (F104), dan panel perangkat.
   Ketiganya harus menghasilkan perilaku identik.

## Kriteria Penerimaan
- [ ] Klik di twin menggerakkan servo fisik dalam < 500 ms
- [ ] Perintah via chatbot menghasilkan perilaku identik
- [ ] Servo ditahan dengan tangan, UI menampilkan drift kuning
- [ ] Posisi menengah tampil benar di twin

## Catatan Demo
**Latih gerakan menahan servo dengan tangan.** Itu demo kejujuran sistem, dan hampir tidak ada
peserta yang akan menunjukkan bahwa sistemnya tahu kalau dirinya gagal.
