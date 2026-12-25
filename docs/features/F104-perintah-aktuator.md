# F104 — Perintah Aktuator & Konfirmasi

**Domain:** Chatbot · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F043, F103, F107 · **Dibutuhkan oleh:** F122
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Ini **momen demo inti**: juri mengetik `tutup garasi` dalam bahasa Indonesia, dan servo di kotak
di meja bergerak. Sepuluh detik itu membuktikan seluruh klaim dua arah.

## Alur
```
1. Ucapan pengguna -> intent lokal (F102) atau LLM
2. Ekstraksi: aksi, target perangkat, nilai
3. Pagar keamanan (F107): berbahaya? butuh konfirmasi?
4. Bila perlu: minta konfirmasi eksplisit dalam chat
5. kirim_perintah -> F006 shadow -> F005 protokol -> perangkat
6. Tunggu ack (batas waktu)
7. Laporkan hasil NYATA: terkonfirmasi / belum terkonfirmasi / gagal
```

## Aturan
1. **Chatbot melaporkan `reported`, bukan `desired`.** Jangan pernah bilang *garasi sudah
   tertutup* sebelum ack masuk. Katakan *perintah dikirim, menunggu konfirmasi*.
2. Aksi yang memutus daya atau menutup pintu selalu butuh **konfirmasi eksplisit**, kecuali
   dipicu otomasi keselamatan (F036).
3. Perintah ambigu (*matikan listrik*) harus bertanya balik: sirkuit mana. Jangan menebak pada
   aksi yang berdampak fisik.
4. Kalau ack tidak masuk, chatbot menyatakan **gagal atau belum terkonfirmasi** — tidak pernah
   diam dan tidak pernah berasumsi berhasil.
5. Jalur ini harus menghasilkan perilaku identik dengan hotspot (F015). Satu implementasi, tiga pintu.

## Kriteria Penerimaan
- [ ] `tutup garasi` menggerakkan servo **fisik** — menunggu ESP32; jalur dan ack sudah jalan di simulator
- [x] Servo ditahan tangan, chatbot bilang belum terkonfirmasi (mode `servoMacetDi` di node simulasi)
- [x] Perintah ambigu memicu pertanyaan balik
- [x] Pemutusan daya butuh konfirmasi eksplisit

## Catatan Demo
Latih dua kalimat ini sampai hafal: `tutup garasi` lalu tahan servo dengan tangan, dan chatbot
mengakui kegagalannya. **Sistem yang mengakui kegagalannya sendiri lebih meyakinkan daripada
sistem yang selalu bilang berhasil.**

## Catatan Implementasi (sesi 7)

**Dikerjakan tanpa hardware, dan sengaja begitu.** Seluruh jalur perintah —
pagar F107, alat F103, shadow F006, protokol F005, ack — sudah hidup di atas
node simulasi. Node simulasi adalah **klien protokol penuh** (F114), jadi ESP32
nanti masuk lewat metode yang sama tanpa ada kode baru di jalur ini.

Kriteria "servo ditahan tangan" bahkan bisa diperagakan **sekarang**: node
simulasi punya mode gagal `servoMacetDi`, yang berperilaku persis seperti servo
fisik yang ditahan — menerima perintah, membalas ack, tapi posisi yang
dilaporkan tidak berubah. Twin di browser memakai mode itu secara bawaan, jadi
`buka garasi` berhasil dan `tutup garasi` **mengaku belum terkonfirmasi**.

Yang masih benar-benar menunggu barang hanya satu baris: servo yang bergerak di
meja. Kalau mode bawaan itu ingin dimatikan, ubah `servoMacetDi` di
`app/src/store.ts`.
