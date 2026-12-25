# F034 — Rantai Eskalasi Darurat

**Domain:** Keselamatan · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F010, F031, F032 · **Dibutuhkan oleh:** F036, F122
**Rubrik:** Dampak 25%

## Masalah
Alarm yang hanya berbunyi di rumah kosong tidak menyelamatkan apa pun. Tapi langsung menelepon
dinas kebakaran pada setiap alarm akan membuat sistem diblokir dalam sebulan. Eskalasi harus berjenjang.

## Rantai
```
Tingkat 0  (0 detik)    : buzzer lokal di perangkat          [tanpa internet, tanpa PLN]
Tingkat 1  (0 detik)    : twin merah + notifikasi penghuni   [butuh internet]
Tingkat 2  (60 detik)   : notifikasi kontak darurat penghuni [bila tingkat 1 tak direspons]
Tingkat 3  (180 detik)  : notifikasi pengelola cluster / RT  [bila masih tak direspons]
Tingkat 4  (300 detik)  : opsional, dinas kebakaran          [OPT-IN penghuni, kritis saja]
```

## Aturan
1. **Tingkat 0 tidak pernah bergantung jaringan.** Itu syarat mutlak (F010).
2. Eskalasi berhenti begitu ada yang **mengakui** (acknowledge), bukan begitu sensor normal.
   Orang harus tahu bahwa ada yang sudah sadar.
3. Tingkat 4 hanya untuk tingkat `kritis`, dan **hanya kalau penghuni mendaftarkannya**.
   Sistem tidak pernah menelepon pihak luar tanpa izin sebelumnya.
4. Kebocoran gas naik lebih cepat dari anomali listrik: percepatan tingkat 2 ke 60 detik.
5. Setiap eskalasi tercatat permanen (F008). Ini catatan hukum, bukan log biasa.

## Kriteria Penerimaan
- [ ] Buzzer bunyi di tingkat 0 dengan WiFi dan daya dicabut
- [ ] Acknowledge menghentikan eskalasi
- [ ] Tingkat 4 tidak aktif tanpa opt-in
- [ ] Linimasa eskalasi bisa diputar ulang untuk demo
