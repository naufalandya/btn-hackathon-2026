# SIGAP 3D Home Builder — "The Sims" untuk Rumah Subsidi BTN & Agunan Bank

> **Spesifikasi Produk, Arsitektur Teknis, dan Strategi Nilai Bisnis BTN Hackathon 2026**  
> *Kategori: Business Ideation & Housing Innovation*

---

## 1. Visi & Ringkasan Eksekutif

Selama ini, digital twin dan pemodelan BIM (*Building Information Modeling*) dipandang sebagai piranti lunak teknik yang rumit, mahal, dan hanya bisa dioperasikan oleh insinyur senior. Di sisi lain, 80% pembeli rumah pertama (*first-time homebuyers*) dan debitur KPR BTN kesulitan membayangkan denah 2D kertas brosur: apakah ruang tamunya sempit? apakah lemari muat? apakah pintu belakang bisa dibuka?

**SIGAP 3D Home Builder** mendemokratisasi pemodelan digital twin dengan mengawinkan **kemudahan antarmuka interaktif ala *The Sims*** dengan **ketelitian kalkulasi teknik berbasis SNI dan PUIL**.

Pengguna dapat menggambar dinding, menggeser pintu/jendela, menata perabotan, serta menyambungkan instalasi pipa air dan kabel listrik secara *drag & drop* dalam 3D, dengan seluruh data tersimpan rapi ke dalam basis data relasional serta divalidasi kepatuhannya secara seketika (*real-time*).

```
                      +---------------------------------------+
                      |       SIGAP 3D HOME BUILDER           |
                      |  "The Sims" dengan Otak Rekayasa BIM  |
                      +-------------------+-------------------+
                                          |
         +--------------------------------+--------------------------------+
         |                                |                                |
         v                                v                                v
+------------------+             +------------------+             +------------------+
|  CALON NASABAH   |             |   PENGEMBANG     |             |     BANK BTN     |
| Kustomisasi tata |             | Desain patuh     |             | Penilaian agunan |
| letak & perabot  |             | regulasi seketika|             | instan, mitigasi |
| + simulasi KPR   |             | (0 biaya revisi) |             | sengketa agunan  |
+------------------+             +------------------+             +------------------+
```

---

## 2. Nilai Tripartit (Nasabah — Pengembang — Bank BTN)

### A. Untuk Calon Debitur KPR BTN (Homebuyer Experience)
1. **Visualisasi Nyata 3D & First-Person**:
   * Menjelajahi calon rumah dengan sudut pandang mata manusia (*First-Person Walkthrough*).
   * Memastikan ruang tamu lapang ($15.0\,\text{m}^2$) dan perabotan tidak menghalangi pintu atau lorong sirkulasi.
2. **Kalkulator RAB & Simulasi Cicilan KPR Real-Time**:
   * Setiap furnitur atau material yang ditambahkan langsung memutakhirkan Rencana Anggaran Biaya (RAB).
   * Terintegrasi langsung dengan simulasi plafon dan cicilan bulanan KPR BTN (misal penambahan paket interior modular Rp 15 juta menambah cicilan ~Rp 120.000/bulan).

### B. Untuk Pengembang Perumahan (Developer Productivity)
1. **Validasi Regulasi Otomatis (0 Biaya Revisi)**:
   * Menjamin batas total luas rumah subsidi tetap $36.0\,\text{m}^2$ tepat.
   * Pengecekan otomatis rasio pencahayaan/penghawaan alami ($\ge 10\%$ jendela) dan sanitasi SNI sebelum konstruksi dimulai.
2. **Ekspor As-Built 1-Klik**:
   * Mengonversi rancangan 3D interaktif menjadi gambar kerja teknis (DXF/PDF) dan berkas standar BIM (IFC / JSON F001) untuk pengajuan perizinan PBG/IMB.

### C. Untuk Bank BTN (Automated Appraisal & Risk Mitigation)
1. **Penilaian Agunan Otomatis (*Automated Property Appraisal*)**:
   * Bank memiliki catatan digital twin as-built resmi sejak hari pertama akad kredit.
   * Menghilangkan celah asimetri informasi antara fisik bangunan dan dokumen agunan.
2. **Mitigasi NPL & Kerusakan Aset**:
   * Pemilik rumah tidak sembarangan membobol dinding struktur atau merusak jalur pipa/kabel tersembunyi saat renovasi, karena seluruh jalur utilitas terpetakan presisi dalam aplikasi.

---

## 3. Fitur Utama Sistem Builder

