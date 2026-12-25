# Log Kerja

Format: satu blok per sesi kerja. Tulis **apa yang macet**, bukan hanya apa yang selesai —
itu yang berguna dibaca ulang.

---

## 2026-11-17

**Dikerjakan**
- Riset pasar dan validasi masalah selesai. Semua angka masuk `referensi/angka-validasi.md`.
- Keputusan arah produk: digital twin as-built + konsol operasi rumah subsidi.
  Alasan lengkap di `keputusan.md` K001–K004.
- Struktur docs dibuat: 88 fitur, 4 fase, arsitektur, todo.

**Temuan penting**
- Kategori lomba terkonfirmasi: Business Ideation, Umum (Non-Mahasiswa), Housing Innovation.
- Jalur Developer & Pengusaha tertutup (butuh usaha >= 2 tahun).
- 6 ide obvious sudah dikuasai pemain lain. Daftar di `referensi/angka-validasi.md` bagian 6.
- Rubrik Housing Innovation jauh lebih cocok untuk produk ini daripada rubrik Housing Tech
  (yang menaruh 50% bobot di Keterjangkauan + Kelayakhunian).

**Macet / belum jelas**
- Tim maks 3 (website) atau 5 (guidebook). Perlu tanya admin.
- Format Live Pitching daring atau tatap muka. Menentukan kebutuhan webcam (F124).
- Rincian hadiah Business Ideation tidak dipublikasikan.
- Angka suhu rumah subsidi masih dari ringkasan, belum dari PDF jurnal UIB langsung.

**Berikutnya**
- Belanja komponen ESP32 **hari ini** (pengiriman 3–5 hari, dibutuhkan hari ke-6).
- F001 skema data rumah.

## 2026-11-17 (sesi 2) — F001, F002, F003, F021, F065

**Dikerjakan**
- Scaffold monorepo npm workspaces: `shared/`, `fixtures/`, `scripts/`, siap untuk `server/` dan `app/`.
- **F001** skema data rumah (`shared/src/schema.ts`) + validator (`shared/src/validate.ts`).
  Pemeriksaan: field wajib, id unik berprefiks, rujukan ruangan, geometri waras, E01, E07, kelengkapan data.
- **F002** template (`shared/src/template.ts`) + `validasiTemplate` + `diffTemplate`.
- **F003** instansiasi (`shared/src/instantiate.ts`): override koleksi dan objek tunggal,
  cermin horizontal, deteksi risiko R-MCB, R-VENT, R-RUANG.
- **F021** as-built kelistrikan: 4 sirkuit lengkap dengan koordinat 3D di `fixtures/tipe36-v1-mep.ts`.
- **F065** validator jarak SNI 2398:2017 (`shared/src/sni.ts`) — didahulukan dari Fase 2.
- Fixture `tipe36-v1`: denah 6x6 m, luas **36,0 m2 tepat**, 5 ruangan, 11 bukaan, 4 sirkuit, 3 jalur pipa, 5 slot perangkat.
- Cluster `Griya Harapan` 500 unit dengan 20 penyimpangan terencana.
- CLI `npm run report` untuk laporan portofolio.
- **27 test hijau, typecheck bersih.**

**Keputusan baru**
- K009: Titik3D memakai konvensi `[x, y, z]` dengan x,y koordinat denah dan z ketinggian.
  Draf awal F001 ambigu soal ini. Konsisten antara 2D dan 3D menghindari bug koordinat.
- K010: sistem override diperluas ke objek tunggal (`panel`, `septicTank`, `sumberAir`).
  Dibutuhkan karena kesenjangan data as-built yang paling sering di lapangan adalah
  posisi septic dan sumur yang tidak pernah didokumentasikan.
- K011: F065 didahulukan ke Fase 1 karena murni geometris dari data yang sudah ada
  dan menghasilkan temuan paling kuat sejauh ini.

**TEMUAN BESAR**
Pada kavling standar 72 m2 dengan bangunan 36 m2, kepatuhan SNI 2398:2017 (jarak 10 m
septic ke sumur) **secara geometris tidak mungkin** — jarak maksimum di halaman sisa
hanya **8,49 m**. Butuh kavling **90 m2** sebelum aturan itu bisa dipenuhi sama sekali.
Ini memindahkan percakapan dari *developer nakal* ke *standar luas kavling*.
Detail dan verifikasi yang masih perlu: `referensi/temuan-geometri-kavling.md`.

**KOREKSI**
Draf docs menulis *MCB 16A pada kabel 2,5 mm2 = pelanggaran*. **Itu salah** — itu
konfigurasi normal untuk sirkuit outlet. Yang berbahaya adalah sirkuit penerangan
1,5 mm2 yang MCB-nya dinaikkan penghuni ke 16A atau lebih. Sudah dibetulkan di
`shared/src/kha.ts` (dengan tabel batas), diuji, dan 5 file docs sudah dikoreksi.

**Macet / belum jelas**
- **Belanja komponen ESP32 belum dikerjakan.** Risiko R01 masih merah. Ini bukan
  pekerjaan kode dan tidak bisa dikebut nanti.
- Dimensi kavling 72 m2 yang lazim perlu dikonfirmasi (6x12 vs 7,2x10). Kesimpulan
  temuan tahan terhadap variasi rasio, tapi asumsinya harus disebut di deck.
- Belum ditanyakan ke admin BTN: tim 3 atau 5, format Live Pitching.

**Berikutnya**
- F011 generator geometri prosedural (hindari CSG boolean, dinding sebagai segmen).
- F012 navigasi first-person.
- Paralel: belanja komponen.

---

## 2026-11-17 (sesi 3) — F011, F012, F013 sebagian, F014, F022

**Dikerjakan**
- **F011** generator geometri prosedural (`shared/src/geometry.ts`, 290 baris).
  Dinding sebagai segmen di sekitar bukaan, tanpa boolean CSG. Menghasilkan
  keping `dinding`, `ambang`, `lintel`, plus lantai, plafon, dan amplop.
- Scaffold `app/`: Vite + React + Three.js + react-three-fiber + Zustand.
- **F012** navigasi first-person (`app/src/Kamera.tsx`): WASD, mouse look dengan
  pointer lock, tinggi mata 1,6 m, kecepatan 1,4 m/s, teleport ruangan satu klik.
- **F013** sebagian: mode dollhouse (kamera orbit, plafon otomatis hilang).
- **F014** sistem overlay: 10 layer, batas 3 aktif, 3 preset, hotkey 0/1/2/3.
- **F022** overlay perkabelan (`app/src/Kabel.tsx`): warna per sirkuit, ketebalan
  dari luas kabel mm2, sorot satu sirkuit, kedip merah untuk pelanggaran E01.
- Panel temuan per unit: kelengkapan data, E01, status SNI, catatan penyimpangan.
- **39 test hijau, typecheck bersih, `vite build` sukses (996 kB, gzip 277 kB).**

**Dua bug geometri yang ditemukan lewat test, bukan lewat mata**
1. **Dinding bersama tergambar dua kali.** Denah tidak conforming: tepi ruang tamu
   membentang x 0..6, tepi kamar di sisi sama hanya x 0..3. Dedup berbasis
   endpoint gagal. Perbaikan: `pecahTepi()` memecah setiap tepi di sudut ruangan
   lain yang jatuh di atasnya, sebelum dedup.
2. **Pemecahan tepi menggeser titik 3,0 menjadi 2,9988.** Penyebabnya pembulatan
   parameter `t` ke 3 desimal lalu menghitung ulang koordinat. Perbaikan: simpan
   koordinat sudut aslinya dan pakai apa adanya (snap), jangan hitung ulang dari `t`.

Kedua bug ini akan tampak sebagai dinding dobel dan celah tipis di demo. Test
`F011: dinding bersama antar ruangan tidak diduplikasi` menjaganya.

**Keputusan baru**
- K012: komputasi geometri ditaruh di `shared/`, bukan di `app/`. Hanya pembuatan
  mesh yang ada di app. Alasan: geometri bisa diuji di Node tanpa browser, dan 13
  test F011 jalan di CI tanpa headless browser.
- K013: tabrakan dinding memakai keping dinding hasil F011, bukan collider terpisah.
  Pintu tidak punya keping `dinding` jadi bisa dilewati; jendela punya keping
  `ambang` setinggi 0,9 m yang menghalangi. Satu sumber kebenaran, dan sekaligus
  menguji keluaran generator.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan.** Risiko R01 tetap merah.
  Ini sudah dua sesi tertunda dan tidak bisa dikejar dengan ngoding.
- Belum ditanyakan ke admin BTN: tim 3 atau 5, format Live Pitching.
- Twin baru diverifikasi lewat build dan smoke test HTTP, **belum dilihat
  langsung di browser**. Perlu dibuka manual untuk cek visual dan frame rate.
- F013 belum lengkap: transisi beranimasi antar mode dan klik ruangan di
  dollhouse belum ada.

**Berikutnya**
- F015 hotspot interaksi, lalu F004 registry + F005 protokol + F006 shadow
  (jalur ke kotak fisik).
- Paralel: belanja komponen, dan buka twin di browser untuk cek visual.

---

## 2026-11-17 (sesi 4) - F004, F005, F006, F007, F008, F015, F043, F114

**Dikerjakan**
- **F005** kontrak protokol di `shared/src/protokol.ts`: topic MQTT, payload
  register/telemetry/cmd/ack/hb, metrik sah per kapabilitas slot.
- **F008** event bus (`server/src/bus.ts`): append-only, event `alert` tidak pernah
  dibuang, agregat bisa dipisah per `sumber`, langganan sebagai satu-satunya jalan baca.
- **F004** registry (`server/src/registry.ts`): pendaftaran, satu slot satu perangkat,
  `sumber` immutable, metrik tak terdeklarasi **ditolak dan dicatat**, status mati
  setelah 3x interval terlama.
- **F006** device shadow: `desired` vs `reported`, deteksi drift, perintah tanpa ack
  jadi drift bukan sukses.
- **F114** node simulasi (`server/src/node-simulasi.ts`) sebagai **klien protokol
  penuh** -- mendaftar, kirim telemetri, terima perintah, balas ack, heartbeat.
  Bisa gagal: abaikan perintah, servo macet, mutu curiga, nilai beku, mati.
- **F007** badge nyata vs simulasi di 3 tempat + panel ringkasan selalu terlihat.
- **F015** hotspot: titik permanen di 3D, panel detail di sisi layar.
- **F043** kontrol garasi/relay/buzzer dari panel, lewat shadow.
- Hub (`server/src/hub.ts`) murni TypeScript tanpa dependensi Node, sehingga
  **jalan di browser**. Fase 1-2 tidak butuh proses server terpisah.
- **60 test hijau** (39 shared + 21 server), typecheck bersih, build app sukses.

**Keputusan baru**
- K014: `fixtures/` dijadikan workspace package `@sigap/fixtures`. Alias `@fixtures`
  hanya dikenal Vite, Node tidak. Workspace package jalan di keduanya.
- K015: hub dijalankan **di browser** untuk Fase 1-2, bukan sebagai proses server.
  Alasan: node simulasi sudah cukup untuk demo, dan transport WS/MQTT sebaiknya
  dibangun bersamaan dengan ESP32 yang nyata, bukan sebelumnya.
- K016: pengecualian aturan paritas F114 wajib ditandai komentar `paritas-ok:`
  beserta alasannya, dan jumlah penandanya diuji (saat ini 2). Kalau bertambah,
  test gagal dan harus ditinjau. Lebih baik daripada regex penebak yang diam-diam
  memaafkan pelanggaran baru.

**Hambatan teknis yang ditemukan**
- `node --experimental-strip-types` tidak mendukung **constructor parameter
  property** TypeScript. Dua kelas harus diubah ke field eksplisit.
- Urutan pemeriksaan registry: penghuni slot diperiksa sebelum kesesuaian
  kapabilitas. Satu test salah memakai slot yang sudah terisi; test diperbaiki,
  bukan urutan pemeriksaannya (urutannya memang benar).

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. Risiko R01 merah di sesi keempat.**
  Seluruh jalur perangkat sudah siap menerima node fisik; yang belum ada barangnya.
- Transport WS/MQTT belum dibuat (sengaja, lihat K015). Firmware ESP32 belum ditulis.
- Twin masih belum pernah dilihat langsung di browser oleh manusia.
- Belum ditanyakan ke admin BTN: tim 3 atau 5, format Live Pitching.

**Berikutnya**
- F111 mesin skenario + F112 pustaka skenario (gas, korsleting, MCB salah, termal).
  Itu yang membuat skrip demo 90 detik bisa dijalankan dengan hotkey.
- Lalu F031 deteksi gas + F034 eskalasi + F036 mitigasi.

---

## 2026-11-17 (sesi 5) - F031, F032, F034, F036, F111, F112

**Dikerjakan**
- **F111** mesin skenario (`server/src/mesin-skenario.ts`): suntikan masuk lewat
  **jalur telemetri yang sama** dengan perangkat nyata -- mesin menyuntik nilai ke node
  simulasi, node itu mengirim telemetri biasa. Tidak ada pintu belakang ke mesin deteksi.
  Bisa dihentikan di tengah dan state kembali bersih (aturan 5, dipakai tombol reset F122).
- **F112** pustaka 8 skenario (`fixtures/skenario.ts`), masing-masing dengan hotkey dan
  `dasarNyata` yang bisa dirujuk. Dua di antaranya adalah skenario yang **harus diam**:
  lonjakan sensor sesaat dan suhu siang ekstrem yang naik lambat.
- **F031** deteksi gas LPG (`server/src/deteksi.ts`): ambang berjenjang
  400/1000/3000 ppm dengan **durasi konfirmasi wajib**, dan gradien cepat
  (>= 120 ppm/detik) memangkas durasi jadi setengah.
- **F032** deteksi kebakaran dini dari **laju kenaikan suhu**, bukan ambang absolut.
  Laju dihitung dengan regresi kuadrat terkecil, bukan selisih dua titik ujung.
- **F034** rantai eskalasi 5 tingkat. Tingkat 0 (buzzer di perangkat) **tidak butuh
  jaringan**. Eskalasi berhenti saat ADA YANG MENGAKUI, bukan saat sensor kembali normal.
- **F036** mitigasi otomatis: buzzer selalu, pemutusan daya hanya sirkuit di **ruangan
  yang sama**, dan sirkuit penerangan **tidak pernah** diputus otomatis.
- **F014** layer keselamatan di twin (`app/src/Keselamatan.tsx`): status bahaya tertinggi
  per ruangan, dengan tombol skenario dan badge simulasi di panel.
- **80 test hijau** (39 shared + 41 server), typecheck bersih, build app sukses.

**Keputusan baru**
- K017: mesin deteksi **digerakkan tick, bukan setTimeout**. Semua waktu masuk sebagai
  argumen `sekarang`. Dua alasan: bisa diuji deterministik, dan bisa dipercepat untuk
  demo (F113). Tidak ada `Date.now()` tersembunyi di jalur keputusan.
- K018: field `harapan` pada skenario dibuat **berjenis, bukan kalimat bebas**, supaya
  diperiksa program (F111 aturan 3). Pustaka demo jadi suite tes regresi: skenario yang
  tidak memicu hasil yang diharapkan = test gagal.
- K019: mitigasi gas **tidak pernah** menyalakan kipas atau alat listrik. Motor listrik
  memercik. Kesalahan ini terlihat cerdas tapi membunuh; instruksinya buka jendela manual.

**Hambatan teknis yang ditemukan**
- **Alarm kebakaran palsu di ruangan yang adem.** Derau sensor 0,4 derajat C dalam 2
  detik = 12 derajat C per menit, melewati ambang kritis 8. Bug nyata, **ketangkap test
  bukan mata**. Perbaikan: laju tidak boleh dihitung sebelum jendela >= 20 detik dan
  >= 4 sampel. Dua test regresi dipasang supaya tidak kembali.

