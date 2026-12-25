import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluasiPemutusanOtomatis,
  evaluasiPemulihanSirkuit,
  ManajerPemutusanDaya,
} from './pemutusan.ts';
import type { Sirkuit } from './schema.ts';

const sirkuitPenerangan: Sirkuit = {
  id: 'c1',
  nama: 'Sirkuit Penerangan Utama',
  penerangan: true,
  mcbAmpere: 6,
  kabel: { tipe: 'NYM', luasMm2: 1.5 },
  segmen: [{ dari: [0, 0, 2.5], ke: [2, 2, 2.5], jalur: 'plafon', ruangan: 'dapur' }],
  titikBeban: [{ id: 't1', jenis: 'lampu', posisi: [2, 2, 2.5], ruangan: 'dapur', vaNominal: 40, kontrolSlotId: null }],
};

const sirkuitDapurTenaga: Sirkuit = {
  id: 'c2',
  nama: 'Sirkuit Dapur Stop Kontak',
  penerangan: false,
  mcbAmpere: 10,
  kabel: { tipe: 'NYM', luasMm2: 2.5 },
  segmen: [{ dari: [0, 0, 1.5], ke: [3, 2, 1.5], jalur: 'dinding', ruangan: 'dapur' }],
  titikBeban: [{ id: 't2', jenis: 'tetap', posisi: [3, 2, 0.3], ruangan: 'dapur', vaNominal: 1000, kontrolSlotId: null }],
};

const sirkuitKamarTenaga: Sirkuit = {
  id: 'c3',
  nama: 'Sirkuit Kamar Stop Kontak',
  penerangan: false,
  mcbAmpere: 10,
  kabel: { tipe: 'NYM', luasMm2: 2.5 },
  segmen: [{ dari: [0, 0, 1.5], ke: [1, 4, 1.5], jalur: 'dinding', ruangan: 'kamar_1' }],
  titikBeban: [{ id: 't3', jenis: 'tetap', posisi: [1, 4, 0.3], ruangan: 'kamar_1', vaNominal: 500, kontrolSlotId: null }],
};

test('F027 aturan 2: sirkuit penerangan MENOLAK perintah putus otomatis dalam keadaan apa pun', () => {
  const hasil = evaluasiPemutusanOtomatis(sirkuitPenerangan, 'gas', 'kritis', 'dapur');
  assert.equal(hasil.diizinkan, false);
  assert.match(hasil.alasan, /jalur evakuasi butuh penerangan/i);
});

test('F027 aturan 1 & 3: pemutusan otomatis HANYA untuk gas pada sirkuit di ruangan yang sama', () => {
  // Gas di dapur -> sirkuit dapur tenaga diputus
  const hasilDapur = evaluasiPemutusanOtomatis(sirkuitDapurTenaga, 'gas', 'kritis', 'dapur');
  assert.equal(hasilDapur.diizinkan, true);

  // Gas di dapur -> sirkuit kamar 1 TIDAK diputus (aturan 1: hanya per sirkuit, bukan seluruh rumah)
  const hasilKamar = evaluasiPemutusanOtomatis(sirkuitKamarTenaga, 'gas', 'kritis', 'dapur');
  assert.equal(hasilKamar.diizinkan, false);
  assert.match(hasilKamar.alasan, /di luar ruangan bahaya gas/i);

  // Kebakaran/suhu di dapur -> TIDAK diputus otomatis via aturan gas (hanya gas yang berisiko percikan api)
  const hasilSuhu = evaluasiPemutusanOtomatis(sirkuitDapurTenaga, 'kebakaran', 'kritis', 'dapur');
  assert.equal(hasilSuhu.diizinkan, false);
});

test('F027 aturan 4 & 5: pemulihan daya selalu MANUAL, sistem dilarang auto-restore', () => {
  // Sistem mitigasi mencoba auto-restore -> DITOLAK
  const hasilSistem = evaluasiPemulihanSirkuit('sistem_mitigasi', 'penghuni', true);
  assert.equal(hasilSistem.diizinkan, false);
  assert.match(hasilSistem.alasan, /Sistem dilarang memulihkan daya otomatis/i);

  // Penghuni tanpa konfirmasi eksplisit -> DITOLAK
  const hasilTanpaKonfirmasi = evaluasiPemulihanSirkuit('penghuni', 'penghuni', false);
  assert.equal(hasilTanpaKonfirmasi.diizinkan, false);
  assert.match(hasilTanpaKonfirmasi.alasan, /memerlukan konfirmasi/i);

  // Penghuni dengan konfirmasi eksplisit -> DISETUJUI
  const hasilManual = evaluasiPemulihanSirkuit('penghuni', 'penghuni', true);
  assert.equal(hasilManual.diizinkan, true);
});

test('F027 aturan 6: ManajerPemutusanDaya mencatat log audit lengkap pemicu, waktu, dan aktor', () => {
  const manajer = new ManajerPemutusanDaya([sirkuitPenerangan, sirkuitDapurTenaga]);
  const ts = 1732150000000;

  // Putus otomatis
  const resPutus = manajer.putusOtomatis(sirkuitDapurTenaga, 'gas', 'kritis', 'dapur', ts);
  assert.equal(resPutus.sukses, true);
  assert.equal(manajer.statusSirkuit(sirkuitDapurTenaga.id), 'terputus');

  // Pulihkan manual
  const resPulih = manajer.pulihkanManual(
    sirkuitDapurTenaga.id,
    sirkuitDapurTenaga.nama,
    'penghuni',
    'penghuni',
    true,
    ts + 60000,
  );
  assert.equal(resPulih.sukses, true);
  assert.equal(manajer.statusSirkuit(sirkuitDapurTenaga.id), 'terhubung');

  // Cek log
  const log = manajer.riwayatLog();
  assert.equal(log.length, 2);
  assert.equal(log[0]!.aksi, 'putus');
  assert.equal(log[0]!.aktor, 'sistem_mitigasi');
  assert.equal(log[0]!.pemicu, 'gas_kritis');

  assert.equal(log[1]!.aksi, 'pulihkan');
  assert.equal(log[1]!.aktor, 'penghuni');
  assert.equal(log[1]!.pemicu, 'manual_penghuni');
});
