# F111 — Mesin Skenario Anomali

**Domain:** Simulasi · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F005, F008, F114 · **Dibutuhkan oleh:** F112, F113, F122, F026
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Kita tidak bisa membakar rumah, membocorkan gas sungguhan, atau menunggu pencuri di pameran.
Mesin skenario adalah yang membuat **seluruh spektrum bahaya bisa didemonstrasikan** tanpa bahaya.

Ini juga alasan pendekatan twin mengalahkan rig hardware: satu laptop bisa memperagakan 12
skenario, rig fisik hanya bisa satu.

## Lingkup
**Termasuk:** mesin penjalan skenario, injeksi telemetri sintetis, kontrol waktu, pemicu manual
dan terjadwal, status skenario aktif.
**Tidak termasuk:** isi skenario (F112).

## Model Skenario
```json
{
  "skenarioId": "gas-dapur-regulator",
  "nama": "Kebocoran regulator LPG di dapur",
  "targetUnit": "BTN-CLS01-A014",
  "langkah": [
    { "t": 0,  "metrik": "gas_lpg_ppm", "slot": "s-dapur-gas", "nilai": 120 },
    { "t": 20, "metrik": "gas_lpg_ppm", "slot": "s-dapur-gas", "nilai": 850 },
    { "t": 40, "metrik": "gas_lpg_ppm", "slot": "s-dapur-gas", "nilai": 2400 },
    { "t": 70, "metrik": "gas_lpg_ppm", "slot": "s-dapur-gas", "nilai": 3800 }
  ],
  "harapan": ["alarm_gas_kritis", "pemutusan_sirkuit_dapur", "eskalasi_tingkat_2"]
}
```

## Aturan
1. Skenario masuk lewat **jalur telemetri yang sama** dengan perangkat nyata (F114). Tidak ada
   pintu belakang ke mesin deteksi.
2. Semua data skenario ditandai `sumber: simulasi` (F007), tanpa pengecualian.
3. Field `harapan` dipakai sebagai **pengujian otomatis**: skenario yang tidak memicu hasil yang
   diharapkan = test gagal. Ini mengubah pustaka demo jadi suite tes regresi.
4. Setiap skenario bisa dipicu dengan satu hotkey saat pameran.
5. Skenario bisa dihentikan di tengah dan state kembali bersih. Demo yang menumpuk state akan
   kacau pada percobaan kedelapan di hari ketiga Expo.

## Kriteria Penerimaan
- [ ] Skenario masuk lewat jalur telemetri yang sama
- [ ] Semua data skenario bertanda simulasi
- [ ] `harapan` dijalankan sebagai tes otomatis di CI
- [ ] Hotkey memicu skenario, dan reset mengembalikan state bersih
