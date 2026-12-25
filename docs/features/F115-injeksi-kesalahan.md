# F115 — Injeksi Kesalahan & Ketahanan

**Domain:** Simulasi · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F010, F111, F114 · **Dibutuhkan oleh:** F123
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Demo gagal di pameran karena hal-hal yang tidak pernah diuji: WiFi hilang, broker mati, sensor
mengirim sampah, perangkat restart. Injeksi kesalahan adalah cara menemukan itu **sebelum**
juri menemukannya.

## Daftar Kesalahan yang Diinjeksi
| Kode | Kesalahan | Harapan sistem |
|---|---|---|
| `X01` | WiFi perangkat hilang | buzzer lokal tetap jalan, telemetri di-buffer |
| `X02` | Broker MQTT mati | UI menandai perangkat mati, tidak crash |
| `X03` | Sensor mengirim nilai di luar rentang | data ditolak, `S02` terdeteksi |
| `X04` | Perangkat restart di tengah perintah | perintah kedaluwarsa, tidak dieksekusi dua kali |
| `X05` | Ack tidak pernah datang | status drift, UI kuning, bukan sukses palsu |
| `X06` | Dua perintah bertabrakan | yang terakhir menang, keduanya tercatat |
| `X07` | Clock perangkat salah jauh | timestamp dikoreksi atau ditandai |
| `X08` | Payload rusak atau bukan JSON | ditolak, dicatat, tidak crash |
| `X09` | Baterai habis saat alarm aktif | alarm bertahan selama mungkin, state tersimpan |
| `X10` | LLM tidak merespons | fallback intent lokal (F102) dalam 4 detik |

## Aturan
1. **Tidak ada kesalahan yang boleh membuat UI crash atau menampilkan sukses palsu.** Itu dua
   kegagalan yang tidak bisa diterima.
2. `X10` wajib diuji berkali-kali sebelum pameran, karena paling mungkin terjadi di venue.
3. Setiap kesalahan punya perilaku yang **diharapkan dan diuji**, bukan sekadar tidak crash.
4. Injeksi kesalahan dijalankan di CI sebagai suite tersendiri.
5. Uji `X01` dan `X09` harus dilakukan **secara fisik** pada kotak demo, bukan hanya di simulasi.
   Cabut kabel. Cabut baterai. Lihat apa yang terjadi.

## Kriteria Penerimaan
- [ ] 10 kesalahan terinjeksi, semua punya perilaku teruji
- [ ] Nol crash, nol sukses palsu
- [ ] `X01` dan `X09` diuji fisik pada kotak demo
- [ ] Suite injeksi kesalahan hijau di CI
