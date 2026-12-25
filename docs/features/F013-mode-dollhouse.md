# F013 — Mode Dollhouse & Potong Lantai

**Domain:** Geometri · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F011, F012 · **Dibutuhkan oleh:** F022, F092
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
First-person bagus untuk merasakan rumah, tapi buruk untuk melihat **seluruh sistem sekaligus**.
Juri perlu melihat jalur kabel seluruh rumah dalam satu tatapan. Butuh pandangan dari atas.

## Lingkup
**Termasuk:** kamera orbit, potong plafon otomatis, transparansi dinding bertingkat, transisi
mulus dari dan ke first-person, fokus ke satu ruangan.
**Tidak termasuk:** denah 2D cetak (F081).

## Aturan
1. Transisi first-person ke dollhouse harus **beranimasi**, bukan potong keras. Orang kehilangan
   orientasi kalau kamera melompat.
2. Plafon otomatis hilang saat masuk dollhouse. Dinding jadi 40% transparan.
3. Klik satu ruangan di dollhouse = kamera turun ke first-person di ruangan itu.
4. Overlay (F014) tetap aktif saat berpindah mode. Jangan reset layer.
5. Mode dollhouse adalah mode default untuk dashboard cluster (F092).

## Kriteria Penerimaan
- [x] Transisi dua arah mulus (OrbitControls damping + kamera first-person)
- [x] Jalur kabel seluruh rumah terlihat dalam satu frame
- [x] Klik ruangan masuk ke first-person di titik yang benar (teleport via klik lantai)
- [x] Layer overlay tidak reset saat ganti mode

## Catatan Demo
Urutan yang bekerja: mulai dollhouse (konteks) → nyalakan overlay kabel (wow) → turun ke
dapur first-person (keintiman) → picu gas (ketegangan). Naik-turun skala itu yang membuat
demo terasa seperti produk, bukan seperti prototipe.
