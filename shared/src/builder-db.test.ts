import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KATALOG_ASET_BTN,
  DatabaseBimLocal,
  hitungRabUnit,
  hitungBebanListrikBim,
  type InstancePerabot,
} from './builder-db.ts';
import { PERABOT_BAKU_T36 } from './tata-ruang.ts';

test('F135: katalog aset memuat perabotan dan sanitair standar BTN', () => {
  assert.ok(KATALOG_ASET_BTN.length >= 10, 'Katalog harus memiliki minimal 10 item');

  for (const item of KATALOG_ASET_BTN) {
    assert.ok(item.id.startsWith('ast-'), `ID ${item.id} harus berprefiks ast-`);
    assert.ok(item.sku.startsWith('BTN-'), `SKU ${item.sku} harus berprefiks BTN-`);
    assert.ok(item.hargaIdr > 0, `Harga item ${item.nama} harus positif`);
    assert.equal(item.dimensi.length, 3, 'Dimensi harus [P, L, T]');
    assert.ok(item.dimensi[0] > 0 && item.dimensi[1] > 0 && item.dimensi[2] > 0);
  }
});

test('F133: DatabaseBimLocal mendukung operasi CRUD interaktif', () => {
  const db = new DatabaseBimLocal();
  assert.equal(db.getPerabotAll().length, 0);

  // 1. Tambah perabot baru
  const baru = db.tambahPerabot({
    katalogId: 'ast-sofa-lounge',
    nama: 'Sofa Lounge Tamu',
    ruangan: 'r-ruang-tamu',
    posisi: [1.2, 0.9, 0],
    rotasiDeg: 90,
    skala: 1.0,
    terkunci: false,
  });

  assert.ok(baru.instanceId.startsWith('inst-'));
  assert.equal(db.getPerabotAll().length, 1);

  // 2. Ubah posisi & rotasi
  const okUbah = db.ubahPerabot(baru.instanceId, {
    posisi: [1.5, 1.0, 0],
    rotasiDeg: 180,
  });
  assert.equal(okUbah, true);
  const fetched = db.getPerabotById(baru.instanceId);
  assert.deepEqual(fetched?.posisi, [1.5, 1.0, 0]);
  assert.equal(fetched?.rotasiDeg, 180);

  // 3. Hapus perabot
  const okHapus = db.hapusPerabot(baru.instanceId);
  assert.equal(okHapus, true);
  assert.equal(db.getPerabotAll().length, 0);
});

test('F133: DatabaseBimLocal memuat dan menyinkronkan template tipe36', () => {
  const db = new DatabaseBimLocal();
  db.muatDariTemplate(PERABOT_BAKU_T36);

  assert.equal(db.getPerabotAll().length, PERABOT_BAKU_T36.length);

  // Pastikan serialisasi JSON roundtrip
  const json = db.eksporJson();
  const db2 = new DatabaseBimLocal();
  const okImpor = db2.imporJson(json);

  assert.equal(okImpor, true);
  assert.equal(db2.getPerabotAll().length, PERABOT_BAKU_T36.length);
});

test('F135: perhitungan RAB dan simulasi KPR BTN berfungsi akurat', () => {
  const contohInstances: InstancePerabot[] = [
    {
      instanceId: 'i-1',
      katalogId: 'ast-sofa-lounge', // Rp 2.500.000 (standar FLPP)
      nama: 'Sofa',
      ruangan: 'r-ruang-tamu',
      posisi: [1, 1, 0],
      rotasiDeg: 0,
      skala: 1,
      terkunci: false,
    },
    {
      instanceId: 'i-2',
      katalogId: 'ast-tv-modern', // Rp 4.200.000 (upgrade)
      nama: 'TV',
      ruangan: 'r-ruang-tamu',
      posisi: [1, 2, 0],
      rotasiDeg: 0,
      skala: 1,
      terkunci: false,
    },
  ];

  const rab = hitungRabUnit(contohInstances, 10, 6.5);

  assert.equal(rab.totalBiayaIdr, 6700000);
  assert.equal(rab.biayaStandarFlppIdr, 2500000);
  assert.equal(rab.biayaUpgradeIdr, 4200000);
  assert.equal(rab.jumlahItem, 2);

  // Angsuran bulanan harus > 0 dan realistis (~Rp 76.000/bln untuk 6.7jt tenor 10 thn)
  assert.ok(
    rab.simulasiKprBtn.angsuranBulananIdr > 50000 &&
    rab.simulasiKprBtn.angsuranBulananIdr < 150000,
    `Angsuran ${rab.simulasiKprBtn.angsuranBulananIdr} harus dalam rentang wajar`,
  );
});

