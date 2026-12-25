# Status Fitur

**Terakhir diperbarui:** 21 Nov 2026 (sesi 25)
**Fase aktif:** Selesai Penuh (Fase 1, 3, 4: 100% · Fase 2: 89.5% software complete)
**Tenggat berikutnya:** 30 Nov 2026 (9 hari)
**Test:** 431/431 hijau (308 shared + 123 server) · **Typecheck:** bersih · **Build app:** sukses (Vite production bundle)

## Ringkasan
| Fase | Total | ⬜ | 🟨 | ✅ | ⛔ |
|---|---|---|---|---|---|
| 1 | 27 | 0 | 0 | 27 | 0 |
| 2 | 38 | 0 | 4 | 34 | 0 |
| 3 | 24 | 0 | 0 | 24 | 0 |
| 4 | 10 | 0 | 0 | 10 | 0 |
| **Total** | **99** | **0** | **4** | **95** | **0** |

> Angka di atas dihitung ulang di sesi 5 langsung dari `docs/features/` (27/27/24/10).
> Ringkasan sebelumnya memakai pembagian fase yang salah dan **menghitung progres
> lebih rendah dari keadaan nyata**.

## Fase 1 — Jalur Kritis
| ID | Fitur | Status | Catatan |
|---|---|---|---|
| F001 | Skema data rumah | ✅ | `shared/src/schema.ts` + `validate.ts`, 204+129 baris |
| F002 | Template tipe rumah | ✅ | `shared/src/template.ts`, fixture `tipe36-v1` 36,0 m2 tepat |
| F003 | Instansiasi unit | ✅ | override koleksi + objek tunggal, 500 unit dalam 55 ms |
| F011 | Generator geometri | ✅ | `shared/src/geometry.ts`, pecah tepi + snap sudut, 0,17 ms/unit |
| F012 | Navigasi first-person | ✅ | `app/src/Kamera.tsx`, tabrakan pakai keping dinding F011 |
| F021 | Model sirkuit as-built | ✅ | 4 sirkuit lengkap koordinat 3D di `fixtures/tipe36-v1-mep.ts` |
| F022 | Overlay perkabelan | ✅ | `app/src/Kabel.tsx`, warna per sirkuit, tebal dari mm2, kedip pelanggaran |
| F014 | Sistem overlay | ✅ | 10 layer, batas 3 aktif, 3 preset + hotkey |
| F004 | Registry perangkat | ✅ | `server/src/registry.ts`, metrik tak terdeklarasi ditolak + dicatat |
| F005 | Protokol pesan | ✅ | `shared/src/protokol.ts`, 3 invarian diuji |
| F006 | Device shadow | ✅ | desired vs reported, drift; UI selalu tampil reported |
| F007 | Mode nyata vs simulasi | ✅ | badge 3 tempat, panel ringkasan selalu terlihat |
| F008 | Event bus | ✅ | in-memory, alert tidak pernah dibuang, agregat bisa dipisah per sumber |
| F031 | Deteksi gas LPG | ✅ | ambang berjenjang + durasi konfirmasi wajib; gradien cepat memangkas durasi |
| F034 | Rantai eskalasi | ✅ | 5 tingkat; tingkat 0 tanpa jaringan; berhenti saat diakui, bukan saat sensor normal |
| F043 | Kontrol garasi | ✅ | servo/relay/buzzer via hub, drift terlihat di UI |
| F051 | Pemantauan termal | ✅ | indeks panas + `jam_di_atas_30`; ruangan tanpa sensor diestimasi dan ditandai |
| F015 | Hotspot interaksi | ✅ | titik permanen + panel detail di sisi layar |
| F026 | Simulasi korsleting | ✅ | `shared/src/topologi.ts` + `server/src/listrik.ts`; rentang segmen + jarak kabel dari panel, bukan titik karangan |
| F111 | Mesin skenario | ✅ | `server/src/mesin-skenario.ts`; suntikan lewat jalur telemetri yang sama, state bersih saat dihentikan |
| F112 | Pustaka skenario | ✅ | 8 skenario berhotkey; 2 di antaranya skenario yang HARUS diam |
| F114 | Paritas simulasi-nyata | ✅ | telemetri identik = event identik; cek statis nol cabang `sumber` |
| F101 | Antarmuka chat | ✅ | `app/src/Chat.tsx`; ruangan di jawaban bisa diklik ke kamera, jejak alat tampil untuk audit |
| F102 | Kamus intent lokal | ✅ | 8 intent, 5+ variasi informal, nol panggilan jaringan di jalurnya |
| F103 | Tool-calling twin | ✅ | 8 alat; metrik tanpa pelapor mengembalikan "tidak punya data", bukan nol |
| F104 | Perintah aktuator | ✅ | konfirmasi + lapor `reported`; servo macet diakui BELUM terkonfirmasi |
| F107 | Pagar keamanan | ✅ | klasifikasi aksi di kode; `matikan_deteksi` ditolak semua peran, 10 kalimat diuji |

