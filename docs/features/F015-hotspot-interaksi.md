# F015 — Hotspot & Interaksi Objek

**Domain:** Geometri · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F011, F012 · **Dibutuhkan oleh:** F043, F085, F101
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Twin yang hanya bisa dilihat adalah viewer. Twin yang bisa **disentuh** adalah konsol operasi.
Perbedaan itu yang menentukan penilaian.

## Lingkup
**Termasuk:** titik interaktif pada perangkat, sakelar, outlet, keran, panel listrik, pintu.
Panel detail saat diklik. Aksi langsung dari panel.
**Tidak termasuk:** perintah via bahasa alami (F104).

## Jenis Hotspot

| Jenis | Aksi | Hasil |
|---|---|---|
| Perangkat sensor | lihat | panel: metrik live, badge sumber, grafik 1 jam |
| Perangkat aktuator | lihat + kendali | tombol aksi, status desired vs reported |
| Titik listrik | lihat | sirkuit induk, beban, riwayat anomali |
| Panel MCB | lihat + kendali | daftar sirkuit, pemutusan (F027) |
| Pintu / jendela | lihat + kendali | status terbuka/tertutup/terkunci |
| Keran / pipa | lihat | aliran, kebocoran terdeteksi |
| Komponen fisik | lihat | usia, jadwal perawatan, tiket terbuka |

## Aturan
1. Hotspot punya indikator visual **permanen** (titik kecil), bukan hanya muncul saat hover.
   Di pameran, juri tidak akan menyapu mouse mencari-cari.
2. Panel detail muncul di sisi layar, **tidak menutupi** titik yang diklik.
3. Setiap aksi aktuator dari panel melewati F107 (pagar keamanan) dan F006 (shadow).
4. Hotspot perangkat menampilkan badge nyata/simulasi (F007) di dalam panelnya.
5. Jumlah hotspot per ruangan dibatasi agar tidak jadi kembang api. Gabungkan yang sejenis.

## Kriteria Penerimaan
- [ ] Semua slot perangkat punya hotspot
- [ ] Klik hotspot garasi menggerakkan servo fisik (via F043)
- [ ] Panel tidak menutupi objek yang diklik
- [ ] Grafik 1 jam muncul di panel sensor, dengan penanda sumber data
