# F082 — Manajemen Aset & Komponen

**Domain:** Perawatan · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F001, F081 · **Dibutuhkan oleh:** F083, F084
**Rubrik:** Kelayakan Bisnis 15%

## Implementasi
- Modul: [`shared/src/perawatan.ts`](../../shared/src/perawatan.ts)
- Pengujian: [`shared/src/perawatan.test.ts`](../../shared/src/perawatan.test.ts) (F082 aturan 1-5)
- Fungsi: `evaluasiKesehatanAset`, `hitungUsiaAsetBulan`

## Masalah
Rumah adalah kumpulan komponen dengan usia pakai berbeda: pompa air 5 tahun, MCB 10 tahun,
sensor gas 2 tahun, cat 3 tahun, atap 15 tahun. Tanpa daftar aset, perawatan selalu reaktif
dan selalu lebih mahal.

## Model Data
```json
{
  "aset": [
    { "id": "a-pompa-01", "jenis": "pompa_air", "ruangan": "r-luar",
      "merek": "generik", "dipasang": "2024-03-20", "usiaPakaiBulan": 60,
      "statusKondisi": "baik", "biayaGantiKasar": 450000 },
    { "id": "a-sensor-gas-01", "jenis": "sensor_gas", "ruangan": "r-dapur",
      "dipasang": "2026-12-01", "usiaPakaiBulan": 24, "statusKondisi": "baik" }
  ]
}
```

## Aturan
1. Setiap aset punya **posisi di twin**, bukan hanya baris di tabel. Klik pompa di 3D, lihat
   usia dan jadwalnya.
2. Usia pakai adalah **default per jenis** yang bisa ditimpa per unit. Pompa di daerah air
   keras lebih cepat rusak.
3. Status kondisi bisa diperbarui dari tiga sumber: laporan penghuni, temuan tukang, dan data
   sensor (misalnya pompa yang makin sering nyala, dari F072).
4. Aset yang melewati usia pakai tidak otomatis dinyatakan rusak, tapi masuk daftar pengawasan.
5. Sensor keselamatan (gas, asap) punya prioritas tertinggi dalam daftar penggantian, karena
   kegagalannya menciptakan rasa aman palsu (F037).

## Kriteria Penerimaan
- [x] Aset punya posisi dan bisa diklik di twin
- [x] Usia pakai default bisa ditimpa per unit
- [x] Status kondisi bisa diperbarui dari data sensor
- [x] Sensor keselamatan diprioritaskan di daftar penggantian
