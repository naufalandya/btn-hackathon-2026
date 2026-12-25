# F091 — Hierarki Portofolio

**Domain:** Portofolio · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F003, F008, F009 · **Dibutuhkan oleh:** F092, F093, F094, F095
**Rubrik:** Skalabilitas 25%, Kelayakan Bisnis 15%

## Masalah
Satu rumah adalah demo. **Lima ratus rumah adalah produk.** Lapisan inilah yang bisa dibeli BTN,
karena BTN tidak peduli pada satu rumah — BTN memegang agunan Rp552 triliun.

## Hierarki
```
Bank (BTN)
└── Developer
    └── Proyek / Cluster
        └── Blok
            └── Unit
                └── Perangkat
```

## Aturan
1. Agregasi berjalan **ke atas secara otomatis**. Indeks cluster adalah turunan dari unit,
   bukan angka yang diisi manual.
2. **Agregat memakai distribusi, bukan hanya rata-rata.** Rata-rata indeks 78 menyembunyikan
   12 unit berindeks 40. Yang perlu ditindak adalah 12 itu.
3. Tiap tingkat punya metrik utamanya sendiri: unit = indeks kelayakhunian; blok = jumlah unit
   berisiko; cluster = distribusi + tren; developer = kepatuhan lintas cluster; bank = eksposur
   agunan berisiko.
4. Hak akses mengikuti F009 secara ketat. Developer melihat cluster miliknya saja.
5. Hierarki harus menoleransi data tidak lengkap, dan **menampilkan kelengkapan** sebagai
   metrik tersendiri. Laporan yang menyembunyikan ketidaklengkapan tidak akan lolos audit.

## Kriteria Penerimaan
- [x] 500 unit teragregasi ke blok dan cluster; bentuk developer/bank siap, datanya baru satu cluster
- [x] Distribusi ditampilkan, bukan hanya rata-rata
- [x] Kelengkapan data tampil di setiap tingkat
- [x] Developer tidak bisa melihat cluster pihak lain — diuji dengan cluster kedua 'Permata Asri' (Karawang, 200 unit) dan integrasi di Dashboard Klaster
