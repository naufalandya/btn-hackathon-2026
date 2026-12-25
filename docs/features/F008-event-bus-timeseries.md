# F008 — Event Bus & Penyimpanan Time-Series

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F005 · **Dibutuhkan oleh:** semua fitur deteksi, F024, F045, F081, F113
**Rubrik:** Dampak 25%

## Masalah
Deteksi anomali butuh **baseline historis**, bukan nilai sesaat. Replay demo butuh rekaman.
Laporan portofolio butuh agregasi. Semuanya butuh satu lapisan penyimpanan yang benar sejak awal.

## Lingkup
**Termasuk:** bus event internal, penyimpanan time-series, retensi berjenjang, agregasi,
langganan event oleh fitur lain.
**Tidak termasuk:** analitik lintas unit (F094).

## Model Data
```json
{
  "ts": 1763385602,
  "unitId": "BTN-CLS01-A014",
  "deviceId": "esp32-a014-dapur",
  "sumber": "fisik",
  "jenis": "telemetry",
  "metrik": "gas_lpg_ppm",
  "nilai": 1840,
  "mutu": "ok"
}
```

Jenis event: `telemetry`, `cmd`, `ack`, `alert`, `state_change`, `maintenance`, `sim_event`.

## Aturan
1. Semua event **wajib** membawa `sumber` (fisik/simulasi). Agregat yang mencampur keduanya
   harus bisa dipisah kembali.
2. Retensi: mentah 7 hari, per-menit 90 hari, per-jam selamanya. Rumah subsidi tidak butuh
   resolusi detik selama 5 tahun.
3. Event `alert` tidak pernah dihapus. Itu catatan keselamatan.
4. Bus bersifat append-only. Koreksi dilakukan dengan event baru, bukan menimpa.
5. Fitur lain **tidak boleh** membaca database langsung. Semua lewat langganan bus.

## Kriteria Penerimaan
- [ ] 500 unit x 6 metrik x 1 sampel per 10 detik tidak membuat sistem tersendat
- [ ] Agregat bisa dipecah ulang berdasarkan `sumber`
- [ ] Event alert bertahan setelah restart
- [ ] Replay 1 jam data bisa dijalankan untuk demo (F113)

## Catatan Teknis
Fase 1 cukup SQLite + tabel event. Jangan pasang TimescaleDB atau InfluxDB sekarang — itu
menghabiskan hari yang seharusnya dipakai untuk prototype yang bisa dilihat juri.
