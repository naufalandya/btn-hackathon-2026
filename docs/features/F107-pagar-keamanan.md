# F107 — Pagar Keamanan Perintah

**Domain:** Chatbot · **Prioritas:** P0 · **Fase:** 1 · **Status:** ✅
**Depends:** F009 · **Dibutuhkan oleh:** F027, F042, F043, F104
**Rubrik:** Orisinalitas & Kesiapan Wujud 25%

## Masalah
Sistem yang bisa memutus listrik dan menggerakkan pintu lewat bahasa alami adalah sistem yang
bisa disalahgunakan atau salah tafsir. Pagar ini yang membuat fitur kendali bisa dipertahankan
di hadapan juri bankir.

## Klasifikasi Aksi
| Kelas | Contoh | Perlakuan |
|---|---|---|
| `aman` | baca status, baca metrik | langsung |
| `ringan` | nyalakan lampu, buka garasi | langsung, dicatat |
| `berdampak` | tutup garasi, matikan sirkuit | **konfirmasi eksplisit** |
| `keselamatan` | matikan buzzer alarm aktif | konfirmasi + alasan + batas waktu |
| `terlarang` | matikan seluruh deteksi gas | **ditolak, selalu** |

## Aturan
1. **Kelas `terlarang` tidak bisa dibuka oleh siapa pun**, termasuk admin. Tidak ada jalur
   untuk mematikan deteksi gas atau kebakaran lewat chatbot.
2. Membisukan alarm aktif punya **batas waktu maksimal 10 menit** lalu aktif kembali otomatis.
3. Konfirmasi harus menyatakan **akibatnya**, bukan sekadar bertanya yakin: *sirkuit dapur akan
   mati, kulkas ikut mati. Lanjutkan?*
4. Perintah dari peran yang tidak berhak ditolak dengan alasan jelas, bukan error teknis.
5. Setiap aksi `berdampak` ke atas dicatat permanen dengan aktor, waktu, dan jalur (chat/hotspot/otomasi).
6. LLM **tidak pernah** menentukan kelas aksi. Klasifikasi ada di kode, bukan di prompt. Ini
   batas desain yang tidak boleh dikompromikan.

## Kriteria Penerimaan
- [x] Aksi terlarang ditolak walau diminta berulang dengan berbagai kalimat (10 kalimat diuji)
- [x] Membisukan alarm otomatis aktif kembali dalam 10 menit
- [x] Konfirmasi menyatakan akibat konkret (diturunkan dari titik beban as-built)
- [x] Klasifikasi aksi berada di kode, bukan di prompt
- [x] Semua aksi berdampak tercatat dengan jalurnya (event `audit`, tidak pernah dibuang)

## Catatan Deck
Satu baris di slide 6: *klasifikasi aksi berbahaya ada di kode, bukan di prompt model.*
Itu kalimat yang membuat juri teknis dan juri bankir sama-sama tenang.
