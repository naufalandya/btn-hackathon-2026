# F126 — Objek Applicable vs Non-Applicable

**Domain:** Twin Dasar · **Prioritas:** P0 · **Fase:** 2 · **Status:** 🟨
**Depends:** F001, F005, F006, F011 · **Dibutuhkan oleh:** F125
**Rubrik:** Orisinalitas 25%, Kejujuran produk

## Masalah
Rumah tipe 36 punya banyak objek fisik (pintu, stop kontak, kamera) tapi hanya SEBAGIAN yang
realistis dipasangi aktuator/sensor — subsidi tidak akan memasang smart lock di setiap pintu
kamar atau smart plug di setiap stop kontak. Tanpa konsep ini, twin akan diam-diam
mengklaim kendali atas objek yang sebenarnya tidak terhubung ke sistem apa pun — atau
sebaliknya, developer terpaksa memodelkan rumah seolah semuanya dumb, menghilangkan nilai
jual "rumah pintar" yang memang bisa dijual sebagian.

## Lingkup
**Termasuk:** flag `kontrolSlotId` pada `Bukaan` (pintu) dan `TitikBeban` (stop kontak), UI
yang membedakan kedua jenis dengan jelas, animasi 3D yang tetap "berhasil" untuk objek
non-applicable disertai peringatan jujur.
**Tidak termasuk:** jendela, ventilasi (tidak pernah punya aktuator di produk ini).

## Aturan
1. Setiap `Bukaan` membawa `kontrolSlotId: string | null`. `null` = murni arsitektur, digambar
   karena memang ada di rumah, tapi tidak ada aktuator. Non-`null` = merujuk `SlotPerangkat`
   berkapabilitas `aktuator_servo` yang benar-benar menggerakkannya.
2. Setiap `TitikBeban` membawa `kontrolSlotId` yang sama maknanya, merujuk slot
   `aktuator_relay` (smart plug). `null` = hanya bisa dipengaruhi lewat MCB sirkuit
   (mematikan SELURUH sirkuit), bukan sendirian.
3. **Memerintah objek non-applicable tetap "berhasil" di tampilan** — klien tidak punya cara
   menahannya — tapi UI WAJIB menyatakan itu simulasi tampilan, bukan kondisi nyata. Kalimat
   peringatan ditulis di kode (`togglePintu`/`toggleTitikBeban`, `app/src/store.ts`), bukan
   dikarang di komponen UI.
4. Objek applicable memakai jalur aktuator NYATA (`hub.kirimPerintah`) dan mewarisi F006:
   state yang ditampilkan adalah REPORTED, bisa "belum terkonfirmasi" — bukan diasumsikan
   berhasil begitu perintah dikirim.
5. Template baku (`tipe36-v1`) sengaja hanya punya SATU pintu applicable (depan, smart lock)
   dan SATU titik beban applicable (rice cooker dapur, smart plug) — bukti bahwa smart
   lock/plug per titik adalah pengecualian yang realistis, bukan baku di semua objek.

## Kriteria Penerimaan
- [x] Pintu tanpa `kontrolSlotId` tetap bisa dibuka di 3D, dengan peringatan jujur
- [x] Pintu dengan `kontrolSlotId` lewat jalur aktuator nyata (bisa "belum terkonfirmasi")
- [x] Stop kontak tanpa smart plug ditolak untuk kontrol individual, dengan alasan
- [x] Stop kontak dengan smart plug jalan lewat `set_relay` yang sama dengan device lain
- [ ] Objek applicable fisik (ESP32 nyata di pintu depan) — menunggu barang (R01)