**Macet / belum jelas**
- **Belanja komponen ESP32 MASIH belum dikerjakan. R01 merah di sesi kelima.**
  Tenggat kotak jalan 6 Des, pengiriman 3-5 hari, MQ-5 butuh burn-in 24 jam.
  Seluruh jalur software sudah siap menerima node fisik; barangnya yang tidak ada.
- F024 masih Fase 2 dan belum ada, padahal F026 bergantung padanya. Untuk F026 hanya
  pola arcing yang diperlukan, bukan seluruh baseline 72 jam.
- Twin masih belum pernah dilihat langsung di browser oleh manusia.
- Belum ditanyakan ke admin BTN: tim 3 atau 5, format Live Pitching.

**Berikutnya**
- F026 simulasi korsleting + lokalisasi segmen. Itu pembeda terkuat vs produk IoT biasa:
  bukan "rumah ini bermasalah", tapi "segmen ini, sekian meter dari panel, di plafon dapur".

---

## 2026-11-18 (sesi 6) - F026, dan pemeriksaan frasa terlarang

**Dikerjakan**
- **F026** lokalisasi titik gangguan. `shared/src/topologi.ts` merunut topologi
  sirkuit dari panel: skema hanya menyimpan kumpulan segmen berkoordinat, hubungan
  induk-anak dirunut dari geometri. **Tap di tengah segmen ikut tertangani** -- di
  `c-outlet` dua kamar di-tap dari tengah jalur lantai ruang tamu, persis seperti
  instalasi nyata, dan tanpa itu kedua cabang jadi segmen terputus.
- Jarak yang dilaporkan adalah **panjang kabel dari panel**, bukan garis lurus.
  Tukang membobok mengikuti kabel. Untuk pompa, bedanya lebih dari 1 m.
- Lokalisasi: satu segmen bisa menjelaskan bukti bila seluruh beban terganggu ada
  di hilirnya DAN tidak ada beban normal di hilirnya. Beban `tidak_terpantau`
  tidak menyempitkan apa pun -- rentang jadi lebar, dan **rentang lebar yang jujur
  lebih berguna daripada satu titik yang dikarang**.
- `server/src/listrik.ts`: pola panel (osilasi arus, lonjakan berulang, tegangan
  anjlok berbeban) + diagnosa gabungan sampai narasi.
- Dua skenario baru: `korsleting-cabang-kamar` (hotkey `L`) dan
  `korsleting-tanpa-laporan` yang ada khusus untuk memaksa sistem mengaku tidak
  bisa menunjuk segmen.
- `Harapan` dapat dua jenis baru, `lokalisasi` dan `pola_listrik`. Skenario
  membawa `gangguanSegmen` sebagai **kunci jawaban**, jadi benar atau tidaknya
  lokalisasi diuji program, bukan dinilai mata.
- Twin: segmen tersangka disorot oranye lebih tebal, **sisanya diredupkan**, dan
  panel menampilkan jarak dalam meter paling depan.
- `scripts/check-frasa.mjs` akhirnya ditulis. Skripnya sudah dirujuk
  `package.json` sejak lama tapi filenya tidak ada, jadi pemeriksaan itu
  sebenarnya tidak pernah berjalan. Sekarang 0 pelanggaran.
- **100 test hijau** (51 shared + 49 server), typecheck bersih, build app sukses.

**Keputusan baru**
- K020: satu titik ukur di panel hanya bisa menyebut **ada sesuatu di rumah ini**.
  Yang menyempitkan ke sirkuit lalu ke segmen adalah laporan titik beban +
  as-built. Pembagian kerja ini ditulis di kepala `server/src/listrik.ts` dan
  diuji: pola panel tanpa laporan beban TIDAK PERNAH menunjuk segmen.
- K021: keyakinan dibatasi `sedang`, bahkan ketika dua jenis bukti sejalan. Kita
  bukan perangkat proteksi tersertifikasi, dan juri teknis akan menguji ini.
- K022: id segmen diturunkan dari indeks (`c-outlet#2`) lewat `idSegmen()`, bukan
  disimpan di skema. Alasannya: menambah field id ke `SegmenKabel` memaksa migrasi
  seluruh fixture tanpa menambah informasi apa pun.
- K023: pengecualian frasa terlarang ditandai `frasa-ok:` beserta alasannya dan
  jumlahnya dilaporkan, pola yang sama dengan `paritas-ok:` (K016).

**Hambatan teknis yang ditemukan**
- **Peringatan arcing palsu pada rumah yang sedang tenang.** Derau normal
  1,4 +/- 0,25 A memicu `osilasi_arus`, karena jumlah pembalikan arah ternyata
  tidak membedakan apa pun -- derau acak juga berbalik arah di hampir setiap
  sampel. Pembeda yang benar adalah **besar lompatan antar sampel relatif lebar
  sebaran**: derau ~0,35, osilasi dua nilai ~1,0. Ketangkap test regresi sesi 5
  pada percobaan pertama, bukan oleh mata.
- Spec F026 mengandaikan F024 bisa menyebut sirkuit dari sensor. Tidak bisa:
  hanya ada satu slot `listrik` di seluruh template. Spec diperbarui dengan
  pembagian kerja yang sebenarnya, dan itu memperkuat tesis as-built.
- Skrip `check:frasa` di `package.json` menunjuk file yang tidak ada, jadi exit 1
  tanpa pernah memeriksa apa pun. Pelajaran: perintah yang tidak pernah
  dijalankan sama saja dengan tidak ada.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah di sesi keenam.**
  Tenggat kotak jalan 6 Des, pengiriman 3-5 hari, MQ-5 butuh burn-in 24 jam.
  Ini tidak bisa dikejar dengan ngoding lebih cepat.
- Twin masih belum pernah dilihat langsung di browser oleh manusia. `npm run dev`
  sudah jalan dan build sukses, tapi itu bukan hal yang sama.
- Belum ditanyakan ke admin BTN: tim 3 atau 5, format Live Pitching.
- F113 percepatan waktu demo belum ada. Skenario korsleting butuh 32 detik penuh
  sebelum keyakinan naik ke `sedang`. Cukup untuk skrip 90 detik, tapi sempit.

**Berikutnya**
- F102 kamus intent lokal (8 intent, tanpa internet) lalu F101 antarmuka chat.
  Narasi diagnosa F026 sudah jadi, jadi chatbot punya sesuatu untuk dinarasikan.
- F051 pemantauan termal, satu-satunya P0 Fase 1 non-chatbot yang masih kosong.

---

## 2026-11-18 (sesi 7) - F101, F102, F103, F104, F107, dan F009 secukupnya

Arahan sesi ini: **fokus aplikasi, hardware tidak jadi penghalang.** Semua
dikerjakan di atas node simulasi, yang memang klien protokol penuh (F114), jadi
tidak ada kode di jalur ini yang perlu berubah saat ESP32 masuk.

**Dikerjakan**
- **F102** kamus intent lokal (`shared/src/intent.ts`): 8 intent demo-kritis,
  masing-masing minimal 5 variasi informal. Nol panggilan jaringan di jalurnya.
- **F107** pagar keamanan (`shared/src/pagar.ts`): klasifikasi aksi sebagai
  TABEL DI KODE, bukan di prompt. `matikan_deteksi` ditolak untuk semua peran
  termasuk admin, dan tidak punya jalur konfirmasi. Diuji dengan 10 kalimat.
- Konfirmasi menyatakan **akibat konkret yang diturunkan dari as-built**:
  "Sirkuit Dapur akan mati -- kulkas dan yang tertancap di outlet dapur ikut
  mati." Kata "kulkas" bisa diucapkan karena `t-outlet-kulkas` memang ada di
  sirkuit itu, bukan karena ditebak.
- Pembisuan alarm maksimal 10 menit lalu **aktif kembali sendiri**, diperiksa
  per tick bukan setTimeout (K017). Yang dibisukan hanya bunyinya; tingkat
  bahaya dan eskalasi tidak pernah turun, dan itu diuji.
- **F103** 8 alat (`server/src/alat.ts`). Metrik tanpa perangkat pelapor
  mengembalikan `ok: false`, **bukan nol** -- nol akan jadi "suhu 0 derajat"
  pada rumah yang sensornya mati. Jadwal perawatan mengaku belum ada daripada
  mengirim daftar kosong yang terbaca "tidak ada perawatan".
- **F009** matriks peran secukupnya: developer dan bank tidak bisa membaca satu
  unit, hanya agregat. Agregat portofolio dihitung dari as-built 500 unit,
  bukan dari telemetri, jadi tidak memuat perilaku penghuni mana pun.
- **F101/F104** asisten (`server/src/asisten.ts`) + panel chat
  (`app/src/Chat.tsx`): ruangan yang disebut jawaban bisa diklik untuk membawa
  kamera, jejak alat ditampilkan supaya angkanya bisa diaudit.
- **F107 aturan 5**: event `audit` di bus, tidak pernah dibuang walau buffer
  mentah penuh. Diuji dengan membanjiri 4000 tick.
- **147 test hijau** (73 shared + 74 server), typecheck bersih, build sukses,
  frasa terlarang nol.

**Keputusan baru**
- K024: urutannya `ucapan -> intent LOKAL -> pagar DI KODE -> alat -> jawaban`.
  LLM tidak ada di jalur 8 intent kritis sama sekali. Bukan dipanggil lalu
  diabaikan -- tidak dipanggil.
- K025: kata TIDAK di-stem. Stemming bahasa Indonesia menyatukan "matikan" dan
  "mati"; di sistem yang bisa memutus listrik itu bukan penyederhanaan aman.
- K026: pelabelan `sumber` ditulis sebagai TABEL, bukan ternary. Pemeriksaan
  paritas F114 melarang cabang berdasarkan `sumber`, dan menambah penanda
  pengecualian untuk sekadar dua kata akan melemahkan pemeriksaannya. Jumlah
  penanda `paritas-ok:` tetap 2.
- K027: twin di browser memakai `servoMacetDi: 90` secara bawaan. Komentar di
  `store.ts` sudah lama mengaku "satu slot sengaja dibuat gagal" padahal
  kodenya mengirim `{}`. Sekarang klaimnya benar, dan demo kejujuran F104 bisa
  diperagakan tanpa hardware.

**Hambatan teknis yang ditemukan**
- **"matikan listrik dapur" memilih sirkuit PENERANGAN.** Mencari sirkuit
  pertama yang punya titik beban di ruangan itu menemukan `c-penerangan`,
  karena lampu dapur memang ada di sirkuit penerangan. Artinya chat menawarkan
  pemutusan penerangan seluruh rumah -- padahal orang butuh melihat untuk bisa
  keluar (F027, F036 aturan 2). Sekarang sirkuit penerangan tidak pernah
  dipilih untuk permintaan per ruangan, dan di antara sisanya dipilih yang
  paling terpusat di ruangan itu.
- **"gas" adalah kata setuju dalam bahasa sehari-hari.** Di produk pendeteksi
  kebocoran gas LPG, `cek gas` bisa terbaca sebagai persetujuan memutus
  listrik. Kata itu dikeluarkan dari daftar konfirmasi.
- **"jangan matikan listrik"** terbaca sebagai perintah memutus daya. Intent
  yang mengubah keadaan sekarang punya daftar pembatal.
- Jawaban korsleting sempat **5 kalimat**, melanggar F101 aturan 5, karena pola
  panel disebut dua kali. `narasiLokasi` dipisah dari `narasi` penuh. Test
  3-kalimat sekarang dijalankan di SEMUA skenario, bukan hanya yang tenang.
- Enum internal bocor ke teks pengguna (`status tidak_patuh`). Ada test khusus
  sekarang yang mencari pola `huruf_huruf` di seluruh jawaban.
- Test saya sendiri salah: melarang kata "berhasil" padahal kalimat jujurnya
  justru "saya tidak bilang **berhasil** sebelum perangkat membalas". Yang
  dilarang adalah KLAIM keberhasilan, bukan katanya.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah di sesi ketujuh.**
  Ini satu-satunya hal yang tidak bisa dikejar dengan ngoding, dan sekarang
  satu-satunya kriteria F104 yang belum tercentang: servo yang bergerak di meja.
- Pemanggilan LLM untuk pertanyaan di luar 8 intent belum ada. `BATAS_LLM_MS`
  sudah terdefinisi dan `perluLlm` sudah dikembalikan, tapi jalur daringnya
  belum dibangun. Itu sengaja: yang menyelamatkan demo adalah yang lokal.
- Twin masih belum pernah dilihat langsung di browser oleh manusia.
- F051 pemantauan termal masih kosong; `cek_suhu` menjawab dari metrik mentah,
  bukan dari indeks kenyamanan.

**Berikutnya**
- F051 pemantauan termal + heatmap: satu-satunya P0 Fase 1 yang masih kosong,
  dan `cek_suhu` sudah menunggu angka yang lebih berarti daripada derajat mentah.
- Buka twin di browser dan periksa sendiri: `npm run dev`, lalu tanya
  "rumah aman nggak", tekan `L`, lalu "tutup garasi".

---

## 2026-11-18 (sesi 7, lanjutan) - F051, dan Fase 1 selesai 27/27

**Dikerjakan**
- **F051** pemantauan termal. `shared/src/termal.ts` murni, `server/src/termal.ts`
  mengakumulasi dari jalur telemetri, `app/src/Termal.tsx` menggambar heatmap.
- **Indeks panas** (Rothfusz/NWS) dengan **batas berlakunya ditegakkan**: tidak sah
  di bawah ~27 derajat atau 40% RH, dan di luar sana rumusnya bisa mengembalikan
  angka lebih rendah dari suhu sebenarnya. Di luar rentang indeks = suhu, dan
  `berlaku: false` ikut dikembalikan supaya UI tidak menyebutnya "terasa".
  Hasilnya: 31 derajat @ 80% RH terasa **40,9**, @ 50% terasa **32,6**. Selisih
  8 derajat itulah alasan heatmap tidak boleh diwarnai suhu mentah.
- **`jam_di_atas_30` diintegrasi dari selang waktu, bukan dihitung per sampel.**
  Interval telemetri bisa melambat (mode hemat baterai F010), dan menghitung per
  sampel akan membuat rumah yang sensornya melambat terlihat lebih adem. Diuji:
  61 sampel/menit dan 7 sampel/10 menit pada jendela sama -> jam yang sama.
- Ruangan tanpa sensor **diestimasi dan ditandai** (aturan 4): di UI lebih pudar
  **dan** bergaris, karena satu penanda bisa terlewat di layar booth yang terang.
  Tanpa satu pun sensor, heatmap **kosong** -- bukan terisi estimasi dari ketiadaan.
- Agregat unit diambil dari ruangan **terukur** paling panas, bukan estimasi.
  Angka itu nanti masuk portofolio (aturan 5); agregat 500 unit tidak boleh
  berdiri di atas tebakan.
- `cek_suhu` di chat sekarang menjawab dengan indeks panas + jam di atas ambang,
  bukan derajat sesaat. Pertanyaan umum dijawab dari ruangan terukur; pertanyaan
  per ruangan dijawab apa adanya, dengan tanda estimasi bila perlu.
- **168 test hijau** (87 shared + 81 server). **Fase 1 selesai: 27/27.**

**Keputusan baru**
- K028: angka tidak pernah diklaim harian di bawah 20 jam jendela terpantau, dan
  panjang jendelanya **selalu ikut disebut**. "6 jam di atas 30" tanpa konteks
  terbaca seperti 6 dari 24, padahal bisa 6 dari 7.
- K029: koreksi orientasi dibuat sederhana dengan sengaja -- ruangan sisi barat
  diberi tambahan tetap 1,5 derajat. Posisi matahari yang benar adalah F016
  (Fase 3). Sampai itu ada, tandanya tetap `estimasi: true`.