test('F134: hitungBebanListrikBim mengkalkulasi daya terpasang dan kepatuhan PUIL', () => {
  const instances: InstancePerabot[] = [
    {
      instanceId: 'el-1',
      katalogId: 'ast-tv-modern', // 95 W
      nama: 'Smart TV',
      ruangan: 'r-ruang-tamu',
      posisi: [1, 1, 0],
      rotasiDeg: 0,
      skala: 1,
      terkunci: false,
    },
    {
      instanceId: 'el-2',
      katalogId: 'ast-kitchen-fridge', // 75 W
      nama: 'Kulkas',
      ruangan: 'r-dapur',
      posisi: [3, 5, 0],
      rotasiDeg: 0,
      skala: 1,
      terkunci: false,
    },
  ];

  const beban = hitungBebanListrikBim(instances);
  assert.equal(beban.totalWatt, 170); // 95 + 75
  assert.equal(beban.statusPuil, 'aman');
  assert.equal(beban.dayaKontrakRekomendasiVa, 900);
  assert.ok(beban.totalAmpere > 0.5 && beban.totalAmpere < 1.2);
});

test('F133: sinkronkanDariUnit menghasilkan record BIM 1:1 dan DDL SQL', () => {
  const db = new DatabaseBimLocal();
  db.muatDariTemplate(PERABOT_BAKU_T36);

  const mockUnit = {
    schemaVersion: '1.0.0',
    unitId: 'BTN-TEST-001',
    templateId: 'tipe36-v1',
    templateVersi: '1.0.0',
    alamat: { cluster: 'Cluster Test', blok: 'A', nomor: 1, kota: 'Bekasi', lintang: null, bujur: null },
    orientasiUtaraDerajat: 90,
    cermin: false,
    luasBangunanM2: 36,
    luasTanahM2: 72,
    ruangan: [
      {
        id: 'r-tamu', nama: 'Ruang Tamu', fungsi: 'living' as const, tinggiM: 2.8,
        polygon: [[0, 0], [3, 0], [3, 4], [0, 4]] as [number, number][],
      },
    ],
    bukaan: [
      { id: 'b-pintu', tipe: 'pintu' as const, dariRuangan: 'luar', keRuangan: 'r-tamu', posisi: [1.0, 0.0] as [number, number], lebarM: 0.9, tinggiM: 2.1, ambangM: 0, kontrolSlotId: null },
    ],
    panel: { id: 'pnl-1', posisi: [0.08, 2.0, 1.5] as [number, number, number], ruangan: 'r-tamu', dayaTerpasangVA: 1300, pembumian: true },
    sirkuitListrik: [],
    jalurPipa: [],
    septicTank: { id: 'st-1', posisi: [4.5, 8.2, -1.2] as [number, number, number], volumeM3: 1.2, jenis: 'konvensional' as const },
    sumberAir: { jenis: 'sumur_gali' as const, posisi: [1.2, 9.0, -0.5] as [number, number, number] },
    tandonAir: { id: 'tk-1', posisi: [4.8, 5.2, 3.2] as [number, number, number], kapasitasLiter: 500, bahan: 'polyethylene' as const },
    slotPerangkat: [],
    kamera: [],
    kepemilikan: { statusSubsidi: 'FLPP' as const, tanggalAkad: null, lockTahun: null, jumlahPenghuni: null },
    catatanPenyimpangan: null,
  };

  const record = db.sinkronkanDariUnit(mockUnit);

  assert.equal(record.unitId, 'BTN-TEST-001');
  assert.equal(record.ruangan.length, 1);
  assert.equal(record.perabot.length, PERABOT_BAKU_T36.length);
  assert.equal(record.panel?.dayaTerpasangVA, 1300);

  const jsonStr = db.eksporDatabaseJsonLengkap();
  assert.ok(jsonStr.includes('BTN-TEST-001'));
  assert.ok(jsonStr.includes('Ruang Tamu'));

  const sqlStr = db.eksporSqliteDdl();
  assert.ok(sqlStr.includes('INSERT OR REPLACE INTO units'));
  assert.ok(sqlStr.includes('BTN-TEST-001'));
  assert.ok(sqlStr.includes('INSERT OR REPLACE INTO rooms'));
  assert.ok(sqlStr.includes('INSERT OR REPLACE INTO openings'));
});

