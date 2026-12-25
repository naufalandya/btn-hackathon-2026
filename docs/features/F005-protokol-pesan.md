# F005 — Protokol Pesan Twin-Perangkat

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F004 · **Dibutuhkan oleh:** F006, F010, F121
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Klaim utama produk adalah **dua arah**: perintah dari twin mengubah dunia nyata, dan kejadian
nyata mengubah twin. Protokol inilah klaim itu. Kalau rapuh, demo gagal di depan juri.

## Lingkup
**Termasuk:** kontrak pesan telemetri, perintah, ack, heartbeat, dan error. Topic MQTT atau
channel WebSocket. Skema payload. Aturan retry.
**Tidak termasuk:** enkripsi produksi dan sertifikat perangkat (Fase 4).

## Kontrak Pesan
```
# Telemetri (perangkat -> twin)
topic: sigap/{unitId}/{deviceId}/telemetry
{ "ts": 1763385602, "metrik": "gas_lpg_ppm", "nilai": 1840, "mutu": "ok" }

# Perintah (twin -> perangkat)
topic: sigap/{unitId}/{deviceId}/cmd
{ "cmdId": "c-8f21", "aksi": "set_servo", "nilai": 0, "ttlDetik": 10 }

# Ack (perangkat -> twin)
topic: sigap/{unitId}/{deviceId}/ack
{ "cmdId": "c-8f21", "hasil": "ok", "nilaiAkhir": 0, "ts": 1763385604 }

# Heartbeat
topic: sigap/{unitId}/{deviceId}/hb
{ "ts": 1763385610, "uptimeDetik": 8821, "rssi": -58, "bateraiPersen": 96 }
```

## Aturan
1. Setiap perintah punya `cmdId` unik dan **wajib** di-ack. Perintah tanpa ack dalam `ttlDetik`
   dianggap gagal dan ditandai di UI — bukan diasumsikan berhasil.
2. `ttlDetik` wajib ada. Perintah kedaluwarsa tidak boleh dieksekusi perangkat.
3. Telemetri membawa `mutu`: `ok`, `kalibrasi`, atau `curiga`. Nilai `curiga` tidak memicu alarm
   otomatis tapi tetap dicatat (lihat F037).
4. Protokol harus idempoten: perintah dengan `cmdId` sama tidak dieksekusi dua kali.
5. Jalur telemetri dan jalur perintah tidak boleh saling memblokir.

## Kriteria Penerimaan
- [ ] Node fisik dan simulasi memakai topic dan payload identik
- [ ] Perintah tanpa ack muncul sebagai gagal di UI, tidak sebagai berhasil
- [ ] `cmdId` dikirim dua kali, servo hanya bergerak sekali
- [ ] Latensi perintah ke ack < 500 ms di jaringan lokal

## Catatan Teknis
Untuk demo, jalankan broker **lokal** (Mosquitto di laptop) dan ESP32 dalam mode softAP atau
terhubung ke hotspot HP. **Jangan pernah bergantung WiFi venue.** Lihat F123.
