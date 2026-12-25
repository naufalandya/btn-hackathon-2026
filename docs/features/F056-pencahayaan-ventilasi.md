# F056 — Pencahayaan Alami & Ventilasi

**Domain:** Kelayakhunian · **Prioritas:** P2 · **Fase:** 3 · **Status:** ✅
**Depends:** F016, F053 · **Dibutuhkan oleh:** F052
**Rubrik:** Keberlanjutan, Dampak 25%

## Masalah
Rumah tipe 36 sering punya kamar tanpa jendela ke luar, atau jendela yang tertutup saat
penghuni menambah bangunan. Akibatnya lampu menyala sepanjang hari (biaya listrik) dan udara
tidak bergerak (kelembapan, jamur, akumulasi gas).

## Lingkup
**Termasuk:** rasio bukaan terhadap luas lantai per ruangan, potensi ventilasi silang,
estimasi pencahayaan alami per jam, dampak override penghuni.
**Tidak termasuk:** simulasi CFD.

## Aturan
1. Hitung **rasio luas bukaan terhadap luas lantai** per ruangan. Ruangan di bawah ambang
   ditandai. Ini pemeriksaan sederhana dari data denah, tanpa sensor.
2. **Ventilasi silang** butuh minimal dua bukaan pada dinding berbeda arah. Ruangan dengan
   satu bukaan ditandai meski rasionya cukup.
3. Override yang menutup bukaan (F003) langsung menurunkan skor dan memicu catatan risiko
   gabungan: termal (F051) + gas (F031) + jamur (F053).
4. Estimasi pencahayaan pakai posisi matahari (F016), bukan nilai tetap.
5. Rekomendasi hanya tindakan fisik yang realistis bagi MBR: buka ventilasi atas pintu,
   pasang roster, tambah exhaust kecil.

## Kriteria Penerimaan
- [x] Rasio bukaan terhitung per ruangan dari denah (diuji otomatis)
- [x] Ruangan tanpa ventilasi silang ditandai (diuji otomatis)
- [x] Menutup bukaan menurunkan skor dan memicu catatan risiko gabungan (diuji)
- [x] Estimasi pencahayaan mengikuti jam (diuji otomatis)