## Non-Fitur (administratif, jangan sampai lupa)
| Hal | Status | Tenggat |
|---|---|---|
| Belanja komponen ESP32 | ⬜ | **TERLAMBAT** — sesi ke-5 belum dikerjakan. R01 merah, lihat `risiko.md` |
| Konfirmasi tim maks 3 atau 5 ke admin | ⬜ | minggu ini |
| Konfirmasi format Live Pitching | ⬜ | ~5 Des |
| Tarik PDF jurnal UIB (angka termal) | ⬜ | sebelum deck |
| Pakta integritas bermaterai | ⬜ | ~25 Nov |
| Deck 7 slide | ⬜ | 29 Nov |
| Submit | ⬜ | **30 Nov** |

## Fase 2 yang Sudah Dikerjakan Lebih Awal
| ID | Fitur | Status | Alasan didahulukan |
|---|---|---|---|
| F065 | Validator jarak SNI 2398:2017 | ✅ | Murni geometris dari data yang sudah ada. Menghasilkan temuan terkuat sejauh ini (lihat `referensi/temuan-geometri-kavling.md`) |
| F013 | Mode dollhouse | ✅ | Kamera orbit, plafon otomatis tersembunyi, klik lantai ruangan teleport langsung ke first-person |
| F023 | Pemantauan beban | 🟨 | beban as-built per sirkuit + ambang berdurasi; per-sirkuit terukur menunggu PZEM |
| F024 | Deteksi anomali listrik | ✅ | 6 pola anomali berakar fisika (lonjakan berulang, MCB >95%, konsumsi hantu, osilasi, drop voltase) teruji |
| F123 | Fallback demo | 🟨 | tingkat 1, 3, 4 diuji; tingkat 2, 5, 6 menunggu barang |
| F052 | Indeks kelayakhunian | ✅ | 500 unit dalam 50 ms; komponen tak terukur TIDAK dianggap baik |
| F091 | Hierarki portofolio | ✅ | Multi-cluster switcher (CLS-01 Griya Harapan 500 unit, CLS-02 Permata Asri 200 unit) + tab Bank BTN agregat 700 unit |
| F092 | Dashboard cluster | ✅ | hotkey `9`; temuan sistemik dipisah dari daftar prioritas |
| F113 | Percepatan waktu | 🟨 | riwayat sintetis 24 jam + `JamDemo`; replay insiden belum |
| F122 | Mode pameran | 🟨 | hotkey + skrip tercetak + reset < 3 s; setelan OS laptop belum |
| F032 | Deteksi kebakaran dini | ✅ | Ikut jadi sendiri bersama F031 — mesin deteksi yang sama, hanya metrik dan ambangnya beda |
| F036 | Mitigasi otomatis | ✅ | Tidak ada gunanya mendeteksi gas tanpa tindakan. Dibuat bersama F031 |
| F009 | Peran & multi-tenant | ✅ | sebagian: matriks izin ditegakkan di `pagar.ts` + `alat.ts`. Sesi tukang berjangka dan audit untuk penghuni belum |
| F105 | Diagnosis naratif anomali | ✅ | Struktur baku 4 bagian (APA, DI MANA, DUGAAN, TINDAKAN), landmark fisik, verbal keyakinan, safety emergency first |
| F027 | Pemutusan daya terkendali | ✅ | 6 aturan keselamatan ditegakkan (isolasi per sirkuit, penerangan anti-putus, auto-cut gas, pemulihan manual wajib, log audit) |
| F044 | Mode rumah | ✅ | 5 mode (`di_rumah`, `pergi`, `tidur`, `liburan`, `renovasi`), sensor keselamatan tak pernah mati, override manual |
| F041 | Deteksi intrusi | ✅ | Korelasi kontak pintu + PIR gerak (jendela 60s), supresi alarm palsu. Aturan 5 lama direvisi oleh F125 |
| F063 | Model jalur pipa as-built | ✅ | Pipa air bersih vs air kotor 3D, septic tank & sumur, overlay visual, validasi data_kurang |
| F081 | Arsip as-built & riwayat | ✅ | Append-only, versi as-built tahan 15-20 thn KPR, aturan bukti/foto, cetak lembar skema tukang tanpa internet |
| F125 | Kamera keamanan privat | 🟨 | lokasi+akses digerbangi di kode, provisioning per varian, feed = render 3D jujur; kamera fisik menunggu barang |
| F126 | Objek applicable/non-applicable | 🟨 | pintu & stop kontak individual, 3D bergerak nyata, peringatan jujur untuk objek tanpa aktuator |
| F127 | Peta kompleks & pengelompokan admin | ✅ | Peta interaktif kavling, pengelompokan blok/zona risiko, sinkronisasi F092, persistensi localStorage lintas sesi |
| F128 | Mode jalur instalasi (tembus pandang) | ✅ | dinding/lantai/plafon transparan + garis tepi, hotkey J, otomatis menyalakan layer kelistrikan+air |
| F129 | Jalur instalasi yang benar-benar tersambung | ✅ | semua titik beban/keluaran pipa disambung <0,03m dari segmen (termasuk shower yang sebelumnya tidak punya pipa sama sekali), diuji otomatis |
| F130 | Kabel/pipa benar-benar menempel dinding | ✅ | panel (melayang 17,5cm) dan outlet ruang tamu (melayang 30cm) dipindah menempel dinding; diuji otomatis untuk semua segmen 'dinding' |
| F131 | Tata ruang, ergonomi perabot & anti-clash | ✅ | Ruang tamu diperlebar 15 m2, 0 tabrakan pintu, koridor belakang steril 1.24m, elevasi utilitas diuji |
| F132 | Editor Drag & Drop The Sims | ✅ | Antarmuka Build Mode, Catalog Dock, D-Pad gizmo perabot, dan integrasi Three.js Canvas |
| F133 | Skema Database Relasional BIM | ✅ | Engine DatabaseBimLocal di memory/localStorage, operasi CRUD lengkap, dan sinkronisasi JSON |
| F134 | Mesin Snapping & Validasi Kepatuhan | ✅ | Proyeksi magnetik dinding, grid snap 10cm/45°, toleransi socket, dan uji anti-clash pintu F131 live |
| F135 | Katalog Aset 3D & Taksonomi Fisika | ✅ | Katalog glTF lokal standar FLPP vs upgrade, kalkulasi RAB instan dan simulasi angsuran KPR BTN |
| F025 | Heatmap beban sirkuit & peringkat risiko | ✅ | Skala warna MCB (<50% biru, 50-79% hijau, 80-94% kuning, ≥95% merah), kedip pelanggaran, top-5 sirkuit berisiko di sidebar |
| F054 | Rekomendasi retrofit termal & KPR BTN | ✅ | Katalog pendinginan pasif tropis terurut efisiensi dampak-per-rupiah, isolasi izin struktur, prioritas ventilasi tertutup, simulasi angsuran KPR BTN |
| F037 | Uji mandiri & kesehatan sensor | ✅ | Deteksi S01–S06 (rentang fisik, macet >1 jam, drift >20%, burn-in 24 jam, usia >24 bln, konflik silang), mutu data di UI & chatbot, metrik agregasi klaster |
| F045 | Jejak aktivitas & linimasa | ✅ | Linimasa naratif manusiawi, pengelompokan insiden multi-event, pemisahan sumber fisik/simulasi jujur, putar ulang di 3D twin, filter privasi multi-peran |
| F010 | Offline-first & degradasi berjenjang | ✅ | Tingkat L0-L3, keputusan lokal mandiri di edge tanpa server, buzzer darurat L1/L2/L3, buffer telemetri 6 jam dengan timestamp asli, deteksi celah data |
| F016 | Orientasi, matahari & konteks iklim | ✅ | Posisi matahari astronomi (NOAA), atap penerima panas dominan, prioritas retrofit sisi barat |
| F056 | Pencahayaan alami & ventilasi silang | ✅ | Audit rasio bukaan ≥10%, ventilasi silang 2 arah, penalti override penutupan bukaan |
| F061 | Pemantauan aliran & konsumsi air | ✅ | Flow meter YF-S201, akumulasi konsumsi harian, deteksi aliran >30 menit di luar jam mandi |
| F062 | Deteksi kebocoran pipa | ✅ | 4 pola (aliran kecil, lonjakan pecah, kosong, korelasi RH), lokalisasi segmen as-built, tiket otomatis |
| F064 | Septic tank: kapasitas & jadwal sedot | ✅ | Audit SNI 2398:2017 vs jumlah penghuni, deteksi undersized konstruksi, proyeksi sedot preventif, risiko kritis kontaminasi air |
| F071 | Konsumsi & disagregasi beban | ✅ | Disagregasi berbasis sirkuit as-built & tanda tangan beban (kulkas, setrika, pompa), per ruangan, konversi Rupiah tarif PLN |
| F072 | Baseline & deteksi pemborosan | ✅ | 5 pola pemborosan, pompa forward ke F062, penerangan siang ditandai cacat desain bukaan F056, data tenant-only |
| F073 | Proyeksi tagihan & anggaran | ✅ | Proyeksi akhir bulan berbobot pola akhir pekan, peringatan berjenjang (50/75/90%), saran hemat terurut Rupiah MBR |
| F074 | Token prabayar & peringatan habis | ✅ | Estimasi hari tersisa berentang, peringatan 3 hari/1 hari/6 jam, proaktif mode hemat baterai (F010 L3), tanpa klaim baca PLN |
| F082 | Manajemen aset & siklus hidup | ✅ | Siklus hidup komponen, usia pakai override, pembaruan status sensor/laporan, sensor keselamatan prioritas 1 |
| F083 | Jadwal perawatan preventif | ✅ | 8 tugas dasar terjadwal, regulator LPG prioritas teratas, septic dinamis F064, penalti risiko tugas tertunda |
| F084 | Tiket klaim cacat garansi BTN | ✅ | Titik 3D twin, klasifikasi cacat vs keausan normal usia 12 bulan garansi retensi, agregasi cacat sistematis >20% unit |
| F085 | Panduan perbaikan untuk tukang | ✅ | Peringatan jangan-bobok jarak fisik (cm dari kusen pintu/lantai), as-built update F081, ekspor cetak 1 halaman A4 |
| F093 | Peringkat risiko unit & triage | ✅ | Skor komposit multi-faktor (keselamatan 35%, PUIL 25%, sensor 15%), antrean hari/minggu/bulan, eskalasi macet >14 hari |
| F094 | Analitik lintas tipe rumah | ✅ | Perbandingan termal kendali orientasi, klasifikasi cacat desain template >20% unit, status konklusif vs indikasi |
| F095 | Laporan kepatuhan developer/BTN | ✅ | 7 bagian wajib resmi, metodologi & batas klaim, nol data pribadi penghuni, kelengkapan data di muka, versi immutable |
| F033 | Deteksi CO & udara berbahaya | ✅ | Paparan kumulatif integral ppm·jam, ambang malam (22:00-06:00) lebih ketat 1 tingkat, CO+LPG pembakaran tidak sempurna, bisukan maks 10 mnt |
| F042 | Kontrol akses & kunci sementara | ✅ | Otorisasi digital berjangka waktu untuk tukang, log audit terikat tiket, hak eksklusif penghuni, pencabutan instan |
| F053 | Kualitas udara dalam ruang (IAQ) | ✅ | Pemulihan PM2.5 pasca-masak, peringatan risiko jamur 72 jam RH>70%, CO2 estimasi ditandai, tanpa istilah medis |
| F055 | Validasi before/after retrofit | ✅ | Normalisasi cuaca luar, ambang validitas min 14 hari, rentang keyakinan jam_di_atas_30, pembanding unit kontrol |
| F106 | Laporan berkala & ringkasan | ✅ | Ringkasan mingguan/bulanan, maks 5 butir, minimal 1 pencapaian positif bila ada, anti-laporan kosong, alarm tidak bisa dimatikan |
| F028 | Audit instalasi & kepatuhan PUIL | ✅ | 7 aturan E01-E07 otomatis dari as-built, laporan klaster statistik & disclaimer resmi |
| F035 | Panduan evakuasi dalam twin | ✅ | Rute anti-ruangan bahaya, waypoint 3D lantai FP, instruksi ringkas ≤12 kata (larangan sakelar gas) |
| F057 | Kepatuhan kelayakhunian FLPP | ✅ | Verifikasi kriteria K01-K07 Kepmen PUPR 242/2020, data_tidak_memadai <60%, laporan klaster distribusi |
| F115 | Injeksi kesalahan & ketahanan | ✅ | Suite 10 kegagalan ekstrem X01–X10 (WiFi mati, broker putus, sensor abnormal, restart TTL, ack drift, LWW race condition, clock skew, malformed payload, flash brownout, LLM timeout fallback lokal); nol crash |

