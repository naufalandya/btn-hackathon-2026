# Arsitektur — Peta Sistem

## Prinsip Pengikat
1. **Satu skema data** (F001) jadi sumber kebenaran. Geometri 3D selalu turunan, tidak pernah disimpan.
2. **Satu template, banyak unit** (F002, F003). Ini fondasi skalabilitas, bukan optimasi.
3. **Satu protokol** (F005) untuk node fisik dan simulasi. Tidak ada pintu belakang (F114).
4. **Keputusan keselamatan di perangkat**, bukan di server (F010).
5. **Append-only** untuk as-built dan event. Koreksi dengan data baru, bukan menimpa.

## Diagram Lapisan
```
+-------------------------------------------------------------+
| ANTARMUKA                                                   |
| Twin 3D (F011-F016) | Chatbot (F101-F107) | Portofolio (F09x)|
+-------------------------------------------------------------+
| DOMAIN                                                      |
| Kelistrikan F02x | Keselamatan F03x | Keamanan F04x          |
| Kelayakhunian F05x | Air F06x | Energi F07x | Perawatan F08x |
+-------------------------------------------------------------+
| MESIN                                                       |
| Deteksi anomali | Mesin skenario F111 | Indeks F052          |
+-------------------------------------------------------------+
| PLATFORM                                                    |
| Event bus F008 | Device shadow F006 | Registry F004          |
| Skema+Template F001-F003 | Peran F009                        |
+-------------------------------------------------------------+
| TRANSPORT                                                   |
| MQTT / WebSocket (F005)                                      |
+----------------+--------------------------------------------+
| Node FISIK     | Node SIMULASI                               |
| ESP32 (F121)   | klien protokol penuh (F114)                 |
+----------------+--------------------------------------------+
```

## Aturan Lintas Lapisan
- Lapisan domain **tidak boleh** membaca database langsung. Semua lewat event bus (F008).
- Lapisan antarmuka **tidak boleh** memanggil perangkat langsung. Selalu lewat shadow (F006).
- Tidak ada lapisan yang boleh bercabang berdasarkan `sumber` (F114), kecuali penandaan UI (F007).
- Chatbot **tidak punya akses istimewa**. Ia memanggil alat yang sama (F103) dengan hak peran
  yang sama (F009).

## Jalur Data: Dari Sensor ke Juri
```
Sensor gas MQ-5
  -> firmware ESP32: ambang lokal, buzzer (F010, F031)
  -> MQTT telemetry (F005)
  -> event bus (F008) [sumber: fisik, mutu: ok]
  -> mesin deteksi F031 -> temuan tingkat kritis
  -> mitigasi F036: putus sirkuit dapur (bukan penerangan)
  -> eskalasi F034: tingkat 0 buzzer, 1 twin merah, 2 kontak
  -> twin: ikon dapur merah (F014 layer keselamatan)
  -> chatbot F105: narasi 4 bagian, TINDAKAN di depan
  -> portofolio F091: unit masuk prioritas cluster F092
```
Jalur yang sama persis dilalui skenario simulasi (F111). Itu paritas (F114).
