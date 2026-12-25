# F135 - Katalog Aset 3D & Taksonomi Fisika Rumah BTN

## Status
Terspesifikasi & Terintegrasi (Fase 2 BTN Hackathon).

## Latar Belakang & Masalah
Dalam aplikasi perancangan rumah interaktif, aset visual sering kali hanya berupa representasi grafis tanpa bobot teknis. Pada ekosistem perumahan Bank BTN:
1. Objek harus merepresentasikan material konstruksi dan perabotan riil di Indonesia yang sesuai standar rumah FLPP (Fasilitas Likuiditas Pembiayaan Perumahan).
2. Setiap objek 3D harus memiliki metadata fisik presisi: dimensi metrik, titik tumpu (*pivot*), soket sambungan utilitas (air/listrik), serta estimasi harga satuan (RAB).
3. Aset harus tersimpan 100% lokal (*offline-first*) berformat glTF/GLB tanpa bergantung pada CDN eksternal agar dapat dimuat seketika di wilayah minim internet.

---

## 1. Taksonomi Aset & Standar Spesifikasi

Aset dikelompokkan ke dalam kategori fungsional dengan atribut kepatuhan BTN:

```
+------------------------------------------------------------------------+
| KATALOG ASET DIGITAL TWIN SIGAP                                        |
+------------------------------------------------------------------------+
| 1. STRUKTURAL & ARSITEKTUR                                            |
|    - Dinding Bata Ringan (AAC 10 cm + Plester Acian)                  |
|    - Kusen Pintu Utama Kayu Kamper / UPVC Standar FLPP                |
|    - Kusen Pintu Kamar Mandi PVC Anti Air                             |
|    - Jendela Casement Aluminium Kaca 5 mm                             |
|                                                                        |
| 2. INTERIOR & PERABOTAN                                               |
|    - Ruang Tamu: Sofa 2-Seater, Meja Kopi Minimalis, Rak TV 160 cm    |
|    - Kamar Utama: Kasur Queen (160x200 cm), Lemari Pakaian 2 Pintu    |
|    - Kamar Anak: Kasur Single (100x200 cm), Meja Belajar              |
|    - Dapur: Meja Dapur Cor Beton + Kitchen Sink, Kompor Gas 2 Tungku  |
|                                                                        |
| 3. MEKANIKAL, ELEKTRIKAL & PLAMBING (MEP)                              |
|    - Kotak Panel MCB 4 Grup (SNI / IEC 60898)                         |
|    - Stopkontak Dinding & Saklar Inbow Standar SNI 04-3892            |
|    - Lampu Downlight LED 9 Watt (810 Lumen)                           |
|    - Pipa Conduit PVC 20 mm Tahan Api                                 |
|    - Kloset Duduk / Jongkok Dual Flush Standar SNI 03-0797            |
|    - Pipa PVC AW 1/2" (Air Bersih) & Pipa PVC D 4" (Air Kotor Kloset) |
|    - Tangki Biofil Biotech & Sumur Pompa Jet Pump                     |
+------------------------------------------------------------------------+
```

---

## 2. Struktur Metadata Objek (JSON Schema)

Setiap entri katalog 3D memiliki skema metadata terstruktur:

```typescript
export interface DefinisiAset3D {
  id: string;                     // e.g. "ast-sofa-2seat"
  sku: string;                    // e.g. "BTN-FRN-001"
  nama: string;                   // e.g. "Sofa Minimalis 2 Dudukan"
  kategori: 'struktural' | 'bukaan' | 'furnitur' | 'sanitair' | 'mep';
  berkasGltf: string;             // Jalur file lokal: "/assets/models/kenney_furniture/sofa.glb"
  dimensiMetrik: {
    panjang: number;              // meter (sumbu X)
    lebar: number;                // meter (sumbu Y)
    tinggi: number;               // meter (sumbu Z)
  };
  titikTumpu: 'center-bottom';    // Menjamin objek selalu tegak di atas lantai Y=0
  soketUtilitas?: {
    jenis: 'air_bersih' | 'air_kotor' | 'listrik';
    posisiLokal: [number, number, number];
    diameterMm?: number;
    dayaMaksimumWatt?: number;
  }[];
  spesifikasiBtn: {
    standarFlpp: boolean;         // Apakah masuk spesifikasi rumah subsidi standar
    hargaSatuanIdr: number;       // Estimasi harga satuan untuk perhitungan RAB
    garansiBulan: number;
    produsenLokalTerkurasi?: string;
  };
}
```

---

## 3. Realtime Bill of Materials (Rencana Anggaran Biaya - RAB)

Ketika pengguna merancang atau memodifikasi layout ruangan secara *drag & drop*, sistem secara dinamis mengompilasi lembar RAB otomatis di panel samping:

$$\text{Total RAB} = \sum_{i=1}^{N} (\text{Kuantitas}_i \times \text{Harga Satuan}_i)$$

### Integrasi dengan Pembiayaan Bank BTN:
1. **Paket Standar FLPP**: Paket dasar serah terima kunci (furnitur dasar dapur cor, kloset standar, instalasi 900 VA / 1300 VA) dengan nilai tercakup dalam plafon subsidi.
2. **Paket Upgrade Furnitur & Interior (KPR BTN Tambahan / Renovasi)**:
   * Penambahan furnitur modular ramah anggaran langsung terhitung simulasinya ke dalam cicilan bulanan KPR BTN (misal penambahan Rp 15.000.000 menambah cicilan ~Rp 120.000/bulan tenor 15 tahun).
3. **Audit Kualitas Material bagi Penilai Bank**:
   * Penilai BTN (*appraiser*) dapat mencocokkan apakah material as-built yang terpasang di lapangan sesuai dengan spesifikasi katalog (misal diameter pipa air, ketebalan kabel tembaga murni NYM $3 \times 2.5\,\text{mm}^2$).