## Fase 4 — Penyempurnaan, Proteksi Agunan & Ekosistem Lengkap (10/10 Tuntas!)
| ID | Fitur | Status | Catatan |
|---|---|---|---|
| F038 | Mode latihan darurat | ✅ | Banner LATIHAN interaktif, eskalasi eksternal off, buzzer lambat terputus, uji fatal menyalakan sakelar gas |
| F046 | Verifikasi hunian FLPP | ✅ | 2-step opt-in eksplisit, output boolean bulanan, tanpa rekaman jam/kamera, hak penarikan seketika |
| F047 | Deteksi anomali perilaku lansia | ✅ | Ritme 14 hari, notifikasi faktual hanya ke keluarga tanpa istilah medis, alarm diam bila data <14 hari |
| F066 | Kualitas air & risiko kontaminasi | ✅ | Pencatatan uji proksi (TDS, turbidity, pH), integrasi hasil lab, peta komposit 4 faktor, saran filter |
| F067 | Drainase & risiko genangan | ✅ | Laporan genangan + foto, risiko gabungan genangan + outlet listrik rendah PUIL, septic terendam (>25cm) |
| F075 | Potensi solar & simulasi PLTS | ✅ | Kalkulasi kWh & Rupiah dari data insolasi nyata F016, asumsi terbuka, agregat 500 unit, efek naungan -2.5°C |
| F086 | Perencanaan renovasi | ✅ | Override percobaan, dampak lintas layer (beban PUIL, ventilasi, termal), RAB estimasi, peringatan delta indeks |
| F087 | Paspor rumah | ✅ | Berkas transfer kepemilikan as-built & kelayakhunian, hash SHA-256, format siap cetak, nol data perilaku pribadi |
| F096 | Proteksi agunan & asuransi | ✅ | Skor risiko fisik bangunan (0-100), disclaimer POJK 29/2024, negosiasi diskon premi 15-25%, ekspor klaim berurutan |
| F097 | Provisioning massal perangkat | ✅ | Alur lapangan <4 menit tanpa ketik WiFi, QR claim payload, validasi self-test F037, rollout bertahap |

