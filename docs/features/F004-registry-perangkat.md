# F004 — Registry Perangkat & Kapabilitas

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F001, F002 · **Dibutuhkan oleh:** F005, F006, F007, F121
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Twin harus memperlakukan node ESP32 nyata dan node tersimulasi **secara identik**. Satu-satunya
cara itu bisa jadi klaim teknis yang kuat adalah kalau keduanya mendaftar lewat registry yang
sama, mengaku punya kapabilitas yang sama, dan bicara protokol yang sama.

## Lingkup
**Termasuk:** pendaftaran perangkat, deklarasi kapabilitas, pemetaan ke slot di unit,
status daring/mati, versi firmware.
**Tidak termasuk:** provisioning massal (F097), pesan runtime (F005).

## Model Data
```json
{
  "deviceId": "esp32-a014-dapur",
  "unitId": "BTN-CLS01-A014",
  "slotId": "s-dapur-gas",
  "sumber": "fisik",
  "firmware": "0.3.1",
  "kapabilitas": [
    { "jenis": "sensor", "metrik": "gas_lpg_ppm", "interval": 2 },
    { "jenis": "sensor", "metrik": "suhu_c", "interval": 10 },
    { "jenis": "sensor", "metrik": "kelembapan_rh", "interval": 10 },
    { "jenis": "aktuator", "aksi": "set_servo", "rentang": [0, 90] },
    { "jenis": "aktuator", "aksi": "set_relay", "nilai": ["on", "off"] },
    { "jenis": "aktuator", "aksi": "buzzer", "nilai": ["on", "off"] }
  ],
  "terakhirTerlihat": "2026-11-17T13:40:02Z"
}
```

`sumber` hanya boleh bernilai `fisik` atau `simulasi`. Tidak ada nilai ketiga.

## Aturan
1. Perangkat **mendeklarasikan** kapabilitasnya. Twin tidak mengasumsikan apa pun.
2. Satu slot boleh dihuni satu perangkat. Slot kosong tetap tampil di twin sebagai titik abu.
3. Perangkat tanpa kabar lebih dari 3x interval terlama dianggap `mati` dan ditandai di UI.
4. Metrik yang tidak dideklarasikan tapi dikirim akan **ditolak dan dicatat** — bukan diterima
   diam-diam. Ini mencegah firmware liar.
5. `sumber` tidak boleh diubah setelah pendaftaran. Node simulasi tidak bisa menyamar jadi fisik.

## Kriteria Penerimaan
- [ ] Node fisik (ESP32) dan node simulasi mendaftar lewat endpoint yang sama
- [ ] Backend tidak punya cabang kode `if simulasi` di jalur pemrosesan data
- [ ] Perangkat dicabut kabelnya, muncul `mati` di UI dalam < 30 detik
- [ ] Metrik tak terdeklarasi ditolak dan masuk log

## Catatan Demo
Kalimat untuk juri: *satu node ini fisik, sembilan lainnya tersimulasi, dan backend tidak
bisa membedakannya. Menambah perangkat nyata adalah pengulangan, bukan penelitian.*
