# F086 — Perencanaan Renovasi

**Domain:** Perawatan · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F022, F063, F081, F085 · **Rubrik:** Dampak 25%, Kelayakan Bisnis 15%

## Masalah
Rumah subsidi hampir selalu direnovasi: tambah kamar, tutup teras, naikkan dapur. Renovasi
dilakukan tanpa rencana, memotong sirkuit, menutup ventilasi, dan sering menurunkan
kelayakhunian rumah itu sendiri. Dan **26,9 juta rumah tidak layak huni** menunggu renovasi
dengan plafon KUR Perumahan Rp100 juta pada bunga 6%.

## Lingkup
**Termasuk:** simulasi perubahan di twin sebelum dikerjakan, dampak ke sirkuit dan pipa, dampak
ke termal dan ventilasi, estimasi RAB kasar, daftar risiko (`shared/src/renovasi.ts`).
**Tidak termasuk:** izin bangunan.

## Aturan
1. Setiap rencana renovasi dijalankan sebagai **override percobaan** (F003) di twin, lalu
   sistem melaporkan dampaknya sebelum satu batu pun dipindahkan.
2. **Dampak wajib dihitung lintas layer:** tambah kamar tanpa sirkuit baru = kelebihan beban
   (F025); tutup ventilasi = naik suhu (F051) + naik risiko gas (F031) + risiko jamur (F053).
   Ini kekuatan twin yang tidak dimiliki gambar arsitek.
3. RAB kasar dari katalog harga yang bisa diperbarui. Tandai sebagai estimasi.
4. Renovasi yang menurunkan indeks kelayakhunian (F052) diberi peringatan eksplisit dengan
   angka, bukan sekadar nasihat.
5. Rencana yang disetujui jadi pekerjaan di F085 dan masuk arsip (F081) setelah selesai.

## Kriteria Penerimaan
- [x] Rencana dijalankan sebagai override percobaan tanpa mengubah data nyata (`simulasiRencanaRenovasi`)
- [x] Dampak lintas layer terhitung dan ditampilkan (`dampakLintasLayer`)
- [x] Penurunan indeks kelayakhunian diperingatkan dengan angka delta (`deltaIndeksKelayakhunian`)
- [x] Rencana disetujui jadi pekerjaan tukang (`konversiKePekerjaanTukang`)
