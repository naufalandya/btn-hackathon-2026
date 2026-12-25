# F003 — Instansiasi Unit dari Template

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** F001, F002 · **Dibutuhkan oleh:** F011, F091, F092
**Rubrik:** Skalabilitas 25%

## Masalah
Rumah identik di atas kertas tidak identik di lapangan. Penghuni menambah kamar, memindah
dapur, menambah AC, menutup ventilasi. Twin harus bisa mewakili **penyimpangan per unit**
tanpa kehilangan manfaat template.

## Lingkup
**Termasuk:** pembuatan unit massal dari template, sistem override per unit, pelacakan
penyimpangan, rekonsiliasi saat template di-upgrade.
**Tidak termasuk:** perencanaan renovasi (F086).

## Model Data
```json
{
  "unitId": "BTN-CLS01-A014",
  "templateId": "tipe36-v1",
  "templateVersi": "1.2.0",
  "cermin": false,
  "orientasiUtaraDerajat": 135,
  "override": [
    { "op": "tambah", "path": "ruangan", "nilai": { "id": "r-kamar-3", "nama": "Kamar Tambahan" } },
    { "op": "ubah", "path": "sirkuitListrik/c-dapur/mcbAmpere", "nilai": 16 },
    { "op": "hapus", "path": "bukaan/b-ventilasi-dapur" }
  ],
  "catatanPenyimpangan": "Kamar tambahan dibangun penghuni 2025, tanpa sirkuit terpisah"
}
```

## Aturan
1. Unit = `template + daftar override`. Jangan pernah menyalin seluruh template ke unit.
2. Override bersifat terurut dan idempoten. Hasil akhir harus deterministik.
3. Override yang **menaikkan risiko** diberi tanda otomatis. Contoh: MCB dinaikkan dari 10A
   ke 16A tanpa mengganti kabel → masuk daftar risiko F025.
4. Menghapus bukaan ventilasi menaikkan skor risiko termal (F051) dan gas (F031).
5. Unit tanpa override harus menghasilkan geometri identik dengan template.

## Kriteria Penerimaan
- [ ] 500 unit dari 1 template, 20 di antaranya punya override berbeda
- [ ] Unit dengan override MCB naik tanpa ganti kabel muncul sebagai risiko di F025
- [ ] Unit dengan ventilasi dihapus muncul sebagai risiko di F031 dan F051
- [ ] Rekonsiliasi: upgrade template v1.2 ke v1.3 melaporkan unit mana yang konflik

## Catatan Teknis
Pola override ini yang membuat cerita **portofolio** jadi kuat: BTN bisa bertanya
*berapa unit di cluster ini yang MCB-nya dinaikkan penghuni tanpa ganti kabel?* — dan itu
pertanyaan yang hari ini **tidak bisa dijawab siapa pun**.
