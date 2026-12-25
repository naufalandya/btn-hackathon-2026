# F125 — Kamera Keamanan Privat

**Domain:** Keamanan · **Prioritas:** P0 · **Fase:** 2 · **Status:** 🟨
**Depends:** F041, F044, F009, F107, F002/F003 · **Dibutuhkan oleh:** F127
**Rubrik:** Orisinalitas 25%, Dampak 25%

## Masalah
F041 awalnya menolak kamera sama sekali demi privasi dan biaya. Tapi itu meninggalkan
celah: BTN ingin bisa menjual "klaster aman" sebagai diferensiasi untuk varian non-subsidi,
dan beberapa penghuni subsidi sendiri tetap mau kamera. Yang tidak boleh terjadi adalah
kamera itu mengorbankan privasi (kamar/kamar mandi) atau membiarkan pengelola mengintip
penghuni.

## Lingkup
**Termasuk:** kamera luar (perimeter) dan kamera dalam (lobi/ruang tamu saja), feed berupa
render 3D dari posisi kamera (bukan video asli — tidak ada ESP32-CAM yang dibeli), gerbang
akses berbasis peran, provisioning otomatis per varian kepemilikan, tambah/hapus manual.
**Tidak termasuk:** pengenalan wajah, penyimpanan rekaman, streaming video asli (menunggu
hardware — lihat F123 R01).

## Aturan
1. **Lokasi kamera dalam dikunci di kode**, bukan konvensi: hanya ruangan berfungsi `living`.
   Kamar dan kamar mandi tidak bisa dipasangi kamera dalam, termasuk bila penghuni sendiri
   yang minta (`validasiPenempatanKamera`, `shared/src/kamera.ts`).
2. **Akses feed hanya peran `penghuni`.** Admin, pengelola, developer, bank ditolak dengan
   alasan privasi eksplisit — bukan "tidak berhak" generik (`pagar.ts` `lihat_feed_kamera`).
   Mengganti peran yang "melihat" twin juga mengganti peran asisten chat (satu pagar, dua
   pintu, F104 aturan 5).
3. **Varian menentukan default, bukan batas mutlak.** FLPP default tanpa kamera (privasi +
   biaya tetap jadi cerita F041). KPP memasang dudukan kamera dalam tapi belum
   mengaktifkannya (`terhubungSistem: false`). Komersial mengaktifkan penuh. Penghuni tetap
   bisa menambah/menghapus manual di atas default variannya.
4. **Feed jujur soal sumbernya**: dilabeli "render 3D, sumber: simulasi", bukan video asli,
   karena kamera fisik belum dibeli. Arsitektur siap menukar sumber ke `fisik` tanpa
   mengubah kontrak UI (pola F007/F114 yang sama).
5. Kamera yang `terhubungSistem: false` ("dudukan belum aktif") tidak punya kerucut FOV dan
   tidak bisa dibuka feednya — digambar pudar, kosakata visual yang sama dengan data
   "estimasi" di layer termal.

## Kriteria Penerimaan
- [x] Kamera dalam ditolak di luar ruang tamu/lobi, diuji otomatis
- [x] Admin/pengelola/developer/bank ditolak lihat feed, dengan alasan privasi
- [x] FLPP default kosong, KPP sebagian terhubung, komersial penuh terhubung
- [x] Feed melabeli dirinya sebagai render simulasi, bukan video asli
- [ ] Kamera fisik (ESP32-CAM) tersambung lewat jalur protokol yang sama — menunggu barang (R01)
