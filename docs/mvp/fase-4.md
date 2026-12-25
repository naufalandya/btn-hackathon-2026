# Fase 4 — Pasca-Lomba & Pilot Nyata

**Tujuan:** mengubah pemenang lomba jadi produk. Fase ini relevan karena hadiahnya termasuk
**inkubasi 3 bulan** dan **business matching dengan ekosistem BTN** — itu jalur ke pilot nyata.

## Yang Ditambahkan
| ID | Fitur | Alasan |
|---|---|---|
| F038 | Mode latihan darurat | program edukasi penghuni, nilai jual ke pengelola |
| F046 | Verifikasi hunian | **hanya bila bisa diposisikan menguntungkan penghuni** |
| F047 | Anomali perilaku | kepedulian lansia, opt-in |
| F066 | Kualitas air | butuh integrasi laboratorium |
| F067 | Drainase dan genangan | laporan penghuni, tanpa sensor |
| F075 | Potensi solar | agregasi cluster menarik bagi BTN |
| F086 | Perencanaan renovasi | menyambung ke KUR Perumahan Rp100jt |
| F087 | Paspor rumah | inovasi transaksi kepemilikan |
| F096 | Proteksi agunan dan asuransi | mesin pendapatan jangka panjang |
| F097 | Provisioning massal | < 4 menit per rumah, tanpa laptop |

## Prioritas Pilot
1. **Satu cluster, 20–50 unit.** Jangan mulai dari 500. Pilot kecil yang terukur mengalahkan
   rollout besar yang kacau.
2. Pilih cluster yang **baru selesai dibangun** — as-built masih bisa didokumentasikan akurat,
   dan masa garansi masih berjalan (F084).
3. Ukur satu hal dengan sangat baik: `jam_di_atas_30` sebelum dan sesudah retrofit (F055).
   Itu angka yang bisa dibawa developer ke rapat internalnya.
4. Perangkat dipasang **saat bangun**, bukan retrofit. Jauh lebih murah, dan itu jalur bisnis
   yang sebenarnya.

## Yang Harus Disiapkan untuk Produksi
- [ ] Sertifikasi SNI perangkat elektronik
- [ ] Sertifikasi Postel / SDPPI untuk perangkat radio
- [ ] Perjanjian pemrosesan data dan consent form yang ditinjau ahli hukum
- [ ] Penilaian dampak perlindungan data (UU PDP)
- [ ] Rantai pasok komponen dan jalur perakitan
- [ ] Dukungan lapangan dan pelatihan tukang

## Model Pendapatan
| Jalur | Pembeli | Satuan |
|---|---|---|
| Lisensi twin per unit | developer | per unit per tahun, dibundel ke harga rumah |
| Laporan kepatuhan | developer | per cluster per periode |
| Dashboard risiko agunan | bank | per portofolio |
| Paket retrofit terverifikasi | developer | per unit, dengan bukti F055 |
| Berkas bukti untuk asuransi | bank dan asuransi | per portofolio |

**Jangan jual perangkat ke penghuni MBR.** Daya belinya tidak ada, dan itu bukan pembeli yang
benar. Pembelinya developer dan bank; penghuni penerima manfaat.
