# F011 — Generator Geometri Prosedural

**Domain:** Geometri · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F001, F002, F003 · **Dibutuhkan oleh:** F012, F013, F014, F022
**Rubrik:** Skalabilitas 25%

## Masalah
Memodelkan rumah manual di Blender membunuh skalabilitas dan menghabiskan waktu yang tidak
kita punya. Rumah subsidi tipe 36 itu persegi dengan 4 sampai 5 ruangan — bentuk yang sangat
mudah digenerate dari denah 2D.

## Lingkup
**Termasuk:** ekstrusi dinding dari polygon ruangan, pembuatan lubang pintu dan jendela,
lantai, plafon, atap sederhana, kusen. Material dasar.
**Tidak termasuk:** perabot detail, aset dekoratif (pakai pustaka minimal, lihat F015).

## Algoritma
```
1. Baca unit (F003) -> resolve template + override -> denah final
2. Untuk setiap ruangan:
   a. polygon lantai -> mesh lantai pada y=0
   b. offset polygon -> mesh dinding, ekstrusi ke tinggiM
   c. mesh plafon pada y=tinggiM
3. Untuk setiap bukaan:
   a. cari dinding yang memuat posisi bukaan
   b. boolean subtract lubang sesuai lebar dan tinggi
   c. tambah kusen
4. Atap: ekstrusi amplop luar + kemiringan dari template
5. Terapkan cermin horizontal bila unit.cermin = true
6. Rotasi seluruh model sesuai orientasiUtaraDerajat
7. Hasil: satu scene graph bernama per ruangan (penting untuk F014 dan F015)
```

## Aturan
1. Node 3D **wajib** dinamai dengan `id` dari skema (`r-dapur`, `b-pintu-depan`). Overlay dan
   hotspot bergantung pada nama ini.
2. Geometri tidak pernah disimpan ke disk. Selalu digenerate ulang dari JSON. Kalau generate
   terlalu lambat, cache hasilnya — jangan pindah ke model manual.
3. Target: generate 1 unit < 100 ms di browser kelas menengah.
4. Low-poly disengaja. Target visual adalah **jelas dan cepat**, bukan fotorealistis.
5. Boolean operation yang gagal harus melempar error eksplisit, bukan menghasilkan lubang aneh.

## Kriteria Penerimaan
- [ ] Tipe 36 tergenerate utuh dari JSON, tanpa dinding bolong
- [ ] Unit dengan override kamar tambahan tergenerate benar
- [ ] Cermin horizontal benar secara visual
- [ ] Semua node punya nama sesuai id skema

## Catatan Teknis
Three.js + react-three-fiber. Untuk boolean, pertimbangkan menghindarinya: bikin dinding
sebagai **segmen terpisah** di sekitar bukaan. Lebih cepat, lebih stabil, tidak butuh CSG.
