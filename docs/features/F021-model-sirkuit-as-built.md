# F021 — Model Sirkuit & Jalur Kabel As-Built

**Domain:** Kelistrikan · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F001, F002 · **Dibutuhkan oleh:** F022, F023, F024, F025, F026, F028, F085
**Rubrik:** Orisinalitas 25% — **ini kartu orisinalitas utama produk**

## Masalah
**Tidak ada rumah subsidi di Indonesia yang punya dokumentasi as-built jalur kabel.** Akibatnya:
mau pasang AC, tukang menebak dan membobok dinding. Mau cari sumber korsleting, tidak ada peta.
Dan korsleting adalah penyebab **741 dari 1.467 kebakaran di Jakarta** (Jan–Sep 2026).

> Fitur ini yang membedakan kita dari seluruh pemain smart home. Tuya tidak tahu kabelmu lewat mana.

## Lingkup
**Termasuk:** model sirkuit, segmen kabel dengan koordinat 3D, titik beban, panel dan MCB,
spesifikasi kabel, riwayat perubahan instalasi.
**Tidak termasuk:** visualisasinya (F022), audit kepatuhan (F028).

## Model Data
```json
{
  "panel": { "id": "pnl-utama", "posisi": [0.3, 1.5, 0.1], "dayaTerpasangVA": 1300 },
  "sirkuit": [
    {
      "id": "c-dapur",
      "mcbAmpere": 10,
      "kabel": { "tipe": "NYM", "luasMm2": 2.5 },
      "segmen": [
        { "dari": [0.3,1.5,0.1], "ke": [0.3,2.6,0.1], "jalur": "dinding", "ruangan": "r-luar" },
        { "dari": [0.3,2.6,0.1], "ke": [4.2,2.6,0.1], "jalur": "plafon", "ruangan": "r-dapur" }
      ],
      "titikBeban": [
        { "id": "t-outlet-dapur-1", "jenis": "outlet", "posisi": [4.2,0.4,0.1], "vaNominal": 350 }
      ]
    }
  ]
}
```

## Aturan
1. Setiap segmen kabel punya koordinat 3D nyata, bukan garis skematik. Itu syarat agar F022
   bisa menampilkannya **di dinding yang benar**.
2. `jalur` boleh `dinding`, `plafon`, `lantai`, atau `tanam`. Ini menentukan cara tukang membobok.
3. Perubahan instalasi tidak menimpa data lama. Masuk ke riwayat (F081).
4. **Validasi silang MCB vs kabel.** Pemeriksaan paling berharga dan paling murah di
   seluruh produk: murni dari data, tanpa sensor dan tanpa menunggu baseline.
   Batas ada di `shared/src/kha.ts`. Ringkasnya (acuan praktik PUIL rumah tangga):

   | Luas kabel | MCB aman | MCB marginal | Contoh pelanggaran |
   |---|---|---|---|
   | 1,5 mm2 | <= 10A | 16A | 25A |
   | 2,5 mm2 | <= 16A | 20A | 32A |
   | 4 mm2 | <= 25A | 32A | 40A |

   > **Koreksi:** draf awal dokumen ini menulis *MCB 16A pada kabel 2,5 mm2 = pelanggaran*.
   > Itu salah. 16A pada 2,5 mm2 adalah **konfigurasi normal** untuk sirkuit outlet.
   > Kasus berbahaya yang nyata adalah **sirkuit penerangan 1,5 mm2 yang MCB-nya
   > dinaikkan penghuni dari 6-10A ke 16A atau lebih** agar tidak sering jeglek.
   > Ini sudah dibetulkan di kode dan diuji di `shared/src/unit.test.ts`.
5. Sirkuit tanpa titik beban dianggap data tidak lengkap, bukan sirkuit kosong.

## Kriteria Penerimaan
- [ ] Template tipe 36 punya minimal 3 sirkuit lengkap dengan jalur 3D
- [ ] Unit dengan override MCB naik ke 16A tanpa ganti kabel terdeteksi merah
- [ ] Setiap titik beban terpetakan ke ruangan yang benar
- [ ] Riwayat perubahan instalasi tersimpan, tidak menimpa

## Catatan Deck
Kalimat yang harus masuk slide 3: *tidak satu pun dari 9,9 juta rumah ini punya peta kabelnya.
Kami membuat peta itu sebagai bagian dari rumah, bukan sebagai dokumen yang hilang.*
