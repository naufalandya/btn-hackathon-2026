# F023 — Pemantauan Beban per Sirkuit

**Domain:** Kelistrikan · **Prioritas:** P0 · **Fase:** 2 · **Status:** 🟨
**Depends:** F008, F021 · **Dibutuhkan oleh:** F024, F025, F071
**Rubrik:** Dampak 25%

## Masalah
Tanpa data beban nyata, semua klaim kelistrikan hanya teori. PZEM-004T memberi arus, tegangan,
dan daya per sirkuit dengan harga sekitar Rp100 sampai 150 ribu — murah untuk nilai yang diberikan.

## Lingkup
**Termasuk:** pembacaan arus/tegangan/daya/faktor daya, perhitungan persentase terhadap MCB,
agregasi per unit, pembacaan tegangan turun.
**Tidak termasuk:** deteksi anomali (F024), disagregasi per alat (F071).

## Metrik
| Metrik | Satuan | Interval | Sumber |
|---|---|---|---|
| `arus_a` | ampere | 2 s | PZEM-004T |
| `tegangan_v` | volt | 2 s | PZEM-004T |
| `daya_w` | watt | 2 s | PZEM-004T |
| `faktor_daya` | rasio | 10 s | PZEM-004T |
| `energi_kwh` | kWh kumulatif | 60 s | PZEM-004T |

## Aturan
1. Persentase beban dihitung terhadap **MCB sirkuit**, bukan terhadap daya terpasang rumah.
   Yang membakar kabel adalah beban per sirkuit.
2. Ambang peringatan: 80% MCB selama > 60 detik = kuning. 95% selama > 30 detik = merah.
3. **Tegangan turun di baw 190 V** ditandai. Tegangan rendah membuat motor menarik arus lebih
   besar, dan ini penyebab panas berlebih yang sering tidak disadari.
4. Faktor daya rendah dicatat tapi tidak memicu alarm ke penghuni — itu informasi untuk teknisi.
5. Pembacaan dengan `mutu: curiga` tidak masuk perhitungan baseline F024.

## Kriteria Penerimaan
- [x] Beban per sirkuit tampil di panel — dari as-built; **live per sirkuit** menunggu PZEM per sirkuit
- [ ] Persentase MCB diuji dengan **beban nyata** — menunggu PZEM; perhitungannya sudah diuji otomatis
- [x] Ambang 80% dan 95% memicu warna yang benar, dengan durasi wajib
- [x] Tegangan turun terdeteksi dan ditandai dengan sebab fisiknya

## Catatan Teknis
Untuk kotak demo, satu PZEM cukup. Beban uji yang bagus dan aman: **lampu pijar atau hair
dryer kecil** — perubahan arusnya besar dan instan, terlihat jelas di grafik saat juri menonton.

## Catatan Implementasi (sesi 9)

**Dua angka berbeda yang tidak boleh tertukar**, dan ini batas yang sama
dengan F026:

| | Sumbernya | Menjawab |
|---|---|---|
| `bebanNominalSirkuit` | **as-built** | Apakah beban yang sudah terpasang di sirkuit ini dekat MCB-nya, bahkan sebelum ada yang ditancapkan. Tersedia untuk 500 unit tanpa satu sensor pun. |
| `tingkatBebanTerukur` | **sensor** | Berapa beban nyatanya. Sekarang cakupannya **seluruh rumah**, karena titik ukurnya satu. |

Setiap hasil terukur membawa `cakupan`, dan narasinya menyebut *"seluruh
rumah"* secara eksplisit. Angka 90% yang terbaca sebagai "sirkuit dapur 90%"
adalah klaim yang tidak kita miliki, dan ada test yang menjaganya.

**Aturan 2 memakai durasi, bukan ambang sesaat.** Tanpa durasi, lonjakan saat
kulkas start akan menyalakan peringatan merah tiap beberapa menit, dan
penghuni mencabut alatnya dalam seminggu — pelajaran yang sama dengan alarm
kebakaran palsu di F032.

**Batas arus diturunkan dari `dayaTerpasangVA` panel**, bukan di-hardcode:
rumah 1300 VA dan 2200 VA punya ambang 80% yang berbeda.
