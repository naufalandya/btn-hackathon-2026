# Fase 1 — Tulang Belakang (tenggat 30 Nov 2026)

**Tujuan:** deck 7 slide terkirim, dengan **prototype nyata** yang bisa difoto untuk slide 5.
Bukan mockup.

**Sisa waktu dari 17 Nov: 13 hari.**

## Yang Dibangun
| ID | Fitur | Mengapa wajib di Fase 1 |
|---|---|---|
| F001 | Skema data rumah | fondasi semuanya |
| F002 | Template tipe rumah | argumen skalabilitas 25% |
| F003 | Instansiasi unit | override, cerita portofolio |
| F004 | Registry perangkat | paritas nyata vs simulasi |
| F005 | Protokol pesan | klaim dua arah |
| F006 | Device shadow | kejujuran UI |
| F007 | Mode nyata vs simulasi | strategi, bukan UI |
| F008 | Event bus | semua deteksi butuh ini |
| F011 | Generator geometri prosedural | twin ada |
| F012 | Navigasi first-person | juri bisa masuk rumah |
| F014 | Sistem overlay | layer bisa dinyalakan |
| F015 | Hotspot interaksi | twin bisa disentuh |
| F021 | Model sirkuit as-built | kartu orisinalitas utama |
| F022 | Overlay perkabelan | wow nomor dua |
| F026 | Simulasi korsleting | lokalisasi titik |
| F031 | Deteksi gas LPG | ancaman nomor satu |
| F034 | Rantai eskalasi | dari deteksi ke tindakan |
| F043 | Kontrol garasi | wow nomor satu |
| F051 | Pemantauan termal | panas, layer kelayakhunian |
| F101-F104, F107 | Chatbot inti + pagar | antarmuka bahasa alami |
| F111, F112, F114 | Mesin + pustaka skenario + paritas | semua demo berjalan di sini |

## Yang TIDAK Dibangun di Fase 1
Portofolio (F09x), air dan sanitasi lengkap (F06x kecuali F065 kalau ada waktu), energi (F07x),
perawatan (F08x), keamanan lanjutan (F042, F046, F047), dollhouse (F013), matahari (F016).

## Urutan Kerja (dependensi ketat)
```
Hari 1-2   F001 F002 F003            skema + template + override + fixture tipe 36
Hari 3-4   F011 F012                 geometri prosedural + first-person
Hari 4-5   F021 F022 F014            as-built kabel + overlay + layer
Hari 5-6   F004 F005 F006 F007       registry + protokol + shadow + badge
Hari 6-7   [BELANJA KOMPONEN SUDAH TIBA] rakit kotak, firmware dasar
Hari 7-8   F008 F031 F034 F043       event bus + gas + eskalasi + servo
Hari 9     F111 F112 F114 F026       mesin skenario + paritas + korsleting
Hari 10    F051 F015 F101-F104 F107  termal + hotspot + chatbot + pagar
Hari 11    Foto dan video prototype untuk slide 5
Hari 12    Deck 7 slide
Hari 13    Pakta integritas, dokumen, cadangan, submit
```

⚠️ **Belanja komponen hari ini.** Pengiriman 3–5 hari, dan hari 6–7 sudah butuh barangnya.

## Definisi Selesai Fase 1
- [ ] Twin tipe 36 bisa dijelajahi first-person
- [ ] Overlay kabel tampil di dinding yang benar
- [ ] Servo fisik bergerak dari perintah twin
- [ ] Sensor gas fisik memicu alarm di twin
- [ ] Badge nyata vs simulasi terlihat di tiga tempat
- [ ] 4 skenario jalan: gas, korsleting, MCB salah, termal
- [ ] Chatbot menjalankan 8 intent lokal tanpa internet
- [ ] **Foto dan video prototype siap untuk slide 5**
- [ ] Deck 7 slide, PDF, < 25 MB
- [ ] Pakta integritas bermaterai
