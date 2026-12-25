# F103 — Tool-Calling ke State Twin

**Domain:** Chatbot · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F006, F008 · **Dibutuhkan oleh:** F101, F102, F104, F105
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Chatbot yang menebak isi rumah adalah kebohongan yang berbahaya. Chatbot harus **membaca state
twin lewat alat yang terdefinisi**, bukan dari konteks yang dijejalkan ke prompt.

## Definisi Alat
| Alat | Parameter | Keluaran |
|---|---|---|
| `baca_status_unit` | unitId | ringkasan semua layer + temuan aktif |
| `baca_metrik` | unitId, metrik, rentang | nilai + sumber + mutu |
| `baca_temuan` | unitId, jenis, aktif | daftar temuan + keyakinan |
| `baca_asbuilt` | unitId, jenis (listrik/pipa) | sirkuit/jalur + pelanggaran |
| `baca_linimasa` | unitId, rentang | insiden terurut |
| `kirim_perintah` | unitId, deviceId, aksi, nilai | hasil + butuh konfirmasi |
| `baca_jadwal_perawatan` | unitId | tugas + status |
| `baca_portofolio` | clusterId | agregat (hanya untuk peran berhak) |

## Aturan
1. **Chatbot tidak pernah mengarang angka.** Setiap angka dalam jawaban harus berasal dari
   keluaran alat. Kalau alat tidak mengembalikan data, jawabannya adalah *saya tidak punya
   datanya* — bukan perkiraan.
2. Setiap keluaran alat membawa `sumber` dan `mutu`, dan chatbot wajib meneruskannya (F007, F037).
3. `kirim_perintah` **tidak pernah** dieksekusi langsung dari alat. Selalu lewat F107.
4. Akses alat dibatasi peran pemanggil (F009). Chatbot penghuni tidak bisa memanggil
   `baca_portofolio`.
5. Semua panggilan alat dicatat, sehingga jawaban bisa diaudit ulang.

## Kriteria Penerimaan
- [x] 8 alat terdefinisi dan berfungsi
- [x] Chatbot menolak menjawab angka tanpa data alat
- [x] `sumber` dan `mutu` diteruskan ke jawaban
- [x] Alat terbatas peran, diuji dengan akun penghuni, developer, bank, dan tukang
