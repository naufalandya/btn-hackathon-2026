# Sistem Template — 1 Denah menjadi 500 Twin

> Fitur: F002, F003. Dokumen ini menjelaskan **mengapa ini argumen skalabilitas utama**, bukan
> sekadar detail teknis.

## Masalah yang Diselesaikan
Developer rumah subsidi membangun **ratusan unit identik** dari satu denah. Kalau twin harus
dimodelkan satu per satu:
- Biaya onboarding per unit membunuh model bisnis
- Tidak ada yang bisa dikatakan untuk bobot Skalabilitas 25%
- 500 unit berarti 500 pekerjaan manual

Dengan template:
- Developer unggah **satu denah** + skema sirkuit + skema pipa
- **500 twin lahir otomatis**
- Perbedaan per unit ditangani lewat override (F003)

## Model Tiga Tingkat
```
TEMPLATE  tipe36-v1          (denah, sirkuit baku, pipa baku, slot baku)
    |
    +-- VARIASI             (cermin horizontal, orientasi bebas)
    |
    +-- UNIT A014           template + [override: MCB penerangan 6A -> 16A]
    +-- UNIT A015           template + [] (identik template)
    +-- UNIT A016           template + [override: hapus ventilasi dapur]
        ...
    +-- UNIT C120           template + [override: ...]
```

## Yang Dimungkinkan Arsitektur Ini

| Pertanyaan | Mungkin karena |
|---|---|
| Berapa unit yang MCB-nya dinaikkan penghuni tanpa ganti kabel? | override terlacak (F003) |
| Tipe rumah mana yang paling panas? | unit tahu template asalnya (F094) |
| Cacat mana yang muncul di > 20% unit satu template? | = **cacat desain**, bukan cacat tukang (F094) |
| Cluster mana yang menyimpang dari cluster lain bertemplate sama? | = **kualitas pelaksanaan** (F094) |
| Paket retrofit mana yang paling efektif untuk tipe 36? | agregasi F054 per template |

**Tidak satu pun dari pertanyaan itu bisa dijawab hari ini oleh siapa pun di Indonesia.**
Itu bukan klaim berlebihan — tidak ada basis data as-built rumah subsidi yang terstruktur.

## Aturan Keras
1. Template **immutable per versi**. Perubahan menaikkan versi.
2. Unit = `template + override`. **Jangan pernah** menyalin seluruh template ke unit.
3. Upgrade template tidak otomatis mengubah unit lama. Migrasi harus eksplisit.
4. Orientasi adalah properti **unit**, bukan template (penting untuk F016 dan F051).
5. Override yang menaikkan risiko ditandai otomatis.

## Slide untuk Deck
Animasi satu layar: **satu denah di kiri, 500 kotak unit menyala di kanan**, lalu 20 di antaranya
berubah warna (unit dengan penyimpangan). Satu visual itu menjawab Skalabilitas 25% sendirian.
