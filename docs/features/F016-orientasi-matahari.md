# F016 — Orientasi, Matahari & Konteks Iklim

**Domain:** Geometri · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F011 · **Dibutuhkan oleh:** F051, F054, F056, F075
**Rubrik:** Dampak 25%, Keberlanjutan

## Masalah
Dua rumah dengan denah identik bisa berbeda beberapa derajat suhu hanya karena orientasinya
beda. Rekomendasi retrofit termal (F054) tidak bisa benar tanpa tahu arah hadap dan jalur
matahari. Ini juga yang membuat argumen *1 template, 500 unit berbeda nasib* jadi kuat.

## Lingkup
**Termasuk:** posisi matahari per jam dan tanggal untuk lintang Indonesia, jatuhnya bayangan,
paparan radiasi per dinding dan atap, sudut hadap bukaan.
**Tidak termasuk:** simulasi CFD aliran udara (terlalu berat, lihat F056 untuk pendekatan sederhana).

## Model Data
```json
{
  "unitId": "BTN-CLS01-A014",
  "lintang": -6.24,
  "bujur": 106.99,
  "orientasiUtaraDerajat": 135,
  "paparanHarian": {
    "atap": { "jamPaparanLangsung": 9.2, "indeksRadiasi": 0.94 },
    "dinding-barat": { "jamPaparanLangsung": 4.1, "indeksRadiasi": 0.71 },
    "dinding-timur": { "jamPaparanLangsung": 3.8, "indeksRadiasi": 0.58 }
  },
  "ruanganTerpapar": ["r-kamar-2", "r-dapur"]
}
```

## Aturan
1. Posisi matahari dihitung, tidak di-hardcode. Indonesia dekat ekuator, jadi variasi musiman
   kecil tapi perbedaan pagi-siang-sore besar.
2. **Atap adalah penerima panas dominan** di rumah tipe 36, bukan dinding. Bobot analisis
   harus mencerminkan itu — sesuai temuan riset bahwa insulasi atap adalah faktor paling menentukan.
3. Ruangan yang terpapar matahari barat sore ditandai sebagai prioritas retrofit.
4. Pemodelan bayangan bangunan tetangga opsional di Fase 3, tapi di cluster padat berpengaruh besar.
5. Slider waktu di UI: geser jam, bayangan dan heatmap ikut bergerak.

## Kriteria Penerimaan
- [x] Slider jam menggerakkan bayangan secara benar (vektor matahari dinamis diuji)
- [x] Dua unit dengan orientasi berbeda menghasilkan paparan atap berbeda (diuji)
- [x] Ruangan prioritas retrofit terdeteksi otomatis (ruangan sisi barat diuji)
- [x] Perhitungan tidak membuat frame rate turun di bawah 30 fps (perhitungan < 1 ms)

## Catatan Demo
Slider jam adalah demo yang sangat memuaskan secara visual: geser dari pagi ke sore, lihat
rumah memerah. Lalu nyalakan retrofit (F054) dan lihat warnanya turun.
