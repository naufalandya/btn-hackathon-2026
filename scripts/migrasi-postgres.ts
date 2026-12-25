/**
 * Skrip CLI Migrasi & Seeding Basis Data PostgreSQL (F133 & Tata Kawasan).
 *
 * Jalankan via: `npm run db:migrate`
 */
import fs from 'node:fs';
import path from 'node:path';
import { buatTataKawasanBaku } from '../shared/src/builder-db.ts';
import {
  inisialisasiSkemaPostgres,
  sinkronkanUnitKePostgres,
  cekKoneksiPostgres,
  tutupPoolPostgres,
} from '../server/src/db-postgres.ts';

async function main() {
  console.log('='.repeat(70));
  console.log('🚀 DIGITAL TWIN BTN: INISIALISASI & MIGRASI POSTGRESQL 16');
  console.log('='.repeat(70));

  console.log('\n[1/3] Menghubungkan ke PostgreSQL...');
  const cekAwal = await cekKoneksiPostgres();
  if (!cekAwal.terhubung) {
    console.error('❌ Gagal terhubung ke PostgreSQL:', cekAwal.pesanError);
    console.error('Pastikan container PostgreSQL berjalan di port 5433 (WSL / Docker).');
    process.exit(1);
  }
  console.log(`✅ Terhubung ke database: "${cekAwal.database}" sebagai "${cekAwal.pengguna}"`);
  console.log(`   Versi: ${cekAwal.versi.split(' ')[0]} ${cekAwal.versi.split(' ')[1]}`);
  console.log(`   Latensi Ping: ${cekAwal.latensiMs} ms`);

  console.log('\n[2/3] Menerapkan Skema DDL Relasional...');
  await inisialisasiSkemaPostgres();
  console.log('✅ Skema tabel BIM & Tata Kawasan berhasil diterapkan.');

  console.log('\n[3/3] Melakukan Seeding Data As-Built 1:1 dari database-bim-tipe36.json...');
  const jsonPath = path.resolve(import.meta.dirname, '../fixtures/database-bim-tipe36.json');
  const unitData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  const tataKawasan = unitData.tataKawasan || buatTataKawasanBaku(unitData.unitId);
  const res = await sinkronkanUnitKePostgres(unitData, tataKawasan);
  console.log('✅ Data as-built 1:1 berhasil disinkronkan ke PostgreSQL:');
  for (const [k, v] of Object.entries(res.ringkasan)) {
    console.log(`   - ${k.padEnd(16)}: ${v} baris`);
  }

  console.log('\n[VERIFIKASI] Ringkasan Status Database PostgreSQL 16:');
  const cekAkhir = await cekKoneksiPostgres();
  console.table(cekAkhir.statistikBaris);

  await tutupPoolPostgres();
  console.log('\n🎉 Migrasi PostgreSQL 1:1 selesai dengan sempurna!\n');
}

main().catch(async (e) => {
  console.error('Fatal error saat migrasi PostgreSQL:', e);
  await tutupPoolPostgres();
  process.exit(1);
});
