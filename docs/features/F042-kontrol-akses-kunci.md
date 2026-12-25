# F042 — Kontrol Akses & Kunci

**Domain:** Keamanan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F006, F009, F107 · **Dibutuhkan oleh:** F085
**Rubrik:** Kelayakan Bisnis 15%

## Implementasi
- Modul: [`shared/src/akses.ts`](../../shared/src/akses.ts)
- Pengujian: [`shared/src/akses.test.ts`](../../shared/src/akses.test.ts) (F042 aturan 1-5)
- Fungsi: `buatIzinAksesSementara`, `validasiPenggunaanAkses`, `cabutIzinAkses`

## Masalah
Tukang perlu masuk saat penghuni kerja. Hari ini solusinya adalah menitipkan kunci ke tetangga.
Twin sudah tahu siapa yang punya tugas di rumah itu (F085) — itu bisa jadi akses berjangka waktu.

## Lingkup
**Termasuk:** akses sementara berbasis peran dan jadwal, log akses, pencabutan, kode sekali pakai.
**Tidak termasuk:** kunci pintar fisik (Fase 4, butuh hardware tambahan).

## Aturan
1. Akses selalu **berjangka waktu** dengan awal dan akhir. Tidak ada akses permanen untuk pihak
   ketiga.
2. Setiap pembukaan tercatat: siapa, kapan, dengan otorisasi apa, dan dari tiket perawatan mana.
3. Penghuni bisa mencabut akses kapan saja, dengan efek langsung.
4. Akses hanya bisa diberikan **penghuni**, tidak oleh pengelola atau developer. Ini batas
   yang tidak boleh dilanggar meski developer pelanggan kita.
5. Tanpa kunci pintar fisik, fitur ini di Fase 3 berupa **otorisasi dan audit**, bukan pembukaan
   fisik. Jangan klaim lebih.

## Kriteria Penerimaan
- [x] Sesi tukang kedaluwarsa otomatis
- [x] Log akses terkait tiket perawatan
- [x] Pengelola tidak bisa memberi akses
- [x] Pencabutan berlaku langsung
