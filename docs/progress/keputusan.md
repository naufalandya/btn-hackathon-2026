# Keputusan & Alasan (ADR Ringkas)

Format: keputusan, alasan, yang ditolak, konsekuensi. Tulis saat keputusan dibuat — tiga minggu
lagi kamu tidak akan ingat kenapa.

---

## K001 — Kategori: Housing Innovation, bukan Housing Tech
**Tanggal:** 2026-11-17
**Keputusan:** masuk Business Ideation / Umum / Housing Innovation.
**Alasan:** Housing Tech hanya terbuka untuk Developer & Pengusaha (butuh usaha >= 2 tahun).
Selain itu rubrik Housing Tech menaruh **50% bobot di Keterjangkauan + Kelayakhunian** — metrik
rumah sebagai bangunan fisik, yang tidak bisa dijawab produk software. Housing Innovation
menaruh **65% di Dampak + Skalabilitas + Orisinalitas**, bahasa produk digital.
**Konsekuensi:** seluruh deck diarahkan ke dampak, skalabilitas, dan orisinalitas.

## K002 — Produk: digital twin as-built, bukan smart home
**Tanggal:** 2026-11-17
**Keputusan:** posisikan sebagai digital twin as-built + konsol operasi rumah subsidi.
**Alasan:** *smart home berbasis IoT untuk energi, keamanan, dan perangkat rumah* adalah
**contoh karya resmi BTN** di guidebook. Mengusulkan itu berarti bersaing di tema terpadat dan
dibandingkan dengan Tuya/Bardi yang sudah murah. Reframe ke keselamatan dan kelayakhunian
memindahkan kita ke kategori klaim yang berbeda.
**Yang ditolak:** smart home all-in-one, platform fintech KPR, rent-to-own, credit scoring.
**Konsekuensi:** kata *smart home* dan *Jarvis* dilarang di seluruh materi.

## K003 — Lapisan as-built adalah kartu orisinalitas utama
**Tanggal:** 2026-11-17
**Keputusan:** jadikan model jalur kabel dan pipa as-built (F021, F063) sebagai pembeda inti.
**Alasan:** tidak ada rumah subsidi di Indonesia yang punya dokumentasi as-built. Itu
menyambung ke 741 dari 1.467 kebakaran Jakarta akibat listrik, ke biaya perbaikan, dan ke
renovasi yang merusak. Tuya tidak tahu kabelmu lewat mana.
**Konsekuensi:** F021 dan F022 masuk Fase 1 meski bukan fitur yang paling mencolok.

## K004 — Bawa satu node fisik, sisanya simulasi
**Tanggal:** 2026-11-17
**Keputusan:** satu kotak akrilik 15 cm berisi ESP32 + servo + sensor gas + DHT22 + relay +
buzzer. Sisanya node simulasi dengan protokol identik.
**Alasan:** tidak mungkin membawa pintu ke pameran, tapi klaim dua arah butuh bukti fisik.
Begitu juri bertanya *ini tersambung ke apa* dan jawabannya *belum*, Kesiapan Wujud 25% hilang.
**Yang ditolak:** rig hardware penuh (tidak bisa dibawa, hanya bisa satu skenario), demo
simulasi murni (rapuh terhadap satu pertanyaan).
**Konsekuensi:** F121 tidak bisa dipotong. F114 paritas jadi klaim teknis utama.

## K005 — Tandai nyata vs simulasi secara terbuka
**Tanggal:** 2026-11-17
**Keputusan:** badge hijau/biru di tiga tempat, panel ringkasan selalu terlihat, chatbot
menyebut sumber data di setiap angka.
**Alasan:** kalau juri menemukan sendiri perangkat tak tersambung yang dibiarkan ambigu, kita
terbaca menutupi dan kredibilitas habis. Menandai sendiri terbaca rigorous. Ini keputusan
strategis, bukan keputusan UI.
**Konsekuensi:** tidak ada flag untuk menyembunyikan penandaan, bahkan untuk demo.

## K006 — Geometri prosedural, bukan model manual
**Tanggal:** 2026-11-17
**Keputusan:** generate geometri dari denah JSON (F011), jangan model di Blender.
**Alasan:** rumah tipe 36 adalah persegi dengan 4–5 ruangan. Prosedural membuat 1 template
melahirkan 500 unit — itu jawaban Skalabilitas 25% yang muncul dari arsitektur, bukan dari
klaim di slide. Juga menghemat berhari-hari.
**Konsekuensi:** geometri tidak pernah disimpan ke disk, selalu turunan dari JSON.

## K007 — Intent lokal dulu, LLM sebagai lapisan atas
**Tanggal:** 2026-11-17
**Keputusan:** 8 intent demo-kritis dicocokkan lokal; LLM hanya untuk sisanya, batas waktu 4 detik.
**Alasan:** internet venue pameran tidak bisa diandalkan. Panggilan LLM yang menggantung 20
detik saat juri mencoba lebih merusak daripada tidak ada chatbot.
**Konsekuensi:** demo tidak boleh bergantung pada pertanyaan yang hanya bisa dijawab LLM.

## K008 — Tidak ada kamera, selamanya
**Tanggal:** 2026-11-17
**Keputusan:** deteksi intrusi tanpa kamera (F041), hanya PIR dan reed switch.
**Alasan:** privasi penghuni, biaya perangkat, dan bandwidth yang tidak realistis di rumah MBR.
**Konsekuensi:** masuk daftar *yang sengaja tidak kita bangun* di deck — itu menunjukkan
pertimbangan matang.

---

## (template)

## K0XX — judul keputusan
**Tanggal:**
**Keputusan:**
**Alasan:**
**Yang ditolak:**
**Konsekuensi:**
