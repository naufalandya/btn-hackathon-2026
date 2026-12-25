# F024 — Deteksi Anomali Kelistrikan

**Domain:** Kelistrikan · **Prioritas:** P0 · **Fase:** 2 · **Status:** ✅
**Depends:** F008, F023 · **Dibutuhkan oleh:** F025, F026, F093, F105
**Rubrik:** Dampak 25%, Orisinalitas 25%

## Masalah
Ambang statis tidak cukup. Rumah yang biasa menarik 300 W lalu tiba-tiba 320 W tidak menarik,
tapi rumah yang polanya berubah bentuk — berosilasi, ada lonjakan pendek berulang — sedang
memberi tanda. Baseline per rumah inilah lapisan IT yang tidak dimiliki perangkat konsumen.

## 🚨 Batas Klaim — WAJIB DIPATUHI
| ❌ Jangan bilang | ✅ Bilang |
|---|---|
| Mencegah korsleting | Peringatan dini anomali beban dan pola arcing |
| Mendeteksi arc fault | Mendeteksi penyimpangan dari baseline per sirkuit |
| Menggantikan MCB/ELCB | Melengkapi proteksi yang ada dengan lapisan telemetri |

AFDD sungguhan adalah perangkat tersertifikasi dan mahal. **Kita bukan AFDD.** Juri berlatar
teknik akan menguji ini, dan jawaban yang jujur menaikkan nilai.

## Lingkup
**Termasuk:** pembelajaran baseline per sirkuit, deteksi penyimpangan, klasifikasi pola,
tingkat keyakinan, penekanan alarm palsu.
**Tidak termasuk:** pemutusan otomatis (F027, F036).

## Pola yang Dideteksi
| Pola | Ciri | Dugaan | Keyakinan |
|---|---|---|---|
| `lonjakan_berulang` | spike pendek < 1 s, berulang > 5x/menit | sambungan longgar | sedang |
| `osilasi_arus` | arus naik-turun tanpa perubahan beban | kontak tidak stabil | sedang |
| `beban_melebihi_mcb` | > 95% MCB berkelanjutan | kelebihan beban | tinggi |
| `mcb_tidak_sesuai_kabel` | data as-built (F021) | instalasi berbahaya | tinggi |
| `tegangan_anjlok_berbeban` | drop > 15% saat beban naik | kabel undersized atau panjang | sedang |
| `konsumsi_hantu` | beban > 0 saat rumah kosong (F044) | alat lupa dimatikan atau bocor | rendah |

## Aturan
1. Baseline butuh minimal **72 jam** data sebelum deteksi aktif. Sebelum itu, hanya ambang statis.
2. Setiap temuan membawa **tingkat keyakinan**, dan UI tidak boleh menampilkan temuan keyakinan
   rendah sebagai alarm.
3. Temuan `mcb_tidak_sesuai_kabel` berasal dari **data, bukan sensor** — dan ini temuan paling
   kuat sekaligus paling murah yang kita miliki. Tidak butuh menunggu 72 jam.
4. Alarm yang sama tidak diulang dalam 1 jam, tapi tetap dicatat frekuensinya.
5. Semua temuan bisa ditandai penghuni sebagai *ini normal*, dan sistem belajar dari itu.

## Kriteria Penerimaan
- [x] Baseline terbentuk dari data simulasi 72 jam (dipercepat lewat F113, hotkey `H`)
- [x] 6 pola bisa dipicu lewat skenario (lonjakan_berulang, osilasi_arus, beban_melebihi_mcb, mcb_tidak_sesuai_kabel, tegangan_anjlok_berbeban, konsumsi_hantu)
- [x] Temuan keyakinan rendah tidak tampil sebagai alarm; keyakinan dinyatakan dalam kata
- [x] Teks UI tidak pernah memakai frasa terlarang — `npm run check:frasa`, nol pelanggaran

## Catatan Implementasi (sesi 9)

**Bug statistik yang layak diingat.** Versi pertama `periksaPenyimpangan`
memakai simpangan baku **seluruh jendela** sebagai pembagi z-skor. Itu membuat
deteksinya tumpul, karena simpangan seluruh jendela didominasi oleh pola
hariannya sendiri — 1,0 A siang versus 3,2 A malam — bukan oleh derau di dalam
satu jam. Akibatnya arus 3,3 A pada tengah hari, lebih dari tiga kali kebiasaan
jam itu, **lolos sebagai normal**.

Pembagi yang benar adalah simpangan **di dalam jam itu sendiri**. Setelah
diperbaiki, bacaan yang sama berperilaku seperti seharusnya:

| Bacaan | Jam 20 (biasanya 3,1 A) | Jam 12 (biasanya 1,1 A) |
|---|---|---|
| 3,2 A | normal | **menyimpang**, kemungkinan besar |

Itulah lapisan yang tidak dimiliki perangkat konsumen, dan sekarang bisa
diperagakan: tekan `H` untuk membangkitkan 80 jam riwayat, dan baselinenya
terbentuk seketika.

Ada batas bawah simpangan per jam (5% rata-rata jam itu, minimum 0,05 A).
Tanpa itu, jam yang sangat tenang akan menghasilkan z-skor raksasa dari selisih
sebatas resolusi sensor.

**Aturan 1 ditegakkan, bukan dilonggarkan:** di bawah 72 jam, `siap` bernilai
false dan `periksaPenyimpangan` mengembalikan `null` — bukan angka yang
terlihat meyakinkan dari data dua jam. Status itu juga **diucapkan** di UI dan
di chat, bukan disembunyikan.
