# F132 - Editor Drag & Drop 3D ("The Sims" Housing Builder)

## Status
Terspesifikasi & Desain Antarmuka (Fase 2 Roadmap BTN Hackathon).

## Latar Belakang & Masalah
Pemodelan digital twin rumah as-built sebelumnya bergantung pada penulisan berkas kode statis (`tipe36-v1.ts` dan `tipe36-v1-mep.ts`). Proses ini memiliki keterbatasan:
1. Pengembang perumahan (*developer*) dan calon debitur KPR BTN tidak memiliki latar belakang rekayasa perangkat lunak untuk mengedit file TypeScript.
2. Penilaian agunan oleh Bank BTN (*appraisal*) membutuhkan simulasi perubahan tata letak dan penambahan perabot/instalasi secara interaktif, mirip permainan *The Sims* namun berbasis standar teknik riil (BIM mikro).
3. Penyesuaian layout furnitur, bukaan pintu/jendela, serta jalur pipa dan kelistrikan membutuhkan visualisasi langsung dengan umpan balik ergonomi seketika.

---

## Arsitektur & Spesifikasi Antarmuka

```
+------------------------------------------------------------------------+
| [SIGAP BIM Studio]  Tipe: 36/72 | Luas: 36.00 m² | Status SNI: VALID  |
+------------------------------------------------------------------------+
| [Tools]    |                                            | [Inspector]  |
| - Dinding  |         Viewport 3D (Three.js / R3F)       | Nama: Kasur  |
| - Pintu    |                                            | Pos: [3.85,  |
| - Jendela  |     +------------------+                   |       3.85]  |
| - Perabot  |     |   Ruang Tamu     |  (Gizmo Rotasi)   | Rot: 90°     |
| - Listrik  |     |  [Sofa]  [Meja]  |      ( \ )        | Beban: 0 W   |
| - Pipa     |     +------------------+     [Kasur]       | Status: OK   |
|            |     | Kamar 1 | Dapur  |                   | Anti-Clash:  |
| [Kamera]   |     +---------+--------+                   | Steril 100%  |
| [2D] [3D]  |                                            | [Hapus]      |
| [FP Walk]  |  [Grid Snap: 10cm] [Angle Snap: 45°]       | [Duplikat]   |
+------------------------------------------------------------------------+
| Katalog Dock: [Sofa 2-Seater] [Meja Makan] [Kloset Duduk] [Wastafel]  |
+------------------------------------------------------------------------+
```

### 1. Moda Kerja (Editor Mode vs Live Digital Twin)
* **Mode Bangun (*Build Mode*)**:
  * Menampilkan kisi-kisi magnetik (*magnetic grid*) di atas bidang tanah ($6.0 \times 6.0\,\text{m}$ untuk tipe 36 atau kavling $6.0 \times 12.0\,\text{m}$).
  * Menampilkan *Catalog Dock* di bagian bawah layar berisi aset 3D terverifikasi (dinding, pintu, jendela, sanitair, furnitur, stopkontak, saklar, lampu, panel MCB, pipa PVC).
  * Menampilkan transform gizmo saat objek dipilih: translasi horizontal $(X, Z)$ di bidang lantai, dan rotasi yaw (sudut $\theta$) dengan kelipatan 15°, 45°, atau 90°.
* **Mode Operasi (*Live Digital Twin*)**:
  * Membekukan geometri denah, menyembunyikan gizmo perancangan, dan mengaktifkan telemetri real-time / simulasi sensor, status saklar, dan pemantauan daya PUIL.

---

### 2. Alat Gambar Dinding (*Wall Pen Tool*)
* **Input Vektor Klik-ke-Klik**: Pengguna mengklik titik awal $(X_1, Y_1)$ lalu menarik garis ke $(X_2, Y_2)$ dengan *snap* kelipatan $10\,\text{cm}$.
* **Deteksi Poligon Ruangan Otomatis**:
  * Saat loop segmen dinding tertutup (*closed cycle* graf dinding), algoritma deteksi planar graf secara instan mengidentifikasi poligon ruangan baru.
  * Menghitung luas ruangan secara otomatis:
    $$\text{Luas} = \frac{1}{2} \left| \sum_{i=0}^{n-1} (X_i Y_{i+1} - X_{i+1} Y_i) \right|$$
  * Menampilkan nama ruangan dan memverifikasi batas total luas FLPP ($36.0\,\text{m}^2 \pm 0.1\,\text{m}^2$).
* **Pemotongan Sudut (*Corner Miter & T-Junctions*)**: Menyatukan keping geometri dinding secara mulus menggunakan kalkulasi perpotongan garis normal F011 tanpa celah visual.

---

### 3. Penempatan Bukaan Cerdas (*Smart Opening Snapping*)
* Saat objek pintu atau jendela di-*drag* dari dok katalog mendekati segmen dinding (radius magnetik $< 20\,\text{cm}$):
  1. Posisi objek otomatis mengunci (*snap*) ke garis tengah segmen dinding terdekat.
  2. Rotasi orientasi pintu/jendela otomatis sejajar dengan sudut vektor dinding.
  3. Geometri dinding secara dinamis terbelah menjadi 3 sub-keping (kiri bukaan, kanan bukaan, dan ambang atas / *lintel*), tanpa kalkulasi CSG (*Constructive Solid Geometry*) berat di browser.
* Menampilkan busur ayunan daun pintu (*door swing arc*) dengan zona bebas ergonomis F131 untuk mencegah peletakan perabot yang menghalangi bukaan.

---

### 4. Navigasi & Kontrol Kamera Multi-Moda
1. **Denah 2D Ortografis (*Top-Down CAD*)**:
   * Proyeksi paralel tegak lurus lantai ($Y = 10.0\,\text{m}$, pandangan ke bawah).
   * Menampilkan dimensi ukuran (panjang dinding, jarak as-ke-as, luas $\text{m}^2$) dan notasi teknis arsitektur.
2. **Isometrik / Dollhouse 3D (*The Sims View*)**:
   * Sudut elevasi $45^\circ$, orbit putar 360°, geser (*pan*), dan *zoom*.
   * Dinding yang menghadap kamera otomatis diredupkan atau diturunkan ketinggiannya (*smart cutaway*) agar interior ruangan terlihat jelas dari luar.
3. **Penelusuran First-Person (*FPS Walkthrough*)**:
   * Menempatkan kamera pada ketinggian mata manusia ($Z = 1.60\,\text{m}$).
   * Kontrol WASD untuk melangkah dan *mouse look* untuk menginspeksi ruang secara nyata, menguji apakah ruangan terasa sempit atau lapang secara visual.

---

### 5. Tombol Pintas (*Hotkeys*) Standar Editor
* `Q` / `E`: Putar objek terpilih 45° berlawanan/searah jarum jam.
* `G`: Toggle aktifkan/nonaktifkan grid snap.
* `Delete` / `Backspace`: Hapus elemen atau segmen terpilih.
* `Ctrl + Z` / `Ctrl + Y`: Undo / Redo modifikasi denah.
* `Ctrl + D`: Duplikasi elemen yang sedang aktif.
* `Tab`: Siklus rotasi kamera 90° atau beralih antara moda 2D/3D.
* `Esc`: Batalkan pemilihan objek atau batalkan alat aktif.
