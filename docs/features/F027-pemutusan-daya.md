# F027 — Pemutusan Daya Terkendali

**Domain:** Kelistrikan · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F006, F021, F107 · **Dibutuhkan oleh:** F036
**Rubrik:** Dampak 25%

## Masalah
Mendeteksi bahaya tanpa bisa bertindak hanya menghasilkan kepanikan. Tapi memutus daya rumah
orang adalah tindakan serius yang butuh pagar pengaman yang ketat.

## Lingkup
**Termasuk:** pemutusan per sirkuit via relay, konfirmasi, mode darurat otomatis, pemulihan
manual, log tindakan.
**Tidak termasuk:** pemutusan seluruh rumah di meter PLN (di luar lingkup, berbahaya dan ilegal).

## Aturan
1. **Hanya per sirkuit, tidak pernah seluruh rumah.** Memutus semua daya di rumah yang gelap
   dan panik adalah bahaya baru.
2. Sirkuit **penerangan tidak boleh diputus otomatis** dalam keadaan apa pun. Orang butuh
   melihat untuk bisa keluar.
3. Pemutusan otomatis hanya untuk kombinasi: `gas terdeteksi` + `sirkuit di ruangan yang sama`.
   Alasan: percikan listrik adalah sumber api pada akumulasi gas.
4. Pemutusan manual oleh penghuni selalu butuh konfirmasi eksplisit (F107).
5. **Pemulihan selalu manual.** Sistem tidak pernah menyalakan ulang sendiri, karena kondisi
   penyebabnya mungkin masih ada.
6. Setiap pemutusan tercatat lengkap: pemicu, waktu, sirkuit, siapa atau apa yang memerintah.

## Kriteria Penerimaan
- [ ] Relay di kotak fisik benar-benar memutus beban uji (menunggu barang fisik R01)
- [x] Sirkuit penerangan menolak perintah putus otomatis (diuji otomatis di `shared/src/pemutusan.test.ts`)
- [x] Skenario gas memicu pemutusan sirkuit dapur, bukan penerangan (diuji otomatis)
- [x] Pemulihan butuh tindakan manual (sistem dilarang auto-restore, diuji)
- [x] Log memuat pemicu dan aktor (diuji)

## Catatan Teknis
Di kotak demo, pakai **relay + LED atau lampu kecil**, bukan beban 220 V yang serius.
Keselamatan di booth pameran lebih penting daripada realisme.
