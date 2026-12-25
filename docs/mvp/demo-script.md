# Skrip Demo — Hafalkan Ini

> Fitur terkait: F122. Dokumen ini untuk **dilatih**, bukan dibaca sekali.

## Skrip Utama 90 Detik

| Detik | Aksi | Hotkey | Kalimat yang diucapkan |
|---|---|---|---|
| 0–10 | Twin terbuka, dollhouse | `0` | Ini rumah subsidi tipe 36. Yang hijau perangkat nyata di meja ini, yang biru tersimulasi, dan protokolnya identik. |
| 10–25 | Overlay kabel, masuk dapur | `2` | Tidak satu pun rumah subsidi punya dokumentasi jalur kabel. Ini yang kami buat jadi bagian dari rumah. |
| 25–40 | Chat: `tutup garasi` | — | *(tunggu servo bergerak, diam saja, biarkan juri melihat)* |
| 40–60 | Pemantik gas ke sensor | — | *(buzzer bunyi, twin merah)* Sirkuit dapur diputus otomatis. Penerangan tidak, karena orang butuh melihat untuk keluar. |
| 60–75 | Skenario korsleting | `4` | 741 dari 1.467 kebakaran Jakarta tahun ini diduga karena listrik. Tanpa peta kabel, yang kamu tahu cuma rumahnya bermasalah. |
| 75–90 | Zoom ke 500 unit | `9` | Ini yang dibeli BTN. Bukan satu rumah, tapi kesehatan seluruh agunan Rp552 triliun. |

**Inti demo: detik 25–60.** Kalau juri buru-buru, jalankan hanya itu.

## Demo Tambahan (bila juri tertarik)

### Demo kejujuran (30 detik) — paling berkesan
Perintahkan `tutup garasi`, lalu **tahan lengan servo dengan tangan**. Twin berubah kuning,
chatbot bilang *perintah dikirim, belum terkonfirmasi*.
> Kalimat: *sistem ini tahu kalau dirinya gagal. Twin menampilkan yang dilaporkan perangkat,
> bukan yang kita perintahkan.*

### Demo offline (20 detik) — memenangkan insinyur
**Cabut kabel WiFi**, lalu picu sensor gas. Buzzer tetap bunyi.
> Kalimat: *keputusan keselamatan ada di perangkat, bukan di server. Kebocoran gas sering
> terjadi justru saat listrik mati.*

### Demo MCB salah (15 detik) — termurah, terkuat
Hotkey skenario `listrik-mcb-salah`. Sirkuit berkedip merah walau beban nol.
> Kalimat: *ini tidak butuh sensor dan tidak butuh menunggu. Datanya saja sudah menunjukkan
> instalasi yang berbahaya.*

### Demo alarm palsu (20 detik) — menunjukkan kedewasaan
Hotkey `intrusi-palsu-hewan`. Sistem **tidak** berbunyi.
> Kalimat: *alarm palsu membunuh adopsi. Penghuni akan mencabut alat yang berbunyi tanpa sebab
> dalam seminggu, jadi kami uji yang tidak boleh berbunyi.*

## Aturan Presentasi
1. **Diam saat servo bergerak.** Jangan menarasikan. Biarkan benda fisik bicara.
2. Sebut *hijau nyata, biru tersimulasi* di 10 detik pertama, **sebelum** juri bertanya.
3. Jangan pernah pakai kata *mencegah korsleting* atau *smart home*. Lihat `referensi/regulasi.md`.
4. Kalau hardware gagal: katakan apa adanya, pindah ke mode simulasi penuh, lanjut.
5. Latih dengan **tangan kiri memegang kotak dan mikrofon**. Semua kendali dengan mouse saja.
6. Skrip ini tercetak dan ada di meja. Hari ketiga Expo, ingatanmu tidak bisa diandalkan.
