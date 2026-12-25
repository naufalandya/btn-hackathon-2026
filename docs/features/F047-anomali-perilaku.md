# F047 — Deteksi Anomali Perilaku

**Domain:** Keamanan · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F041, F044, F045 · **Rubrik:** Dampak 25%

## Masalah
Rumah punya ritme. Penghuni lansia yang biasanya bergerak di pagi hari lalu tidak bergerak
sama sekali sampai siang bisa berarti sesuatu. Ini sisi **kesehatan penghuni** dari cakupan
BTN yang paling jarang disentuh orang.

## Lingkup
**Termasuk:** pembelajaran ritme harian, deteksi penyimpangan, peringatan kepada kontak yang
dipilih penghuni, mode kepedulian untuk lansia (`shared/src/anomali-perilaku.ts`).
**Tidak termasuk:** diagnosis medis apa pun.

## Aturan
1. **Opt-in**, dan ditujukan terutama untuk rumah dengan lansia atau orang sakit — atas
   permintaan keluarga.
2. Peringatan dikirim ke **kontak yang dipilih penghuni**, tidak ke pengelola, tidak ke bank.
3. Jangan pernah memakai kata diagnosis atau kondisi medis. Hanya: *tidak ada aktivitas
   terdeteksi sejak pukul X, biasanya aktif pukul Y*.
4. Butuh minimal 14 hari untuk membentuk ritme. Sebelum itu fitur diam.
5. Keyakinan rendah tidak pernah menghasilkan peringatan. Alarm palsu pada fitur ini sangat merugikan.

## Kriteria Penerimaan
- [x] Ritme terbentuk dari 14 hari data historis/simulasi (`bangkitkanRitmeAktivitasHarian`)
- [x] Penyimpangan memicu peringatan ke kontak terpilih (`evaluasiAnomaliPerilaku`)
- [x] Tidak ada istilah medis di seluruh teks fitur
- [x] Pengelola dan bank tidak pernah menerima peringatan ini (hanya kontak keluarga)
