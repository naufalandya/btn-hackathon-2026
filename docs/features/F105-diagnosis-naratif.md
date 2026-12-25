# F105 — Diagnosis Naratif Anomali

**Domain:** Chatbot · **Prioritas:** P1 · **Fase:** 2 · **Status:** ✅
**Depends:** F024, F026, F045, F103 · **Dibutuhkan oleh:** F106
**Rubrik:** Dampak 25%, Orisinalitas 25%

## Masalah
`anomali_arus terdeteksi di c-dapur, keyakinan 0.72` tidak berguna bagi penghuni maupun bagi
juri. Yang berguna: *ada pola arus tidak stabil di sirkuit dapur. Biasanya ini sambungan
longgar. Letaknya di plafon dapur, sekitar 3,9 m dari panel. Jangan pakai sirkuit ini sampai
diperiksa.*

Terjemahan dari temuan ke tindakan adalah lapisan yang membuat data jadi berguna.

## Struktur Narasi (selalu 4 bagian)
```
1. APA     : apa yang terdeteksi, dalam bahasa sehari-hari
2. DI MANA : ruangan, segmen, jarak dari acuan fisik
3. DUGAAN  : penyebab paling mungkin + tingkat keyakinan dalam kata, bukan angka
4. TINDAKAN: apa yang harus dilakukan sekarang, dan oleh siapa
```

## Aturan
1. **Keyakinan dinyatakan dalam kata**: *kemungkinan besar*, *mungkin*, *belum pasti*. Angka
   0,72 tidak berarti apa pun bagi penghuni.
2. Bagian DI MANA wajib memakai **acuan fisik** (jarak dari kusen, dari panel, nama ruangan),
   bukan koordinat.
3. TINDAKAN harus menyebut **siapa**: hal yang bisa dilakukan penghuni sendiri vs yang butuh tukang.
4. Untuk temuan keselamatan, TINDAKAN muncul **pertama**, bukan terakhir. Saat gas bocor, orang
   tidak perlu penjelasan dulu.
5. Narasi tidak pernah memakai frasa yang dilarang di `referensi/regulasi.md` (mencegah
   korsleting, mendeteksi arc fault).

## Kriteria Penerimaan
- [x] 4 bagian narasi selalu ada (APA, DI MANA, DUGAAN, TINDAKAN)
- [x] Keyakinan dalam kata, bukan angka (belum pasti, mungkin, kemungkinan besar)
- [x] Lokasi memakai acuan fisik (jarak dari panel/ruangan)
- [x] Temuan keselamatan menaruh TINDAKAN di depan
- [x] Nol frasa terlarang di seluruh keluaran