| Modul | Fitur | Dokumen Terkait |
|---|---|---|
| **Editor Inti** | Wall Pen Tool, deteksi poligon ruangan otomatis, grid snap 10 cm, angle snap 45°, gizmo rotasi objek. | [`F132`](file:///D:/Andya/Lomba/btnhackathon/docs/features/F132-editor-drag-drop-the-sims.md) |
| **Penyimpanan Data** | Skema database relasional SQLite/PostgreSQL untuk unit, dinding, bukaan, furnitur, jalur sirkuit kabel, dan perpipaan. | [`F133`](file:///D:/Andya/Lomba/btnhackathon/docs/features/F133-skema-database-aset-dan-layout.md) |
| **Mesin Fisika & Rule Engine** | Smart opening snapping, socket anchors plambing/listrik, deteksi tabrakan pintu (F131), dan uji PUIL/SNI *live*. | [`F134`](file:///D:/Andya/Lomba/btnhackathon/docs/features/F134-mesin-snapping-dan-validasi-mep.md) |
| **Katalog Aset 3D** | Pustaka model 3D lokal (.glb) terkurasi standar FLPP, normalisasi pivot *center-bottom*, dan kalkulasi RAB instan. | [`F135`](file:///D:/Andya/Lomba/btnhackathon/docs/features/F135-katalog-aset-3d-interaktif.md) |
| **Tata Ruang & Anti-Clash** | Penataan proporsional ruang tamu lapang 15 m², koridor dapur steril 1.24 m, dan isolasi elevasi pipa/kabel di bawah lantai. | [`F131`](file:///D:/Andya/Lomba/btnhackathon/docs/features/F131-tata-ruang-dan-anti-clash.md) |

---

## 4. Alur Kerja Pengguna (User Journey)

```mermaid
sequenceDiagram
    actor User as Calon Pembeli / Developer
    participant Studio as Studio 3D (Three.js)
    participant Engine as Mesin Fisika & SNI
    participant DB as Basis Data (SQLite / IndexedDB)
    participant BTN as Layanan Simulasi KPR BTN

    User->>Studio: Pilih Template Rumah Subsidi Tipe 36
    Studio->>DB: Muat Geometri & Katalog Aset Lokal
    DB-->>Studio: Dinding, Bukaan, Sirkuit, Pipa, Perabot
    User->>Studio: Geser Pintu / Tambah Sofa 2-Seater (Drag & Drop)
    Studio->>Engine: Evaluasi Tabrakan & Zona Bebas Bukaan
    alt Ada Benturan / Menghalangi Pintu
        Engine-->>Studio: Sorot Merah Transparan + Peringatan Ergonomi
    else Posisi Bersih & Sesuai Aturan
        Engine-->>Studio: Snap Permukaan & Kunci Posisi Hijau
        Studio->>DB: Simpan Instance Objek Baru
        Studio->>BTN: Hitung Tambahan Biaya Perabot ke RAB
        BTN-->>User: Tampilkan Simulasi Cicilan KPR Terkini
    end
```

---

## 5. Arsitektur Teknis & Prinsip Rekayasa

1. **100% Offline-First (Nol Ketergantungan Eksternal)**:
   * Seluruh mesin perender (Three.js, React Three Fiber), basis data lokal (IndexedDB / WASM SQLite), dan model 3D disimpan dalam bundel aplikasi lokal.
   * Tetap berjalan cepat dan mulus di lapangan atau di kantor cabang pembantu tanpa akses internet cepat.
2. **Penghitungan Geometri Ringan Tanpa CSG Berat**:
   * Melubangi dinding untuk pintu dan jendela dilakukan menggunakan algoritma pemotongan parametrik F011 (*procedural quad slicing*), menghasilkan latensi render $< 1\,\text{ms}$ per bukaan tanpa membebani GPU/CPU klien.
3. **Penyelarasan Koordinat Presisi**:
   * Denah Tipe 36 baku memiliki orientasi tegas:
     * **Sisi Depan ($Y = 0$)**: Menghadap jalan lingkungan, carport, dan taman depan.
     * **Sisi Belakang ($Y = 6.0$)**: Menghadap halaman belakang, sumur pompa, dan septic tank.
     * **Sisi Barat ($X = 0$)**: Sisi kavling sudut (*hook*) atau dinding batas samping.
     * **Sisi Timur ($X = 6.0$)**: Dinding kopel (*party wall*) atau bukaan timur.
   * Seluruh perabot berdiri tepat di atas lantai ($Y = 0$) melalui normalisasi *pivot center-bottom*.

---

## 6. Skenario Live Demo untuk Pitching BTN (11 Des)

| Menit | Aksi Presenter | Apa yang Terlihat di Layar | Narasi Kunci untuk Dewan Juri |
|---|---|---|---|
| **00:00 - 00:45** | Buka SIGAP Studio, pilih Tipe 36/72. | Rumah 3D muncul seketika, ruang tamu lega $15\,\text{m}^2$ terlihat terang. | *"Ini rumah subsidi FLPP tipe 36 standar BTN. Tapi hari ini, bukan sekadar gambar mati di brosur, melainkan model hidup yang bisa diuji."* |
| **00:45 - 01:30** | Drag sofa dan meja dari dock bawah ke ruang tamu. | Objek menempel mulus ke lantai dengan bayangan lembut, gizmo rotasi aktif. | *"Pengguna bisa mengatur tata letak perabotan layaknya main The Sims. Semua model 3D terkalibrasi ukuran metrik aslinya."* |
| **01:30 - 02:15** | Coba letakkan lemari di depan daun pintu kamar mandi. | Objek berubah merah transparan, muncul pesan: *"Area ayunan pintu terhalang (F131)"*. | *"Sistem kami bukan sekadar dekorasi grafis. Ada mesin kepatuhan SNI dan ergonomi yang melarang penempatan perabot yang membahayakan akses evakuasi."* |
| **02:15 - 03:00** | Tarik pipa air wastafel di dapur ke jalur luar. | Pipa otomatis *snap* dan memasang fitting knee 90° ke saluran buang. | *"Seluruh utilitas listrik PUIL dan sanitasi tersambung as-built. Penilai agunan BTN bisa langsung memverifikasi instalasi secara digital."* |
| **03:00 - 03:45** | Klik tab *Simulasi KPR BTN*. | Muncul rincian RAB material dan estimasi cicilan kredit renovasi BTN. | *"Bagi Bank BTN, ini mengubah proses appraisal agunan dari manual 7 hari menjadi verifikasi instan dalam hitungan detik, sekaligus membuka peluang pembiayaan mikro furnitur lokal."* |
| **03:45 - 04:30** | Masuk ke *First-Person Walkthrough*. | Kamera berjalan di dalam rumah melintasi ruang tamu hingga dapur belakang steril. | *"Calon pemilik rumah bisa melangkah masuk, merasakan ruangannya secara nyata sebelum akad kredit diteken."* |
