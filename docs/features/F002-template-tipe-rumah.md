# F002 — Sistem Template Tipe Rumah

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F001 · **Dibutuhkan oleh:** F003, F011, F021, F063, F091, F094
**Rubrik:** Skalabilitas & Replikasi 25% — **ini fitur yang menjawabnya**

## Masalah
Developer rumah subsidi membangun **ratusan unit identik** dari satu denah. Memodelkan tiap
rumah satu per satu tidak mungkin dan tidak ada nilai jualnya. Satu template tipe 36 harus
bisa melahirkan 500 twin otomatis.

> Ini bukan optimasi teknis. Ini **argumen skalabilitas utama di deck**: developer unggah
> satu denah, 500 unit langsung punya twin.

## Lingkup
**Termasuk:** definisi template (denah, sirkuit baku, jalur pipa baku, slot perangkat baku),
pustaka template, versioning template, diff antar versi.
**Tidak termasuk:** penerapan ke unit konkret beserta penyimpangannya (F003).

## Model Data
```json
{
  "templateId": "tipe36-v1",
  "nama": "Tipe 36/72 Standar FLPP",
  "versi": "1.2.0",
  "luasBangunanM2": 36,
  "ruangan": [ "...sama bentuk dengan F001, tanpa unitId..." ],
  "bukaan": [ "..." ],
  "sirkuitBaku": [
    { "id": "c-penerangan", "mcbAmpere": 6, "titik": ["r-ruang-tamu","r-kamar-1"] },
    { "id": "c-dapur", "mcbAmpere": 10, "titik": ["r-dapur"] }
  ],
  "jalurPipaBaku": [],
  "slotPerangkatBaku": [
    { "slotId": "s-dapur-gas", "ruangan": "r-dapur", "kapabilitas": ["gas","suhu"] },
    { "slotId": "s-panel", "ruangan": "r-luar", "kapabilitas": ["listrik"] }
  ],
  "variasi": { "cerminHorizontal": true, "orientasiBebas": true }
}
```

## Aturan
1. Template bersifat **immutable per versi**. Perubahan menaikkan versi, tidak menimpa.
2. Unit menyimpan `templateId` + `templateVersi`. Upgrade template **tidak otomatis**
   mengubah unit yang sudah ada — harus migrasi eksplisit.
3. Template boleh dicerminkan horizontal (rumah hadap kiri vs kanan) tanpa template baru.
4. Orientasi utara adalah properti **unit**, bukan template (penting untuk F016 dan F051).
5. Satu template wajib punya minimal 1 slot perangkat, kalau tidak twin tidak bisa hidup.

## Kriteria Penerimaan
- [ ] Minimal 2 template: `tipe36-v1` dan `tipe30-v1`
- [ ] Satu template bisa melahirkan 500 unit dalam < 5 detik
- [ ] Cermin horizontal menghasilkan geometri yang benar (tes visual)
- [ ] Diff antar versi template bisa ditampilkan (apa yang berubah)

## Catatan Teknis
Di deck, tampilkan ini sebagai animasi: **1 denah → 500 kotak unit menyala**. Itu satu slide
yang menjawab 25% bobot sendirian.
