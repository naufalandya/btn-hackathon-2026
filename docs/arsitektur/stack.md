# Stack Teknologi & Alasan

> Prinsip pemilihan: **yang bisa dibangun satu orang dalam 13 hari dan tidak gagal di pameran.**
> Bukan yang paling canggih.

## Frontend
| Pilihan | Alasan | Alternatif ditolak |
|---|---|---|
| **Three.js + react-three-fiber** | ekosistem 3D web paling matang, geometri prosedural mudah | Babylon (lebih berat untuk kebutuhan ini), Unity WebGL (ukuran build, waktu belajar) |
| **React + Vite** | cepat, familiar, HMR | Next.js (SSR tidak dibutuhkan, menambah kerumitan) |
| **Tailwind** | cepat untuk UI padat data | CSS-in-JS (lebih lambat ditulis) |
| **Zustand** | state global ringan, cocok untuk twin state | Redux (boilerplate tidak sepadan) |

## Backend
| Pilihan | Alasan |
|---|---|
| **Node.js + TypeScript** | satu bahasa dengan frontend, tipe skema bisa dibagi |
| **SQLite** (Fase 1–2) | nol konfigurasi, cukup untuk 500 unit simulasi. Upgrade nanti kalau perlu |
| **Mosquitto lokal** | broker MQTT ringan, **jalan di laptop saat pameran** |
| **ws (WebSocket)** | push state twin ke browser |

⚠️ **Jangan pasang** TimescaleDB, InfluxDB, Kafka, Kubernetes, atau Postgres di Fase 1–2.
Itu menghabiskan hari yang seharusnya dipakai untuk prototype yang bisa dilihat juri.

## Perangkat
| Pilihan | Alasan |
|---|---|
| **ESP32** | WiFi + BLE, murah, softAP, dokumentasi melimpah |
| **Arduino framework** (PlatformIO) | cepat ditulis, pustaka sensor lengkap |
| **MQTT via PubSubClient** | ringan, cocok untuk ESP32 |

## Chatbot
| Pilihan | Alasan |
|---|---|
| **Intent lokal dulu** (F102) | tidak bisa gagal, tidak butuh internet |
| **Claude API** untuk sisanya | tool-calling (F103), batas waktu 4 detik, fallback wajib |

## Keputusan Penting
1. **Geometri prosedural, bukan Blender.** Alasan di F011. Ini keputusan yang menentukan
   skalabilitas sekaligus menghemat berhari-hari.
2. **Hindari CSG boolean.** Dinding sebagai segmen di sekitar bukaan. Lebih cepat, lebih stabil.
3. **MQTT lokal, bukan cloud broker.** Pameran tidak boleh bergantung internet (F123).
4. **TypeScript strict.** Skema data adalah inti produk; tipe yang longgar akan menghasilkan bug
   yang muncul di depan juri.