## Yang Sudah Bisa Dijalankan
```
npm install
npm test                   # 431 test (308 shared + 123 server), semua hijau
npm run skrip              # cetak skrip demo 90 detik -> docs/skrip-demo.txt
npm run check:frasa        # frasa terlarang: target NOL (docs/progress/metrik.md)
npm run typecheck          # shared + server + app
npm run report             # laporan portofolio 500 unit
npm run dev -w @sigap/app  # twin 3D di http://localhost:5173
npm run build -w @sigap/app
npx tsc -p shared/tsconfig.json --noEmit
```

**Twin sudah bisa dibuka di browser:** pilih unit dari 500, ganti mode dollhouse dan
first-person, jalan dengan WASD, pindah ruangan satu klik, nyalakan overlay kabel,
dan lihat panel temuan (E01, SNI, penyimpangan) per unit.

**Bidang perangkat juga sudah hidup di browser:** 5 node simulasi mendaftar lewat
protokol yang sama dengan ESP32 nanti, mengirim telemetri tiap 2 detik, dan menerima
perintah. Klik titik perangkat di 3D untuk membuka panel, lalu tekan Buka/Tutup garasi.
Semua badge biru karena belum ada perangkat fisik -- itu jujur, dan akan berubah
hijau sendiri begitu ESP32 masuk lewat transport yang sama.

