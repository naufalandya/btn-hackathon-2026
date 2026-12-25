# Metrik Kemajuan & Kesiapan Demo

## Kesiapan Demo (yang paling menentukan)
Perbarui setiap kali latihan demo. Target: semua hijau sebelum 6 Des.

| Metrik | Target | Terakhir | Status |
|---|---|---|---|
| Skrip 90 detik jalan utuh | 10x berturut tanpa gagal | — | ⬜ |
| Latensi perintah ke servo | < 500 ms | — | ⬜ |
| Latensi sensor gas ke alarm twin | < 5 detik | — | ⬜ |
| Reset demo | < 3 detik | — | ⬜ |
| Frame rate di laptop pameran | >= 60 fps | — | ⬜ |
| Demo tanpa WiFi eksternal | berhasil | — | ⬜ |
| Buzzer bunyi tanpa WiFi dan PLN | berhasil | — | ⬜ |
| Tukar ESP32 cadangan | < 30 detik | — | ⬜ |
| Sistem berjalan tanpa restart | >= 8 jam | — | ⬜ |
| Intent lokal tanpa internet | 8 dari 8 | — | ⬜ |

## Kemajuan Fitur
| Fase | Selesai | Total | Persen |
|---|---|---|---|
| 1 | 0 | 24 | 0% |
| 2 | 0 | 28 | 0% |
| 3 | 0 | 23 | 0% |
| 4 | 0 | 13 | 0% |

## Metrik Skala (untuk klaim di deck)
| Metrik | Target | Terakhir |
|---|---|---|
| Unit dari 1 template | 500 dalam < 5 detik | — |
| Generate geometri 1 unit | < 100 ms | — |
| Dashboard 500 unit | tanpa lag terlihat | — |
| Telemetri 500 unit x 6 metrik | tidak tersendat | — |

## Metrik Kualitas
| Metrik | Target | Terakhir |
|---|---|---|
| Skenario F112 lulus pemeriksaan `harapan` | 18 dari 18 | — |
| Injeksi kesalahan F115 hijau | 10 dari 10 | — |
| Frasa terlarang di seluruh keluaran | **0** | — |
| Uji paritas simulasi-nyata | hijau | — |
| Uji isolasi tenant | hijau | — |

## Cara Mengukur Frasa Terlarang
Jalankan pencarian teks atas seluruh kode dan string UI untuk: `mencegah korsleting`,
`arc fault`, `smart home`, `Jarvis`, `mendeteksi bakteri`, `menggantikan MCB`.
Target **nol kecocokan**. Jadikan ini pemeriksaan di CI.
