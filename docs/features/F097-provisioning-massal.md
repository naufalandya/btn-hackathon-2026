# F097 — Provisioning Massal Perangkat

**Domain:** Portofolio · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F004, F005, F091 · **Rubrik:** Skalabilitas 25%, Kelayakan Bisnis 15%

## Masalah
Memasang perangkat di 500 rumah satu per satu dengan konfigurasi manual akan menghabiskan biaya
tenaga kerja yang membunuh model bisnisnya. Provisioning harus bisa dilakukan tukang biasa
dalam hitungan menit per rumah.

## Lingkup
**Termasuk:** klaim perangkat lewat QR, pencocokan otomatis ke unit dan slot, konfigurasi dari
template, pembaruan firmware massal, pemantauan kesehatan rollout (`shared/src/provisioning.ts`).
**Tidak termasuk:** produksi perangkat.

## Alur Pemasangan Target
```
1. Tukang buka web app, pilih unit (atau pindai QR di meter rumah)
2. Pindai QR di perangkat
3. Sistem mencocokkan: unit -> slot sesuai template (F002) -> kapabilitas
4. Perangkat mengunduh konfigurasi: ambang, interval, broker
5. Uji mandiri otomatis (F037): semua sensor membaca, aktuator bergerak
6. Selesai. Target: < 4 menit per rumah, tanpa laptop.
```

## Aturan
1. **Tanpa laptop, tanpa pengaturan WiFi manual.** Tukang tidak akan mengetik SSID 500 kali.
   Pakai mode provisioning BLE atau softAP dengan satu kali input per cluster.
2. Konfigurasi datang **dari template unit**, bukan diisi manual. Ini manfaat langsung dari F002.
3. Uji mandiri wajib lulus sebelum pemasangan dinyatakan selesai. Perangkat yang tidak lulus
   tidak boleh ditandai terpasang.
4. Pembaruan firmware massal harus bertahap dan bisa dibatalkan. Firmware buruk di 500 rumah
   keselamatan adalah bencana.
5. Dashboard rollout menampilkan: terpasang, gagal uji, tidak pernah terhubung.

## Kriteria Penerimaan
- [x] Pemasangan satu unit < 4 menit tanpa laptop (`buatPayloadProvisioningQr`)
- [x] Konfigurasi terisi dari template otomatis (`turunkanKonfigurasiSlotDariTemplate`)
- [x] Perangkat gagal uji mandiri tidak bisa ditandai selesai (`validasiUjiMandiriDanTandaiSelesai`)
- [x] Pembaruan firmware bertahap dan bisa dibatalkan (`kelolaRolloutFirmwareMassal`)
- [x] Antarmuka tukang lapangan interaktif (`ModalProvisioningMassal` di `app/src/ModulFase4.tsx`)
