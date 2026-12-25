# F101 — Antarmuka Chat & Konteks Twin

**Domain:** Chatbot · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F006, F015, F103 · **Dibutuhkan oleh:** F104, F105, F106
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Penghuni MBR tidak akan belajar dashboard berisi 10 layer. Tapi semua orang bisa mengetik
*rumah aman nggak?* Bahasa alami adalah antarmuka yang paling masuk akal untuk pengguna ini —
dan itu bukan gimmick, itu aksesibilitas.

## Lingkup
**Termasuk:** panel chat, penyuntikan konteks twin, riwayat percakapan, saran pertanyaan,
tampilan sumber data, kaitan ke objek di 3D.
**Tidak termasuk:** kamus intent (F102), tool-calling (F103), pagar keamanan (F107).

## Aturan
1. Chat **menyatu dengan twin**, bukan jendela terpisah. Jawaban yang menyebut dapur harus
   bisa diklik untuk membawa kamera ke dapur.
2. Konteks yang disuntikkan: unit aktif, ruangan yang sedang dilihat, status terkini semua
   layer, temuan aktif, mode rumah. **Bukan** seluruh riwayat telemetri.
3. **Setiap jawaban numerik wajib menyebut sumber data** (nyata/simulasi) sesuai F007.
   Ini aturan yang tidak boleh dilanggar demi kelancaran bahasa.
4. Saran pertanyaan harus selalu ada untuk pengguna baru: *apakah rumah aman sekarang*,
   *tutup garasi*, *kenapa tagihan naik*, *ada kebocoran tidak*.
5. Jawaban maksimal 3 kalimat kecuali diminta rinci. Penghuni tidak membaca paragraf.

## Kriteria Penerimaan
- [x] Jawaban menyebut sumber data di setiap angka
- [x] Menyebut ruangan menghasilkan tautan yang membawa kamera
- [x] Saran pertanyaan tampil untuk pengguna baru
- [x] Jawaban default maksimal 3 kalimat
