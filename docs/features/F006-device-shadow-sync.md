# F006 — Device Shadow & Sinkronisasi Dua Arah

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F005 · **Dibutuhkan oleh:** F007, F043, F101, F121
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Kalau twin menampilkan garasi tertutup padahal servo macet, twin berbohong. Sinkronisasi dua
arah butuh pembedaan tegas antara **yang diinginkan** dan **yang dilaporkan**.

## Lingkup
**Termasuk:** state `desired` vs `reported`, resolusi konflik, penandaan drift, pemulihan
setelah perangkat kembali daring.
**Tidak termasuk:** riwayat jangka panjang (F008).

## Model Data
```json
{
  "deviceId": "esp32-a014-dapur",
  "desired":  { "set_servo": 0,  "set_relay": "on" },
  "reported": { "set_servo": 90, "set_relay": "on", "ts": 1763385604 },
  "drift":    [ "set_servo" ],
  "status": "drift"
}
```

## Aturan
1. UI **selalu** menampilkan `reported`, bukan `desired`. Yang diinginkan ditampilkan sebagai
   niat yang tertunda, dengan indikator berbeda.
2. Beda antara `desired` dan `reported` lebih dari 10 detik = masuk `drift` dan tampil kuning.
3. Perangkat kembali daring: twin mengirim ulang `desired` sekali, lalu menunggu ack.
4. Konflik perintah manual di perangkat vs perintah twin: **perangkat menang**, twin mencatat.
   Alasan: tombol fisik di rumah tidak boleh kalah dari perangkat lunak.
5. State keselamatan (buzzer, pemutusan daya) tidak boleh tunduk aturan nomor 4.

## Kriteria Penerimaan
- [ ] Servo ditahan dengan tangan, twin menampilkan `drift` berwarna kuning
- [ ] Perangkat dimatikan lalu dinyalakan, `desired` dikirim ulang otomatis
- [ ] UI tidak pernah menampilkan garasi tertutup kalau ack belum masuk
- [ ] Skenario drift bisa dipicu sengaja untuk demo

## Catatan Demo
Ini **momen demo paling kuat yang tidak disadari orang**: tahan servo dengan tangan, twin
berubah kuning dan bilang *perintah dikirim tapi belum terkonfirmasi*. Itu membuktikan twin
tidak sedang memutar animasi. Latih gerakan ini.
