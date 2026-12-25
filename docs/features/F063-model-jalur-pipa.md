# F063 — Model Jalur Pipa As-Built

**Domain:** Air & Sanitasi · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F001, F002 · **Dibutuhkan oleh:** F061, F062, F085, F086
**Rubrik:** Orisinalitas 25%

## Masalah
Sama seperti kabel: **tidak ada rumah subsidi yang punya peta jalur pipa**. Tukang yang mau
memperbaiki kebocoran membobok sambil menebak, dan sering memotong pipa lain atau kabel.

## Lingkup
**Termasuk:** segmen pipa dengan koordinat 3D, diameter, bahan, titik keluaran, jalur air
bersih dan air kotor, posisi septic tank dan sumur.
**Tidak termasuk:** perhitungan hidrolik.

## Model Data
```json
{
  "jalurPipa": [
    { "id": "p-bersih-utama", "jenis": "air_bersih", "diameterInci": 0.5, "bahan": "PVC",
      "segmen": [ { "dari": [0.2,0.3,0.0], "ke": [4.0,0.3,0.0], "jalur": "lantai", "ruangan": "r-dapur" } ],
      "keluaran": [ { "id": "o-keran-dapur", "jenis": "keran", "posisi": [4.0,0.9,0.1] } ] },
    { "id": "p-kotor-wc", "jenis": "air_kotor", "diameterInci": 4, "bahan": "PVC",
      "segmen": [], "menujuSeptic": "st-01" }
  ],
  "septicTank": { "id": "st-01", "posisi": [6.5,-1.2,0.0], "volumeM3": 1.2, "jenis": "konvensional" },
  "sumberAir": { "jenis": "sumur_gali", "posisi": [1.0,-3.0,0.0] }
}
```

## Aturan
1. Posisi **septic tank dan sumber air wajib** ada, karena jadi input validator jarak SNI (F065).
2. Jalur air bersih dan air kotor dipisah dan diwarnai beda di overlay (F014).
3. Volume septic tank disimpan, karena keluhan terdokumentasi adalah **septic tank terlalu kecil**.
4. Segmen pipa punya koordinat 3D nyata, sama seperti kabel (F021), agar overlay akurat.
5. Bila posisi septic atau sumur tidak diketahui, isi `null` dan tandai sebagai data kurang —
   jangan diisi perkiraan, karena F065 akan menghasilkan kesimpulan hukum yang salah.

## Kriteria Penerimaan
- [ ] Template punya jalur pipa bersih dan kotor lengkap
- [ ] Posisi septic dan sumur tersimpan
- [ ] Overlay membedakan air bersih dan air kotor
- [ ] Data `null` ditandai kurang, tidak diperkirakan
