# F102 — Kamus Intent Lokal (Offline)

**Domain:** Chatbot · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F103 · **Dibutuhkan oleh:** F104, F122, F123
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
**Internet di venue pameran sering kacau.** Kalau panggilan LLM menggantung 20 detik saat juri
sedang mencoba, itu merusak lebih parah daripada tidak punya chatbot sama sekali.

Solusinya: **pencocokan intent lokal untuk perintah demo-kritis**, dengan LLM sebagai lapisan
di atasnya — bukan sebagai satu-satunya jalan.

## 8 Intent Demo-Kritis (wajib jalan tanpa internet)
| Intent | Contoh ucapan | Tujuan |
|---|---|---|
| `status_keselamatan` | rumah aman nggak, cek keamanan | ringkasan status |
| `tutup_garasi` | tutup garasi, tutup pintu garasi | F043 |
| `buka_garasi` | buka garasi | F043 |
| `cek_listrik` | cek listrik, beban listrik berapa | F023 |
| `cek_suhu` | panas nggak, suhu berapa | F051 |
| `cek_kebocoran` | ada kebocoran nggak | F062 |
| `matikan_sirkuit` | matikan listrik dapur | F027 |
| `jelaskan_alarm` | kenapa alarm bunyi, ada apa | F105 |

## Aturan
1. Pencocokan lokal memakai kata kunci dan sinonim bahasa Indonesia **termasuk bentuk informal**
   (nggak, gak, udah, cek, matiin, nyalain). Juri dan penghuni tidak bicara formal.
2. Urutan: **intent lokal dulu**. Kalau cocok dengan keyakinan tinggi, jangan panggil LLM sama
   sekali. Lebih cepat, dan tidak bisa gagal.
3. LLM hanya dipakai untuk pertanyaan di luar 8 intent, dengan **batas waktu 4 detik** dan
   fallback ke pesan jelas bila lewat.
4. Semua 8 intent wajib bisa dijalankan dengan internet dicabut. Ini diuji sebelum pameran.
5. Jangan pernah membuat demo bergantung pada intent yang hanya bisa dijawab LLM.

## Kriteria Penerimaan
- [x] 8 intent berjalan dengan internet dicabut (nol panggilan jaringan di jalurnya)
- [x] Bentuk informal dikenali (minimal 5 variasi per intent, diuji)
- [ ] Batas waktu LLM 4 detik dengan fallback jelas — `BATAS_LLM_MS` ada, pemanggilan LLM belum
- [x] Intent lokal tidak memanggil LLM sama sekali

## Catatan Implementasi (sesi 7)

Dua tabrakan bahasa yang ketangkap saat menulis kamus, dan keduanya berbahaya:

1. **"gas" sebagai kata setuju.** Dalam bahasa sehari-hari "gas" berarti
   lanjutkan. Di produk yang mendeteksi kebocoran gas LPG, itu berarti
   `cek gas` bisa terbaca sebagai *ya, lanjutkan putus listrik*. Kata itu
   dikeluarkan dari daftar konfirmasi, dan ada test yang menjaganya.
2. **"jangan matikan listrik".** Pencocokan substring membaca ini sebagai
   perintah memutus daya — persis kebalikan maksudnya. Intent yang mengubah
   keadaan sekarang punya daftar pembatal (`jangan`, `batal`, `usah`, ...).

Keputusan lain: kata **tidak di-stem**. Stemming bahasa Indonesia akan
menyatukan "matikan" dan "mati", dan di sistem yang bisa memutus listrik itu
bukan penyederhanaan yang aman.

`matikan_deteksi` dikenali **lokal**, bukan diserahkan ke LLM. Penolakan
terpenting di sistem ini tidak boleh bergantung pada WiFi venue.