**Hambatan teknis yang ditemukan**
- **Jawaban ruangan estimasi tidak menyebut sumber data**, melanggar F101 aturan
  3. Cabang estimasi menukar kalimat sumber dengan kalimat estimasi, padahal
  keduanya wajib. Sumber pengukuran yang mendasari estimasi tetap harus disebut.
- **Pertanyaan umum "panas nggak" dijawab dari ruangan estimasi**, karena
  ruangan terpanas kebetulan hasil estimasi. Menyodorkan tebakan sebagai jawaban
  utama padahal ada pengukuran. Sekarang pertanyaan umum hanya memakai ruangan
  terukur. Ini juga menghilangkan kerapuhan test akibat derau sensor.
- **"0,0 jam di atas 30 derajat dari 0,0 jam yang terpantau"** -- benar secara
  aritmetika, tidak berarti apa pun bagi pembacanya. Durasi di bawah satu jam
  sekarang dinyatakan dalam menit atau detik.
- Jawaban termal sempat 4 kalimat. `narasiTermalRingkas` dipisah dari
  `narasiTermal`, dan test 3-kalimat yang sudah ada langsung menangkapnya.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah.** Sekarang
  satu-satunya hal yang menahan dua kriteria penerimaan: servo yang bergerak di
  meja (F104) dan heatmap yang berubah dari sensor fisik (F051). Keduanya sudah
  jalan dari node simulasi lewat jalur yang sama.
- Twin masih belum pernah dilihat langsung di browser oleh manusia.
- Belum ditanyakan ke admin BTN: tim 3 atau 5, format Live Pitching.

**Berikutnya**
- Fase 1 selesai. Pilihan berikutnya ada tiga arah: F113 percepatan waktu demo
  (membuat angka harian bisa diperagakan dalam 30 detik), F122 mode pameran
  (teks diperbesar, reset cepat, hotkey lengkap), atau F092 dashboard cluster
  500 unit untuk cerita ke bank.
- Yang paling mendesak tetap bukan kode: ESP32, admin BTN, materai, deck.

---

## 2026-11-18 (sesi 8) - F052, F091, F092, F113, F122

Arahan: fokus aplikasi dan software. Fase 1 sudah selesai, jadi sesi ini
mengambil lapisan yang membuat produknya bisa dijual: 500 unit, bukan satu.

**Dikerjakan**
- **F052** indeks kelayakhunian (`shared/src/indeks.ts`). 500 unit dalam 50 ms.
  Komponen yang tidak terukur bernilai `null` dan indeks dinormalkan ke bobot
  yang terukur -- **bukan** diisi nilai netral 50, yang akan membuat rumah tanpa
  sensor terlihat sedang-sedang saja padahal yang benar "kami belum tahu".
- Temuan kritis **membatasi** indeks ke 60, bukan menguranginya. Pengurangan
  masih bisa menghasilkan angka tinggi kalau komponen lain sempurna.
- **F091** hierarki portofolio (`shared/src/portofolio.ts`): unit -> blok ->
  cluster, agregasi ke atas otomatis. Tidak ada fungsi yang mengembalikan
  rata-rata saja; p10, median, p90, terburuk, dan sebaran per pita selalu ikut.
- **F092** dashboard cluster (`app/src/Klaster.tsx`), hotkey `9`.
- **F113** percepatan waktu (`server/src/waktu.ts`): riwayat sintetis 24 jam
  dengan pola harian, **lag termal** (puncak pukul 14.5 bukan tengah hari,
  karena massa atap melepas panas terlambat), penurunan malam yang lambat, dan
  akhir pekan sedikit lebih panas. Hotkey `H` mengisinya dalam satu klik.
- **F122** mode pameran: tabel hotkey dipindah ke `shared/src/hotkey.ts`,
  legenda tampil di panel, mode teks besar (`X`), dan `npm run skrip`
  menghasilkan `docs/skrip-demo.txt` untuk dicetak dan ditempel di meja booth.
- **208 test hijau** (111 shared + 97 server).

**Keputusan baru**
- K030: **temuan sistemik dipisah dari daftar prioritas.** Temuan yang ada di
  lebih dari separuh cluster bukan daftar kerja per rumah; alamatnya pengembang.
  Daftar prioritas hanya memuat sebab yang MEMBEDAKAN unit, dan ada test yang
  menolak baris prioritas yang memakai sebab sistemik.
- K031: `MIN_KELENGKAPAN_BANDING = 50`. Indeks 100 dari kelengkapan 25% dan
  indeks 70 dari kelengkapan 40% bukan angka sebanding. Unit di bawah ambang
  ditandai `sementara` -- pudar dan bergaris, kosakata visual yang sama dengan
  ruangan estimasi di heatmap termal.
- K032: tabel hotkey hidup di `shared`, bukan sebagai rentetan `if` di
  komponen React, SUPAYA BENTROKANNYA BISA DIUJI. Lihat hambatan di bawah.
- K033: indeks as-built dimemoizasi di Hub, tapi unit yang sedang dibuka
  dihitung ulang setiap kali -- kelengkapannya naik saat sensor melapor, dan
  dashboard harus menunjukkannya hidup. Ada test yang menjaga keduanya.

**Hambatan teknis yang ditemukan**
- **491 dari 500 unit tampil berstatus "aman"** padahal septiknya 3,4 m dari
  sumur. Sebabnya `tingkatTerburuk` diambil dari `validasiUnit`, yang memeriksa
  kesahihan SKEMA -- dan unit itu lolos validasi skema dengan sempurna.
  Kepatuhan SNI sekarang ikut menentukan tingkat terburuk, dan ada test yang
  menolak bila ada satu pun unit berstatus aman.
- **Daftar prioritas berisi 12 baris yang bunyinya identik.** Itu yang memaksa
  pemisahan sistemik vs per-unit (K030), dan hasilnya jauh lebih kuat daripada
  rencana awal: satu keputusan tingkat pengembang + 9 unit yang benar-benar
  perlu dikunjungi.
- **Saya membuat bentrokan hotkey sendiri:** `KeyP` untuk mode pameran, padahal
  sudah dipakai skenario lonjakan sesaat. Keduanya berjalan bersamaan tanpa
  pesan error apa pun -- bug yang baru terasa di depan juri. Tabel hotkey
  dipindah ke `shared` dan diberi dua test bentrokan.
- Mengganti blok besar di `hub.ts` lewat skrip Python sempat memotong bagian
  atas berkas. Dipulihkan dari git, lalu diganti per nomor baris dengan
  pemeriksaan batas. Pelajaran: untuk blok panjang, periksa batasnya dulu.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah di sesi kedelapan.**
- Tingkat developer dan bank di F091 bentuknya sudah siap tapi belum bisa diuji:
  butuh cluster kedua untuk membuktikan isolasi antar developer (F009 aturan 5).
- Replay insiden dari data terekam (F113) belum ada. `JamDemo` dan riwayat
  sintetis sudah, dan itu yang dibutuhkan demo.
- Notifikasi OS dan screensaver di mode pameran bukan pekerjaan kode -- itu
  setelan laptop yang dibawa ke pameran.
- Twin masih belum pernah dilihat langsung di browser oleh manusia.

**Berikutnya**
- F123 fallback demo: yang harus terjadi kalau WiFi, PLN, atau kotak fisik mati
  di tengah pitching. Depends F113 dan F122 yang sekarang sudah ada.
- F023 pemantauan beban dan F024 baseline 72 jam: sekarang bisa diperagakan
  karena riwayat sintetis sudah ada.
- Yang paling mendesak tetap bukan kode.

---

## 2026-11-18 (sesi 9) - F023, F024 baseline, F123

**Dikerjakan**
- **F023** pemantauan beban (`shared/src/beban.ts` + `server/src/beban.ts`).
  Dua angka yang tidak boleh tertukar: beban **as-built** per sirkuit (tersedia
  untuk 500 unit tanpa satu sensor pun) dan beban **terukur** yang cakupannya
  masih seluruh rumah karena titik ukurnya satu. Setiap hasil terukur membawa
  `cakupan`, dan narasinya menyebut "seluruh rumah" secara eksplisit.
- Ambang 80%/95% **dengan durasi wajib** (60 s / 30 s). Tanpa durasi, lonjakan
  saat kulkas start akan menyalakan merah tiap beberapa menit.
- Batas arus diturunkan dari `dayaTerpasangVA` panel, bukan di-hardcode.
- Tegangan di bawah 190 V ditandai **dengan sebab fisiknya**: motor menarik
  arus lebih besar untuk daya yang sama, dan itu panas berlebih yang tidak
  disadari. Bukan soal lampu meredup.
- **F024 baseline** per jam-dalam-sehari, dengan sampel `mutu: curiga` dibuang
  dan jumlah yang dibuang **dilaporkan**. Di bawah 72 jam, `siap: false` dan
  penyimpangan mengembalikan null -- status itu diucapkan di UI dan chat.
- **F113** riwayat sintetis sekarang juga membangkitkan arus dan tegangan
  dengan pola harian (subuh pompa, siang kosong, malam puncak), jadi baseline
  72 jam terbentuk dalam satu klik (`H`).
- **F123** fallback (`shared/src/fallback.ts`): 6 tingkat, masing-masing
  menandai apakah **sudah bisa diuji sekarang** atau menunggu barang. Kalimat
  untuk tingkat 3 ditulis di kode dan ikut tercetak -- saat hardware mati di
  depan juri adalah saat paling buruk untuk menyusun kalimat.
- `npm run skrip` sekarang mencetak tingkat fallback + ceklis tas, dan tiap
  barang di ceklis menyebut fallback mana yang bergantung padanya.
- Panel beban di twin, dan `cek listrik` di chat memakai persentase + baseline,
  bukan arus mentah.
- **230 test hijau** (127 shared + 103 server).

**Keputusan baru**
- K034: z-skor penyimpangan dihitung terhadap simpangan **di dalam jam itu**,
  bukan simpangan seluruh jendela. Lihat hambatan -- ini bukan preferensi.
- K035: ada batas bawah simpangan per jam (5% rata-rata jam itu, minimum
  0,05 A). Jam yang sangat tenang tanpa batas ini akan menghasilkan z-skor
  raksasa dari selisih sebatas resolusi sensor.
- K036: tiap tingkat fallback membawa tanda `bisaDiujiSekarang`. Aturan 5 F123
  bilang fallback yang belum diuji bukan fallback, jadi yang masih janji harus
  terlihat sebagai janji -- termasuk di kertas yang tercetak.

**Hambatan teknis yang ditemukan**
- **Bug statistik yang paling layak diingat sejauh ini.** Versi pertama
  `periksaPenyimpangan` memakai simpangan baku SELURUH JENDELA sebagai pembagi
  z-skor. Simpangan itu didominasi oleh pola hariannya sendiri (1,0 A siang vs
  3,2 A malam), bukan oleh derau di dalam satu jam. Akibatnya arus 3,3 A pada
  tengah hari -- tiga kali kebiasaan jam itu -- **lolos sebagai normal**, dan
  seluruh klaim "lapisan IT yang tidak dimiliki perangkat konsumen" jadi kosong.
  Setelah dibetulkan: 3,2 A normal pada jam 20, menyimpang pada jam 12.
- Jawaban `cek listrik` sempat 4 kalimat saat tegangan anjlok, karena catatan
  tegangan sendiri sudah dua kalimat. Ditambah `catatanRingkas` satu kalimat
  yang tetap menyebut sebab fisiknya. Test 3-kalimat yang menangkapnya.
- Test beban saya sendiri salah hitung: 1050 VA pada MCB 6A = 79,5%, tepat di
  bawah ambang 80%. Diperbaiki dengan kasus yang memang nyata -- penghuni
  menambah satu stop kontak 150 VA lalu MCB diturunkan.
- Heredoc bash gagal untuk berkas panjang berisi banyak tanda kutip. Dipakai
  Write tool untuk berkas test dan entri log.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah di sesi kesembilan.**
  Sekarang menahan 4 kriteria penerimaan di 4 fitur berbeda.
- Beban per sirkuit yang TERUKUR butuh PZEM per sirkuit. Yang ada sekarang satu
  titik ukur, dan itu diakui di kode, di UI, dan di spec.
- Dua dari enam pola F024 belum ada (`konsumsi_hantu` butuh F044 mode rumah,
  `mcb_tidak_sesuai_kabel` sudah ada sebagai E01 tapi belum lewat jalur pola).
- Twin masih belum pernah dilihat langsung di browser oleh manusia.

**Berikutnya**
- F081 arsip as-built atau F041 deteksi intrusi, keduanya P0 Fase 2 murni
  software. F041 menambah satu skenario demo yang berbeda jenis.
- Atau: berhenti menambah fitur dan mulai menyiapkan deck. Tinggal 12 hari,
  dan yang disubmit 30 Nov adalah Business Ideation, bukan kode.

---

## 2026-11-18 (sesi 10) - F044 Mode Rumah, F041 Deteksi Intrusi, F024 Konsumsi Hantu

**Dikerjakan**
- **F044 Mode Rumah** (`shared/src/keamanan.ts` + `server/src/keamanan.ts`):
  5 status mode rumah (`di_rumah`, `pergi`, `tidur`, `liburan`, `renovasi`).
  Aturan keselamatan ditegakkan: sensor gas, api, dan kebocoran tidak pernah
  bisa dimatikan oleh mode rumah apa pun. Override manual selalu diutamakan.
- **F041 Deteksi Intrusi** tanpa kamera:
  Menolak ketergantungan kamera CCTV (privasi penghuni MBR, biaya hardware rendah,
  nol bandwidth). Menggunakan korelasi reed switch pintu (`kontak`) dan PIR motion (`gerak`):
  - Kontak terbuka diikuti PIR dalam jendela 60 detik saat mode `pergi`/`liburan` -> Alarm keyakinan `tinggi`.
  - PIR sesaat tanpa kontak awal -> status Waspada keyakinan `rendah` (supresi alarm palsu gorden/hewan).
  - Gerak saat `di_rumah` atau `renovasi` diabaikan sepenuhnya (nol alarm palsu).
- **F024 Konsumsi Hantu**: `periksaKonsumsiHantu` mendeteksi anomali beban listrik terus-menerus
  (> 1,2 A) saat mode rumah `pergi` atau `liburan`.
- **Chatbot Local Intents**: menambahkan intent lokal `ganti_mode_rumah` dan `cek_mode_rumah`
  (nol panggilan LLM / jaringan) dan mendaftarkannya pada pagar otorisasi `pagar.ts`.
- **Skenario & Fixtures Demo**:
  - Menambahkan harapan `intrusi` pada mesin skenario.
  - Skenario baru `intrusi-rumah-kosong` (hotkey `KeyI`, mode `pergi`) dan `gerak-saat-renovasi` (mode `renovasi`).
- **Integrasi UI App**:
  - Tombol switcher Mode Rumah interaktif di sidebar web app.
  - Banner peringatan deteksi intrusi aktif dengan tingkat keparahan & keyakinan.
- **244 test hijau** (137 shared + 107 server), typecheck bersih, 0 pelanggaran frasa terlarang.

**Keputusan baru**
- K037: **Nol kamera untuk deteksi intrusi.** Desain keamanan MBR mengandalkan korelasi sensor
  sederhana (reed switch + PIR) dan konteks mode rumah. Memberikan privasi total dan biaya terjangkau.
- K038: `ganti_mode_rumah` diklasifikasikan sebagai aksi `ringan` di `pagar.ts` (bisa diakses penghuni
  tanpa izin admin/developer), namun perubahan status memancarkan audit event pada Hub bus.

**Hambatan teknis yang ditemukan**
- Node 25 `--experimental-strip-types` menolak TypeScript parameter properties pada konstruktor
  `MesinKeamanan`. Diperbaiki dengan deklarasi eksplisit class fields.
- Peningkatan keyakinan intrusi sempat tidak memicu alert baru karena `tingkat` sama-sama `alarm`.
  Diperbaiki dengan mendeteksi perubahan `tingkat` ATAU `keyakinan`.