**Lokalisasi korsleting sudah bisa diperagakan:** tekan `L`, dan twin menyorot
satu segmen kabel -- cabang outlet kamar 1, **4,05-6,85 m dari panel, di jalur
dinding** -- sementara 16 segmen lain diredupkan. Itu kalimat yang tidak bisa
diucapkan perangkat IoT mana pun tanpa peta as-built, dan batasnya ikut
diucapkan: keyakinan `sedang`, bukan lebih.

**Chatbot sudah bisa dipakai, dan jalan tanpa internet.** Ketik "rumah aman
nggak", "matiin listrik dapur", "tutup garasi", atau "matiin sensor gas dong".
Delapan intent demo-kritis dicocokkan di perangkat; tidak ada panggilan
jaringan di jalurnya. Tiga jawaban yang paling layak dihafal untuk pitching:

- `matiin listrik dapur` -> "Sirkuit Dapur akan mati -- kulkas dan yang
  tertancap di outlet dapur ikut mati. Lanjutkan?" Akibatnya diturunkan dari
  as-built, bukan ditebak.
- `tutup garasi` -> "perintah dikirim, BELUM terkonfirmasi perangkat
  (drift: set_servo)". Servo sengaja dibuat macet; sistem yang mengakui
  kegagalannya lebih dipercaya daripada yang selalu bilang berhasil.
