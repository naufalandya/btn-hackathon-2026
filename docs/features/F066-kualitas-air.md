# F066 — Kualitas Air & Risiko Kontaminasi

**Domain:** Air & Sanitasi · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F064, F065 · **Rubrik:** Dampak 25%

## Masalah
Validator jarak (F065) memberi **risiko**; uji air memberi **kenyataan**. Kombinasi keduanya
jauh lebih kuat dari masing-masing: risiko geometris yang terkonfirmasi hasil uji adalah bukti
yang tidak bisa dibantah.

## Lingkup
**Termasuk:** pencatatan hasil uji (manual atau alat uji murah), indikator TDS dan kekeruhan,
integrasi hasil uji laboratorium, peta risiko kontaminasi cluster (`shared/src/kualitas-air.ts`).
**Tidak termasuk:** uji E. coli otomatis (butuh laboratorium, tidak ada sensor murah).

## Aturan
1. **Jangan mengklaim deteksi bakteri otomatis.** Tidak ada sensor murah untuk E. coli. Yang
   bisa diukur murah: TDS, kekeruhan, pH, suhu. Itu **proksi**, bukan bukti.
2. Hasil uji laboratorium dicatat sebagai data berotoritas tinggi dan mengalahkan proksi.
3. Peta risiko cluster menggabungkan: jarak SNI (F065), status septic (F064), elevasi, dan
   hasil uji yang ada.
4. Risiko tinggi memicu rekomendasi konkret dan murah: rebus air, pindahkan titik ambil,
   pasang filter, atau sambung PDAM bila tersedia.
5. Hasil uji milik penghuni dan tidak otomatis dibagikan ke pengelola (F009).

## Kriteria Penerimaan
- [x] Hasil uji manual bisa dicatat dan muncul di twin (`catatUjiAir`, UI di `ModulFase4.tsx`)
- [x] Proksi ditandai jelas sebagai proksi (`isProksi: true`)
- [x] Peta risiko cluster menggabungkan 4 faktor (`evaluasiKualitasAirUnit`)
- [x] Rekomendasi bersifat tindakan murah dan konkret (filter sedimen, klorinasi, rebus air)
