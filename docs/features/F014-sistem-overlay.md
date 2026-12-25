# F014 — Sistem Overlay & Toggle Layer

**Domain:** Geometri · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F011 · **Dibutuhkan oleh:** F022, F025, F051, F063, F092
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Twin membawa sembilan lapisan informasi di atas satu geometri. Tanpa sistem layer yang rapi,
semua tumpang tindih jadi bubur visual dan tidak ada yang terbaca.

## Lingkup
**Termasuk:** registry layer, toggle, urutan render, legenda otomatis, preset kombinasi layer.
**Tidak termasuk:** isi masing-masing layer (ada di fitur domainnya).

## Daftar Layer

| Layer | Isi | Fitur sumber |
|---|---|---|
| `kelistrikan` | jalur kabel, sirkuit, titik | F021, F022 |
| `beban` | heatmap beban per sirkuit | F025 |
| `keselamatan` | status gas, asap, api per ruangan | F031, F032 |
| `keamanan` | pintu, jendela, gerak | F041 |
| `termal` | heatmap suhu per ruangan | F051 |
| `udara` | kualitas udara | F053 |
| `air` | jalur pipa, aliran, kebocoran | F061, F063 |
| `energi` | konsumsi per titik | F071 |
| `perawatan` | komponen dengan jadwal atau tiket | F083, F084 |
| `perangkat` | titik perangkat + badge nyata/simulasi | F007 |

## Aturan
1. Maksimal **3 layer aktif** bersamaan. Lebih dari itu, UI menolak dan menyarankan preset.
   Pembatasan ini disengaja — mencegah bubur visual.
2. Layer `perangkat` selalu bisa aktif dan tidak dihitung dalam batas 3.
3. Setiap layer wajib punya legenda otomatis dengan satuan. Warna tanpa satuan tidak berarti.
4. Preset untuk demo: `Keselamatan` (keselamatan + perangkat), `Kelistrikan` (kelistrikan +
   beban + perangkat), `Kelayakhunian` (termal + udara + perangkat).
5. Urutan render tetap: geometri, lantai-overlay, dinding-overlay, titik, label.

## Kriteria Penerimaan
- [ ] 10 layer terdaftar dan bisa di-toggle
- [ ] Mencoba layer keempat ditolak dengan pesan yang membantu
- [ ] Legenda muncul otomatis dengan satuan benar
- [ ] 3 preset demo bisa dipanggil dengan 1 tombol atau hotkey

## Catatan Teknis
Hotkey untuk preset adalah penyelamat saat presentasi: `1` keselamatan, `2` kelistrikan,
`3` kelayakhunian. Jangan mencari menu di depan juri.
