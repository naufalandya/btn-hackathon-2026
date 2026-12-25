# F057 — Kepatuhan Kelayakhunian FLPP

**Domain:** Kelayakhunian · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F052 · **Dibutuhkan oleh:** F095, F096
**Rubrik:** Kelayakan Bisnis 15%, Dampak 25%

## Masalah
Kelayakhunian adalah **syarat FLPP**, dan pengembang yang membangun rumah tidak layak huni
bisa kehilangan hak FLPP. BPK sudah diminta mengaudit pengembang rumah subsidi. Tapi hari ini
tidak ada instrumen yang mengukur kelayakhunian **setelah serah terima** — SiPetruk berhenti
di sana.

> Ini celah regulatif yang jadi pintu masuk bisnis kita.

## Lingkup
**Termasuk:** pemetaan indeks internal (F052) ke kriteria kelayakhunian yang diakui, laporan
per unit dan per cluster, bukti berbasis pengukuran, riwayat kepatuhan.
**Tidak termasuk:** sertifikasi resmi. Kita penyedia bukti, bukan lembaga sertifikasi.

## Aturan
1. Laporan menyatakan dengan jelas: **berbasis pengukuran, bukan sertifikasi.** Cantumkan
   di setiap halaman.
2. Pemetaan ke kriteria regulasi harus bisa dilacak: kriteria mana, diukur dengan metrik mana,
   dalam periode mana. Auditor akan menanyakan itu.
3. Unit dengan kelengkapan data di bawah 60% tidak boleh dinyatakan patuh maupun tidak patuh.
   Statusnya **data tidak memadai**.
4. Laporan cluster menampilkan distribusi, bukan rata-rata. Rata-rata menyembunyikan unit terburuk.
5. Riwayat kepatuhan tidak bisa dihapus, hanya ditambah. Ini catatan yang bisa jadi bukti.

## Kriteria Penerimaan
- [x] Pemetaan metrik ke kriteria bisa dilacak per laporan (diuji otomatis)
- [x] Disclaimer bukan sertifikasi di setiap halaman (diuji otomatis)
- [x] Unit data kurang berstatus data tidak memadai (kelengkapan < 60%, diuji)
- [x] Laporan cluster menampilkan distribusi (diuji otomatis)
