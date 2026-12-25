# F094 — Analitik Lintas Tipe Rumah

**Domain:** Portofolio · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F002, F091 · **Dibutuhkan oleh:** F095
**Rubrik:** Skalabilitas 25%, Orisinalitas 25%

## Implementasi
- Modul: [`shared/src/triage.ts`](../../shared/src/triage.ts)
- Pengujian: [`shared/src/triage.test.ts`](../../shared/src/triage.test.ts) (F094 aturan 1-4)
- Fungsi: `analitikLintasTipeRumah`

## Masalah
Karena setiap unit tahu **template asalnya** (F002), kita bisa menjawab pertanyaan yang hari ini
tidak bisa dijawab siapa pun: *tipe rumah mana yang paling sering bermasalah, dan di titik mana?*

Itu umpan balik ke **desain**, bukan hanya ke perawatan. Dan itu nilai permanen bagi developer.

## Lingkup
**Termasuk:** perbandingan metrik antar template, deteksi cacat sistematis per tipe, dampak
orientasi, perbandingan antar cluster dengan tipe sama, rekomendasi perbaikan desain template.
**Tidak termasuk:** desain arsitektur baru.

## Pertanyaan yang Dijawab
1. Tipe 36 vs tipe 30: mana yang punya `jam_di_atas_30` lebih tinggi?
2. Unit berorientasi barat: berapa derajat lebih panas rata-rata?
3. Cacat mana yang muncul di > 20% unit satu template? (= cacat desain, bukan cacat tukang)
4. Sirkuit mana yang paling sering kelebihan beban di tipe tertentu? (= MCB template salah ukur)
5. Cluster mana yang menyimpang dari cluster lain dengan template sama? (= kualitas pelaksanaan)

## Aturan
1. Temuan yang muncul di > 20% unit satu template diklasifikasi sebagai **masalah desain**,
   bukan masalah unit. Perbedaan ini mengubah siapa yang harus memperbaiki.
2. Perbandingan antar cluster dengan template sama mengisolasi **kualitas pelaksanaan** —
   dan itu temuan yang sangat berharga untuk audit pengembang.
3. Selalu kendalikan orientasi saat membandingkan termal, kalau tidak kesimpulannya salah.
4. Minimal 30 unit per kelompok sebelum kesimpulan dibuat. Di bawah itu, tampilkan sebagai indikasi.
5. Hasil analitik adalah agregat dan boleh dilihat developer serta bank (F009).

## Kriteria Penerimaan
- [x] 5 pertanyaan di atas bisa dijawab dari data simulasi
- [x] Temuan > 20% diklasifikasi sebagai masalah desain
- [x] Perbandingan termal dikendalikan terhadap orientasi
- [x] Kelompok < 30 unit ditandai sebagai indikasi
