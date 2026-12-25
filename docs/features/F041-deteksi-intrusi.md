# F041 — Deteksi Intrusi

**Domain:** Keamanan · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F005, F008, F044 · **Dibutuhkan oleh:** F045, F047
**Rubrik:** Dampak 25%

## Masalah
Perumahan subsidi umumnya **tanpa pengelola dan tanpa keamanan**. Penghuni bekerja seharian,
rumah kosong, dan tidak ada sistem apa pun. Ini kebutuhan yang penghuni rasakan paling
langsung — dan itu penting untuk adopsi, karena keselamatan gas terasa abstrak sampai terjadi.

## Lingkup
**Termasuk:** sensor gerak PIR, reed switch pintu dan jendela, korelasi dengan mode rumah,
penekanan alarm palsu, notifikasi.
**Tidak termasuk:** pengenalan wajah (biaya, privasi, bandwidth tidak realistis untuk MBR).

> **Revisi (F125):** aturan 5 lama ("tidak ada kamera sama sekali") digantikan. Kamera privat
> sekarang ada sebagai fitur varian, dengan pagar lokasi dan akses yang lebih ketat daripada
> sekadar "tidak dipasang". Lihat F125 untuk aturan lengkapnya — PIR/reed di file ini tetap
> jalan tanpa berubah, kamera adalah LAPISAN TAMBAHAN, bukan pengganti.

## Aturan
1. Deteksi hanya menjadi **alarm** bila mode rumah (F044) adalah `pergi` atau `tidur`.
   Gerak saat penghuni di rumah bukan intrusi.
2. Urutan masuk akal lebih kuat dari satu sensor: **reed pintu terbuka lalu PIR ruang tamu**
   = keyakinan tinggi. PIR sendiri = keyakinan rendah (bisa hewan, bisa gorden).
3. Pintu terbuka **tanpa** reed sebelumnya terdeteksi (misalnya lewat jendela) tetap diproses.
4. PIR punya banyak sumber palsu: sinar matahari langsung, hewan, serangga di lensa. Butuh
   konfirmasi 2 sensor atau durasi, tidak langsung alarm.
5. ~~Tidak ada kamera.~~ **Direvisi oleh F125** — lihat dokumen itu untuk aturan kamera
   (lokasi, akses, varian).

## Kriteria Penerimaan
- [ ] Reed dibuka + PIR aktif = alarm keyakinan tinggi
- [ ] PIR sendiri tidak langsung alarm
- [ ] Gerak saat mode `di rumah` tidak memicu alarm
- [ ] Riwayat intrusi tercatat dengan urutan sensor
