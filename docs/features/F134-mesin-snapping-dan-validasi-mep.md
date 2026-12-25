# F134 - Mesin Snapping, Socket Anchors & Validasi Kepatuhan Otomatis

## Status
Terspesifikasi & Algoritma Teruji (Fase 2 BTN Hackathon).

## Latar Belakang & Masalah
Dalam editor drag & drop layaknya *The Sims*, pengguna bebas meletakkan objek di sembarang koordinat 3D. Tanpa mesin fisika dan aturan kepatuhan (*rule engine*) yang ketat:
1. Perabotan dapat menembus tembok (*clipping*), melayang di udara, atau menghalangi ayunan pintu.
2. Alat plambing (wastafel, kloset, bak cuci piring) diletakkan jauh dari sumber air tanpa koneksi pipa yang sah.
3. Stopkontak dan saklar diletakkan tanpa terhubung ke jalur sirkuit listrik berpelindung pipa *conduit*.
4. Perubahan denah dapat melanggar batas regulasi keselamatan nasional (PUIL 2011, SNI 03-1733 untuk pencahayaan/penghawaan alami, dan SNI 2398:2017 untuk sanitasi).

---

## 1. Mekanisme Snapping Magnetik & Proyeksi Dinding

```
          Titik Drag Bebas P (x, y)
                  *
                  |  Proyeksi Tegak Lurus (d < R_snap)
                  v
Titik Dinding A ========================[ P_snap ]==================== Titik Dinding B
```

### Formulasi Matematika Proyeksi
Diberikan segmen dinding dengan titik pangkal $\mathbf{a} = (x_a, y_a)$ dan ujung $\mathbf{b} = (x_b, y_b)$, serta posisi kursor objek $\mathbf{p} = (x_p, y_p)$:
1. Vektor segmen: $\mathbf{v} = \mathbf{b} - \mathbf{a}$.
2. Parameter proyeksi ternormalisasi $t$:
   $$t = \frac{(\mathbf{p} - \mathbf{a}) \cdot \mathbf{v}}{\|\mathbf{v}\|^2}$$
3. Proyeksi terbatasi (*clamped projection*):
   $$\hat{t} = \max\left(0, \min\left(1, t\right)\right)$$
4. Titik koordinat terkunci (*snapped coordinate*):
   $$\mathbf{p}_{\text{snap}} = \mathbf{a} + \hat{t} \mathbf{v}$$
5. Jika jarak Euclidean $\|\mathbf{p} - \mathbf{p}_{\text{snap}}\| \le R_{\text{snap}}$ (ambang magnetik $20\,\text{cm}$), objek otomatis menempel ke permukaan dinding dan rotasi yaw-nya disejajarkan dengan normal dinding:
   $$\theta_{\text{rotasi}} = \text{atan2}(v_y, v_x) \pm \frac{\pi}{2}$$

---

## 2. Sistem Socket Anchors (Plambing & Elektrikal)

Setiap aset katalog dilengkapi titik jangkar (*socket anchor*) yang merepresentasikan input/output fisik fluida atau energi:

| Kategori Aset | Jenis Socket | Posisi Relatif Relatif Objek | Aksi Snapping Otomatis |
|---|---|---|---|
| Kloset Duduk | `air_bersih_in` | `[0, -0.25, 0.20]` (belakang bawah) | Snap ke pipa PVC air bersih 1/2" terdekat |
| Kloset Duduk | `air_kotor_out` | `[0, 0.00, -0.05]` (dasar lantai) | Snap vertikal tembus lantai ke pipa buang 4" |
| Kitchen Sink | `air_bersih_in` | `[0, -0.20, 0.45]` | Snap ke kran leher angsa dan pipa PVC 1/2" |
| Kitchen Sink | `air_bekas_out` | `[0, 0.00, 0.25]` | Sambung siphon leher angsa ke pipa buang 2" |
| Stopkontak Dinding | `listrik_in` | `[0, 0.00, 0.00]` (dinding $Z=1.5\,\text{m}$) | Sambung pipa conduit vertikal ke sirkuit terdekat |
| Fiting Lampu | `listrik_in` | `[0, 0.00, 0.00]` (plafon $Z=3.2\,\text{m}$) | Sambung ke kabel plafon sirkuit penerangan |

Saat pipa atau kabel ditarik mendekati socket objek ($< 30\,\text{cm}$), segmen pipa otomatis membelok 90° (*fitting knee*) dan mengunci (*lock*) secara kaku ke socket tersebut.

---

## 3. Mesin Validasi Kepatuhan Real-Time (Live Inspector)

Setiap aksi *drag & drop* atau modifikasi denah mengeksekusi rantai pengujian kepatuhan instan:

```mermaid
flowchart TD
    A["Aksi Drag & Drop Objek / Dinding"] --> B["Uji Tabrakan Fisik (AABB & Ayunan Pintu F131)"]
    B -->|Lolos| C["Uji Kepatuhan Kelistrikan PUIL 2011"]
    B -->|Gagal| Err1["Sorot Merah Objek: Menghalangi Pintu / Menabrak Dinding"]
    C -->|Lolos| D["Uji Kepatuhan Ventilasi & Pencahayaan SNI 03-1733"]
    C -->|Gagal| Err2["Peringatan Oranye: Beban Total Melebihi Kuat Hantar Arus Kabel"]
    D -->|Lolos| E["Uji Sanitasi & Jarak SNI 2398:2017"]
    D -->|Gagal| Err3["Peringatan Kuning: Bukaan Jendela < 10% Luas Lantai"]
    E --> F["Status Desain: HIJAU / VALID (Siap Agunan BTN)"]
```

### Aturan Validasi Baku:
1. **Ergonomi & Anti-Clash (F131)**:
   * Daun pintu memiliki zona steril $1.20 \times 0.90\,\text{m}$ sepanjang busur ayunannya. Objek yang ditaruh di zona ini ditolak dengan indikator merah transparan.
   * Koridor dapur menuju pintu belakang wajib menyisakan lorong selebar minimal $80\,\text{cm}$.
2. **Kepatuhan Kelistrikan (PUIL 2011)**:
   * Total daya alat yang terhubung ke suatu sirkuit dihitung:
     $$I_{\text{total}} = \frac{\sum P_{\text{alat}}}{V \times \cos\phi}$$
   * Jika $I_{\text{total}} > I_{\text{kabel}}$, sistem menampilkan peringatan kelebihan beban (*overload warning*) dan merekomendasikan penambahan sirkuit baru atau pembagian beban.
3. **Pencahayaan & Penghawaan Alami (SNI 03-1733)**:
   * Setiap ruang hunian (kamar tidur, ruang keluarga) wajib memiliki luas bukaan jendela minimal $10\%$ dari luas lantai ruangan.
   * Luas ventilasi udara permanen minimal $5\%$ dari luas lantai ruangan.
4. **Jarak Aman Sanitasi (SNI 2398:2017)**:
   * Menghitung jarak garis lurus horizontal antara septic tank dan titik sumur bor air tanah:
     $$d_{\text{sanitasi}} = \sqrt{(X_{\text{septic}} - X_{\text{sumur}})^2 + (Y_{\text{septic}} - Y_{\text{sumur}})^2}$$
   * Jika $d_{\text{sanitasi}} < 10.0\,\text{m}$, sistem menandai catatan teknis keterbatasan kavling FLPP standar $72\,\text{m}^2$ untuk dokumentasi as-built bank.
