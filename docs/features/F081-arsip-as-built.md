# F081 — Arsip As-Built & Riwayat Rumah

**Domain:** Perawatan · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F003, F021, F063 · **Dibutuhkan oleh:** F085, F086, F087
**Rubrik:** Orisinalitas 25%, Kelayakan Bisnis 15%

## Masalah
Rumah subsidi berpindah tangan, direnovasi, dan diperbaiki berkali-kali selama masa KPR 15–20
tahun. **Tidak ada satu pun catatan yang bertahan.** Setiap tukang baru mulai dari nol, setiap
pembeli baru membeli kotak hitam, dan bank memegang agunan yang riwayatnya tidak diketahui.

> Ini mengubah twin dari alat pemantauan menjadi **arsip aset** — dan arsip itu yang punya
> nilai permanen bagi BTN.

## Lingkup
**Termasuk:** riwayat versi data as-built, siapa mengubah apa dan kapan, lampiran foto dan
dokumen, ekspor denah dan skema, tanda tangan perubahan.
**Tidak termasuk:** transfer kepemilikan (F087).

## Aturan
1. **Append-only.** Data as-built tidak pernah ditimpa. Setiap perubahan jadi versi baru dengan
   alasan, aktor, dan waktu.
2. Setiap perubahan instalasi wajib punya **alasan** dan idealnya **foto**. Perubahan tanpa
   bukti ditandai keyakinan rendah.
3. Ekspor harus bisa menghasilkan **denah dan skema yang bisa dicetak** untuk tukang yang
   tidak memakai aplikasi. Realitas lapangan penting.
4. Riwayat bisa dilihat penghuni sepenuhnya, dan oleh developer hanya bagian teknis.
5. Perubahan yang dilakukan tukang lewat sesi terbatas (F042) tetap tercatat atas namanya.

## Kriteria Penerimaan
- [ ] Riwayat versi tersimpan, tidak pernah menimpa
- [ ] Perubahan tanpa foto ditandai keyakinan rendah
- [ ] Ekspor denah dan skema bisa dicetak
- [ ] Perubahan oleh tukang tercatat dengan aktornya
