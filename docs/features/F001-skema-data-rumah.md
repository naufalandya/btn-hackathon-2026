# F001 — Skema Data Rumah

**Domain:** Platform · **Prioritas:** P0 · **Fase:** 1 · **Status:** ⬜
**Depends:** — · **Dibutuhkan oleh:** hampir semua fitur
**Rubrik:** Skalabilitas 25%

## Masalah
Twin, mesin anomali, overlay, dan chatbot semuanya membaca bentuk data yang sama. Kalau
skema ini salah di awal, semua fitur di atasnya harus ditulis ulang. Ini fondasi tunggal.

## Lingkup
**Termasuk:** definisi JSON untuk unit, ruangan, bukaan, sirkuit listrik, jalur pipa, slot
perangkat, metadata kepemilikan. Versioning skema. Validator.
**Tidak termasuk:** data telemetri runtime (lihat F008), geometri 3D hasil generate (F011).

## Model Data
```json
{
  "schemaVersion": "1.0.0",
  "unitId": "BTN-CLS01-A014",
  "templateId": "tipe36-v1",
  "alamat": { "cluster": "Griya Harapan", "blok": "A", "nomor": 14, "kota": "Bekasi" },
  "orientasiUtaraDerajat": 135,
  "luasBangunanM2": 36,
  "luasTanahM2": 72,
  "ruangan": [
    { "id": "r-ruang-tamu", "nama": "Ruang Tamu", "fungsi": "living",
      "polygon": [[0,0],[3,0],[3,3],[0,3]], "tinggiM": 2.8 }
  ],
  "bukaan": [
    { "id": "b-pintu-depan", "tipe": "pintu", "dariRuangan": "luar",
      "keRuangan": "r-ruang-tamu", "posisi": [1.5,0], "lebarM": 0.9 }
  ],
  "sirkuitListrik": [],
  "jalurPipa": [],
  "slotPerangkat": [],
  "kepemilikan": { "statusSubsidi": "FLPP", "tanggalAkad": "2024-03-11", "lockTahun": 5 }
}
```

## Aturan
1. Satuan selalu **meter** dan **derajat**. Tidak ada satuan campur.
2. Koordinat ruangan relatif terhadap titik `[0,0]` unit, bukan koordinat bumi.
3. Setiap `id` unik dalam satu unit, berprefiks tipe (`r-`, `b-`, `c-`, `p-`, `s-`).
4. `schemaVersion` wajib. Migrasi skema harus punya skrip, tidak boleh diam-diam.
5. Field yang belum diisi bernilai `null`, bukan dihilangkan — supaya validator bisa menegur.

## Kriteria Penerimaan
- [ ] Skema JSON ditulis sebagai JSON Schema, bisa divalidasi otomatis
- [ ] Satu unit tipe 36 contoh lengkap tersimpan di repo sebagai fixture
- [ ] Validator menolak unit tanpa ruangan atau tanpa `templateId`
- [ ] Dokumen ini dan file skema tidak pernah berbeda (ada test yang menjaga)

## Catatan Teknis
- Pakai JSON, bukan YAML: akan dikirim lewat WebSocket dan dibaca browser.
- Jangan simpan geometri 3D di sini. 3D selalu **hasil turunan** dari denah 2D + tinggi.
  Itu yang membuat 1 template bisa jadi 500 unit (lihat F002).
