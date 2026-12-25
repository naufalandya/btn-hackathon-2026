# F026 — Simulasi Korsleting & Lokalisasi Titik

**Domain:** Kelistrikan · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F021, F022, F024, F111 · **Dibutuhkan oleh:** F122
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%, Dampak 25%

## Masalah
Kita tidak bisa membakar rumah di pameran. Tapi kita harus menunjukkan perbedaan antara
*ada masalah di rumah ini* dan *masalahnya di segmen kabel ini, 2,6 m dari panel, di plafon dapur*.
Perbedaan itu adalah seluruh nilai lapisan as-built.

## Lingkup
**Termasuk:** injeksi kejadian korsleting pada segmen tertentu, propagasi efek, lokalisasi
berbasis topologi, visualisasi, narasi diagnosis.
**Tidak termasuk:** mitigasi otomatis (F036).

## Alur Simulasi
```
1. Pilih segmen kabel target (klik di overlay F022)
2. Mesin skenario (F111) menyuntik pola: arus lonjak -> osilasi -> drop tegangan
3. F024 mendeteksi pola, menghasilkan temuan dengan keyakinan
4. Lokalisasi: topologi sirkuit (F021) + titik beban yang ikut terpengaruh
   -> perkirakan segmen mana yang bermasalah
5. Twin menyorot segmen tersebut, meredupkan sisanya
6. Chatbot (F105) menarasikan: segmen, ruangan, jarak dari panel, dugaan, tindakan
7. Rantai eskalasi (F034) berjalan
```

## Aturan
1. Lokalisasi **berbasis topologi dan beban**, bukan tebakan. Kalau titik beban di ujung
   sirkuit masih normal sementara yang di tengah terganggu, segmennya ada di antara keduanya.
2. Presisi lokalisasi dinyatakan sebagai **rentang segmen**, bukan satu titik pasti. Jangan
   mengklaim presisi yang tidak dimiliki.
3. Narasi wajib menyertakan **jarak dari panel dalam meter** dan **jalur** (dinding/plafon/lantai),
   karena itu yang dibutuhkan tukang.
4. Skenario ini harus bisa dipicu dalam 1 klik atau 1 hotkey saat demo.
5. Simulasi selalu diberi badge biru (F007). Tidak ada pengecualian.

## Kriteria Penerimaan
- [x] Pilih segmen, picu skenario, segmen itu tersorot dalam < 5 detik
- [x] Narasi menyebut ruangan, jarak dari panel, dan jalur kabel
- [x] Lokalisasi dinyatakan sebagai rentang, bukan titik absolut
- [x] Bisa dipicu dengan 1 hotkey (`L`)

## Catatan Implementasi (sesi 6)

**Alur di spec diubah di satu titik, dan ini perubahan yang penting.**

Alur aslinya mengandaikan F024 bisa menyebut sirkuit dari sensor. Ternyata tidak
bisa: template `tipe36-v1` hanya punya **satu slot berkapabilitas `listrik`**,
yaitu `s-panel`. Satu titik ukur mengukur seluruh rumah, bukan per sirkuit. Jadi
pembagian kerjanya sebenarnya:

| Sumber | Yang bisa dikatakan |
|---|---|
| sensor di panel | "ada pola arcing di rumah ini" — bentuk gelombang, bukan lokasi |
| laporan penghuni | "lampu kamar kedip, kulkas mati" — titik beban mana |
| **as-built** | "berarti segmen ini, 4,05–6,85 m dari panel, di dinding kamar 1" |

Lapisan as-built yang mengubah satu jadi yang lain. Itu memperkuat tesis produk,
bukan melemahkannya: pesaing tidak bisa menyusul dengan sensor yang lebih mahal.

**Konsekuensi untuk klaim:** keyakinan tidak pernah di atas `sedang`, dan diuji
begitu. Pola di panel saja tidak pernah menunjuk segmen — skenario
`korsleting-tanpa-laporan` ada khusus untuk memaksa sistem mengakui batas itu.

**Kenapa sorotan tetap di bawah 5 detik** walau pola panel butuh belasan detik
sampel: lokalisasi berdiri di atas as-built + laporan beban, yang sudah ada
sejak detik pertama. Pola panel datang belakangan dan tugasnya hanya menaikkan
keyakinan dari `rendah` ke `sedang`.

**Berkas:** `shared/src/topologi.ts` (topologi + lokalisasi, murni),
`server/src/listrik.ts` (pola panel + diagnosa), `app/src/Kabel.tsx` (sorot
segmen, redupkan sisanya), skenario `korsleting-cabang-kamar` dan
`korsleting-tanpa-laporan`.

**Uji:** 12 test di `shared/src/topologi.test.ts` + 10 di
`server/src/listrik.test.ts`. Yang terkuat adalah uji menyeluruh: untuk SETIAP
segmen di setiap sirkuit, bangkitkan bukti yang konsisten dengan gangguan di
segmen itu, lalu pastikan rentang yang dilaporkan selalu memuatnya.

## Catatan Demo
Kalimat penutup skenario ini: *tanpa peta kabel, yang kamu tahu cuma rumahnya bermasalah.
Dengan peta kabel, tukangnya tahu harus membobok di mana.*
