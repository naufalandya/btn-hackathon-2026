# Protokol Twin-Perangkat — Kontrak Lengkap

> Spesifikasi fitur: F005. Dokumen ini adalah rujukan implementasi.

## Topic MQTT
```
sigap/{unitId}/{deviceId}/telemetry   perangkat -> twin
sigap/{unitId}/{deviceId}/cmd         twin -> perangkat
sigap/{unitId}/{deviceId}/ack         perangkat -> twin
sigap/{unitId}/{deviceId}/hb          perangkat -> twin
sigap/{unitId}/{deviceId}/register    perangkat -> twin (saat boot)
sigap/{unitId}/{deviceId}/cfg         twin -> perangkat (konfigurasi)
```

## Payload

### register
```json
{ "deviceId": "esp32-a014-dapur", "unitId": "BTN-CLS01-A014", "slotId": "s-dapur-gas",
  "sumber": "fisik", "firmware": "0.3.1",
  "kapabilitas": [
    { "jenis": "sensor", "metrik": "gas_lpg_ppm", "interval": 2 },
    { "jenis": "aktuator", "aksi": "set_servo", "rentang": [0, 90] } ] }
```

### telemetry
```json
{ "ts": 1763385602, "metrik": "gas_lpg_ppm", "nilai": 1840, "mutu": "ok" }
```
`mutu` salah satu dari: `ok`, `kalibrasi`, `curiga`.

### cmd
```json
{ "cmdId": "c-8f21", "aksi": "set_servo", "nilai": 0, "ttlDetik": 10 }
```

### ack
```json
{ "cmdId": "c-8f21", "hasil": "ok", "nilaiAkhir": 0, "ts": 1763385604 }
```
`hasil` salah satu dari: `ok`, `gagal`, `kedaluwarsa`, `tidak_didukung`.

### hb
```json
{ "ts": 1763385610, "uptimeDetik": 8821, "rssi": -58, "bateraiPersen": 96, "tingkatDegradasi": "L0" }
```

## Invarian (uji di CI)
1. Setiap `cmd` punya `cmdId` unik dan **wajib** di-ack.
2. `cmdId` yang sama tidak pernah dieksekusi dua kali (idempoten).
3. `cmd` tanpa ack dalam `ttlDetik` = status drift, **bukan** sukses.
4. Node simulasi memakai topic dan payload **identik**.
5. Metrik yang tidak dideklarasikan saat register akan **ditolak**, bukan diterima diam-diam.
6. Telemetri dan perintah tidak saling memblokir.

## Mode Pameran
ESP32 sebagai **softAP**: SSID `SIGAP-DEMO`, laptop menjalankan Mosquitto dan terhubung ke
softAP tersebut. **Nol ketergantungan WiFi venue.** Lihat F123 tingkat 1.