test('F133 & F135: DatabaseBimLocal mendukung CRUD Ruangan, Bukaan, dan MEP', () => {
  const db = new DatabaseBimLocal();

  // 1. Ruangan CRUD
  assert.equal(db.getRuanganAll().length, 0);
  const rBaru = db.tambahRuangan({
    id: 'r-kamar-3',
    nama: 'Kamar Tidur Ekstra',
    fungsi: 'kamar',
    polygon: [[3, 0], [6, 0], [6, 3], [3, 3]],
    tinggiM: 2.8,
  });
  assert.equal(db.getRuanganAll().length, 1);
  assert.equal(db.getRuanganById('r-kamar-3')?.nama, 'Kamar Tidur Ekstra');

  db.ubahRuangan('r-kamar-3', { nama: 'Kamar Tamu' });
  assert.equal(db.getRuanganById('r-kamar-3')?.nama, 'Kamar Tamu');

  // 2. Bukaan CRUD
  assert.equal(db.getBukaanAll().length, 0);
  const bBaru = db.tambahBukaan({
    id: 'b-pintu-kamar-3',
    tipe: 'pintu',
    dariRuangan: 'r-ruang-tamu',
    keRuangan: 'r-kamar-3',
    posisi: [3.0, 1.5],
    lebarM: 0.8,
    tinggiM: 2.0,
    ambangM: 0,
    kontrolSlotId: null,
  });
  assert.equal(db.getBukaanAll().length, 1);
  assert.equal(db.getBukaanById('b-pintu-kamar-3')?.lebarM, 0.8);

  db.ubahBukaan('b-pintu-kamar-3', { lebarM: 0.9 });
  assert.equal(db.getBukaanById('b-pintu-kamar-3')?.lebarM, 0.9);

  // 3. Hapus Bukaan & Ruangan
  assert.equal(db.hapusBukaan('b-pintu-kamar-3'), true);
  assert.equal(db.getBukaanAll().length, 0);

  assert.equal(db.hapusRuangan('r-kamar-3'), true);
  assert.equal(db.getRuanganAll().length, 0);
});

test('F133 & F135: Paritas 1:1 antara database-bim-tipe36.json dan DatabaseBimLocal', () => {
  const db = new DatabaseBimLocal();
  const fixturePath = new URL('../../fixtures/database-bim-tipe36.json', import.meta.url);
  const fixtureRaw = fs.readFileSync(fixturePath, 'utf8');
  const fixtureData = JSON.parse(fixtureRaw);

  const imported = db.imporDatabaseJsonLengkap(fixtureRaw);
  assert.ok(imported, 'Impor database BIM lengkap harus berhasil');
  assert.equal(imported?.unitId, fixtureData.unitId);

  // Verifikasi paritas 1:1 seluruh entitas arsitektur, MEP, dan perabot
  assert.equal(db.getRuanganAll().length, 5, 'Harus ada tepat 5 ruangan');
  assert.equal(db.getBukaanAll().length, 11, 'Harus ada tepat 11 bukaan pintu/jendela');
  assert.equal(db.getPerabotAll().length, 21, 'Harus ada tepat 21 item perabot');
  assert.equal(db.getSirkuitListrikAll().length, 4, 'Harus ada tepat 4 sirkuit listrik');
  assert.equal(db.getJalurPipaAll().length, 6, 'Harus ada tepat 6 jalur pipa');

  // Verifikasi ekspor SQL DDL relasional
  const ddl = db.eksporSqliteDdl();
  assert.ok(ddl.includes('INSERT OR REPLACE INTO units'));
  assert.ok(ddl.includes('INSERT OR REPLACE INTO rooms'));
  assert.ok(ddl.includes('INSERT OR REPLACE INTO openings'));
  assert.ok(ddl.includes('INSERT OR REPLACE INTO furniture_instances'));
  assert.ok(ddl.includes('INSERT OR REPLACE INTO mep_circuits'));
  assert.ok(ddl.includes(fixtureData.unitId));

  // Verifikasi re-ekspor JSON 1:1 roundtrip
  const reExported = db.eksporDatabaseJsonLengkap();
  const db2 = new DatabaseBimLocal();
  const reImported = db2.imporDatabaseJsonLengkap(reExported);
  assert.equal(reImported?.unitId, fixtureData.unitId);
  assert.equal(db2.getRuanganAll().length, 5);
  assert.equal(db2.getBukaanAll().length, 11);
  assert.equal(db2.getPerabotAll().length, 21);
  assert.equal(db2.getSirkuitListrikAll().length, 4);
  assert.equal(db2.getJalurPipaAll().length, 6);
});

