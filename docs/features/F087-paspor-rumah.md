# F087 — Paspor Rumah (Transfer Kepemilikan)

**Domain:** Perawatan · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F009, F081 · **Dibutuhkan oleh:** F096
**Rubrik:** Kelayakan Bisnis 15%, cakupan *inovasi transaksi dan kepemilikan properti*

## Masalah
Rumah subsidi berpindah tangan, sering lewat **over-kredit di bawah tangan** yang dilarang —
praktik yang berisiko karena sertifikat tetap atas nama debitur lama, dan subsidi bisa dicabut.
BPK juga menemukan **5.108 unit tidak dimanfaatkan debitur**.

Salah satu alasan orang memilih jalur gelap adalah karena jalur resmi tidak terlihat nilainya.
Rumah dengan **riwayat terdokumentasi** punya nilai yang bisa dibuktikan — itu insentif untuk
lewat jalur resmi.

## Lingkup
**Termasuk:** paket riwayat rumah yang bisa dipindahkan (as-built, perawatan, cacat, indeks
kelayakhunian), serah terima data ke pemilik baru, pemutusan akses pemilik lama (`shared/src/paspor.ts`).
**Tidak termasuk:** proses alih debitur di bank. Kita menyediakan **berkas**, bukan transaksinya.

## Aturan
1. Paspor memuat **data teknis rumah**, bukan data pribadi penghuni lama. Riwayat perilaku,
   konsumsi harian, dan jejak aktivitas **tidak** ikut berpindah.
2. Akses pemilik lama berakhir pada tanggal serah terima, tanpa pengecualian.
3. Paspor bisa diekspor sebagai PDF/HTML cetak yang berdiri sendiri, sehingga tetap berguna walau
   pembeli tidak memakai sistem kita.
4. Indeks kelayakhunian historis ikut, karena itu yang memberi nilai pada rumah yang dirawat.
5. Jangan pernah memposisikan ini sebagai alat bank mengawasi alih debitur. Posisinya: **berkas
   yang membuat jalur resmi lebih menarik daripada jalur gelap.**

## Kriteria Penerimaan
- [x] Paspor memuat data teknis murni fisik tanpa data perilaku pribadi (`bangkitkanPasporRumah`)
- [x] Akses pemilik lama diputus seketika pada serah terima (`prosesSerahTerimaPaspor`)
- [x] Ekspor mandiri siap cetak dengan hash integritas SHA-256 (`formatPasporSiapCetak`, Modal di `ModulFase4.tsx`)
- [x] Riwayat indeks kelayakhunian terlampir lengkap (`riwayatIndeksKelayakhunian`)
