# F133 - Skema Database Relasional Layout & Aset Digital Twin

## Status
Terspesifikasi & Desain Skema (Fase 2 BTN Hackathon).

## Latar Belakang & Masalah
Digital twin rumah subsidi sebelumnya disimpan dalam objek statis TypeScript di memory. Untuk mendukung arsitektur *The Sims-style builder*, kustomisasi pengguna, serta integrasi sistem perbankan BTN:
1. Denah, dinding, pintu, pipa, kabel, dan perabotan harus dapat disimpan, diubah (*CRUD*), dan divalidasi ke basis data relasional.
2. Harus mendukung *offline-first* (berjalan lokal di browser via IndexedDB / OPFS atau SQLite lokal) serta dapat disinkronkan ke PostgreSQL / backend cloud BTN.
3. Struktur tabel harus memetakan spesifikasi teknis SNI & PUIL sehingga mesin validasi dapat mengeksekusi query kepatuhan secara deklaratif.

---

## Diagram Hubungan Entitas (ERD)

```mermaid
erDiagram
    UNITS ||--o{ ROOMS : contains
    UNITS ||--o{ WALLS : has
    WALLS ||--o{ OPENINGS : hosts
    ROOMS ||--o{ FURNITURE_INSTANCES : contains
    ASSET_CATALOG ||--o{ FURNITURE_INSTANCES : instantiates
    UNITS ||--o{ MEP_CIRCUITS : powers
    MEP_CIRCUITS ||--o{ MEP_CIRCUIT_SEGMENTS : consists_of
    UNITS ||--o{ MEP_PIPES : routes
    MEP_PIPES ||--o{ MEP_PIPE_SEGMENTS : consists_of
    UNITS ||--o{ AUDIT_LOGS : tracks

    UNITS {
        string id PK
        string cluster_id
        string tipe_kode
        float luas_tanah
        float luas_bangunan
        float koordinat_gps_lat
        float koordinat_gps_lon
        string status_kpr_btn
        datetime created_at
        datetime updated_at
    }

    ROOMS {
        string id PK
        string unit_id FK
        string kode_ruangan
        string nama
        text poligon_titik_json
        float luas_m2
        float tinggi_plafon
    }

    WALLS {
        string id PK
        string unit_id FK
        float start_x
        float start_y
        float end_x
        float end_y
        float tebal
        float tinggi
        string jenis_material
        boolean is_struktural
    }

    OPENINGS {
        string id PK
        string wall_id FK
        string tipe_bukaan
        float offset_dari_start
        float lebar
        float tinggi
        float ambang_bawah
        string arah_buka
    }

    ASSET_CATALOG {
        string id PK
        string sku
        string kategori
        string nama
        string file_gltf
        float dimensi_p
        float dimensi_l
        float dimensi_t
        text socket_points_json
        bigint estimasi_harga_idr
        boolean standard_flpp
    }

    FURNITURE_INSTANCES {
        string id PK
        string unit_id FK
        string room_id FK
        string asset_id FK
        float pos_x
        float pos_y
        float pos_z
        float rot_yaw
        float skala
        text metadata_json
    }

    MEP_CIRCUITS {
        string id PK
        string unit_id FK
        string kode_sirkuit
        string nama
        float mcb_ampere
        float kabel_mm2
        float batas_kabel_ampere
    }

    MEP_CIRCUIT_SEGMENTS {
        string id PK
        string circuit_id FK
        int urutan
        text koordinat_rute_json
        string jalur_fisik
        boolean sambungan_inbow
    }

    MEP_PIPES {
        string id PK
        string unit_id FK
        string kode_pipa
        string jenis_fluida
        float diameter_inci
        string material
    }

    MEP_PIPE_SEGMENTS {
        string id PK
        string pipe_id FK
        int urutan
        text koordinat_rute_json
        float kemiringan_persen
        string jalur_fisik
    }
```

---

## Definisi Tabel & Tipe Data