test('F133 & Tata Kawasan: Hierarki zonasi perumahan tersimpan di DB relasional 1:1', () => {
  const db = new DatabaseBimLocal();
  const fixturePath = new URL('../../fixtures/database-bim-tipe36.json', import.meta.url);
  const fixtureRaw = fs.readFileSync(fixturePath, 'utf8');
  db.imporDatabaseJsonLengkap(fixtureRaw);

  const kawasan = db.getTataKawasan();

  assert.equal(kawasan.hierarki.length, 6);
  assert.deepEqual(kawasan.hierarki, ['rumah', 'perumahan', 'jalanan', 'halaman_luar', 'tembok', 'pohon']);

  const zonaRumah = db.getZonaKawasan('rumah');
  assert.ok(zonaRumah, 'Zona rumah harus ada');
  assert.equal(zonaRumah.urutan, 1);

  const zonaPerumahan = db.getZonaKawasan('perumahan');
  assert.ok(zonaPerumahan, 'Zona perumahan harus ada');
  assert.equal(zonaPerumahan.urutan, 2);

  const zonaJalan = db.getZonaKawasan('jalanan');
  assert.ok(zonaJalan, 'Zona jalanan harus ada');
  assert.equal(zonaJalan.urutan, 3);

  const zonaLuar = db.getZonaKawasan('halaman_luar');
  assert.ok(zonaLuar, 'Zona halaman luar harus ada');
  assert.equal(zonaLuar.urutan, 4);

  const zonaTembok = db.getZonaKawasan('tembok');
  assert.ok(zonaTembok, 'Zona tembok pembatas harus ada');
  assert.equal(zonaTembok.urutan, 5);
  assert.ok(zonaTembok.elemen.length >= 20, 'Tembok harus memiliki pilar pengaku di 4 sisi');
  // Verifikasi elemen tembok mencakup 4 arah mata angin
  assert.ok(zonaTembok.elemen.some((e) => e.id.includes('utara')), 'Harus ada tembok sisi utara');
  assert.ok(zonaTembok.elemen.some((e) => e.id.includes('selatan')), 'Harus ada tembok sisi selatan');
  assert.ok(zonaTembok.elemen.some((e) => e.id.includes('barat')), 'Harus ada tembok sisi barat');
  assert.ok(zonaTembok.elemen.some((e) => e.id.includes('timur')), 'Harus ada tembok sisi timur');

  const zonaPohon = db.getZonaKawasan('pohon');
  assert.ok(zonaPohon, 'Zona pohon pelindung harus ada');
  assert.equal(zonaPohon.urutan, 6);
  assert.ok(zonaPohon.elemen.length >= 20, 'Zona pohon harus memiliki deretan pohon pelindung di 4 sisi');
  assert.ok(zonaPohon.elemen.some((e) => e.id.includes('utara')), 'Harus ada pohon sisi utara');
  assert.ok(zonaPohon.elemen.some((e) => e.id.includes('selatan')), 'Harus ada pohon sisi selatan');
  assert.ok(zonaPohon.elemen.some((e) => e.id.includes('barat')), 'Harus ada pohon sisi barat');
  assert.ok(zonaPohon.elemen.some((e) => e.id.includes('timur')), 'Harus ada pohon sisi timur');

  // Pastikan DDL SQLite memuat tabel dan data zonasi kawasan
  const ddl = db.eksporSqliteDdl();
  assert.ok(ddl.includes('CREATE TABLE IF NOT EXISTS cluster_zones'));
  assert.ok(ddl.includes('CREATE TABLE IF NOT EXISTS cluster_elements'));
  assert.ok(ddl.includes('INSERT OR REPLACE INTO cluster_zones'));
  assert.ok(ddl.includes('halaman_luar'));
  assert.ok(ddl.includes('tembok'));
  assert.ok(ddl.includes('pohon'));
});

