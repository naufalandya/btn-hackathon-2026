# F051 — Pemantauan Termal & Heatmap Ruangan

**Domain:** Kelayakhunian · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F008, F014, F016 · **Dibutuhkan oleh:** F052, F054, F055, F032
**Rubrik:** Dampak 25%, Keberlanjutan

## Masalah
Studi mencatat suhu dalam ruang rumah subsidi **melebihi 30 derajat C pada sebagian besar hari**.
Penyebabnya atap seng atau metal tanpa insulasi: panas tembus langsung ke plafon, dan tanpa
ventilasi rongga atap panas terperangkap. Penghuninya tidak sanggup memasang AC.

Ini bukan kenyamanan mewah. Di iklim yang makin panas, ini kelayakhunian dan kesehatan.

## Lingkup
**Termasuk:** pembacaan suhu dan kelembapan per ruangan, heatmap di twin, indeks kenyamanan,
korelasi dengan orientasi dan jam (F016), riwayat harian.
**Tidak termasuk:** rekomendasi retrofit (F054).

## Metrik
| Metrik | Satuan | Interval |
|---|---|---|
| `suhu_c` | derajat C | 10 s |
| `kelembapan_rh` | persen | 10 s |
| `indeks_panas` | derajat C terasa | turunan |
| `jam_di_atas_30` | jam per hari | agregat harian |

## Aturan
1. Metrik utama untuk cerita produk adalah **`jam_di_atas_30` per hari**, bukan suhu sesaat.
   Itu yang bisa dibandingkan antar unit dan sebelum-sesudah retrofit.
2. Indeks panas memperhitungkan kelembapan. Di Indonesia 31 derajat pada 80% RH jauh lebih
   berat daripada 31 derajat pada 50% RH.
3. Heatmap per ruangan diwarnai oleh indeks panas, bukan suhu mentah.
4. Ruangan tanpa sensor diestimasi dari ruangan tetangga + orientasi (F016), dan ditandai
   sebagai **estimasi**, bukan pengukuran.
5. Agregat harian per unit dikirim ke portofolio (F091) sebagai satu angka kelayakhunian.

## Kriteria Penerimaan
- [ ] Heatmap berubah live dari sensor **kotak fisik** — menunggu ESP32; sudah live dari node simulasi lewat jalur yang sama
- [x] `jam_di_atas_30` terhitung benar dari data harian
- [x] Ruangan estimasi ditandai berbeda dari ruangan terukur
- [x] Indeks panas memperhitungkan kelembapan

## Catatan Implementasi (sesi 7)

**Indeks panas** memakai regresi Rothfusz (NWS), dikonversi ke Celsius. Yang
penting bukan rumusnya tapi **batas berlakunya**: rumus itu tidak sah di bawah
~27 derajat atau di bawah 40% RH, dan di luar sana bisa mengembalikan angka
lebih rendah dari suhu sebenarnya. Di luar rentang, indeks = suhu, dan
`berlaku: false` ikut dikembalikan supaya UI tidak menyebutnya "terasa".

Hasil cek: 31 derajat @ 80% RH terasa **40,9**, sementara 31 @ 50% terasa
**32,6**. Selisih 8 derajat itulah alasan aturan 3 ada — heatmap yang diwarnai
suhu mentah akan menyamakan dua ruangan yang sangat berbeda beratnya.

**`jam_di_atas_30` dihitung dengan integrasi selang waktu, bukan dengan
menghitung sampel.** Interval telemetri bisa berubah (mode hemat baterai F010
memperlambatnya), dan menghitung per sampel akan membuat rumah yang sensornya
melambat terlihat lebih adem. Diuji: 61 sampel per menit dan 7 sampel per 10
menit pada jendela yang sama menghasilkan jam yang sama.

**Jendela yang terpantau selalu ikut disebut**, dan angka tidak pernah diklaim
harian di bawah 20 jam. "6 jam di atas 30" tanpa konteks terbaca seperti 6 dari
24, padahal bisa 6 dari 7.

**Aturan 4 ditegakkan dua kali di UI**: ruangan estimasi digambar lebih pudar
**dan** bergaris, karena satu penanda bisa terlewat di layar booth yang terang.
Kalau tidak ada satu pun sensor, heatmap **kosong** — bukan terisi penuh
estimasi dari ketiadaan.

**Agregat unit berdiri di atas ruangan terukur**, bukan estimasi. Angka itu
nanti masuk portofolio (aturan 5), dan agregat 500 unit tidak boleh berdiri di
atas tebakan.

**Koreksi orientasi masih sederhana dengan sengaja**: ruangan di sisi barat
bangunan diberi tambahan tetap 1,5 derajat, karena matahari sore adalah beban
panas terbesar pada rumah tipe ini. Perhitungan posisi matahari yang benar
adalah F016 (Fase 3). Sampai itu ada, tandanya tetap `estimasi: true`.

**Berkas:** `shared/src/termal.ts` (murni), `server/src/termal.ts` (akumulasi),
`app/src/Termal.tsx` (heatmap). **Uji:** 14 test di `shared/src/termal.test.ts`
+ 7 di `server/src/asisten.test.ts`.

## Catatan Demo
Hair dryer diarahkan ke sensor: heatmap dapur memerah live. Sederhana, instan, dan terbaca
oleh siapa pun tanpa penjelasan.
