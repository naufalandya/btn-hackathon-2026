# F127 — Peta Kompleks & Pengelompokan Admin

**Domain:** Portofolio · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F091, F092, F009 · **Dibutuhkan oleh:** -

## Masalah
Dashboard grid F092 menjawab "unit mana yang bermasalah", tapi tidak menjawab "di mana secara
spasial, dan bagaimana mengelompokkannya untuk operasional harian pengelola" (RT/RW, jalur
ronda, giliran perawatan). Tanpa peta yang bisa ditata, 500 unit tetap jadi grid abstrak yang
tidak mencerminkan bagaimana pengelola sebenarnya berpikir tentang kompleksnya.

## Lingkup
**Termasuk:** tata letak spasial yang bisa digeser (bukan koordinat bumi), pengelompokan unit
jadi "kelompok" bernama, kondisi rumah (listrik/termal/sanitasi) sebagai warna — SATU sumber
data dengan dashboard grid F092, supaya dua tampilan tidak pernah berbeda jawaban.
**Tidak termasuk:** data kamera atau perilaku penghuni (F009 aturan 1 berlaku penuh — peta ini
TIDAK PERNAH membaca `kamera.ts` atau sejenisnya), koordinat GPS asli (itu `Alamat.lintang/bujur`
yang dipakai F016, bukan tata letak tampilan ini).

## Aturan
1. Warna kondisi per unit memakai `tingkatTerburuk` yang SAMA dengan grid F092 — tidak ada
   perhitungan kondisi kedua yang bisa diam-diam berbeda.
2. Peta ini secara struktural tidak punya jalur ke data kamera: `shared/src/peta.ts` tidak
   mengimpor apa pun dari `kamera.ts`, dan komponennya tidak membaca `unit.kamera`.
3. Menata layout dan membuat kelompok memakai gerbang `baca_portofolio` yang sama dengan
   siapa saja yang boleh melihat agregat (`pengelola`, `developer`, `bank`, `admin`) —
   bukan aturan baru yang terpisah dari matriks peran F009.
4. `penghuni`/`tukang` tetap bisa MELIHAT peta (datanya sudah publik lewat grid F092), tapi
   tidak bisa menggeser unit atau membuat kelompok.
5. Klik dua kali di peta membuka twin unit itu — satu aksi, konsisten dengan aturan 2 F092.

## Kriteria Penerimaan
- [x] Warna peta identik dengan warna grid untuk unit yang sama
- [x] Tidak ada import dari modul kamera di `peta.ts` atau `PetaKompleks.tsx`
- [x] Peran tanpa `baca_portofolio` tidak bisa menggeser atau membuat kelompok
- [x] Kelompok menggambar kotak pembungkus yang benar untuk anggotanya
- [x] Layout tersimpan lintas sesi (disimpan di localStorage browser & di-hydrate saat reload)
