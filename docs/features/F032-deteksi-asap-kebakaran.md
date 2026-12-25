# F032 — Deteksi Asap & Kebakaran Dini

**Domain:** Keselamatan · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F005, F008, F051 · **Dibutuhkan oleh:** F034, F035, F036
**Rubrik:** Dampak 25%

## Masalah
Korsleting menyebabkan **741 dari 1.467 kebakaran di Jakarta** (Jan–Sep 2026). Deteksi dini
yang paling berguna bukan asap — asap sudah terlambat. Yang paling berguna adalah
**laju kenaikan suhu**, karena itu muncul lebih awal.

## Lingkup
**Termasuk:** deteksi laju kenaikan suhu, deteksi asap, fusi dengan anomali listrik (F024),
klasifikasi dugaan sumber.
**Tidak termasuk:** sistem pemadam (di luar lingkup).

## Metode Deteksi
| Metode | Sensor | Keunggulan | Kelemahan |
|---|---|---|---|
| Laju kenaikan suhu | DHT22 / SHT31 | paling dini, murah | bisa terpicu memasak |
| Suhu absolut | DHT22 | sederhana | terlambat |
| Asap | MQ-2 | konfirmasi kuat | terlambat, terpicu masak |
| Fusi + anomali listrik | F024 | **keyakinan tertinggi** | butuh F023 aktif |

## Aturan
1. Ambang laju: kenaikan **> 3 derajat C per menit** = waspada. Memasak biasanya menaikkan
   suhu lebih lambat dan lebih merata.
2. **Fusi adalah kuncinya:** laju suhu tinggi + anomali listrik di sirkuit ruangan yang sama
   = keyakinan tinggi, naik langsung ke `kritis`. Ini kombinasi yang tidak dimiliki detektor
   asap biasa, dan ini argumen orisinalitas kita.
3. Dapur punya profil berbeda dari kamar. Ambang per ruangan, berdasarkan `fungsi` di F001.
4. Deteksi di ruangan tanpa riwayat memasak lebih dipercaya daripada di dapur.
5. Jangan pernah mengklaim ini pengganti detektor asap tersertifikasi. Ini lapisan tambahan.

## Kriteria Penerimaan
- [ ] Hair dryer diarahkan ke sensor, laju suhu memicu waspada
- [ ] Skenario memasak (naik lambat di dapur) tidak memicu alarm
- [ ] Fusi suhu + anomali listrik menghasilkan keyakinan tinggi
- [ ] Ambang berbeda per fungsi ruangan

## Catatan Demo
Hair dryer adalah alat demo terbaik untuk fitur ini: satu alat memicu **tiga fitur sekaligus**
— beban listrik naik (F023), laju suhu naik (F032), dan heatmap termal berubah (F051).
