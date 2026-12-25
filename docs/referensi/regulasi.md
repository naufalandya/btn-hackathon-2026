# Regulasi & Standar yang Mengikat Produk

> Juri BTN adalah bankir dan insinyur. Punya slide regulasi = pembeda besar.
> Mengklaim melampaui apa yang boleh = dibantai di sesi tanya jawab.

## 1. Kelistrikan

| Aturan | Isi | Dampak ke produk |
|---|---|---|
| **PUIL** (SNI 0225) | Persyaratan Umum Instalasi Listrik Indonesia | F028 audit mengacu ke sini, jangan klaim sertifikasi |
| **AFDD** (Arc Fault Detection Device) | Perangkat deteksi busur api tersertifikasi, mahal | **Kita BUKAN AFDD** |
| Sertifikasi Laik Operasi (SLO) | Wajib untuk instalasi baru | F028 membantu persiapan, bukan menggantikan |

### Batas klaim kelistrikan — hafalkan

| Jangan bilang | Bilang |
|---|---|
| Mencegah korsleting | Peringatan dini anomali beban dan pola arcing |
| Mendeteksi arc fault | Mendeteksi penyimpangan dari baseline konsumsi per sirkuit |
| Menggantikan MCB atau ELCB | Melengkapi proteksi yang ada dengan lapisan telemetri |

## 2. Sanitasi & Air

| Aturan | Isi | Dampak |
|---|---|---|
| **SNI 2398:2017** | Jarak minimal **10 m** septic tank ke sumber air bersih | F065 validator jarak, realita hanya 5% patuh |
| Permen PUPR rumah layak huni | Standar kelayakhunian | F057 indeks kelayakhunian mengacu ke sini |
| UU 28/2002 dan PP 16/2021 | Bangunan gedung: aman, nyaman, fungsional, adaptif iklim | Dikutip guidebook BTN sendiri |

## 3. Rumah Subsidi / FLPP

| Aturan | Isi | Dampak |
|---|---|---|
| **Permen PUPR 20/PRT/M/2019** | Larangan mengalihkan kepemilikan rumah subsidi dalam jangka waktu tertentu | F046, F087 |
| Lock **5 tahun** | Tidak boleh dialihkan atau disewakan minimal 5 tahun sejak akad atau hunian pertama | F046 dasar fitur kepatuhan hunian |
| Sanksi pelanggaran | Subsidi bunga dicabut, dana kembali ke negara, blacklist | Nilai bisnis F046 bagi BTN dan pemerintah |
| **UU 1/2011** | Perumahan dan kawasan permukiman, definisi MBR | Konteks segmen |
| **UU 6/2017** | Arsitek dan kaidah arsitektur Nusantara | Dikutip guidebook, relevan untuk kategori lain |

## 4. Data Pribadi

| Aturan | Isi | Dampak |
|---|---|---|
| **UU PDP** (UU 27/2022) | Perlindungan data pribadi, dasar pemrosesan dan consent | F009, F010, arsitektur/keamanan-data.md |
| **POJK 29/2024** | Alternative Credit Scoring kini kegiatan **berlisensi**, 8 lembaga terdaftar per Jul 2026 | Kita tidak menerbitkan skor kredit |

### Batas klaim data — hafalkan
- Kita **bukan** Penyedia Kredit Alternatif (PKA atau ACS)
- Data telemetri milik **penghuni**, diproses atas **consent eksplisit**
- Pihak ketiga (developer, BTN) hanya menerima **agregat dan peringatan**, bukan data mentah
  perilaku, kecuali ada consent terpisah yang jelas
- F046 verifikasi hunian adalah fitur paling sensitif secara etis. Wajib opt-in, wajib
  transparan ke penghuni. Lihat catatan etika di file fiturnya.

## 5. Perangkat & Sensor

| Hal | Kenyataan | Dampak |
|---|---|---|
| Sensor MQ-x | Perlu burn-in, punya drift, bukan kelas laboratorium | F037 uji mandiri sensor, **katakan terus terang di deck** |
| Sertifikasi SNI perangkat elektronik | Diperlukan untuk produksi massal | Roadmap Fase 3 dan 4, bukan klaim sekarang |
| Postel atau SDPPI | Sertifikasi perangkat radio WiFi | Roadmap Fase 4 |

**Prinsip:** di Fase 1 dan 2 kita prototipe riset. Katakan begitu. Kedewasaan teknis
menaikkan nilai Kesiapan Wujud; klaim berlebihan menurunkannya.

## 6. Daftar Frasa Terlarang (jadikan pemeriksaan CI)
Cari di seluruh kode, string UI, dan deck. Target **nol kecocokan**:
- `mencegah korsleting`
- `arc fault`
- `smart home`
- `Jarvis`
- `simulator` (untuk menyebut produk)
- `mendeteksi bakteri`
- `menggantikan MCB`
- `skor kredit` (untuk menyebut keluaran kita)
