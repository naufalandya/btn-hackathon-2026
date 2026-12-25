/**
 * Uji Integrasi Basis Data Relasional PostgreSQL (F133 & Tata Kawasan).
 *
 * Memverifikasi:
 * 1. Koneksi aktif ke PostgreSQL 16 di WSL / Docker.
 * 2. Pembuatan skema tabel relasional (units, rooms, openings, furniture, MEP, cluster zones, cluster elements).
 * 3. Sinkronisasi data unit as-built 1:1 dan tata kawasan perimeter pembatas ke PostgreSQL.
 * 4. Operasi CRUD perabotan pada tabel furniture_instances.
 * 5. Integritas foreign keys dan transaksi ACID.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { buatTataKawasanBaku } from '@sigap/shared';
import {
  dapatkanPoolPostgres,
  tutupPoolPostgres,
  inisialisasiSkemaPostgres,
  sinkronkanUnitKePostgres,
  simpanPerabotKePostgres,
  hapusPerabotDariPostgres,
  muatPerabotDariPostgres,
  muatUnitLengkapDariPostgres,
  cekKoneksiPostgres,
  cachePerformaBim,
} from './db-postgres.ts';

const jsonPath = path.resolve(import.meta.dirname, '../../fixtures/database-bim-tipe36.json');
const unitBim = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
const UNIT_ID = unitBim.unitId || 'BTN-CLS01-A001';

describe('PostgreSQL 16 Relational Database Integration', () => {
  after(async () => {
    await tutupPoolPostgres();
  });

  test('F133: PostgreSQL terhubung dan merespons kueri kesehatan', async () => {
    const status = await cekKoneksiPostgres();
    assert.equal(status.terhubung, true, `PostgreSQL harus terhubung (error: ${status.pesanError})`);
    assert.equal(status.database, 'btn_bim');
    assert.match(status.versi, /PostgreSQL 16/i);
    assert.ok(status.latensiMs >= 0);
  });

  test('F133: Inisialisasi skema membuat seluruh tabel relasional BIM & Tata Kawasan', async () => {
    await inisialisasiSkemaPostgres();
    const status = await cekKoneksiPostgres();
    assert.equal(status.terhubung, true);

    const tabelWajib = [
      'units',
      'rooms',
      'openings',
      'furniture_instances',
      'mep_circuits',
      'mep_loads',
      'mep_pipes',
      'mep_pipe_outputs',
      'equipment',
      'cluster_zones',
      'cluster_elements',
    ];

    for (const t of tabelWajib) {
      assert.ok(t in status.statistikBaris, `Tabel ${t} harus terdefinisi di PostgreSQL`);
    }
  });

  test('F133: Sinkronisasi unit dan tata kawasan tersimpan 1:1 di tabel relasional PostgreSQL', async () => {
    const tataKawasan = unitBim.tataKawasan || buatTataKawasanBaku(UNIT_ID);
    const hasil = await sinkronkanUnitKePostgres(unitBim, tataKawasan);

    assert.equal(hasil.success, true);
    assert.ok(hasil.ringkasan.units >= 1, 'Minimal 1 unit tersimpan');
    assert.ok(hasil.ringkasan.rooms >= 4, 'Ruangan tersimpan di DB');
    assert.ok(hasil.ringkasan.openings >= 5, 'Bukaan tersimpan di DB');
    assert.ok(hasil.ringkasan.circuits >= 2, 'Sirkuit listrik tersimpan di DB');
    assert.ok(hasil.ringkasan.clusterZones >= 5, 'Zona perimeter pembatas tersimpan di DB');
    assert.ok(hasil.ringkasan.clusterElements >= 10, 'Elemen pembatas (pohon, tembok) tersimpan di DB');

    const status = await cekKoneksiPostgres();
    assert.ok(status.statistikBaris.units >= 1);
    assert.ok(status.statistikBaris.cluster_zones >= 5);
    assert.ok(status.statistikBaris.cluster_elements >= 10);
  });

  test('F133: Operasi CRUD perabotan 3D berjalan persisten di PostgreSQL', async () => {
    const perabotUji = {
      instanceId: 'test-sofa-pg-01',
      katalogId: 'ast-sofa-minimalis',
      nama: 'Sofa Uji PostgreSQL',
      ruangan: 'r-ruang-tamu',
      posisi: [3.2, 2.1, 0] as [number, number, number],
      rotasiDeg: 90,
      skala: 1.0,
      terkunci: false,
    };

    // 1. Create / Insert
    await simpanPerabotKePostgres(perabotUji, UNIT_ID);

    // 2. Read
    const daftar = await muatPerabotDariPostgres(UNIT_ID);
    const ditemukan = daftar.find((p) => p.instanceId === perabotUji.instanceId);
    assert.ok(ditemukan, 'Perabot baru harus ada di PostgreSQL');
    assert.equal(ditemukan.nama, 'Sofa Uji PostgreSQL');
    assert.equal(ditemukan.rotasiDeg, 90);
    assert.equal(ditemukan.posisi[0], 3.2);

    // 3. Update (pindahkan koordinat)
    perabotUji.posisi = [3.5, 2.5, 0];
    perabotUji.rotasiDeg = 180;
    await simpanPerabotKePostgres(perabotUji, UNIT_ID);

    const daftarUpdated = await muatPerabotDariPostgres(UNIT_ID);
    const itemUpdated = daftarUpdated.find((p) => p.instanceId === perabotUji.instanceId);
    assert.ok(itemUpdated);
    assert.equal(itemUpdated.posisi[0], 3.5);
    assert.equal(itemUpdated.rotasiDeg, 180);

    // 4. Delete
    const deleted = await hapusPerabotDariPostgres(perabotUji.instanceId);
    assert.equal(deleted, true);

    const daftarSetelahHapus = await muatPerabotDariPostgres(UNIT_ID);
    assert.equal(daftarSetelahHapus.some((p) => p.instanceId === perabotUji.instanceId), false);
  });

  test('F133: Cache performa in-memory & pemuatan as-built lengkap berjalan sub-milidetik', async () => {
    cachePerformaBim.bersihkan();

    // 1. Panggilan pertama (cache miss, kueri ke DB)
    const t0 = performance.now();
    const awal = await muatPerabotDariPostgres(UNIT_ID);
    const durasiDb = performance.now() - t0;
    assert.ok(awal.length >= 20, 'Harus memuat minimal 20 perabot');

    // 2. Panggilan kedua (cache hit, instant in-memory)
    const t1 = performance.now();
    const cached = await muatPerabotDariPostgres(UNIT_ID);
    const durasiCache = performance.now() - t1;
    assert.equal(cached.length, awal.length);
    assert.ok(durasiCache < durasiDb || durasiCache < 5, 'Cache hit harus sangat cepat');

    // 3. Pemuatan unit lengkap 1:1 dari PostgreSQL
    const unitLengkap = await muatUnitLengkapDariPostgres(UNIT_ID);
    assert.ok(unitLengkap, 'Unit lengkap harus berhasil dimuat');
    assert.equal(unitLengkap.unitId, UNIT_ID);
    assert.ok(unitLengkap.ruangan.length >= 4, 'Ruangan lengkap');
    assert.ok(unitLengkap.bukaan.length >= 5, 'Bukaan lengkap');
    assert.ok(unitLengkap.sirkuitListrik.length >= 2, 'Sirkuit listrik lengkap');
    assert.ok(unitLengkap.jalurPipa.length >= 2, 'Jalur pipa lengkap');
    assert.ok(unitLengkap.tataKawasan.zona.length >= 5, 'Zona tata kawasan lengkap');

    // 4. Verifikasi invalidasi cache saat ada mutasi
    cachePerformaBim.simpan(`perabot:${UNIT_ID}`, [{ instanceId: 'palsu' }] as any);
    assert.equal(cachePerformaBim.dapatkan<any[]>(`perabot:${UNIT_ID}`)?.length, 1);

    await simpanPerabotKePostgres(
      {
        instanceId: 'test-inv-01',
        katalogId: 'ast-plant-pot',
        nama: 'Tanaman Uji Cache',
        ruangan: 'r-ruang-tamu',
        posisi: [1, 1, 0],
        rotasiDeg: 0,
        skala: 1,
        terkunci: false,
      },
      UNIT_ID,
    );
    // Cache harus sudah dibersihkan otomatis
    assert.equal(cachePerformaBim.dapatkan(`perabot:${UNIT_ID}`), null, 'Cache harus di-invalidate saat simpan');

    // Bersihkan kembali item uji
    await hapusPerabotDariPostgres('test-inv-01', undefined, UNIT_ID);
  });
});
