# Risiko Aktif

Tinjau setiap Senin dan setiap kali ada perubahan. Urutkan dari paling mengancam.

| ID | Risiko | Dampak | Peluang | Mitigasi | Status |
|---|---|---|---|---|---|
| R01 | Komponen ESP32 tidak tiba sebelum hari ke-6 | **fatal** untuk F121 | sedang | **belanja hari ini**; pesan dari penjual lokal pengiriman cepat; pesan komponen ganda | 🔴 aktif |
| R02 | Kotak fisik belum jalan saat Live Pitching 7–11 Des | **fatal** untuk Kesiapan Wujud | sedang | target 6 Des bukan Januari; firmware dasar paralel dengan twin | 🔴 aktif |
| R03 | WiFi venue tidak bisa dipakai | tinggi | **tinggi** | softAP sebagai default, bukan fallback (F123 tingkat 1) | 🟡 termitigasi |
| R04 | LLM menggantung saat demo | tinggi | tinggi | intent lokal F102, batas waktu 4 detik | 🟡 termitigasi |
| R05 | Ruang lingkup melebar, tidak ada yang selesai | tinggi | **tinggi** | `scope-cut.md`, maksimal 3 fitur 🟨 sekaligus | 🔴 aktif |
| R06 | Tema fintech/IoT ramai, orisinalitas jatuh | tinggi | sedang | reframe K002, lapisan as-built K003, daftar pesaing di angka-validasi | 🟡 termitigasi |
| R07 | Frame rate rendah di laptop pameran | sedang | sedang | uji di laptop yang benar-benar dibawa, low-poly, batas 3 layer | 🟡 termitigasi |
| R08 | Angka termal belum dari sumber primer | sedang | tinggi | tarik PDF jurnal UIB sebelum deck; jangan pakai angka tanpa sumber | 🔴 aktif |
| R09 | Tim melebihi batas (3 vs 5 orang) | sedang | rendah | konfirmasi ke admin sebelum merekrut anggota ke-4 | 🟡 termitigasi |
| R10 | Pakta integritas materai terlambat | **fatal** administratif | rendah | kerjakan ~25 Nov, proses offline butuh waktu | 🔴 aktif |
| R11 | Klaim berlebihan dibantai juri teknis | tinggi | sedang | batas klaim di `referensi/regulasi.md`, hafalkan tabel larangan | 🟡 termitigasi |
| R12 | Satu node fisik rusak di pameran | tinggi | sedang | rakit **dua** unit, yang kedua sudah di-flash | 🟡 termitigasi |
| R13 | Demo menumpuk state setelah puluhan kali | sedang | tinggi | tombol reset < 3 detik (F122), uji 50 kali | 🟡 termitigasi |
| R14 | Pertanyaan juri soal POJK 29/2024 dan PDP | sedang | **tinggi** | slide batas hukum, matriks peran F009, `keamanan-data.md` | 🟡 termitigasi |
| R15 | Waktu habis karena memilih stack berat | tinggi | sedang | SQLite dan Mosquitto lokal; larangan di `arsitektur/stack.md` | 🟡 termitigasi |

## Risiko yang Sudah Ditutup
*(belum ada)*

## Aturan
1. Risiko 🔴 aktif dengan dampak fatal harus punya tindakan **hari ini**, bukan rencana.
2. Risiko yang tidak punya mitigasi konkret bukan risiko tercatat, itu kekhawatiran. Tulis
   mitigasinya atau hapus.
3. R01, R02, dan R10 adalah risiko administratif-fisik yang **tidak bisa diselesaikan dengan
   ngoding lebih cepat**. Itu yang paling sering membunuh proyek lomba.