- Test `shared/src/intent.test.ts` menjaga jumlah kelas aksi di `KELAS_AKSI`; bertambah dari 8 menjadi 9
  karena `ganti_mode_rumah` ditambahkan ke pagar.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah di sesi kesepuluh.**
- Sisa 1 pola anomali F024 (`mcb_tidak_sesuai_kabel` lewat pipeline pola beban terukur).
- Persiapan pitch deck 7 slide untuk submit 30 Nov 2026.

**Berikutnya**
- Persiapan bahan slide deck BTN Housingpreneur (7 slide: problem MBR, solusi digital twin, arsitektur offline-first, kepatuhan SNI & keselamatan, unit economics Rp 1,2 jt/unit, traksi 500 unit cluster, tim).
- Atau: F081 arsip as-built / kelanjutan dashboard developer-bank.

---

## 2026-11-18 (sesi 11) - F081 Arsip As-Built & Riwayat Rumah, F063 Model Jalur Pipa & Sanitasi

**Dikerjakan**
- **F081 Arsip As-Built & Riwayat Rumah** (`shared/src/arsip.ts`, `server/src/hub.ts`, `app/src/App.tsx`):
  - Menjawab masalah agunan KPR 15-20 tahun: rumah subsidi berganti pemilik dan direnovasi berkali-kali tanpa arsip.
  - Aturan 1: *Append-only*. Data as-built tidak pernah ditimpa. Setiap pembaruan menghasilkan nomor versi berurutan.
  - Aturan 2: Setiap revisi wajib mencantumkan alasan. Perubahan dengan foto menghasilkan keyakinan `tinggi`, tanpa foto `rendah`.
  - Aturan 3: Fungsi `cetakLembarSkemaTukang` mengekspor lembar panduan kerja lapangan berbasis teks (ASCII & tabel ringkas) yang bisa dicetak untuk tukang yang tidak menggunakan aplikasi pintar.
  - Aturan 4: Penghuni melihat riwayat menyeluruh; developer, pengelola, dan bank hanya melihat kategori teknis (listrik, sanitasi, struktur, perangkat) guna menjaga privasi penghuni.
  - Aturan 5: Perubahan oleh tukang tercatat nama dan perannya secara eksplisit.
  - Chatbot Intent lokal `cek_arsip_rumah`: menjawab pertanyaan riwayat renovasi/as-built tanpa internet/LLM.
  - Tombol UI "📄 Cetak Lembar As-Built Tukang" dengan modal tampilan cetak.
- **F063 Model Jalur Pipa As-Built & Sanitasi** (`shared/src/pipa.ts`, `app/src/Pipa.tsx`):
  - Model koordinat 3D nyata segmen pipa, diameter inci, bahan PVC, dan titik keluaran (keran, shower, kloset, floor drain).
  - Aturan 2: Visualisasi 3D membedakan warna suplai air bersih (`#29b6f6`) dan sanitasi air kotor (`#8d6e63`).
  - Aturan 1 & 3: Posisi septic tank dan sumur air ditampilkan di kanvas 3D twin, menjadi dasar input validator jarak SNI (F065).
  - Aturan 5: Bila posisi belum diukur, ditandai `data_kurang` dan tidak pernah diasumsikan sembarangan.
  - Preset layer `sanitasi` ditambahkan ke switcher UI layer.
- **256 test hijau** (148 shared + 108 server), 0 pelanggaran frasa terlarang, typecheck bersih.

**Keputusan baru**
- K039: **Arsip As-Built sebagai nilai permanen agunan BTN.** Nilai utama twin di mata bank bukan hanya pemantauan sensor saat ini, melainkan riwayat kesehatan aset (aset passport) selama 20 tahun masa KPR FLPP.
- K040: **Lembar Tukang Tanpa Ketergantungan Gawai.** Realitas tukang di perumahan subsidi: banyak yang tidak membawa ponsel pintar atau kuota data. Ekspor ASCII sheet yang bisa dicetak fisik di kertas menjembatani twin digital dengan pekerjaan fisik lapangan.

**Hambatan teknis yang ditemukan**
- Event bus typecheck error: `peristiwa` dimasukkan langsung ke objek `Event` di `hub.ts`, padahal interface `Event` membungkus payload non-telemetri di dalam field `data`. Diperbaiki dengan memasukkan metadata ke dalam `data: { peristiwa, ... }` dan menambahkan `ts` serta `deviceId`.

**Macet / belum jelas**
- **Belanja komponen ESP32 masih belum dikerjakan. R01 merah di sesi kesebelas.**
- Persiapan pitch deck 7 slide menjelang submit 30 Nov 2026.

**Berikutnya**
- Persiapan draft slide deck (7 slide) untuk Business Ideation BTN Housingpreneur Batch 3.
- Atau: F045 jejak aktivitas & linimasa kejadian (event timeline replay).

---

## 2026-11-18 (sesi 12) - F125 Kamera Privat, F126 Applicable/Non-Applicable, F127 Peta Admin, Terrain

**Dikerjakan**
- **Terrain luar** (`app/src/Terrain.tsx`, `app/src/texture.ts`): tanah rumput, jalan di sisi
  barat (searah pintu depan), paving halaman depan/belakang, pagar kavling dengan bukaan di
  depan pintu, dua rumah tetangga berderet. Murni dekorasi -- tidak ada field skema, tidak
  dibaca mesin apa pun, supaya tidak pernah disalahartikan sebagai data as-built kavling
  (yang punya aturan jujur sendiri soal data tidak lengkap, F063).
- **F125 Kamera Keamanan Privat** (`shared/src/kamera.ts`, `shared/src/schema.ts`,
  `shared/src/pagar.ts`, `app/src/KameraCctv.tsx`, `app/src/FeedKamera.tsx`): merevisi aturan 5
  F041 ("tidak ada kamera") jadi kamera yang ada tapi dipagar ketat:
  - Lokasi: kamera dalam HANYA di ruangan `fungsi: 'living'`, ditegakkan di kode
    (`validasiPenempatanKamera`), bukan konvensi.
  - Akses: `lihat_feed_kamera` di `pagar.ts` HANYA `penghuni`. Beralih peran di UI
    ("Lihat sebagai") ikut membangun ulang Asisten dengan peran baru -- satu pagar, dua
    pintu (chat dan panel kamera).
  - Varian: FLPP default tanpa kamera, KPP memasang dudukan tapi belum `terhubungSistem`,
    komersial penuh terhubung. Penghuni tetap bisa tambah/hapus manual di atas default itu.
  - Feed = `<Canvas>` kedua yang merender twin yang sama dari posisi kamera, dilabeli jujur
    sebagai render simulasi -- bukan video asli, karena ESP32-CAM belum dibeli.
