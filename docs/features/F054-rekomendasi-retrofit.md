# F054 — Rekomendasi Retrofit Termal

**Domain:** Kelayakhunian · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F016, F051 · **Dibutuhkan oleh:** F055, F095
**Rubrik:** Dampak 25%, Kelayakan Bisnis 15%, Keberlanjutan

## Masalah
Mengukur panas tanpa menawarkan jalan keluar hanya membuat penghuni tahu dia menderita.
Riset menyebut **cool roof dan insulasi atap sebagai faktor paling menentukan** kenyamanan
termal rumah subsidi tropis. Itu intervensi murah yang bisa distandarkan.

## Katalog Intervensi
| Intervensi | Biaya kasar | Perkiraan dampak | Syarat |
|---|---|---|---|
| Cool roof coating | rendah | turun 1–3 derajat C | atap metal/beton terpapar |
| Reflective foil bawah atap | rendah | turun 2–4 derajat C | ada rongga atap |
| Ventilasi rongga atap (ridge/turbin) | rendah | turun 1–3 derajat C | ada rongga atap |
| Insulasi glasswool/rockwool | sedang | turun 3–5 derajat C | ada plafon |
| Tambah bukaan ventilasi silang | sedang | tergantung orientasi | izin struktur |
| Shading jendela barat | rendah | turun 1–2 derajat C | ada paparan barat (F016) |

## Aturan
1. **Angka dampak adalah perkiraan dan wajib ditandai begitu.** Validasi nyata datang dari
   F055 pengukuran sebelum-sesudah. Jangan klaim presisi yang belum diukur.
2. Rekomendasi diurutkan berdasarkan **dampak per rupiah**, bukan dampak absolut.
3. Intervensi yang butuh izin struktur diberi tanda terpisah.
4. Unit dengan ventilasi dihapus penghuni (override F003) mendapat rekomendasi pemulihan
   ventilasi sebagai prioritas teratas.
5. Untuk developer, rekomendasi diagregasi jadi **paket standar per tipe rumah** — ini jalur
   bisnisnya: dipasang saat bangun, jauh lebih murah dari retrofit.

## Kriteria Penerimaan
- [ ] Rekomendasi berbeda untuk unit dengan orientasi berbeda
- [ ] Urutan berdasarkan dampak per rupiah
- [ ] Angka dampak ditandai sebagai perkiraan
- [ ] Agregasi paket standar per tipe rumah berfungsi

## Catatan Deck
Jembatan ke model bisnis: *BTN tidak perlu membeli perangkat. BTN perlu tahu unit mana yang
tidak layak huni, dan paket mana yang memperbaikinya dengan biaya terkecil.*
