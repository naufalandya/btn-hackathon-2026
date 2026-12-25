# F044 — Mode Rumah

**Domain:** Keamanan · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F006, F041 · **Dibutuhkan oleh:** F041, F047, F072
**Rubrik:** Dampak 25%

## Masalah
Perilaku yang sama berarti berbeda tergantung konteks. Gerak di ruang tamu pukul 14:00 saat
penghuni kerja adalah intrusi. Gerak yang sama pukul 20:00 adalah hidup normal. Tanpa mode,
sistem akan penuh alarm palsu dan dicabut penghuni dalam sebulan.

## Mode
| Mode | Pemicu | Efek |
|---|---|---|
| `di_rumah` | manual atau pola gerak | intrusi nonaktif, kenyamanan aktif |
| `pergi` | manual, jadwal, atau tidak ada gerak > 45 menit | intrusi aktif, konsumsi hantu dipantau (F072) |
| `tidur` | manual atau jadwal | intrusi aktif sebagian, ambang CO diperketat (F033) |
| `liburan` | manual dengan tanggal | intrusi penuh, semua anomali konsumsi dicurigai |
| `renovasi` | manual dengan tanggal | alarm debu dan gerak dilonggarkan, akses tukang aktif |

## Aturan
1. Mode bisa diubah manual, dan **manual selalu menang** atas deteksi otomatis sampai
   dikembalikan ke otomatis.
2. Mode `renovasi` penting dan sering dilupakan: tanpa ini, renovasi memicu puluhan alarm palsu.
3. Mode `pergi` tidak pernah menonaktifkan deteksi gas, kebakaran, atau CO. Keselamatan tidak
   pernah tunduk pada mode.
4. Perpindahan mode dicatat sebagai event (F008) karena jadi konteks untuk semua deteksi.
5. Mode ditampilkan jelas di UI utama. Penghuni harus selalu tahu rumahnya sedang dalam mode apa.

## Kriteria Penerimaan
- [ ] 5 mode berfungsi dan mengubah perilaku deteksi
- [ ] Mode `renovasi` menekan alarm gerak tapi tidak alarm gas
- [ ] Mode manual mengalahkan deteksi otomatis
- [ ] Perpindahan mode tercatat di linimasa (F045)
