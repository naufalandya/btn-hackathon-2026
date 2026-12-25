/**
 * Bidang perangkat (device plane). Murni TypeScript, tanpa dependensi Node,
 * sehingga bisa dijalankan DI BROWSER maupun di proses server.
 *
 * Fase 1-2: hub jalan di browser dengan node simulasi. Itu sudah cukup untuk
 * demo, dan jujur -- semua badge biru (F007).
 * Fase 2: transport WS atau MQTT ditambahkan supaya ESP32 fisik masuk lewat
 * METODE REGISTRY YANG SAMA. Tidak ada jalur khusus (F114).
 */
export { EventBus, type Event, type JenisEvent } from './bus.ts';
export {
  Registry, AMBANG_DRIFT_MS,
  type Perangkat, type PerintahTertunda, type StatusPerangkat,
} from './registry.ts';
export { NodeSimulasi, type OpsiKegagalan, type KirimPesan } from './node-simulasi.ts';
export { Hub, type RingkasanPerangkat } from './hub.ts';
export {
  MesinDeteksi, AMBANG_GAS, RANTAI_ESKALASI,
  LAJU_SUHU_WASPADA_C_PER_MENIT, LAJU_SUHU_KRITIS_C_PER_MENIT,
  type Temuan, type TingkatBahaya, type JenisBahaya, type PerintahMitigasi,
} from './deteksi.ts';
export { MesinSkenario, type HasilJalan, type HasilHarapan } from './mesin-skenario.ts';
export {
  MesinListrik, LABEL_POLA, MIN_RASIO_LOMPATAN, AMBANG_ANJLOK_TEGANGAN,
  type DiagnosaSegmen, type PolaListrik, type Keyakinan, type TemuanListrik,
} from './listrik.ts';
export {
  KotakAlat, SATUAN, type NamaAlat, type HasilAlat, type CatatanAlat, type DataAsbuilt,
} from './alat.ts';
export {
  Asisten, BATAS_LLM_MS, type Jawaban, type PermintaanTertunda,
} from './asisten.ts';
export {
  MesinTermal, JENDELA_RIWAYAT_JAM, type RingkasanTermal,
} from './termal.ts';
export {
  JamDemo, FAKTOR_PERCEPATAN, bangkitkanRiwayat, isiRiwayatSimulasi,
  suhuPadaJam, kelembapanPadaJam, arusPadaJam, type SampelRiwayat, type OpsiRiwayat,
  putarUlangTelemetri, type EventTerekam, type RekamanInsidenNyata,
} from './waktu.ts';
export { MesinBeban, JENDELA_BEBAN_JAM, type StatusBeban } from './beban.ts';
export { MesinHunian, slotDikendalikanHunian, type RingkasanHunian } from './hunian.ts';
export { MesinKeamanan, type OpsiMesinKeamanan } from './keamanan.ts';
export {
  jalankanSemuaUjiInjeksiKesalahan,
  ujiX01WifiHilang,
  ujiX02BrokerMqttMati,
  ujiX03SensorDiLuarRentang,
  ujiX04RestartDiTengahPerintah,
  ujiX05AckTidakPernahDatang,
  ujiX06TabrakanDuaPerintah,
  ujiX07ClockSalahJauh,
  ujiX08PayloadBukanJson,
  ujiX09BateraiHabisSaatAlarm,
  ujiX10LlmTimeoutFallback,
  type KodeKesalahanInjeksi,
  type HasilUjiInjeksi,
} from './injeksi-kesalahan.ts';
export type {
  KonfigurasiDb,
  StatusKoneksiPostgres,
  RingkasanSinkronisasi,
  EntriCache,
  CachePerformaBim,
} from './db-postgres.ts';