### 1. Tabel `units`
Menyimpan identitas unit properti yang diagunkan pada Bank BTN.
```sql
CREATE TABLE units (
    id VARCHAR(64) PRIMARY KEY,
    cluster_id VARCHAR(64) NOT NULL,
    tipe_kode VARCHAR(32) NOT NULL DEFAULT 'TIPE-36',
    luas_tanah NUMERIC(6,2) NOT NULL DEFAULT 72.00,
    luas_bangunan NUMERIC(6,2) NOT NULL DEFAULT 36.00,
    orientasi_fasad_derajat NUMERIC(5,2) NOT NULL DEFAULT 0.00, -- 0 = Utara, 90 = Timur
    status_agunan VARCHAR(32) NOT NULL DEFAULT 'PENGAJUAN',     -- PENGAJUAN, DISETUJUI, AS-BUILT-TERVERIFIKASI
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Tabel `walls` & `openings`
Struktur fisik pembentuk denah dan bukaan dinding.
```sql
CREATE TABLE walls (
    id VARCHAR(64) PRIMARY KEY,
    unit_id VARCHAR(64) NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    start_x NUMERIC(6,3) NOT NULL,
    start_y NUMERIC(6,3) NOT NULL,
    end_x NUMERIC(6,3) NOT NULL,
    end_y NUMERIC(6,3) NOT NULL,
    tebal NUMERIC(4,3) NOT NULL DEFAULT 0.150,   -- 15 cm bata/plesteran standar
    tinggi NUMERIC(4,3) NOT NULL DEFAULT 3.200,  -- 3.2 meter plafon
    jenis_material VARCHAR(32) NOT NULL DEFAULT 'bata_merah',
    is_struktural BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE openings (
    id VARCHAR(64) PRIMARY KEY,
    wall_id VARCHAR(64) NOT NULL REFERENCES walls(id) ON DELETE CASCADE,
    tipe_bukaan VARCHAR(16) NOT NULL,            -- 'pintu', 'jendela', 'ventilasi'
    offset_dari_start NUMERIC(6,3) NOT NULL,     -- Jarak dari titik (start_x, start_y)
    lebar NUMERIC(4,3) NOT NULL,                 -- e.g. 0.900 m untuk pintu utama
    tinggi NUMERIC(4,3) NOT NULL,                -- e.g. 2.100 m
    ambang_bawah NUMERIC(4,3) NOT NULL DEFAULT 0.000, -- Jendela Z=0.85m, Pintu Z=0.00m
    arah_buka VARCHAR(16) NOT NULL DEFAULT 'dalam_kiri'
);
```

### 3. Tabel `asset_catalog` & `furniture_instances`
Katalog objek 3D terstandarisasi dan penempatannya di dalam unit.
```sql
CREATE TABLE asset_catalog (
    id VARCHAR(64) PRIMARY KEY,
    sku VARCHAR(32) UNIQUE NOT NULL,
    kategori VARCHAR(32) NOT NULL,               -- 'furnitur', 'sanitair', 'elektrikal', 'struktural'
    nama VARCHAR(128) NOT NULL,
    file_gltf VARCHAR(255) NOT NULL,
    dimensi_p NUMERIC(4,3) NOT NULL,             -- Panjang (X)
    dimensi_l NUMERIC(4,3) NOT NULL,             -- Lebar (Y)
    dimensi_t NUMERIC(4,3) NOT NULL,             -- Tinggi (Z)
    socket_points_json JSONB,                    -- Titik koneksi: {"air_bersih": [0, -0.3, 0.4]}
    estimasi_harga_idr BIGINT NOT NULL DEFAULT 0,
    standard_flpp BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE furniture_instances (
    id VARCHAR(64) PRIMARY KEY,
    unit_id VARCHAR(64) NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    room_id VARCHAR(64) REFERENCES rooms(id),
    asset_id VARCHAR(64) NOT NULL REFERENCES asset_catalog(id),
    pos_x NUMERIC(6,3) NOT NULL,
    pos_y NUMERIC(6,3) NOT NULL,
    pos_z NUMERIC(6,3) NOT NULL DEFAULT 0.000,
    rot_yaw NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    skala NUMERIC(4,2) NOT NULL DEFAULT 1.00,
    metadata_json JSONB
);
```

### 4. Tabel `mep_circuits` & `mep_pipes` (As-Built Instalasi)
Memetakan seluruh jalur kabel kelistrikan PUIL dan perpipaan air SNI.
```sql
CREATE TABLE mep_circuits (
    id VARCHAR(64) PRIMARY KEY,
    unit_id VARCHAR(64) NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    kode_sirkuit VARCHAR(32) NOT NULL,           -- 'c-utama', 'c-kamar', 'c-dapur'
    nama VARCHAR(64) NOT NULL,
    mcb_ampere NUMERIC(4,1) NOT NULL,            -- e.g. 6.0 A, 10.0 A
    kabel_mm2 NUMERIC(4,2) NOT NULL,             -- e.g. 1.50 mm2, 2.50 mm2
    batas_kabel_ampere NUMERIC(4,1) NOT NULL     -- e.g. 15.0 A
);

CREATE TABLE mep_circuit_segments (
    id VARCHAR(64) PRIMARY KEY,
    circuit_id VARCHAR(64) NOT NULL REFERENCES mep_circuits(id) ON DELETE CASCADE,
    urutan INT NOT NULL,
    koordinat_rute_json JSONB NOT NULL,          -- Array titik [[x1, y1, z1], [x2, y2, z2]]
    jalur_fisik VARCHAR(16) NOT NULL             -- 'dinding', 'lantai', 'plafon'
);
```

---

## Mekanisme Sinkronisasi Offline & Portabilitas
1. **Penyimpanan Lokal (Client-Side)**:
   * Menggunakan IndexedDB / WASM SQLite (misal `sql.js` atau OPFS) di browser.
   * Setiap perubahan langsung memiliki *dirty flag* dan disimpan lokal sehingga aplikasi 100% responsif tanpa lag jaringan.
2. **Sinkronisasi Otomatis (*Delta Sync*)**:
   * Saat koneksi internet terhubung, mutasi perubahan dikirim dalam format patch JSON ke endpoint API BTN SIGAP.
   * Menggunakan *Optimistic Locking* dengan kolom `updated_at` untuk mencegah *conflict write*.
3. **Ekspor & Impor Standar Industri**:
   * **SIGAP JSON**: Format skema F001 resmi yang langsung kompatibel dengan seluruh suite pengujian otomatis.
   * **IFC (Industry Foundation Classes)**: Format open BIM standar internasional untuk integrasi ke software arsitektur (Revit / ArchiCAD).
   * **DXF / PDF Denah**: Gambar kerja 2D resmi untuk pengajuan IMB / PBG di dinas tata kota setempat.