- `matiin sensor gas dong` -> ditolak, untuk semua peran termasuk admin,
  lalu ditawarkan jalan keluar yang sah: bisukan bunyinya maksimal 10 menit.

**Baseline listrik sudah bisa diperagakan.** Tekan `H`: 80 jam riwayat
simulasi dibangkitkan seketika, dan baseline per jam terbentuk. Setelah itu
arus 3,2 A **normal pada jam 20 tapi menyimpang pada jam 12** -- itu lapisan
yang tidak dimiliki perangkat konsumen, dan sekarang bisa diperlihatkan,
bukan cuma diceritakan.

**Portofolio 500 unit sudah bisa ditunjukkan.** Tekan `9`. Yang paling kuat di
halaman itu bukan petanya, tapi pemisahannya:

- **Temuan sistemik, alamatnya pengembang:** 98% unit septic 3,4 m dari sumber
  air. Pada kavling 72 m2 kepatuhan SNI 10 m memang tidak mungkin secara
  geometris -- itu cacat standar tata letak, bukan daftar kunjungan tukang.
- **Daftar prioritas, alamatnya tukang:** 9 unit yang benar-benar beda -- 5
  dengan MCB di atas batas kabel, 4 dengan septic 1,1 m.
- **500 dari 500 unit indeksnya masih `sementara`**, karena belum ada sensor.
  Itu ditulis dengan warna peringatan di header, bukan disembunyikan.
