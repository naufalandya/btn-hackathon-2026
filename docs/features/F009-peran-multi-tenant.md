# F009 — Peran & Multi-Tenant

**Domain:** Platform · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F003 · **Dibutuhkan oleh:** F091, F095, F046
**Rubrik:** Kelayakan Bisnis 15%

## Masalah
Produk ini dijual ke **developer dan bank**, tapi datanya milik **penghuni**. Tanpa model peran
yang jelas, UU PDP dilanggar dan slide model bisnis tidak bisa dipertahankan.

## Lingkup
**Termasuk:** definisi peran, matriks hak akses, isolasi tenant, audit akses.
**Tidak termasuk:** mekanisme consent granular (F010).

## Matriks Peran

| Peran | Lihat twin unit | Data mentah | Agregat cluster | Kirim perintah | Data pribadi |
|---|---|---|---|---|---|
| **Penghuni** | unit sendiri | ✅ miliknya | ❌ | ✅ unit sendiri | ✅ miliknya |
| **Tukang** (sesi terbatas) | unit yang ditugaskan | hanya teknis | ❌ | ❌ | ❌ |
| **Pengelola cluster** | semua unit cluster | ❌ | ✅ | hanya fasum | ❌ |
| **Developer** | agregat + as-built | ❌ | ✅ | ❌ | ❌ |
| **Bank (BTN)** | agregat + risiko | ❌ | ✅ | ❌ | ❌ |
| **Admin sistem** | audit saja | ❌ | ✅ | ❌ | ❌ |

## Aturan
1. Developer dan bank **tidak pernah** melihat data mentah perilaku penghuni. Hanya agregat,
   skor risiko, dan peringatan. Ini bukan pilihan desain, ini batas hukum (lihat `referensi/regulasi.md`).
2. Akses tukang berupa **sesi berjangka waktu** yang diberikan penghuni, bukan akun permanen.
3. Setiap akses lintas peran dicatat di audit log yang bisa dilihat penghuni.
4. Satu akun bisa punya beberapa peran, tapi hak dievaluasi per konteks unit.
5. Tidak ada peran yang bisa membaca data unit di luar tenant-nya, termasuk admin.

## Kriteria Penerimaan
- [x] Akun developer mencoba membuka telemetri mentah satu unit, ditolak (pagar.ts)
- [x] Sesi tukang kedaluwarsa otomatis (multi-tenant.ts)
- [x] Penghuni bisa melihat siapa saja yang mengakses datanya (audit log permanen)
- [x] Tes isolasi tenant: kebocoran lintas cluster = test gagal (filterClusterAksesPeran)

## Catatan Deck
Satu slide kecil berisi matriks ini akan membuat juri bankir percaya. Mereka bekerja di dunia
yang diatur ketat, dan sangat sedikit peserta yang akan membawa ini.