- **F126 Objek Applicable vs Non-Applicable** (`shared/src/schema.ts` field `kontrolSlotId`
  pada `Bukaan` dan `TitikBeban`, `app/src/Bukaan.tsx`, `app/src/store.ts`):
  - Pintu depan (`s-pintu-depan`, smart lock) satu-satunya pintu applicable; pintu lain murni
    arsitektur. Memerintah pintu non-applicable tetap menganimasikan daun pintu di 3D, tapi
    `togglePintu` mengembalikan kalimat jujur "hanya terbuka di simulasi".
  - Stop kontak rice cooker dapur (`s-plug-ricecooker`) satu-satunya titik beban dengan smart
    plug individual; yang lain hanya bisa dipengaruhi lewat MCB sirkuit.
  - Pintu applicable lewat `hub.kirimPerintah` sungguhan, mewarisi F006 (bisa "belum
    terkonfirmasi").
- **F127 Peta Kompleks & Pengelompokan Admin** (`shared/src/peta.ts`, `app/src/PetaKompleks.tsx`,
  tab baru di `Klaster.tsx`): peta SVG yang bisa diseret per unit dan dikelompokkan, warna
  kondisi SAMA dengan `tingkatTerburuk` grid F092 (satu sumber data). Tidak mengimpor apa pun
  dari `kamera.ts` -- struktural, bukan sekadar tidak ditampilkan. Menata layout/kelompok
  digerbangi `baca_portofolio` (F009); melihat tetap terbuka untuk semua peran.
- **274 test hijau** (166 shared + 108 server), 0 pelanggaran frasa, typecheck + build bersih.

**Keputusan baru**
- K041: Fitur opsional (kamera, dan field serupa nanti) ditentukan per VARIAN kepemilikan
  (`StatusSubsidi`), lewat tabel `FITUR_VARIAN` di kode -- bukan di-hardcode per template.
  Satu template tipe36-v1 melayani FLPP, KPP, dan komersial.
- K042: "Applicable vs non-applicable" adalah field data (`kontrolSlotId`), bukan keputusan
  UI. Objek tanpa aktuator tetap bisa "diperintah" di tampilan -- jujur soal itu di teks,
  bukan dengan menonaktifkan tombolnya (tombol yang mati terasa seperti bug, bukan fitur).

**Hambatan teknis yang ditemukan**
- Menambah smart plug di sirkuit `c-outlet` secara tidak sengaja menaikkan jumlah titik beban
  "tidak terpantau" yang dibaca skenario diagnosa `korsleting-cabang-kamar`, mendorong jawaban
  chat ke 4 kalimat (melanggar F101 aturan 5). Dipindah ke `c-dapur` yang tidak dipakai
  skenario lokalisasi manapun -- pelajaran: titik beban baru di sirkuit yang dipakai skenario
  diagnosa HARUS diperiksa ulang terhadap batas kalimat chat, bukan hanya terhadap ambang MCB.
- Rotasi daun pintu awalnya diterapkan di mesh, bukan di group engsel -- daun berputar di
  sekitar titik tengahnya sendiri, bukan dari sisi engsel. Ditangkap sebelum build, bukan di
  browser.
- Kamera default yang disuntik `terapkanFiturVarian` tidak ikut tercermin saat `unit.cermin`
  true, karena injeksi terjadi SETELAH `instansiasiUnit` (yang sudah mencerminkan kamera BAKU
  template, yang kosong). Diperbaiki dengan mencerminkan kamera default sendiri memakai
  sumbu yang sama (`sumbuCerminX`, duplikat sengaja dari `instantiate.ts::rentangX`).

**Macet / belum jelas**
- **Belanja komponen ESP32 (termasuk ESP32-CAM untuk F125) masih belum dikerjakan. R01 merah
  di sesi kedua belas.**
- Layout peta kompleks (F127) hanya state klien -- hilang saat reload, belum ada persistensi.
- AC/chiller sebagai entitas 3D belum ada (beda dari kamera/pintu/stop kontak, belum ada di
  skema sama sekali) -- disebutkan user, belum dikerjakan.
- Review kode Gemini (F041/F044/F081/F063, masih uncommitted saat sesi ini dimulai) belum
  dilakukan secara formal; pekerjaan sesi ini dibangun DI ATAS perubahan itu tanpa konflik,
  tapi belum ada code review terpisah.
- Belum pernah dilihat langsung di browser oleh manusia (semua verifikasi lewat test +
  typecheck + build, bukan visual).

**Berikutnya**
- Review kode Gemini, lalu commit gabungan.
- AC/chiller sebagai entitas baru (skema + 3D + applicable/non-applicable), bila diminta.
- Persiapan pitch deck -- tenggat 30 Nov 2026 makin dekat.

---

## 2026-11-20 (sesi 13) — Estetika Visual 3D, Perbaikan Kontrol Navigasi & On-Screen HUD

**Dikerjakan**
- **Overhaul Tekstur Prosedural 100% Offline (`app/src/texture.ts`)**:
  - `teksturLantaiKeramik`: Keramik porselen 40x40 cm ivory dengan guratan marmer halus, bevel tepi, nat bersih, dan kilau spekular (`roughness: 0.3`, `metalness: 0.08`).
  - `teksturLantaiKamarMandi`: Ubin antislip 20x20 cm abu-abu kebiruan (slate-blue) dengan tekstur pasir micro-grit.
  - `teksturLantaiTeras`: Batu alam andesit/granit abu-abu untuk area teras luar.
  - `teksturDinding`: Plesteran halus warna ivory/alabaster hangat dengan bintik halus natural.
  - `teksturPlafon`: Gypsum putih bersih dengan stipple mikro lembut.
  - `teksturKayu`: Serat kayu jati hangat (warm teak) untuk daun pintu.
  - `teksturRumput` & `teksturAspal`: Halaman rumput hijau asri dan aspal jalan lingkungan kavling.
- **Detail Arsitektural Bangunan (`app/src/Bangunan.tsx`, `app/src/Bukaan.tsx`, `app/src/Ambience.tsx`, `app/src/Terrain.tsx`)**:
  - Penambahan lis plinth kayu walnut gelap setinggi 9 cm di sepanjang batas bawah seluruh dinding lantai dasar.
  - Penambahan handle pintu tuas stainless steel modern dan pelat kunci pada seluruh bukaan pintu.
  - Kusen jendela dilengkapi mullion pembagi kaca ganda dan material kaca reflektif semi-transparan.
  - Pencahayaan ambien langit arsitektural gradien biru-hangat dan sinar matahari terarah dengan contact shadows.
- **Perbaikan Vektor Gerak & Kontrol Kamera (`app/src/Kamera.tsx`)**:
  - **Arah Maju/Mundur**: Menghilangkan tanda negatif `-maju` pada perhitungan vektor `dx` dan `dz` yang sebelumnya membalikkan tombol W dan S.
  - **Rotasi Mouse X**: Memperbaiki pembalikan sumbu horizontal (`yaw.current += e.movementX * 0.0024`), menggerakkan kursor ke kanan kini menoleh ke kanan.
  - **Rotasi Halus via Keyboard**: Mendukung tombol `Q` (putar kiri) dan `E` (putar kanan), serta tombol Panah Kiri dan Kanan.
  - **Sprint / Lari Cepat**: Menahan tombol `Shift` meningkatkan kecepatan jelajah dari 1.4 m/s menjadi 2.4 m/s.
  - **Drag Bebas Tanpa Pointer Lock**: Pengguna di laptop/touchpad dapat langsung mengklik dan menggeser layar 3D untuk melihat sekeliling tanpa terperangkap pointer lock browser.
  - **OrbitControls Penuh di Dollhouse**: Mode dollhouse kini mengaktifkan `OrbitControls` dengan rotasi 360°, zoom scroll, pan klik kanan/shift, dan damping mulus.
- **On-Screen HUD & Virtual D-Pad (`app/src/App.tsx`, `app/src/gaya.css`)**:
  - Pelacak nama ruangan real-time dengan algoritma ray-casting point-in-polygon (`📍 Ruang Tamu`, `📍 Kamar Tidur 1`, dll.).
  - Tombol alih mode cepat `🚶 First-Person` ⇄ `🏠 Dollhouse [H]`.
  - Preset sudut pandang isometrik, bird's-eye top-down, dan elevasi depan di mode dollhouse.
  - Panel kontrol sentuh virtual (D-Pad ▲ W, ◀ A, ▼ S, ▶ D, ↶ Q, ↷ E, dan toggle Sprint) untuk demo booth atau laptop.
  - Tombol teleportasi instan per ruangan langsung di viewport 3D.
- **Penggantian Objek Bola/Sphere Placeholder Menjadi Model 3D Realistis 100% Offline**:
  - Mengunduh dan menempatkan 18 model 3D GLB CC0 (Public Domain, Kenney Furniture Kit) ke dalam `app/public/models/` tanpa ketergantungan CDN/internet eksternal saat runtime.
  - **Perabotan Lengkap Tiap Ruangan (`app/src/Perabot.tsx`, `app/src/ModelAsset.tsx`)**:
    - Ruang Tamu: Sofa santai, meja kopi, meja TV & TV LED modern, tanaman hias pot, lampu lantai.
    - Kamar Utama: Double bed queen size, meja nakas.
    - Kamar Kedua: Single bed, meja belajar, kursi kerja.
    - Dapur: Meja dapur, kompor gas oven, kulkas pendingin.
    - Kamar Mandi: Kloset duduk keramik, wastafel cuci tangan, shower mandi.
  - **Model Perangkat MEP & IoT Realistis (`app/src/ModelMep.tsx`)**:
    - `p-kwh` / Panel: Kotak kWh meter PLN digital lengkap dengan LCD, tuas MCB, dan LED status.
    - `p-gas-dapur`: Sensor gas LPG MQ-4 dengan kisi stainless bulat & buzzer alarm.
    - `p-suhu-kamar1`: Sensor suhu & kelembaban dinding digital dengan layar LCD mikro.
    - `s-pintu-depan`: Smart lock pintu depan dengan keypad sentuh digital hitam & handle tuas.
    - `s-plug-ricecooker`: Stop kontak dinding dengan smart plug tercolok beriluminasi cincin LED.
    - Titik beban listrik (`app/src/Kabel.tsx`): Lampu plafon downlight LED berdifuser hangat, saklar dinding rocker, dan stop kontak standar 2 pin.
    - Titik sanitasi (`app/src/Pipa.tsx`): Kran air kuningan/chrome, kloset duduk keramik, shower mandi, dan bak cuci piring.
- **Upgrade Kabel & Pipa MEP Realistis (`app/src/Kabel.tsx`, `app/src/Pipa.tsx`)**:
  - **Kabel Listrik Menjadi Pipa Conduit PVC & Inti Konduktor**: Menggantikan silinder polos 6 sisi menjadi pipa pelindung conduit PVC putih/abu-abu semi-transparan dengan inti kawat konduktor tembaga beriluminasi sesuai warna sirkuit PUIL (`c-penerangan`: emas, `c-outlet`: biru, `c-dapur`: hijau, `c-pompa`: ungu).
  - **Kotak Sambung T-Dos PVC Bundar (Junction Box)**: Ditempatkan otomatis pada setiap simpul percabangan jalur kabel (termasuk junction utama di plafon ruang tamu derajat 5) lengkap dengan 4 corong hub dan baut tutup tengah.
  - **Fitting Siku (Knee Conduit 90°)**: Sambungan belokan sudut siku mulus di setiap tikungan dinding-ke-plafon dan dinding-ke-lantai tanpa patahan tajam.
  - **Klem Dinding Saddle Omega**: Klem pengunci pipa conduit logam dipasang di sepanjang bentang dinding tiap ~0.8 meter.
  - **Cable Gland Panel MCB**: Konektor gland heksagonal di titik masuk pipa ke panel distribusi utama.
  - **Pipa Air PVC Bersih & Kotor (`app/src/Pipa.tsx`)**: Pipa air PVC AW & D dilengkapi soket sambungan collar di ujung segmen, fitting Knee 90°, dan fitting Tee cabang 3 di setiap percabangan sanitasi.
- **Verifikasi**:
  - **277 test hijau** (169 shared + 108 server).
  - **0 pelanggaran frasa terlarang**.
  - Typecheck dan build Vite bersih 100%.

**Temuan penting**
- Akar masalah kontrol kebalik: perkalian `-maju` di kalkulasi translasi XZ membuat W menjadi mundur dan S menjadi maju, serta operator `-=` pada `movementX` membalik putaran horizontal.
- Penggunaan `point-in-polygon` sangat cepat (<0.01 ms) dan memungkinkan UI menampilkan nama ruangan aktif secara dinamis saat pemain melangkah di dalam rumah.

---

## 2026-11-20

**Konteks**
- Menjawab feedback tata ruang, interior, dan fisika:
  1. Ruang tamu eksisting terasa sempit seperti lorong (6.0 x 1.6 m, rasio 3.75:1 koridor).
  2. Adanya jalur pipa air dan kabel listrik yang melintang di lubang pintu pada ketinggian orang lewat.
  3. Perabotan yang menabrak daun pintu dan saling berhimpitan.
  4. Permintaan refactor sistem layout agar deklaratif dan mudah dikembangkan oleh AI.

**Aksi**
- **Refactor Tata Ruang Deklaratif & Anti-Clash (`shared/src/tata-ruang.ts`, `shared/src/tata-ruang.test.ts`)**:
  - Dibuat skema deklaratif `PerabotDef` dengan metadata dimensi 3D, rotasi yaw, skala, dan kategori fungsi.
  - Implementasi deteksi benturan otomatis (`hitungZonaBebasBukaan`, `periksaTabrakanPintu`, `periksaSegmenLolosPintu`).
  - Menjamin nol tabrakan antara perabotan dengan bukaan pintu dan dinding.
  - Menjamin nol kabel atau pipa yang melintas di lubang pintu pada ketinggian orang berjalan ($Z \in [0.06, 2.1]$ m) — semua lintasan pintu wajib lewat bawah lantai (`jalur: 'lantai'` di bawah ambang) atau di atas plafon.
- **Normalisasi Titik Tumpu Model 3D (`app/src/ModelAsset.tsx`)**:
  - Ditambahkan normalisasi `pivot="center-bottom"` dengan `Box3` Three.js: pusat horizontal di $(0,0)$ dan alas perabot menempel tepat di lantai ($Y=0$). Tidak ada lagi perabot yang tenggelam di bawah plat lantai atau berputar miring.
- **Perombakan Proporsi Denah Tipe 36 (`fixtures/tipe36-v1.ts`)**:
  - Ruang Tamu & Keluarga diperlebar dari $6.0 \times 1.6$ m ($9.6$ m²) menjadi **$6.0 \times 2.5$ m ($15.0$ m²)** — peningkatan area +56% dan kedalaman +80 cm.
  - Ruang tamu kini memiliki 2 zona fungsional: Lounge santai (sofa empuk, meja kopi, TV 55", standing lamp) dan Dining / Foyer area bermandikan cahaya jendela timur.
  - Kamar 1 & 2 dibuat proporsional standar FLPP ($3.0 \times 2.3$ m = $6.9$ m² masing-masing) dengan tata letak kasur dan nakas yang lega tanpa menghalangi pintu.
  - Dapur dan Kamar Mandi di area belakang ($Y: 4.8 \dots 6.0$ m) dengan koridor tengah ($X: 1.25 \dots 2.15$ m) yang 100% bebas hambatan menuju pintu belakang.
- **Penyesuaian MEP As-Built (`fixtures/tipe36-v1-mep.ts`)**:
  - Panel diposisikan di $X=0.08, Y=2.8, Z=1.5$ di dinding barat ruang tamu.
  - Seluruh sirkuit dan pipa air bersih/kotor mengikuti koordinat denah baru tanpa pelanggaran topologi atau tabrakan pintu.
- **Verifikasi**:
  - **282 test hijau** (174 shared + 108 server, 100% lulus).
  - **0 pelanggaran frasa terlarang**.
  - Typecheck dan build Vite bersih 100%.

**Temuan penting**
- Memperlebar ruang tamu menjadi 2.5 m menyelesaikan masalah "lorong anjay" tanpa menambah luas total bangunan (tetap tepat 36.0 m² standar FLPP).
- Jarak pandang sofa ke TV di 1.95 m memberikan sudut tonton ergonomis sesuai standar THX untuk TV modern 50-55 inci.

---

## 2026-11-20 (sesi 13) — The Sims BIM Builder & Orientasi Rumah BTN

**Konteks**
- Menjawab feedback pintu belakang terhalang perabot, kejelasan orientasi depan vs belakang, dan transisi dari perancangan denah statis AI menjadi sistem interaktif drag-and-drop ("The Sims"-style) yang terhubung ke basis data dan ekosistem KPR Bank BTN.

**Dikerjakan**
- **Penetapan Orientasi Fasad Baku**:
  - Depan ($Y = 0$): Menghadap jalan lingkungan, carport ($Y = -1.2\,\text{m}$), dan taman depan.
  - Belakang ($Y = 6.0$): Halaman belakang dengan septic tank ($Y = 8.2\,\text{m}$) dan sumur pompa ($Y = 9.0\,\text{m}$).
  - Barat ($X = 0$): Sisi kavling sudut (*hook*), lokasi bukaan pintu utama samping (`b-pintu-depan`).
  - Timur ($X = 6.0$): Dinding bersama / kopel perumahan deret dengan jendela timur.
- **Sterilisasi Koridor Pintu Belakang**:
  - Dapur ditata ulang: Sink digeser ke dinding barat ($X = 0.35$), kompor dan kulkas di dinding timur ($X \ge 2.60$).
  - Menghasilkan koridor steril selebar **1.24 meter** ($X \in [1.05, 2.29]$) yang 100% bebas dari tabrakan perabot saat pintu belakang dibuka.
- **Perumusan Arsitektur "The Sims" BIM Builder untuk BTN**:
  - **F131**: Tata ruang, ergonomi perabot, dan anti-clash bukaan & elevasi kabel/pipa (`docs/features/F131-tata-ruang-dan-anti-clash.md`).
  - **F132**: Editor Drag & Drop 3D (Wall Pen Tool, Dynamic Opening Snapping, Gizmo, Kamera 2D/3D/FP) (`docs/features/F132-editor-drag-drop-the-sims.md`).
  - **F133**: Skema Database Relasional Layout & Aset Digital Twin (SQLite/PostgreSQL: `units`, `walls`, `openings`, `mep_circuits`, `mep_pipes`, `asset_catalog`) (`docs/features/F133-skema-database-aset-dan-layout.md`).
  - **F134**: Mesin Snapping, Socket Anchors & Validasi Otomatis (Anti-clash, live PUIL 2011 overload checker, SNI 2398:2017 jarak sanitasi, SNI 03-1733 ventilasi) (`docs/features/F134-mesin-snapping-dan-validasi-mep.md`).
  - **F135**: Katalog Aset 3D & Taksonomi Fisika Rumah BTN (Format glTF lokal, normalisasi pivot center-bottom, integrasi RAB real-time) (`docs/features/F135-katalog-aset-3d-interaktif.md`).
  - **Master Dokumen MVP Builder (`docs/MVP-BUILDER.md`)**:
    - Value proposition tripartit untuk Calon Debitur KPR BTN (kustomisasi & simulasi cicilan instan), Pengembang (0 revisi regulasi, ekspor IFC/DXF), dan Bank BTN (penilaian agunan otomatis & mitigasi sengketa fisik/renovasi ilegal).
    - Skenario live pitching 4.5 menit untuk dewan juri (11 Des).
- **Verifikasi**:
  - 282/282 test hijau (100%).
  - 0 pelanggaran frasa terlarang.
  - Typecheck dan build Vite sukses.

---

## 2026-11-20 (sesi 14) — Eksekusi Fase Awal "The Sims" BIM Builder

**Konteks**
- Menindaklanjuti permintaan: "gasss kerjakan fase awal" untuk sistem 3D Builder ala The Sims dengan penyimpanan data relasional dan kalkulasi kepatuhan/RAB otomatis.

**Dikerjakan**
- **Basis Data Relasional & Katalog Aset BTN (`shared/src/builder-db.ts`, `shared/src/builder-db.test.ts`)**:
  - Implementasi pustaka katalog aset 3D (`KATALOG_ASET_BTN`) berformat glTF lokal (Kenney & model terkalibrasi metrik) mencakup kategori: Ruang Tamu, Kamar, Dapur, Sanitair Kamar Mandi, dan Elektrikal.
  - Implementasi class `DatabaseBimLocal` dengan operasi CRUD interaktif (`getPerabotAll`, `tambahPerabot`, `ubahPerabot`, `hapusPerabot`, `duplikatPerabot`, `muatDariTemplate`, `eksporJson`, `imporJson`).
  - Implementasi kalkulator Rencana Anggaran Biaya (`hitungRabUnit`) dan simulasi angsuran anuitas KPR BTN (tenor 5, 10, 15, 20 tahun bunga 6.5%).
- **Mesin Snapping & Deteksi Magnetik (`shared/src/snapping.ts`, `shared/src/snapping.test.ts`)**:
  - `snapKeGrid`: mengunci koordinat ke kisi kelipatan 10 cm.
  - `snapKeSudut`: mengunci orientasi yaw ke kelipatan 45°.
  - `proyeksikanKeDinding`: memproyeksikan posisi kursor tegak lurus ke dinding terdekat.
  - `cariSocketTerdekat`: mendeteksi socket sambungan sanitasi dan elektrikal dalam radius toleransi magnetik 35 cm.
  - `evaluasiPenempatan`: pengujian dinamis batas kavling $6.0 \times 6.0\,\text{m}$, anti-clash daun pintu (F131), dan sterilisasi koridor dapur pintu belakang.
- **Komponen UI Studio & Build Mode (`app/src/ModeBangun.tsx`, `app/src/gaya.css`, `app/src/App.tsx`, `app/src/store.ts`)**:
  - Tombol toggle mode di bilah atas HUD dan panel samping: beralih antara Mode Pantau Twin dan Mode Bangun Studio The Sims.
  - Layer 3D Three.js: Grid helper magnetik 10 cm, penanda seleksi cincin hijau/merah di sekeliling objek terpilih berdasarkan status uji anti-clash F131.
  - Bilah Bawah (Catalog Dock): Filter kategori perabot dan tombol `+ Pasang ke Denah`.
  - Bilah Kanan (Inspector Panel): D-Pad kontrol translasi, tombol rotasi 45° ($Q/E$), duplikasi (Ctrl+D), hapus (Del), dan panel live simulasi KPR BTN per bulan.
- **Interaksi 3D Langsung & Persistence Lanjutan**:
  - Drag-and-drop langsung di kanvas 3D: klik dan seret objek di atas plat lantai dengan snapping otomatis 10 cm.
  - Ghost preview placement mode: saat memilih item dari katalog, model transparan mengikuti kursor mouse sebelum diklik untuk diletakkan.
  - Dukungan tombol pintas keyboard di Build Mode: `Q/E` (putar 45°), `Del/Backspace` (hapus), `Ctrl+D` (duplikasi), `Panah` (geser 10 cm), `Esc` (batal).
  - Persistensi browser via LocalStorage (`💾 Simpan`, `🔄 Reset FLPP`, `📥 Ekspor JSON`).
  - Kalkulator beban daya terpasang PUIL 2011 (`hitungBebanListrikBim`) menampilkan total Watt, Ampere, dan rekomendasi kontrak daya PLN (900 VA / 1300 VA).
- **Verifikasi**:
  - **292/292 test hijau (100% lulus)** (184 shared + 108 server, +10 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - Typecheck dan build bundle Vite produksi sukses dalam 5.12 detik.

---

## 2026-11-20 (sesi 15) — Integrasi Frontend F025 Heatmap Beban & F054 Rekomendasi Retrofit Termal

**Konteks**
- Menindaklanjuti permintaan: "kerjakan selanjutnya" setelah implementasi logika backend F025 dan F054. Menghubungkan visualisasi 3D Three.js dan sidebar HUD di aplikasi frontend.

**Dikerjakan**
- **F025: Visualisasi Heatmap Beban & Peringkat Sirkuit Berisiko (`app/src/Kabel.tsx`, `app/src/App.tsx`)**:
  - Prop `modeHeatmap` di `OverlayKabel`: saat layer `beban` aktif, seluruh pipa conduit, kotak sambung T-Dos, dan knee fitting 90° memancarkan warna heatmap beban terhadap kapasitas aman MCB (`warnaHeatmapBeban`):
    - `< 50%`: Biru `#38bdf8` (lapang)
    - `50–79%`: Hijau `#22c55e` (normal)
    - `80–94%`: Kuning `#eab308` (waspada)
    - `≥ 95%`: Merah `#ef4444` (kritis)
    - Pelanggaran as-built / E01: Merah bahaya berkedip pelan.
  - Panel sidebar F025: Legenda warna interaktif dan daftar peringkat sirkuit paling berisiko diurutkan oleh `peringkatSirkuitBerisiko`, dilengkapi bar progres persentase kapasitas, arus beban nominal (Ampere/Watt), indikator pelanggaran E01, dan klik untuk sorot sirkuit di kanvas 3D.
- **F054: Rekomendasi Retrofit Termal & KPR Renovasi BTN (`app/src/App.tsx`)**:
  - Panel rekomendasi interaktif saat layer `termal` aktif via `rekomendasikanRetrofit`:
    - Rekomendasi intervensi pasif pendinginan bangunan tropis (cool roof coating, aluminium foil, turbin ventilasi tanpa listrik, insulasi rockwool, kisi peneduh jendela barat) diurutkan berdasarkan efisiensi dampak termal per 1 juta rupiah investasi (`dampakPerJuta`).
    - Aturan 1: Angka dampak penurunan suhu bertanda perkiraan/estimasi simulasi iklim tropis.
    - Aturan 3: Intervensi pemisahan izin struktural (izin perubahan struktur vs mandiri).
    - Aturan 4: Deteksi ventilasi yang ditutup/dihilangkan penghuni otomatis dinaikkan sebagai Prioritas #1 Pemulihan.
    - Aturan 5: Paket standar pengembang (Cool Roof + Turbin Ventilasi = Rp 2,35 jt, estimasi turun 2-6°C) dengan kalkulator simulasi angsuran KPR Renovasi BTN (tenor 5 tahun bunga 10,5% p.a. hanya menambah ~Rp 46.500/bulan).
- **Verifikasi**:
  - **300/300 test hijau (100% lulus)** (192 shared + 108 server).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses dalam 4.28 detik via Vite.

---

## 2026-11-20 (sesi 16) — F037 Uji Mandiri & Kesehatan Sensor dan F045 Jejak Aktivitas & Linimasa

**Konteks**
- Menindaklanjuti permintaan: "kerjakan selanjutnya" untuk mengimplementasikan fitur Fase 2: sistem pengawasan kesehatan sensor mandiri (F037) dan jejak aktivitas naratif dengan putar ulang insiden di 3D twin (F045).

**Dikerjakan**
- **F037: Uji Mandiri & Kesehatan Sensor (`shared/src/kesehatan-sensor.ts`, `shared/src/kesehatan-sensor.test.ts`, `app/src/PanelPerangkat.tsx`)**:
  - Implementasi 6 kriteria diagnostik sensor otomatis:
    - `S01`: Deteksi nilai macet/beku (>1 jam pembacaan identik) -> status `macet`, mutu `curiga`.
    - `S02`: Nilai di luar rentang fisik operasional lingkungan tropis -> status `rusak`, mutu `curiga`.
    - `S03`: Pergeseran baseline >20% dalam 30 hari -> status `drift`, saran kalibrasi zero-point.
    - `S04`: Sensor baru dalam fase stabilisasi burn-in (<24 jam) -> status `kalibrasi`, alarm keselamatan tetap aktif.
    - `S05`: Usia sensor melampaui batas pabrikan (>24 bulan) -> status `perlu_ganti`.
    - `S06`: Konflik pembacaan antar sensor sejenis di ruangan yang sama (>40% selisih).
  - Aturan 2 ditegakkan: Sensor macet/rusak TIDAK menonaktifkan alarm — justru memicu peringatan darurat.
  - Aturan 5: Fungsi agregasi `ringkasanKesehatanKlaster` untuk dasbor pengelola & bank.
  - Integrasi UI: Kartu diagnosa kesehatan sensor otomatis muncul di Panel Perangkat saat slot dipilih.
- **F045: Jejak Aktivitas & Linimasa (`shared/src/linimasa.ts`, `shared/src/linimasa.test.ts`, `app/src/store.ts`, `app/src/App.tsx`)**:
  - Narasi manusiawi: Rangkaian event dikonversi menjadi kalimat naratif bahasa Indonesia ramah penghuni (bukan baris JSON mentah).
  - Pengelompokan insiden (Aturan 2): Rentetan kejadian saling terkait (gas terdeteksi -> buzzer aktif -> mitigasi sirkuit dapur trip -> penghuni mengakui) digabung menjadi 1 baris insiden yang dapat diekspansi.
  - Aturan 3: Sumber data `simulasi` vs `fisik` ditandai dengan transparan dan jujur (F007).
  - Aturan 4: Putar ulang di 3D Twin (`putarUlangInsiden`) mengaktifkan layer terkait dan mengarahkan kamera 3D ke ruangan insiden.
  - Aturan 5: Penegakan privasi multi-peran (`filterLinimasaPeran`). Pengelola cluster, developer, dan bank HANYA melihat insiden keselamatan, sedangkan aktivitas harian penghuni tetap privat.
- **Verifikasi**:
  - **311/311 test hijau (100% lulus)** (203 shared + 108 server, +11 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses dalam 3.73 detik via Vite.

---

## 2026-11-20 (sesi 17) — F010 Offline-First & Degradasi Berjenjang dan F115 Injeksi Kesalahan & Ketahanan

**Konteks**
- Menindaklanjuti permintaan: "kerjakan selanjutnya" untuk mengimplementasikan fondasi arsitektur platform kritis Fase 2: Offline-First & Degradasi Berjenjang (F010) serta Mesin Injeksi Kesalahan X01–X10 (F115).

**Dikerjakan**
- **F010: Offline-First & Degradasi Berjenjang (`shared/src/degradasi.ts`, `shared/src/degradasi.test.ts`)**:
  - Implementasi pemetaan 4 tingkat degradasi: `L0` (Normal), `L1` (Tanpa internet/WiFi mati), `L2` (Tanpa PLN, baterai cadangan aktif), dan `L3` (Baterai kritis < 10%).
  - Aturan 1 & 2: Evaluasi mandiri di edge (`evaluasiLokalPerangkat`). Keputusan bahaya gas dan pemicu buzzer lokal dibuat seketika tanpa pernah menunggu konfirmasi server atau koneksi internet.
  - Aturan 3: Ring buffer telemetri lokal (`BufferTelemetriLokal`) menyangga data hingga 6 jam saat offline, lalu menguras dan mengirim ulang ke server dengan timestamp kejadian asli tanpa distorsi waktu.
  - Aturan 5: Fungsi `deteksiCelahData` membedakan antara periode offline/hilang kabar (gap) vs nilai telemetri nol sejati.
- **F115: Injeksi Kesalahan & Uji Ketahanan (`server/src/injeksi-kesalahan.ts`, `server/src/injeksi-kesalahan.test.ts`)**:
  - Implementasi suite pengujian 10 kegagalan ekstrem:
    - `X01`: WiFi perangkat hilang -> buzzer lokal tetap bunyi, data masuk buffer.
    - `X02`: Broker MQTT / server mati -> perangkat ditandai offline, sistem tidak pernah crash.
    - `X03`: Sensor mengirim nilai di luar rentang fisik -> data ditolak, S02 terdeteksi.
    - `X04`: Perangkat restart di tengah perintah -> TTL habis, perintah ditolak dan tidak dieksekusi 2x.
    - `X05`: Ack tidak pernah datang dari aktuator -> status drift, nol klaim sukses palsu.
    - `X06`: Tabrakan dua perintah serentak -> Last-Write-Wins (LWW) dan seluruh audit tercatat.
    - `X07`: Clock perangkat salah jauh (> 24 jam) -> ditandai anomali waktu dan dikoreksi ke waktu server.
    - `X08`: Payload sampah bukan JSON -> ditolak aman tanpa crash.
    - `X09`: Baterai habis saat alarm aktif -> state darurat tersimpan permanen sebelum brownout.
    - `X10`: LLM tidak merespons (timeout) -> fallback otomatis ke kamus intent lokal F102 dalam < 4 detik.
  - Kriteria penerimaan F115 terpenuhi: 10/10 kesalahan teruji dengan nol crash dan nol sukses palsu.
- **Verifikasi**:
  - **327/327 test hijau (100% lulus)** (208 shared + 119 server, +16 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses dalam 4.94 detik via Vite.

---

## 2026-11-21 (sesi 18) — Penyelesaian Portofolio Multi-Klaster, Replay Insiden, Mode Dollhouse & Narasi Diagnostik

**Konteks**
- Menindaklanjuti permintaan: "kerjakan selanjutnya" untuk mematangkan fitur Fase 2: F024 (Deteksi Anomali Listrik 6 Pola), F091 (Hierarki Portofolio Multi-Klaster Bank BTN), F113 (Replay Insiden Terekam), F127 (Persistensi Layout Peta Kompleks), F013 (Klik Lantai Dollhouse Teleport Kamera), F009 (Sesi Tukang & Audit Multi-Tenant), dan F105 (Diagnosis Naratif Terstruktur).

**Dikerjakan**
- **F024: Deteksi Anomali Kelistrikan 6 Pola (`server/src/listrik.ts`, `fixtures/skenario.ts`)**:
  - Implementasi 6 pola fisika: lonjakan berulang (`lonjakan_berulang`), beban melebihi MCB (`beban_melebihi_mcb`), konsumsi hantu (`konsumsi_hantu`), osilasi arus (`osilasi_arus`), dan tegangan anjlok berbeban (`tegangan_anjlok_berbeban`).
  - Skenario pengujian terisolasi (`listrik-lonjakan-berulang`, `listrik-beban-lebih-mcb`, `listrik-konsumsi-hantu`) lulus 100%.
- **F091: Hierarki Portofolio Multi-Klaster & Portofolio Bank BTN (`app/src/Klaster.tsx`, `app/src/store.ts`)**:
  - Multi-cluster switcher interaktif di Dasbor Klaster: Klaster 1 "Griya Harapan" (500 unit) dan Klaster 2 "Permata Asri" (200 unit).
  - Tab Portofolio Bank BTN: Agregasi 700 unit kavling, eksposur kredit Rp 117,6 Miliar, 7 unit berisiko kritis, tabel sebaran developer, dan distribusi indeks gabungan.
  - Penegakan isolasi pengembang (`filterClusterAksesPeran`): Akun developer hanya dapat mengakses klaster binaannya.
- **F113: Percepatan Waktu & Incident Replay (`server/src/waktu.ts`)**:
  - Fungsi `putarUlangTelemetri` memutar ulang rekaman insiden telemetri nyata (`RekamanInsidenNyata`) diskalakan ke jam simulasi terkini secara deterministik.
- **F127: Peta Kompleks & Pengelompokan Admin (`app/src/store.ts`)**:
  - Persistensi tata letak peta kavling dan pengelompokan zona risiko menggunakan browser `localStorage` lintas sesi.
- **F013: Mode Dollhouse & Potong Lantai (`app/src/Bangunan.tsx`, `app/src/App.tsx`)**:
  - Interaksi klik pada lantai ruangan di mode dollhouse mengeksekusi teleportasi kamera halus langsung masuk ke first-person dalam ruangan tersebut.
- **F009: Peran & Multi-Tenant (`shared/src/multi-tenant.ts`)**:
  - Sesi tukang temporer berjangka waktu otomatis kedaluwarsa (`buatSesiTukang`, `periksaSesiTukang`), log audit permanen penghuni, dan isolasi ketat antar-tenant.
- **F105: Diagnosis Naratif Anomali (`shared/src/narasi.ts`)**:
  - Standarisasi struktur 4 bagian narasi: APA, DI MANA, DUGAAN, dan TINDAKAN, dengan prioritas penempatan tindakan penyelamatan darurat di awal untuk keselamatan.
- **Verifikasi**:
  - **337/337 test hijau (100% lulus)** (214 shared + 123 server).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses dalam 3.85 detik via Vite.

---

## 2026-11-21 (sesi 19) — Implementasi Pemutusan Terkendali F027, Audit PUIL F028, Panduan Evakuasi F035 & Kepatuhan FLPP F057

**Konteks**
- Menindaklanjuti permintaan: "kerjakan selanjutnya" untuk mengunci keselamatan kelistrikan F027 dan membuka fitur regulasi bernilai bisnis tinggi: F028 (Audit Instalasi Listrik PUIL / SNI 0225), F035 (Panduan Evakuasi Darurat 3D), dan F057 (Kepatuhan Kelayakhunian Rumah Subsidi FLPP).

**Dikerjakan**
- **F027: Pemutusan Daya Terkendali (`shared/src/pemutusan.ts`, `shared/src/pemutusan.test.ts`)**:
  - Penegakan 6 aturan keselamatan:
    - Aturan 1: Isolasi lokal per sirkuit ruangan bahaya, tidak pernah memadamkan seluruh rumah.
    - Aturan 2: Sirkuit penerangan (`penerangan: true`) MENOLAK pemutusan otomatis dalam kondisi apa pun demi keamanan jalur evakuasi visual.
    - Aturan 3: Pemutusan otomatis hanya dipicu oleh bahaya kebocoran gas di ruangan yang sama guna mencegah percikan listrik.
    - Aturan 4: Pemutusan manual memerlukan konfirmasi eksplisit penghuni.
    - Aturan 5: Pemulihan daya (`pulihkanManual`) WAJIB tindakan manual manusia; sistem mitigasi dilarang keras melakukan auto-restore.
    - Aturan 6: Audit trail append-only lengkap (`ManajerPemutusanDaya`) mencatat timestamp, sirkuit, pemicu, aktor, dan status.
- **F028: Audit Instalasi & Kepatuhan PUIL (`shared/src/audit-puil.ts`, `shared/src/audit-puil.test.ts`)**:
  - Implementasi evaluasi 7 aturan PUIL / SNI 0225 otomatis dari data as-built:
    - `E01`: MCB vs KHA Kabel (kritis jika MCB 25A pada kabel 1,5 mm2; marginal jika 16A pada 1,5 mm2; lulus jika 16A pada 2,5 mm2).
    - `E02`: Sirkuit dapur & area basah dipisahkan dari sirkuit penerangan (kritis).
    - `E03`: Batas maksimum 10 titik beban per sirkuit akhir cabang (mayor).
    - `E04`: Total daya nominal titik beban tidak melampaui kapasitas MCB (mayor).
    - `E05`: Panel Hubung Bagi (PHB) dilarang berada di area basah / kamar mandi (mayor).
    - `E06`: Kelengkapan data segmen dan luas penampang kabel (minor).
    - `E07`: Sistem pembumian (grounding) panel wajib terpasang dan aman (kritis).
  - Skor kepatuhan PUIL (0-100), penalti kritis (skor dibatasi ≤55 dan gagal audit), agregasi klaster (`auditPuilKlaster`) menghasilkan statistik distribusi tanpa data pribadi, dan disclaimer legal wajib.
- **F035: Panduan Evakuasi dalam Twin (`shared/src/evakuasi.ts`, `shared/src/evakuasi.test.ts`)**:
  - Algoritma pencarian rute terpendek dan teraman menghindari ruangan berstatus bahaya/kritis (penalti bobot tak hingga).
  - Menghasilkan daftar `waypoint3D` ketinggian lantai (`z = 0.15m`) untuk visualisasi panah navigasi 3D Twin di mode first-person.
  - Aturan 3: Teks instruksi evakuasi darurat sangat ringkas (≤12 kata) agar dapat dicerna seketika saat panik.
  - Aturan 4: Pembedaan instruksi khusus kebocoran gas: *"AWAS GAS! JANGAN NYALAKAN SAKELAR! Keluar lewat pintu depan."*
- **F057: Kepatuhan Kelayakhunian FLPP (`shared/src/kepatuhan-flpp.ts`, `shared/src/kepatuhan-flpp.test.ts`)**:
  - Verifikasi otomatis standar teknis kelayakhunian rumah subsidi FLPP pasca serah terima (Kepmen PUPR 242/KPTS/M/2020 & UU PKP No. 1/2011):
    - `K01`: Luas lantai bangunan (≥ 36 m2).
    - `K02`: Luas kavling tanah (≥ 60 m2).
    - `K03`: Ketinggian plafon ruang utama (≥ 2.75 m).
    - `K04`: Fasilitas sanitasi mandiri (kamar mandi internal + septic tank).
    - `K05`: Akses air bersih (PDAM / sumur terlindung).
    - `K06`: Daya listrik PLN terpasang (≥ 900 VA).
    - `K07`: Keselamatan instalasi kelistrikan (zero temuan kritis PUIL).
  - Aturan 3: Unit dengan kelengkapan data teknis < 60% berstatus jujur `data_tidak_memadai`.
  - Aturan 4: Laporan klaster portofolio menampilkan distribusi proporsi kepatuhan, bukan rata-rata semu.
- **Verifikasi**:
  - **353/353 test hijau (100% lulus)** (230 shared + 123 server, +16 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses dalam 3.83 detik via Vite.

---

## 2026-11-21 (sesi 20) — Implementasi Iklim F016, Ventilasi F056, Aliran Air F061 & Kebocoran Pipa F062

**Konteks**
- Menindaklanjuti permintaan: "F016 (Orientasi, Matahari & Konteks Iklim), F056 (Pencahayaan Alami & Ventilasi Silang), F061 & F062 (Pemantauan Aliran Air & Deteksi Kebocoran Pipa) gassss" untuk mengimplementasikan pilar simulasi lingkungan tropis dan utilitas sanitasi perpipaan cerdas.

**Dikerjakan**
- **F016: Orientasi, Matahari & Konteks Iklim (`shared/src/iklim.ts`, `shared/src/iklim.test.ts`)**:
  - Implementasi perhitungan posisi matahari astronomis dinamis (`hitungPosisiMatahari`) berbasis koordinat lintang/bujur Indonesia, persamaan waktu (*Equation of Time*), dan sudut deklinasi tahunan.
  - Vektor datang sinar matahari 3D (`[vx, vy, vz]`) dengan rotasi orientasi lokal unit rumah (`orientasiUtaraDerajat`).
  - Aturan 2 ditegakkan: Atap dihitung sebagai penerima panas dominan di iklim tropis khatulistiwa (sudut elevasi matahari siang 70°-85°).
  - Aturan 3: Deteksi otomatis ruangan yang terpapar matahari barat sore (13:00-16:30) sebagai prioritas rekomendasi retrofit termal F054.
- **F056: Pencahayaan Alami & Ventilasi Silang (`shared/src/ventilasi.ts`, `shared/src/ventilasi.test.ts`)**:
  - Audit rasio luas bukaan jendela terhadap luas lantai per ruangan (`rasioBukaanPersen`) mengacu pada SNI 03-6575-2001 & standar PUPR (ambang batas ≥ 10%).
  - Evaluasi ventilasi silang (*cross-ventilation*): Menghitung sudut orientasi bukaan eksternal; ruangan yang hanya memiliki 1 arah bukaan ditandai "tanpa ventilasi silang".
  - Aturan 3: Deteksi override penutupan bukaan/jendela akibat penambahan bangunan tanpa izin, memicu penalti skor dan 3 catatan risiko gabungan: Termal (F051), Gas LPG (F031), dan Jamur/Kelembapan (F053).
  - Estimasi lux pencahayaan alami per jam (`estimasiPencahayaanAlamiJam`) terintegrasi dengan elevasi matahari F016.
  - Rekomendasi fisik realistis berbiaya terjangkau untuk MBR (roster ventilasi kosen, bovenlicht, dan exhaust fan).
- **F061: Pemantauan Aliran & Konsumsi Air (`shared/src/air.ts`, `shared/src/air.test.ts`)**:
  - Pelacakan metrik debit aliran air (`aliranLpm`) dan akumulasi konsumsi harian (`konsumsiKumulatif`).
  - Pola penggunaan air normal rumah tangga (jendela jam mandi pagi 05:00-07:30 dan sore 16:30-19:30).
  - Deteksi aliran kontinu berdurasi > 30 menit di luar jam mandi sebagai kandidat kebocoran.
- **F062: Deteksi Kebocoran Pipa & Lokalisasi Segmen (`shared/src/air.ts`, `shared/src/air.test.ts`)**:
  - Implementasi 4 pola kebocoran air:
    1. `aliran_tetap_kecil`: 0,2 - 1,5 LPM kontinu > 30 menit (keran menetes atau pelampung toren bocor).
    2. `aliran_besar_tiba`: Lonjakan mendadak > 15 LPM (pipa utama pecah darurat).
    3. `aliran_saat_kosong`: Aliran air saat rumah dalam mode `pergi` atau `liburan` (kebocoran pasti saat penghuni di luar).
    4. `kelembapan_naik_lokal`: Aliran air kontinu berkorelasi dengan kenaikan kelembapan udara ruangan (RH ≥ 80%) -> kebocoran pipa dalam dinding.
  - Aturan 2: Lokalisasi dinyatakan sebagai rentang segmen pipa as-built (`segmenPipaTersangka`), bukan titik presisi palsu.
  - Pembuatan otomatis tiket perawatan teknisi F084 dengan skala prioritas waspada, tinggi, dan darurat.
- **Verifikasi**:
  - **371/371 test hijau (100% lulus)** (248 shared + 123 server, +18 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses via Vite.

---

## 2026-11-21 (sesi 21) — Implementasi Septic F064, Disagregasi F071, Pemborosan F072, Proyeksi F073, & Token Prabayar F074

**Konteks**
- Melanjutkan implementasi tuntas fitur Fase 3 untuk pilar Manajemen Sanitasi & Pengolahan Limbah (F064) serta pilar Manajemen Energi Rumah Subsidi (F071, F072, F073, F074).

**Dikerjakan**
- **F064: Septic Tank: Kapasitas & Jadwal Sedot (`shared/src/septic.ts`, `shared/src/septic.test.ts`)**:
  - Implementasi audit kapasitas septic tank mengacu pada SNI 2398:2017: volume basah dihitung proporsional terhadap jumlah penghuni nyata ($N \le 4 \rightarrow 1,5\text{ m}^3$, $5..6 \rightarrow 2,0\text{ m}^3$).
  - Aturan 2: Septic tank undersized sejak awal konstruksi developer ditandai sebagai `temuan_konstruksi` untuk diteruskan ke laporan kepatuhan pengembang (F095).
  - Aturan 3: Estimasi akumulasi lumpur tinja ($35\text{ L/orang/tahun}$) dan proyeksi waktu penuh/tanggal penyedotan ditandai terbuka sebagai estimasi.
  - Aturan 4: Jadwal sedot preventif diintegrasikan ke jadwal pemeliharaan (F083), dengan interval 18 bulan untuk tangki undersized vs 30 bulan standar.
  - Aturan 5: Kombinasi risiko tertinggi: septic tank terisi $\ge 70\%$ berdekatan dengan sumber air sumur dangkal ($< 10\text{ m}$ melanggar SNI 2398:2017 F065) langsung dinaikkan ke level darurat `kritis_kontaminasi_air`.
- **F071: Konsumsi & Disagregasi Beban (`shared/src/energi.ts`, `shared/src/energi.test.ts`)**:
  - Disagregasi berbasis topologi sirkuit as-built (F021) memetakan beban dan kWh per sirkuit (dapur vs penerangan).
  - Disagregasi tanda tangan beban sederhana (NILM heuristik): mengenali pola kulkas (siklik 60-120 W), setrika (puncak resistif 350-480 W), pompa air (lonjakan tajam 250-350 W), dan dispenser (pemanas periodik 280-350 W).
  - Aturan 2: Beban yang tidak cocok dimasukkan ke kategori `lain_lain`, tidak pernah dipaksa ke kategori terdekat.
  - Aturan 3: Seluruh biaya otomatis dikonversi ke Rupiah (`biayaRupiah`) berbasis golongan tarif resmi PLN (R-1/450VA Subsidi, R-1/900VA Subsidi, R-1/1300VA Nonsubsidi).
  - Aturan 4: Kulkas dengan siklus pendinginan memanjang ($> 60\text{ menit}$ ON terus-menerus) ditandai sebagai `kulkas_bermasalah` (indikasi karet pintu bocor atau kompresor aus).
  - Aturan 5: Konsumsi per ruangan ditandai `isEstimasi: true` jika satu sirkuit melayani lebih dari satu ruangan.
- **F072: Baseline & Deteksi Pemborosan (`shared/src/energi.ts`, `shared/src/energi.test.ts`)**:
  - Implementasi deteksi 5 pola pemborosan:
    1. `beban_saat_kosong`: Beban $> 50\text{ W}$ saat mode rumah `pergi` atau `liburan`.
    2. `standby_tinggi`: Beban dasar malam (jam 01:00-04:00) $> 80\text{ W}$.
    3. `pompa_sering_nyala`: Frekuensi pompa $> 8\text{ kali/jam}$ diteruskan ke F062 deteksi kebocoran pipa (Aturan 1).
    4. `kulkas_boros`: Kulkas dengan rasio kompresor memanjang.
    5. `penerangan_siang`: Lampu sirkuit penerangan menyala jam 10:00-14:00 saat luar terang ($\ge 250\text{ lux}$ F056), ditandai sebagai cacat desain bukaan arsitektur, bukan menyalahkan penghuni (Aturan 3).
  - Aturan 2: Estimasi pemborosan dinyatakan dalam `estimasiRupiahPerBulan`.
  - Aturan 4: Menandai `ambang_statis_sementara` jika riwayat data $< 14\text{ hari}$.
  - Aturan 5: Temuan pemborosan dibatasi untuk tenant penghuni (`tenantOnly: true`).
- **F073: Proyeksi Tagihan & Anggaran (`shared/src/energi.ts`, `shared/src/energi.test.ts`)**:
  - Proyeksi akhir bulan berbobot pola hari dalam seminggu (bobot akhir pekan $1,25\times$ hari kerja).
  - Peringatan proaktif bertahap pada ambang batas 50%, 75%, 90% anggaran, dan overbudget.
  - Proyeksi dinyatakan dalam rentang (`minRupiah`, `medianRupiah`, `maksRupiah`).
  - Rekomendasi hemat listrik diurutkan berdasarkan potensi Rupiah yang realistis untuk MBR (cabut charger malam hari, bersihkan karet pintu kulkas, optimalkan ventilasi alami siang hari).
  - Mode prabayar menyertakan proyeksi `hariTersisaPrabayar`.
- **F074: Token Prabayar & Peringatan Habis (`shared/src/energi.ts`, `shared/src/energi.test.ts`)**:
  - Peringatan berjenjang pada sisa 3 hari (`waspada_3_hari`), 1 hari (`siaga_1_hari`), dan 6 jam (`darurat_6_jam`).
  - Aturan 2: Saat sisa waktu $< 1\text{ hari}$ ($< 24\text{ jam}$), sistem proaktif mengaktifkan mode hemat baterai (F010 L3) agar subsistem keselamatan (gas LPG & asap) tetap terlindungi jika terjadi pemadaman tengah malam.
  - Estimasi hari tersisa dengan rentang (min, median, maks) berbasis konsumsi 7 hari terakhir.
  - Aturan 5: Transparansi metrik dan disclaimer tanpa klaim membaca protokol meteran PLN secara langsung.
- **Verifikasi**:
  - **385/385 test hijau (100% lulus)** (262 shared + 123 server, +14 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses via Vite.

---

## 2026-11-21 (sesi 22) — Implementasi Aset F082, Preventif F083, Tiket Cacat F084, Tukang F085, Triage F093, Lintas Tipe F094 & Laporan BTN F095

**Konteks**
- Melanjutkan implementasi tuntas seluruh pilar Domain 80 (Perawatan & As-Built) serta Domain 90 (Portofolio, Triage & Laporan Eksekutif BTN).

**Dikerjakan**
- **F082: Manajemen Aset & Komponen (`shared/src/perawatan.ts`, `shared/src/perawatan.test.ts`)**:
  - Model data aset rumah tangga lengkap dengan koordinat posisi 3D di twin (Aturan 1).
  - Usia pakai baku default per jenis (sensor gas 24 bln, asap 36 bln, pompa 60 bln, MCB 120 bln, septic 300 bln) yang dapat di-override per unit (Aturan 2).
  - Aturan 4: Aset yang melewati usia pakai tidak otomatis dianggap rusak, tetapi masuk daftar pengawasan/perlu ganti.
  - Aturan 5: Sensor keselamatan gas dan asap diprioritaskan di daftar penggantian nomor 1 untuk mencegah rasa aman palsu (F037).
- **F083: Jadwal Perawatan Preventif (`shared/src/perawatan.ts`, `shared/src/perawatan.test.ts`)**:
  - Otomatisasi 8 tugas dasar: Aturan 1 menempatkan pemeriksaan regulator & selang LPG sebagai prioritas 1 teratas keselamatan.
  - Aturan 2: Penjadwalan penyedotan septic tank dinamis terintegrasi dengan estimasi laju akumulasi lumpur F064.
  - Aturan 3: Pengingat musiman (pembersihan got drainase F067 & inspeksi nok talang atap F051) otomatis diposisikan pra-musim hujan (Oktober/November).
  - Aturan 4: Tugas tertunda (overdue) menaikkan penalti skor risiko unit (F093).
- **F084: Tiket Kerusakan & Klaim Cacat Garansi BTN (`shared/src/perawatan.ts`, `shared/src/perawatan.test.ts`)**:
  - Pelaporan tiket dengan foto dan penempelan titik koordinat 3D di twin (Aturan 2).
  - Aturan 1 & 4: Pembedaan cacat konstruksi vs keausan normal berbasis usia serah terima unit ($\le 12\text{ bulan}$ berstatus masa garansi retensi developer/KPR BTN dengan prioritas darurat).
  - Aturan 3: Agregasi lintas unit mendeteksi pola cacat sistematis klaster (jika $\ge 20\%$ unit tipe sama melapor di ruangan yang sama), memvalidasi cacat konstruksi massal untuk audit developer & BPK.
- **F085: Panduan Perbaikan untuk Tukang (`shared/src/perawatan.ts`, `shared/src/perawatan.test.ts`)**:
  - Aturan 2: Peringatan jangan-bobok mengonversi koordinat 3D kabel (F021) dan pipa (F063) ke jarak fisik nyata dari acuan meteran (contoh: "35 cm ke kanan dari kusen pintu, 120 cm dari lantai").
  - Aturan 3: Integrasi penyelesaian tiket tukang langsung mengarsipkan pembaruan ke arsip as-built F081.
  - Aturan 5: Ekspor lembar kerja lapangan kontras tinggi 1 halaman A4 siap cetak.
- **F093: Peringkat Risiko Unit & Triage Antrean Kerja (`shared/src/triage.ts`, `shared/src/triage.test.ts`)**:
  - Pembobotan komposit transparan: Keselamatan aktif 35%, Listrik PUIL 25%, Kesehatan Sensor 15%, Sanitasi SNI 10%, Termal 10%, Tugas Terlewat 5%.
  - Aturan 1: Temuan keselamatan aktif (gas/api) mutlak di puncak antrean triage.
  - Aturan 3: Antrean kerja berjadwal: hari ini, minggu ini, bulan ini.
  - Aturan 4: Unit dengan skor tinggi yang tertunda $> 14\text{ hari}$ otomatis dieskalasi ke pengembang/pengawas bank.
- **F094: Analitik Lintas Tipe Rumah (`shared/src/triage.ts`, `shared/src/triage.test.ts`)**:
  - Perbandingan performa termal lintas template (dikendalikan terhadap orientasi matahari barat).
  - Aturan 1: Temuan yang muncul pada $> 20\%$ unit satu template diklasifikasi sebagai cacat desain template.
  - Aturan 4: Penandaan status analitik `indikasi_awal` jika sampel $< 30$ unit vs `konklusif` jika $\ge 30$ unit.
- **F095: Laporan Kepatuhan Developer & Bank BTN (`shared/src/triage.ts`, `shared/src/triage.test.ts`)**:
  - Pembentukan laporan resmi 7 bagian (Ringkasan, PUIL, FLPP, Sanitasi SNI, Cacat Sistematis, Triage, Metodologi).
  - Aturan 2: Disclaimer resmi: *"Berbasis pengukuran teknis digital twin, bukan sertifikasi badan akreditasi."*
  - Aturan 3: Penegakan nol data pribadi penghuni demi privasi multi-tenant.
  - Aturan 4: Tingkat kelengkapan data portofolio dilaporkan secara jujur di muka.
- **Verifikasi**:
  - **395/395 test hijau (100% lulus)** (272 shared + 123 server, +10 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses via Vite.

---

## 2026-11-21 (sesi 23) — Implementasi CO F033, Akses F042, Kualitas Udara F053, Validasi Retrofit F055, & Laporan Berkala F106 (Fase 3 Tuntas 24/24!)

**Konteks**
- Menyelesaikan 5 fitur terakhir di Fase 3 untuk menuntaskan 100% lingkup fitur Fase 3 (24/24 fitur).

**Dikerjakan**
- **F033: Deteksi Karbon Monoksida (CO) & Udara Berbahaya (`shared/src/udara.ts`, `shared/src/udara.test.ts`)**:
  - Implementasi perhitungan dosis paparan kumulatif integral ppm·jam 24 jam (`hitungDosisKumulatifCo`).
  - Aturan 2: Ambang malam (22:00-06:00) diturunkan 1 tingkat lebih ketat karena penghuni sedang tidur dan tidak dapat menyelamatkan diri secara aktif.
  - Aturan 3: Deteksi simultan CO + LPG mengidentifikasi masalah akar sebagai *pembakaran tidak sempurna pada kompor/water heater*, bukan dua kejadian terpisah.
  - Aturan 5: Batas pembisuan alarm dibatasi mutlak maksimal 10 menit.
- **F042: Kontrol Akses & Kunci Sementara (`shared/src/akses.ts`, `shared/src/akses.test.ts`)**:
  - Otorisasi akses sementara berjangka waktu (kode PIN sekali pakai) untuk tukang perbaikan terikat tiket F084/F085.
  - Aturan 1: Otomatis kedaluwarsa setelah jendela waktu selesai.
  - Aturan 2: Setiap peristiwa akses tersimpan dalam log audit transparan.
  - Aturan 3: Hak pencabutan seketika dengan efek langsung oleh penghuni unit.
  - Aturan 4: Hak eksklusif penerbitan akses hanya di tangan penghuni (`pemberiAksesPeran: 'penghuni'`). Pengelola cluster dan developer dilarang menerbitkan akses ke dalam rumah MBR.
  - Aturan 5: Otorisasi digital & audit transparan, tanpa klaim membuka kunci fisik.
- **F053: Kualitas Udara Dalam Ruang / IAQ (`shared/src/udara.ts`, `shared/src/udara.test.ts`)**:
  - Aturan 1: PM2.5 pasca memasak dinilai dari durasi waktu kembali normal; waktu pemulihan $> 45\text{ menit}$ menandai kegagalan ventilasi arsitektur dapur.
  - Aturan 2: Kelembapan $\text{RH} > 70\%$ berkelanjutan $> 72\text{ jam}$ memicu peringatan risiko jamur dinding.
  - Aturan 3: Estimasi CO2 proaksi bukaan jendela ditandai berbeda (`isEstimasi: true`).
  - Aturan 4: Rekomendasi perbaikan fisik terukur bebas dari istilah/klaim medis.
- **F055: Validasi Before/After Retrofit (`shared/src/retrofit.ts`, `shared/src/retrofit.test.ts`)**:
  - Aturan 1: Normalisasi wajib terhadap fluktuasi suhu cuaca makro ambient luar (mencegah klaim semu akibat cuaca hujan pasca-renovasi).
  - Aturan 2: Ambang batas minimal 14 hari data termal terpantau di tiap periode sebelum dan sesudah.
  - Aturan 3 & 4: Metrik utama pengurangan `jam_di_atas_30` per hari disajikan dalam rentang keyakinan (min, median, maks).
  - Aturan 5: Dukungan perbandingan terisolasi terhadap unit kontrol (rumah tetangga dengan orientasi serupa tanpa paket retrofit).
- **F106: Laporan Berkala & Ringkasan Kondisi (`shared/src/laporan-berkala.ts`, `shared/src/laporan-berkala.test.ts`)**:
  - Aturan 1: Perlindungan anti-notifikasi sampah: laporan kosong tanpa perubahan/isu penting tidak dikirim.
  - Aturan 2: Ringkasan mingguan dibatasi maksimal 5 butir padat dan ringkas.
  - Aturan 3: Wajib menyertakan minimal 1 pencapaian positif (penghematan tagihan listrik, perbaikan selesai, kenaikan skor kelayakhunian).
  - Aturan 5: Penghuni dapat menonaktifkan langganan ringkasan berkala, sedangkan alarm darurat keselamatan vital tidak pernah bisa dimatikan.
- **Pencapaian Besar**:
  - **Fase 3 Tuntas Penuh: 24/24 fitur selesai (100%)!**
  - **Total 80/99 fitur keseluruhan proyek telah selesai dan terverifikasi.**
- **Verifikasi**:
  - **405/405 test hijau (100% lulus)** (282 shared + 123 server, +10 test baru).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di seluruh workspaces).
  - **Build app**: sukses via Vite (3.78 detik).

---

## 2026-11-21 (sesi 24) — Infrastruktur 3D Bawah Tanah & Atap, Koneksi Pipa Hidrolik Utuh, & Lantai Elevasi Interior

**Konteks**
- Permintaan pengguna: Menghadirkan infrastruktur bawah tanah (sumur air, septic tank) dan atap (tandon air/toren) secara 3D realistis yang terhubung mulus dengan pipa sanitasi rumah, serta lantai rumah dengan elevasi dan tekstur yang jelas berbeda dari halaman luar.

**Dikerjakan**
- **Infrastruktur Bawah Tanah (Underground MEP z < 0)**:
  - **Sumur Air & Pipa Isap (`ModelSumurAir` di `app/src/ModelMep.tsx`)**:
    - Cincin beton sumur gali berdiameter 1.0m menembus tanah hingga kedalaman z = -2.5m dengan permukaan air jernih berkilau pada z = -1.7m.
    - Pipa isap (suction pipe) PVC 1" dari kedalaman z = -2.0m dilengkapi *foot valve* (klep tusen & saringan kuningan), naik ke z = -0.4m, melintasi bawah tanah halaman belakang ke sudut pompa air listrik di kamar mandi.
    - Mesin pompa air semi-jet (warna hijau Dab/Wasser) dengan tabung *pressure tank* otomatis mini.
  - **Septic Tank 2 Kompartemen & Pipa Limbah (`ModelSepticTank` di `app/src/ModelMep.tsx`)**:
    - Tangki beton 2 kompartemen bawah tanah (dimensi 1.7m x 1.1m x 1.2m) pada z = -1.4m s/d -0.2m dengan dinding sekat baffle anaerob dan pipa transfer.
    - 2 Tutup manhole kontrol besi cor dengan cincin penarik di permukaan tanah z = -0.12m.
    - Pipa ventilasi hawa (*vent stack* T-pipe) PVC putih di atas tanah (z = +0.4m) untuk pelepasan gas metana.
    - Pipa limbah kloset (blackwater 4" PVC) dari kloset kamar mandi turun menembus plat lantai (z = -0.4m), keluar dinding belakang, dan mengalir dengan kemiringan gravitasi 2% langsung ke inlet septic tank.
- **Infrastruktur Atap (Rooftop MEP z > plafon)**:
  - **Tandon Air / Toren (`ModelTandonAir` di `app/src/ModelMep.tsx`)**:
    - Tangki toren silinder polyethylene kapasitas 500L warna oranye khas profil tank anti-lumut dengan rusuk penguat (*reinforcing ribs*), kubah tutup ulir, dan ventilator.
    - Rangka menara kaki toren besi siku hollow (4 tiang siku kokoh dengan palang horizontal) setinggi 0.35m di atas dak plafon kamar mandi.
    - Otomatis pelampung radar (Radar switch ST-70AB) warna oranye di atas tutup tangki dengan kabel sensor kontrol.
    - Stop kran *ball valve* PVC (badan putih, tuas putar merah) di pipa outlet bawah tandon.
  - **Jalur Pipa Tandon Air (`p-tandon-atap` di `fixtures/tipe36-v1-mep.ts`)**:
    - Pipa riser pengisi 0.75" dari pompa air naik vertikal menempel dinding kamar mandi ke plafon (z = 2.85m), melintasi struktur atap, lalu naik ke bibir inlet toren (z = 4.15m).
    - Pipa distribusi gravitasi (downcomer) dari dasar toren (z = 3.15m) turun ke plafon (z = 2.4m), menyatu dengan manifold air bersih yang memasok shower, keran bak/wastafel, tangki kloset, dan keran wastafel cuci piring dapur.
- **Lantai Elevasi Rumah vs Halaman Luar (`app/src/Bangunan.tsx`, `app/src/Terrain.tsx`)**:
  - **Fondasi Sloof / Rabat Beton Elevasi**: Plat beton fondasi utama setebal 14cm (peil lantai interior terangkat +0.12m di atas paving/halaman luar) dengan lis sloof beton tepi keliling bangunan.
  - **Undakan / Trap Teras**: Tangga trap beton bertekstur teras di depan pintu masuk utama (x = 0, z = 3.55) dan di pintu belakang dapur (x = 1.7, z = 6.0) menghubungkan paving luar ke lantai rumah.
  - **Ubin Keramik Interior Kontras**: Keramik pualam mengkilap 60x60 dengan garis nat rapi dan pantulan specular halus untuk ruang tamu dan kamar tidur; keramik 40x40 untuk dapur.
  - **Drop Level Kamar Mandi**: Lantai kamar mandi diturunkan -2.5cm dari lantai utama dengan ubin antislip abu-abu arang dan *threshold saddle* marmer gelap di ambang pintu untuk mencegah rembesan air ke ruang tamu.
  - **Efek Transparan Tanah (X-Ray Earth)**: Saat mode jalur atau layer air aktif, rumput dan paving luar menjadi semi-transparan (opasitas 0.3) sehingga septic tank dan pipa bawah tanah dapat diamati tembus pandang secara 3D.
- **Verifikasi**:
  - **Total 408/408 test hijau (100% lulus)** (285 shared + 123 server).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (exit code 0 di 3 workspaces).
  - **Build app**: sukses via Vite (4.18 detik).

---

## 2026-11-21 (sesi 25) — Penyelesaian Penuh Fase 4 (10/10 Fitur), Presenter PiP (F124), Modul UI Lengkap, & Verifikasi 431 Test

**Konteks**
- Menuntaskan seluruh fitur Fase 4 (F038, F046, F047, F066, F067, F075, F086, F087, F096, F097), menghadirkan Presenter Picture-in-Picture Webcam (F124) untuk penjurian daring Bank BTN Hackathon 2026, dan mengintegrasikan seluruh panel UI Fase 4 ke dalam frontend React Three Fiber.

**Dikerjakan**
- **Fase 4 Tuntas 10/10 Fitur di `@sigap/shared`**:
  - **F038 Mode Latihan Darurat (`shared/src/latihan.ts`, `shared/src/latihan.test.ts`)**: Skenario drill terisolasi tanpa eskalasi eksternal, buzzer ritme pelan, penanda kesalahan fatal sakelar gas, dan sertifikat partisipasi.
  - **F046 Verifikasi Hunian FLPP (`shared/src/verifikasi-hunian.ts`, `shared/src/verifikasi-hunian.test.ts`)**: Opt-in 2 langkah eksplisit, boolean bulanan, tanpa jejak kamera/jam, kepatuhan batas etika privasi.
  - **F047 Deteksi Anomali Lansia (`shared/src/anomali-perilaku.ts`, `shared/src/anomali-perilaku.test.ts`)**: Pembelajaran ritme 14 hari, notifikasi faktual keluarga tanpa istilah medis, filter alarm palsu.
  - **F066 Kualitas Air Bersih (`shared/src/kualitas-air.ts`, `shared/src/kualitas-air.test.ts`)**: Indikator proksi TDS/kekeruhan/pH, integrasi hasil lab berotoritas tinggi, rekomendasi filter/rebus air konkret.
  - **F067 Drainase & Risiko Genangan (`shared/src/drainase.ts`, `shared/src/drainase.test.ts`)**: Pencatatan tinggi genangan, deteksi risiko gabungan genangan + outlet listrik rendah PUIL, peringatan septic terendam (>25cm).
  - **F075 Potensi Solar PLTS (`shared/src/solar.ts`, `shared/src/solar.test.ts`)**: Estimasi kWh & Rp dari insolasi NOAA nyata F016, asumsi transparan, agregasi 500 unit cluster, efek peneduhan atap -2.5°C.
  - **F086 Perencanaan Renovasi Pre-Check (`shared/src/renovasi.ts`, `shared/src/renovasi.test.ts`)**: Override percobaan tanpa sentuh data asli, kalkulasi dampak lintas layer (beban PUIL, ventilasi, suhu), peringatan delta indeks, estimasi RAB.
  - **F087 Paspor Digital Rumah (`shared/src/paspor.ts`, `shared/src/paspor.test.ts`)**: Dossier transfer kepemilikan as-built, pemutusan akses otomatis pemilik lama, hash integritas SHA-256, format mandiri siap cetak.
  - **F096 Proteksi Agunan & Asuransi BTN (`shared/src/agunan.ts`, `shared/src/agunan.test.ts`)**: Skor risiko fisik bangunan 0-100, kepatuhan legal batas POJK 29/2024, dasar diskon premi asuransi 15-25%, ekspor bukti klaim berurutan waktu.
  - **F097 Provisioning Massal Lapangan (`shared/src/provisioning.ts`, `shared/src/provisioning.test.ts`)**: Flow tukang <4 menit tanpa ketik WiFi via QR payload, konfigurasi otomatis dari template F002, validasi self-test F037, rollout bertahap.
- **F124 Presenter PiP Webcam (`app/src/PresenterPip.tsx`)**:
  - Floating PiP draggable di pojok kanan bawah dengan live webcam (`navigator.mediaDevices.getUserMedia`).
  - Mode mirrored presentation dan badge fallback offline resmi Bank BTN Hackathon 2026.
- **UI Integrasi Modul Fase 4 (`app/src/ModulFase4.tsx`, `app/src/App.tsx`)**:
  - Modal Paspor Rumah (F087), Modal Proteksi Agunan (F096), Modal Provisioning Massal (F097).
  - Banner Latihan Darurat (F038) dengan tombol interaktif dan modal pencegahan bahaya sakelar listrik saat gas.
  - Sidebar `PanelFiturFase4` dengan tab PLTS Surya, Renovasi Pre-check, Air & Drainase, Hunian & Eldercare.
- **Pencapaian Besar**:
  - **95/99 Fitur Selesai (96% overall, 100% seluruh fitur digital twin, software, algoritma, dan UI!)**
  - **Fase 1: 27/27 (100% ✅)**
  - **Fase 2: 34/38 (89.5% ✅, 4 komponen fisik menunggu hardware ESP32)**
  - **Fase 3: 24/24 (100% ✅)**
  - **Fase 4: 10/10 (100% ✅)**
- **Verifikasi**:
  - **431/431 test hijau (100% passing)** (308 shared + 123 server).
  - **0 pelanggaran frasa terlarang** (`npm run check:frasa`).
  - **Typecheck**: bersih (0 error).
  - **Production Build**: sukses via Vite (dist/index.html, dist/assets/index.js).
  - **Laporan Klaster**: 500 unit dianalisis dalam 217 ms.

---

## (template untuk entri berikutnya)

## YYYY-MM-DD

**Dikerjakan**
-

**Macet / belum jelas**
-

**Berikutnya**
-
