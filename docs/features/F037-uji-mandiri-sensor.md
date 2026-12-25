# F037 — Uji Mandiri & Kesehatan Sensor

**Domain:** Keselamatan · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F004, F005 · **Dibutuhkan oleh:** F024, F031, F093
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Sensor MQ punya **drift** dan butuh **burn-in**. Sensor keselamatan yang rusak tanpa ada yang
tahu lebih berbahaya daripada tidak ada sensor, karena menciptakan rasa aman yang palsu.
Mengakui ini di deck menaikkan kredibilitas, bukan menurunkannya.

## Lingkup
**Termasuk:** burn-in, deteksi drift, deteksi sensor mati atau macet, penandaan mutu data,
pengingat kalibrasi, pengingat penggantian.
**Tidak termasuk:** kalibrasi laboratorium.

## Pemeriksaan
| Kode | Pemeriksaan | Tindakan |
|---|---|---|
| `S01` | Nilai tidak berubah sama sekali > 1 jam | tandai `macet`, mutu `curiga` |
| `S02` | Nilai di luar rentang fisik sensor | tandai `rusak`, abaikan data |
| `S03` | Baseline bergeser > 20% dalam 30 hari | tandai `drift`, sarankan kalibrasi |
| `S04` | Burn-in belum selesai (< 24 jam sejak nyala) | mutu `kalibrasi`, alarm tetap aktif |
| `S05` | Usia sensor > 24 bulan | sarankan penggantian |
| `S06` | Pembacaan bertentangan antar sensor sejenis di ruangan sama | tandai `curiga` |

## Aturan
1. Mutu data (`ok`/`kalibrasi`/`curiga`) mengalir sampai ke UI dan ke chatbot. Jawaban chatbot
   atas sensor `curiga` wajib menyebutnya.
2. Sensor `macet` atau `rusak` **tidak menonaktifkan alarm** — justru memicu peringatan
   perawatan prioritas tinggi. Rumah tanpa deteksi gas adalah risiko.
3. Data mutu `curiga` tidak masuk baseline F024 dan tidak masuk laporan kepatuhan F095.
4. Burn-in tidak menunda proteksi. Alarm aktif sejak menit pertama, hanya mutunya ditandai.
5. Dashboard portofolio menampilkan **jumlah unit dengan sensor tidak sehat** sebagai metrik utama.

## Kriteria Penerimaan
- [ ] Sensor dicabut, `S02` terdeteksi, data diabaikan, peringatan muncul
- [ ] Nilai dibekukan secara simulasi, `S01` terdeteksi
- [ ] Mutu data tampil di UI dan disebut chatbot
- [ ] Sensor tidak sehat muncul di dashboard cluster

## Catatan Deck
Satu baris di slide 6: *kami tahu sensor murah punya drift, jadi sistem mengawasi sensornya
sendiri.* Itu kalimat yang membedakan insinyur dari pembuat demo.
