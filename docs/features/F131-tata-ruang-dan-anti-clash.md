# F131 - Tata Ruang, Ergonomi Perabot, dan Anti-Clash MEP

## Status
Terspesifikasi & Teruji (100% lulus, 5 unit tests di `shared/src/tata-ruang.test.ts`).

## Latar Belakang & Masalah
Pada denah rumah tipe 36 subsidi sebelumnya:
1. Ruang tamu memiliki kedalaman sempit ($1.6\,\text{m}$) yang membentuk lorong panjang ($6.0 \times 1.6\,\text{m}$) dengan rasio 3.75:1 dan ditembusi oleh 5 pintu sekaligus.
2. Perabotan ditempatkan tanpa normalisasi titik tumpu, menyebabkan sebagian perabot tenggelam di bawah plat lantai beton atau menghalangi ayunan daun pintu.
3. Jalur instalasi pipa air bersih (`p-bersih-utama`) dan kabel dapur (`c-dapur`) melintang secara horizontal di tengah kusen pintu pada ketinggian orang berjalan ($Z = 0.85\,\text{m}$ dan $Z = 1.1\,\text{m}$), menciptakan cacat fisik instalasi saat pintu dibuka.

## Spesifikasi & Solusi Arsitektural

### 1. Re-Proporsi Denah Tipe 36 (Luas Tetap 36.0 m² Presisi)
* **Ruang Tamu & Keluarga Lapang**: Diperlebar menjadi **$6.0 \times 2.5\,\text{m} = 15.0\,\text{m}^2$** (+56% area, kedalaman bertambah $+80\,\text{cm}$). Ruangan memiliki rasio proporsional $2.4 : 1$ yang menampung sofa *lounge*, meja kopi, rak TV modern, area *foyer* pintu masuk, dan *dining nook* bermandikan cahaya matahari timur.
* **Kamar Tidur Utama & Anak**: Masing-masing $3.0 \times 2.3\,\text{m} = 6.9\,\text{m}^2$ (standar SNI 03-1733 rumah subsidi FLPP).
* **Dapur & Kamar Mandi**: Berada di sisi belakang ($Y: 4.8 \dots 6.0\,\text{m}$) dengan koridor tengah ($X: 1.05 \dots 2.3\,\text{m}$) yang **100% steril bebas hambatan** menuju halaman belakang.

### 2. Aturan Fisika Anti-Clash Bukaan
* **Volume Bebas Pintu**: Setiap bukaan pintu memiliki zona eksklusif $[X \pm \text{lebar}/2, Y \pm 0.12, Z \in [0.06, \text{lintel}]]$.
* **Larangan Melintang**: Tidak ada kabel listrik atau pipa air yang diizinkan melintasi lubang pintu pada ketinggian $0.06\,\text{m} \le Z \le \text{lintel}$.
* **Jalur Bawah Lantai / Plafon**: Seluruh lintasan yang menyeberangi pintu wajib menggunakan `jalur: 'lantai'` di bawah ambang pintu ($Z \le 0.05\,\text{m}$) atau `jalur: 'plafon'` di atas lintel ($Z \ge 2.75\,\text{m}$).

### 3. Normalisasi Pivot 3D Otomatis
* Komponen `ModelGltf` menggunakan normalisasi `pivot="center-bottom"`.
* Bounding box `Box3` Three.js dihitung saat inisialisasi:
  $$\Delta X = -\text{center}.x, \quad \Delta Y = -\text{box.min}.y, \quad \Delta Z = -\text{center}.z$$
* Menjamin seluruh perabot berdiri kokoh tepat di atas permukaan lantai ($Y=0$) tanpa pernah tenggelam di bawah lantai.

## Kriteria Pengujian (F131)
1. `periksaTabrakanPintu`: Menghasilkan 0 pelanggaran untuk 18 perabot baku terhadap seluruh pintu.
2. `periksaSegmenLolosPintu`: Menghasilkan 0 pelanggaran kabel dan pipa terhadap seluruh lubang pintu.
3. Koridor pintu belakang ($X \in [1.05, 2.3]$) di dapur steril dari perabot.
4. Seluruh perabot berada di dalam batas kavling $6.0 \times 6.0\,\text{m}$.
