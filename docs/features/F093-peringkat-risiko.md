# F093 — Peringkat Risiko Unit & Triage

**Domain:** Portofolio · **Prioritas:** P1 · **Fase:** 3 · **Status:** ✅
**Depends:** F024, F037, F052, F062, F091 · **Dibutuhkan oleh:** F095, F096
**Rubrik:** Dampak 25%, Kelayakan Bisnis 15%

## Implementasi
- Modul: [`shared/src/triage.ts`](../../shared/src/triage.ts)
- Pengujian: [`shared/src/triage.test.ts`](../../shared/src/triage.test.ts) (F093 aturan 1-5)
- Fungsi: `hitungTriageUnit`, `urutkanAntreanTriage`

## Masalah
Pengelola cluster punya satu orang dan 500 rumah. Daftar 200 temuan sama tidak bergunanya
dengan tidak ada daftar. Yang dibutuhkan adalah **urutan kerja**.

## Faktor Skor Risiko
| Faktor | Bobot | Alasan |
|---|---|---|
| Temuan keselamatan aktif (gas, kebakaran) | 35% | nyawa |
| Pelanggaran as-built listrik (`E01`, `E07`) | 25% | penyebab 50,51% kebakaran |
| Sensor keselamatan tidak sehat | 15% | rasa aman palsu lebih bahaya |
| Kepatuhan sanitasi (jarak SNI) | 10% | kesehatan jangka panjang |
| Termal ekstrem berkelanjutan | 10% | kelayakhunian |
| Tugas perawatan terlewat | 5% | akumulasi |

## Aturan
1. **Nyawa mengalahkan segalanya.** Temuan keselamatan aktif selalu di puncak, apa pun skor
   komposit lainnya.
2. Sensor keselamatan mati diberi bobot tinggi dengan sengaja: rumah yang dianggap terlindungi
   padahal tidak lebih berbahaya daripada rumah yang tahu dirinya tidak terlindungi.
3. Triage menghasilkan **antrean kerja berjadwal**, bukan sekadar daftar peringkat: apa yang
   dikerjakan hari ini, minggu ini, bulan ini.
4. Unit yang sama tidak boleh menguasai antrean berminggu-minggu. Bila temuannya tidak bisa
   diselesaikan, eskalasikan alih-alih mengulang.
5. Skor harus bisa dijelaskan. Setiap skor punya rincian faktor yang bisa dibuka.

## Kriteria Penerimaan
- [x] Temuan keselamatan aktif selalu di puncak
- [x] Antrean terbagi hari ini, minggu ini, bulan ini
- [x] Skor bisa dibuka dan dijelaskan per faktor
- [x] Unit macet tereskalasi, tidak mengulang di antrean
