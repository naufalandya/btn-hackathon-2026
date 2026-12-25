# Panduan Deploy Cepat ke VPS (`origamihaus-id.my.id` & `sunkensunda2050.my.id`)

Kedua web 3D interaktif ini **100% static HTML + Three.js lokal** (tidak perlu Node.js, tidak perlu build, langsung jalan di Nginx!).

## 1. Beli Domain & Arahkan DNS A Record ke IP VPS
- `origamihaus-id.my.id` → A Record `@` & `www` ke IP VPS
- `sunkensunda2050.my.id` → A Record `@` & `www` ke IP VPS

## 2. Upload 2 Folder ke VPS
Dari PC Windows (PowerShell):
```powershell
scp -r d:\Andya\Lomba\btnhackathon\deploy\origamihaus-id root@IP_VPS:/var/www/
scp -r d:\Andya\Lomba\btnhackathon\deploy\sunkensunda2050 root@IP_VPS:/var/www/
```

## 3. Pasang Config Nginx di VPS
Buat `/etc/nginx/sites-available/btn-demos.conf`:
```nginx
server {
    listen 80;
    server_name origamihaus-id.my.id www.origamihaus-id.my.id;
    root /var/www/origamihaus-id;
    index index.html;
    location / { try_files $uri $uri/ =404; }
}

server {
    listen 80;
    server_name sunkensunda2050.my.id www.sunkensunda2050.my.id;
    root /var/www/sunkensunda2050;
    index index.html;
    location / { try_files $uri $uri/ =404; }
}
```

## 4. Aktifkan Nginx + SSL Gratis (HTTPS)
```bash
sudo ln -s /etc/nginx/sites-available/btn-demos.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d origamihaus-id.my.id -d www.origamihaus-id.my.id -d sunkensunda2050.my.id -d www.sunkensunda2050.my.id
```

Selesai! QR Code di kedua Pitch Deck langsung membuka 3D Interactive Demo secara live!

## Preview Lokal di PC (Sudah Aktif)
- **ORIGAMI-HAUS 36 (Housing Design):** `http://localhost:7080`
- **SUNKEN-SUNDA 2050 (Rumah Nusantara):** `http://localhost:7081`

---

## Isi & Cara Pakai Kedua Demo

Kedua demo kini punya pola interaksi yang sama, jadi juri cukup belajar sekali.

### Saat halaman dibuka
Muncul kartu **"Apa yang kamu lihat di sini?"** yang menjelaskan konsepnya dalam
bahasa awam sebelum maket 3D disentuh. Bisa dibuka lagi kapan saja lewat tombol **?**
di tepi kanan layar.

### Kontrol yang sama di kedua demo
| Elemen | Fungsi |
| --- | --- |
| 3 tombol besar (segmented) | Ganti mode / sudut pandang utama — juga lewat tombol `1` `2` `3` |
| **Lihat ke dalam** (`X`) | Menembus atap & dinding supaya seluruh isi ruangan kelihatan |
| **Nama ruang** (`L`) | Menyalakan label 3D yang menamai tiap bagian bangunan |
| Slider | ORIGAMI: bukaan fasad + jam matahari · SUNKEN: tahun & kenaikan muka air |
| Kartu kiri bawah | ORIGAMI: denah 6 × 6 m · SUNKEN: potongan vertikal 3 lantai — keduanya ikut beranimasi |
| Kartu kanan bawah | Penjelasan poin-per-poin dari mode yang sedang aktif |
| `R` | Putar otomatis (untuk demo tanpa tangan) |
| Drag · Scroll · Pinch | Putar 360° · Zoom |

### ORIGAMI-HAUS 36 — apa yang ditunjukkan
Rumah subsidi 36 m² dengan satu **partisi geser** dan **perabot lipat**, sehingga ruang
yang sama dipakai bergantian: **Pagi** (studio kerja) → **Sore** (aula keluarga) →
**Malam** (2 kamar tidur). Interiornya lengkap dan diberi nama: kamar mandi, dapur 2
tungku + kulkas, lemari, meja makan, 2 kasur Murphy, meja kerja lipat, sofa — plus
figur manusia sebagai pembanding skala.

### SUNKEN-SUNDA 2050 — apa yang ditunjukkan
Rumah kapsul mengapung untuk pesisir Jakarta Utara, 3 lantai:
**+1** atap layar Phinisi (surya + panen hujan), **0** dek segi-8 & pendopo berdinding
kaca, **−1** kamar bawah air berjendela akrilik 360°. Slider tahun menaikkan muka air
dan kapsulnya ikut naik di 4 tiang pandu — tongkat ukur merah-putih di sampingnya
menunjukkan ketinggian air saat itu.

### Tautan untuk screenshot Pitch Deck
HUD disembunyikan otomatis, label tetap tampil:
- `…:7080/?shot=exterior` · `…:7080/?shot=interior`
- `…:7081/?shot=hero` · `…:7081/?shot=dive` · `…:7081/?shot=interior` · `…:7081/?shot=cluster`
