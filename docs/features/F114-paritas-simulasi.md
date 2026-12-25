# F114 — Paritas Simulasi-Nyata

**Domain:** Simulasi · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F004, F005 · **Dibutuhkan oleh:** F007, F111
**Rubrik:** Orisinalitas & Kesiapan Wujud 25% — **klaim teknis utama**

## Masalah
Klaim yang akan kamu ucapkan ke juri: *satu node ini fisik, sembilan tersimulasi, dan backend
tidak bisa membedakannya.* Fitur ini yang **membuat klaim itu benar** — dan kalau tidak
diterapkan dengan disiplin, klaim itu jadi bohong yang mudah dibongkar.

## Lingkup
**Termasuk:** pemastian jalur kode identik, uji paritas otomatis, larangan cabang kondisional
berdasarkan sumber, node simulasi sebagai klien protokol penuh.
**Tidak termasuk:** mesin skenario (F111).

## Aturan Keras
1. **Tidak ada cabang `if (sumber == simulasi)` di jalur pemrosesan data.** Satu-satunya tempat
   `sumber` dipakai adalah penandaan UI (F007) dan pemisahan agregat. Tegakkan ini dengan
   pemeriksaan kode, bukan niat baik.
2. Node simulasi adalah **klien protokol penuh**: mendaftar (F004), mengirim telemetri (F005),
   menerima perintah, membalas ack, mengirim heartbeat. Bukan fungsi yang menyuntik data ke database.
3. Node simulasi juga **bisa gagal**: harus bisa mensimulasikan tidak merespons perintah,
   mengirim nilai mutu `curiga`, dan mati. Simulasi yang selalu sempurna tidak menguji apa pun.
4. **Uji paritas:** jalankan skenario identik lewat node fisik dan node simulasi; keluaran
   mesin deteksi harus identik. Ini test di CI, bukan pemeriksaan manual.
5. Bila suatu fitur hanya bisa jalan dengan simulasi, itu **cacat desain**, bukan keterbatasan
   yang bisa diterima.

## Kriteria Penerimaan
- [ ] Pemeriksaan kode otomatis menolak cabang berdasarkan `sumber` di jalur data
- [ ] Node simulasi mendaftar dan ber-ack seperti node fisik
- [ ] Node simulasi bisa mensimulasikan kegagalan
- [ ] Uji paritas berjalan di CI dan hijau

## Catatan Deck
Ini **kalimat teknis terbaik di seluruh pitch**: *protokolnya identik, jadi menambah perangkat
nyata adalah pengulangan, bukan penelitian.* Itu menjawab keberatan terbesar terhadap demo
berbasis simulasi — dan menjawabnya dengan arsitektur, bukan dengan janji.
