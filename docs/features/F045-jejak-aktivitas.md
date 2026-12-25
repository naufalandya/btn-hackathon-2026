# F045 — Jejak Aktivitas & Linimasa

**Domain:** Keamanan · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F008 · **Dibutuhkan oleh:** F047, F105, F113
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Saat sesuatu terjadi, pertanyaan pertama selalu *apa yang terjadi sebelumnya*. Tanpa linimasa
yang terbaca manusia, data event mentah tidak berguna untuk diagnosis maupun untuk demo.

## Lingkup
**Termasuk:** linimasa event per unit, pengelompokan event terkait, penyaringan, putar ulang
dalam twin, ekspor.
**Tidak termasuk:** analitik perilaku (F047).

## Aturan
1. Linimasa menampilkan **narasi**, bukan baris log. `19:42 sirkuit dapur naik ke 92% MCB`
   bukan `{"metrik":"arus_a","nilai":9.2}`.
2. Event yang berkaitan **dikelompokkan jadi satu insiden**. Satu kebocoran gas yang memicu
   buzzer, pemutusan daya, dan eskalasi adalah **satu baris** yang bisa dibuka, bukan empat baris.
3. Setiap baris menunjukkan sumber data (nyata/simulasi) sesuai F007.
4. **Putar ulang di twin:** pilih insiden, twin kembali ke state saat itu dan memainkan
   urutannya. Ini sekaligus jaring penyelamat demo (lihat F113).
5. Linimasa milik penghuni. Pengelola dan developer hanya melihat insiden keselamatan, bukan
   aktivitas harian.

## Kriteria Penerimaan
- [ ] Linimasa terbaca tanpa pengetahuan teknis
- [ ] Insiden gas tampil sebagai 1 baris yang bisa dibuka
- [ ] Putar ulang insiden di twin berfungsi
- [ ] Pengelola tidak bisa melihat aktivitas harian

## Catatan Demo
Putar ulang insiden adalah **fallback demo terbaik**: kalau sensor fisik bermasalah di depan
juri, putar ulang insiden yang sudah terekam. Tetap data nyata, tetap jujur, tetap meyakinkan.
