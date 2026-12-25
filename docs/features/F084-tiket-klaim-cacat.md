# F084 — Tiket Kerusakan & Klaim Cacat

**Domain:** Perawatan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F062, F082 · **Dibutuhkan oleh:** F085, F095
**Rubrik:** Dampak 25%, Kelayakan Bisnis 15%

## Implementasi
- Modul: [`shared/src/perawatan.ts`](../../shared/src/perawatan.ts)
- Pengujian: [`shared/src/perawatan.test.ts`](../../shared/src/perawatan.test.ts) (F084 aturan 1-4)
- Fungsi: `buatTiketKerusakan`, `agregasiPolaCacatKlaster`

## Masalah
**58,33% responden menilai material rumah subsidi perlu diperbaiki.** Keluhan konkretnya:
tembok retak dan mengelupas, pipa mudah pecah, septic terlalu kecil. SiPetruk memantau
konstruksi **sampai serah terima** — setelah kunci diserahkan, tidak ada sistem klaim cacat
yang terstruktur.

Sementara itu Kementerian PKP sudah meminta **BPK mengaudit pengembang nakal**, dan pengembang
yang membangun rumah tidak layak huni bisa kehilangan hak FLPP. Jadi ada daya paksa.

## Lingkup
**Termasuk:** pembuatan tiket oleh penghuni dengan foto dan lokasi di twin, klasifikasi cacat
konstruksi vs keausan normal, masa garansi, eskalasi ke developer, agregasi pola cacat per tipe rumah.
**Tidak termasuk:** proses hukum.

## Aturan
1. **Pembedaan cacat konstruksi vs keausan normal adalah inti fiturnya.** Retak dinding pada
   bulan ke-3 adalah cacat; pada tahun ke-10 adalah keausan. Gunakan usia unit dan pola.
2. Tiket ditempelkan ke **titik di twin**, bukan hanya deskripsi teks. Tukang perlu tahu di mana.
3. **Agregasi lintas unit adalah temuan paling kuat:** kalau 40 dari 100 unit tipe 36 di cluster
   yang sama melaporkan retak di dinding yang sama, itu bukan 40 keluhan — itu **satu cacat
   konstruksi sistematis**. Ini yang bisa dibawa ke developer dan ke BPK.
4. Masa garansi dilacak per unit, dan tiket dalam masa garansi diberi tanda prioritas.
5. Agregat pola cacat boleh dilihat developer; isi tiket individual tidak.

## Kriteria Penerimaan
- [x] Tiket bisa dibuat dengan foto dan titik di twin
- [x] Klasifikasi cacat vs keausan berbasis usia dan pola
- [x] Agregasi lintas unit menemukan pola sistematis
- [x] Tiket dalam masa garansi ditandai prioritas

## Catatan Deck
Kalimat untuk slide 4: *40 keluhan retak di dinding yang sama bukan 40 masalah. Itu satu cacat
konstruksi — dan hari ini tidak ada yang bisa melihatnya karena keluhannya tidak pernah
terkumpul di satu tempat.*
