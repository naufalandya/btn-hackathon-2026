# F128 — Mode Jalur Instalasi (Tembus Pandang)

**Domain:** Twin Dasar · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F011, F022, F063 · **Dibutuhkan oleh:** -

## Masalah
F022 (kabel) dan F063 (pipa) sudah menggambar jalur as-built tembus dinding di koordinat 3D
yang benar sejak lama — tapi dinding, lantai, dan plafon digambar SOLID, sehingga jalur itu
terkubur di dalam mesh dan hanya kelihatan di titik beban/keluaran yang menonjol ke ruangan.
Nilai jual "rontgen instalasi tanpa bongkar tembok" tidak kelihatan kalau dindingnya sendiri
menutupi buktinya.

## Lingkup
**Termasuk:** toggle tampilan dua arah (rumah vs jalur instalasi), dinding/lantai/plafon jadi
transparan + garis tepi saat mode jalur, otomatis menyalakan layer kelistrikan+air.
**Tidak termasuk:** monitoring per titik (tetap sejujur F023/F024/F063 — ini jalur as-built,
bukan sensor baru).

## Aturan
1. Dua mode terpisah dan berbeda SECARA VISUAL: **rumah** (dinding solid, tampilan ramah
   untuk jalan-jalan/demo) dan **jalur instalasi** (dinding/lantai/plafon opasitas ~0,14 +
   garis tepi, supaya kabel dan pipa yang sudah ada datanya benar-benar terlihat).
2. Masuk ke mode jalur otomatis MENGGANTI (bukan menambah) layer aktif ke
   `{kelistrikan, air, perangkat}` — dinding tembus pandang tanpa overlay tidak menunjukkan
   apa-apa, dan menambah di atas layer lain bisa diam-diam melanggar batas 3 layer (F014).
3. Tidak ada klaim baru soal data terukur. Mode ini murni mengubah RENDER, tidak menyentuh
   `shared/src/kabel.ts`/`pipa.ts` atau menambah metrik apa pun.
4. Hotkey `J`, terdaftar di tabel pusat `shared/src/hotkey.ts` supaya diuji otomatis tidak
   bentrok dengan hotkey skenario lain (F122 aturan 1).

## Kriteria Penerimaan
- [x] Toggle dua arah lewat tombol UI dan hotkey `J`
- [x] Dinding/lantai/plafon transparan + garis tepi saat mode jalur aktif
- [x] Masuk mode jalur menyalakan layer kelistrikan+air tanpa melanggar batas 3 layer
- [x] Hotkey tidak bentrok dengan tabel skenario (diuji otomatis)
