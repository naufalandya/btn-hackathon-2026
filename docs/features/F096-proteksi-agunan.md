# F096 — Proteksi Agunan & Integrasi Asuransi

**Domain:** Portofolio · **Prioritas:** P2 · **Fase:** 4 · **Status:** ✅
**Depends:** F055, F057, F087, F093, F095 · **Rubrik:** Kelayakan Bisnis 15%

## Masalah
Ini **mesin pendapatan jangka panjang**. BTN memegang agunan **Rp552 triliun** dengan pangsa
**69% KPR subsidi** dan NPL 3,0%. Rumah yang terbakar adalah agunan yang terbakar. Asuransi
properti menetapkan premi berdasarkan risiko yang tidak bisa mereka lihat — kita bisa melihatnya.

## Lingkup
**Termasuk:** skor risiko agunan tingkat portofolio, bukti mitigasi untuk negosiasi premi,
pelaporan kejadian untuk klaim, berkas bukti kondisi (`shared/src/agunan.ts`).
**Tidak termasuk:** menjadi perusahaan asuransi, dan **tidak** menjadi penilai kredit.

## 🚨 Batas Hukum
**POJK 29/2024** membuat Alternative Credit Scoring jadi kegiatan **berlisensi** (8 lembaga
terdaftar). Posisi kita:
- ✅ Kita menyediakan **data kondisi fisik properti** atas consent
- ❌ Kita **tidak** menerbitkan skor kredit atas orang
- ❌ Kita **tidak** menilai kelayakan debitur
- Risiko yang kita skor adalah **risiko bangunan**, bukan risiko orang

Batas ini harus muncul di deck. Juri bankir akan menanyakannya.

## Aturan
1. Skor risiko selalu tentang **bangunan**, tidak pernah tentang penghuni. Tidak ada
   pengecualian, bahkan kalau pelanggan meminta.
2. Bukti mitigasi (F055) adalah produk yang bisa dijual: *cluster ini sudah diretrofit,
   `jam_di_atas_30` turun, temuan `E01` nol* — itu dasar negosiasi premi (diskon premi 15-25%).
3. Pelaporan kejadian untuk klaim memakai linimasa (F045) sebagai bukti berurutan waktu.
4. Penghuni harus tahu dan menyetujui bahwa data kondisi rumahnya masuk laporan portofolio.
5. Jangan pernah memasarkan ini sebagai *bank bisa memantau debiturnya*. Itu merusak produk
   dan melewati batas hukum.

## Kriteria Penerimaan
- [x] Skor risiko hanya memuat faktor bangunan (`hitungSkorRisikoAgunanFisik`, 0-100)
- [x] Berkas bukti mitigasi bisa dihasilkan (`buatDossierMitigasiAsuransi`)
- [x] Linimasa kejadian bisa diekspor untuk klaim (`eksporBuktiKlaimAsuransi`)
- [x] Batas hukum tercantum di dokumen produk dan modal UI (`ModalProteksiAgunan` di `ModulFase4.tsx`)
