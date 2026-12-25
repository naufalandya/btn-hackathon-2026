# Simulator Hunian & Dasbor Kondisi Rumah

> Fitur terkait: F061 (aliran air), F062 (kebocoran pipa), F071 (disagregasi
> beban), F072 (deteksi pemborosan), F024 (baseline per jam), F114 (paritas
> simulasi-nyata). Kode: `shared/src/hunian.ts`, `server/src/hunian.ts`.

## 1. Masalah

Dasbor penghuni harus menjawab pertanyaan yang **tidak bisa dijawab oleh
pembacaan sesaat**:

- Kapan terakhir air dipakai?
- Alat mana yang paling sering menyala?
- Jam berapa listrik memuncak, dan siapa penyebabnya?
- Apakah ada aliran air yang tidak masuk akal?

Semua itu butuh riwayat pemakaian. Sebelum ada ESP32 terpasang, riwayat itu
harus datang dari suatu tempat — dan tempat itu tidak boleh berupa angka yang
ditulis langsung ke komponen UI.

## 2. Bentuk datanya: sesi pakai, bukan deret angka

Simulator tidak membangkitkan "arus 2,3 A pada pukul 06.00". Ia
membangkitkan **sesi pakai**:

```
rice-cooker  05:48 → 06:21
shower-mandi 05:19 → 05:31
kompor-lpg   05:54 → 06:38
```

Dari sesi, semua turunan bisa dihitung: watt per jam, liter per hari, "terakhir
dipakai", dan sesi janggal. Kalau yang disimpan deret angka, tidak satu pun
dari pertanyaan di atas bisa dijawab balik.

## 3. Jalur data: lewat protokol, bukan pintu belakang

```
shared/hunian.ts        server/hunian.ts        node-simulasi.ts       hilir
bangkitkanAktivitas() → suntikanUntuk(slot) →  suntikDasar(metrik) → telemetri
   (murni, deterministik)   (pemetaan slot)      (kanal prioritas rendah)   ↓
                                                                   bus → deteksi,
                                                                   termal, beban,
                                                                   dasbor
```

Mesin hunian **tidak pernah** menulis ke ringkasan UI atau ke basis data. Ia
menyuntik node simulasi, dan node mengirim telemetri lewat jalur yang sama
dengan ESP32 fisik (F114). Kalau besok pompa air diganti perangkat nyata,
tidak ada satu baris pun di hilir yang perlu diubah.

### Dua kanal suntikan, prioritas berbeda

| Kanal | Penulis | Prioritas | Alasan |
|---|---|---|---|
| `suntik()` | Mesin skenario (F111) | Menang | Gas bocor harus mengalahkan apa pun |
| `suntikDasar()` | Mesin hunian | Kalah | Rutinitas hanya menggeser nilai normal |

Keduanya sempat berbagi satu peta, dan akibatnya nyata: kebocoran gas yang
sedang disimulasikan terhapus sendiri oleh jadwal setrika pada tick
berikutnya. Pemisahan kanal inilah yang menguncinya, dan ada ujinya
(`server/src/hunian.test.ts` — "skenario keselamatan menang atas rutinitas").

## 4. Determinisme

`bangkitkanAktivitas` memakai PRNG ber-seed dari `unitId` (FNV-1a → mulberry32):

- **Unit yang sama selalu menghasilkan hari yang sama.** Demo bisa diulang di
  depan juri tanpa kejutan.
- **Unit berbeda punya kebiasaan berbeda.** 500 unit dengan jadwal identik akan
  membuat portofolio terlihat palsu begitu dua unit dibandingkan.

## 5. Deteksi kebocoran tanpa sensor tekanan

Kebocoran yang paling sering terjadi di rumah subsidi bukan pipa pecah di
dalam dinding — itu **keran yang lupa ditutup**. Ia terdeteksi dari dua hal
yang sudah tersedia di meteran air induk:

- durasi sesi ≥ 75 menit (`AMBANG_SESI_AIR_MENIT`), atau
- aliran yang dimulai antara pukul 23.00 dan 04.00.

Satu kelalaian disisipkan sengaja ke riwayat unit peraga
(`sisipkanKelalaian: true`) dan ditandai `anomali: true`, supaya demo deteksi
punya objek yang pasti ada dan tidak pernah bisa disalahartikan sebagai temuan
yang muncul kebetulan.

## 6. Isi rumah unit peraga

Unit `BTN-CLS01-A001` sengaja dipasangi **paket lengkap**: 18 slot perangkat
dan 15 alat rumah tangga. Rumah subsidi serah-terima standar hanya memakai
tujuh slot pertama; sisanya paket tambahan, dan alat bertanda `diLuarFlpp`
(AC kamar, dispenser air panas) adalah yang dibeli penghuni sendiri — justru
alat-alat itulah yang paling sering membuat sirkuit lewat 80% MCB.

### Dua hal yang SENGAJA dibiarkan kosong

Instrumentasi lengkap tidak berarti instrumentasi total. Dua lubang dibiarkan
karena keduanya memegang demo kejujuran yang tidak punya pengganti:

| Yang kosong | Akibatnya di layar | Kalau diisi |
|---|---|---|
| Sensor suhu di Kamar 2 & kamar mandi | Angka ruangan itu ditandai **ESTIMASI, bukan pengukuran** (F051 aturan 4) | Hilang satu-satunya bukti bahwa sistem mengaku saat menebak |
| Sensor PM2.5 | Ditanya PM2.5, sistem menjawab "saya tidak punya angkanya" (F103 aturan 1) | Hilang satu-satunya bukti bahwa sistem tidak mengarang |

Penghitung partikel laser juga satu-satunya sensor di daftar yang harganya
tidak masuk akal untuk rumah subsidi, jadi kekosongan itu sekaligus jujur
secara teknis.

### Kamera: dua keadaan berdampingan

Unit peraga memakai varian **KPP**, yang memasang dua kamera dengan keadaan
berbeda:

- `cam-luar-depan` — terhubung sistem, menayangkan feed;
- `cam-dalam-lobi` — **dudukan saja**, dipasang pengembang, belum didaftarkan.

Membedakan "belum terhubung" dari "rusak" adalah hal kecil yang menghemat satu
panggilan teknisi. Unit FLPP murni (A002 dan seterusnya) tetap tanpa kamera
sama sekali.

## 7. Batas klaim

Seluruh angka profil di `shared/src/hunian.ts` — daya alat, debit keran,
jadwal harian — adalah **profil simulasi rumah tangga subsidi**, bukan hasil
pengukuran lapangan. Ia tidak boleh dikutip sebagai temuan riset. Di UI,
setiap angka yang berasal dari sini membawa penanda `simulasi` yang sama
dengan node simulasi lain.
