/**
 * F131 - Uji Validasi Tata Ruang, Ergonomi Perabot, dan Anti-Clash MEP Bukaan.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIPE36_V1 } from '../../fixtures/tipe36-v1.ts';
import {
  PERABOT_BAKU_T36,
  hitungKotakPerabot,
  periksaTabrakanPintu,
  periksaSegmenLolosPintu,
} from './tata-ruang.ts';

test('F131: seluruh perabot baku tidak ada yang menabrak daun/lubang pintu', () => {
  const pelanggaran = periksaTabrakanPintu(PERABOT_BAKU_T36, TIPE36_V1.bukaan);
  assert.deepEqual(
    pelanggaran,
    [],
    `Ditemukan perabotan yang menabrak pintu:\n${pelanggaran.map((p) => p.pesan).join('\n')}`,
  );
});

test('F131: perabot dapur menyisakan koridor pintu belakang yang bersih', () => {
  // Pintu belakang di x=1.7 lebar 0.8m (rentang x=1.3 .. 2.1).
  // Tidak boleh ada perabotan dapur yang menempati rentang koridor ini.
  const pintuBelakang = TIPE36_V1.bukaan.find((b) => b.id === 'b-pintu-belakang')!;
  const xMin = pintuBelakang.posisi[0] - pintuBelakang.lebarM / 2;
  const xMax = pintuBelakang.posisi[0] + pintuBelakang.lebarM / 2;

  const perabotDapur = PERABOT_BAKU_T36.filter((p) => p.ruangan === 'r-dapur');
  for (const item of perabotDapur) {
    const box = hitungKotakPerabot(item);
    const overlapX = box.min[0] < xMax && box.max[0] > xMin;
    assert.equal(
      overlapX,
      false,
      `Perabot dapur ${item.nama} (${item.id}) berada di koridor pintu belakang [${box.min[0].toFixed(2)}, ${box.max[0].toFixed(2)}]`,
    );
  }
});

test('F131: tidak ada segmen sirkuit listrik yang melintang di lubang pintu', () => {
  for (const sirkuit of TIPE36_V1.sirkuitBaku) {
    const pelanggaran = periksaSegmenLolosPintu(sirkuit.segmen, TIPE36_V1.bukaan);
    assert.deepEqual(
      pelanggaran,
      [],
      `Sirkuit ${sirkuit.id} melintang di lubang pintu:\n${pelanggaran.map((p) => p.pesan).join('\n')}`,
    );
  }
});

test('F131: tidak ada segmen pipa air yang melintang di lubang pintu', () => {
  for (const pipa of TIPE36_V1.jalurPipaBaku) {
    const pelanggaran = periksaSegmenLolosPintu(pipa.segmen, TIPE36_V1.bukaan);
    assert.deepEqual(
      pelanggaran,
      [],
      `Pipa ${pipa.id} melintang di lubang pintu:\n${pelanggaran.map((p) => p.pesan).join('\n')}`,
    );
  }
});

test('F131: setiap perabot memiliki model 3D, skala wajar, dan berada di dalam denah', () => {
  assert.equal(PERABOT_BAKU_T36.length, 18, 'Harus ada 18 item perabot baku');

  for (const p of PERABOT_BAKU_T36) {
    assert.ok(p.modelUrl.startsWith('/models/'), `Model url tidak valid: ${p.modelUrl}`);
    assert.ok(p.skala >= 0.5 && p.skala <= 2.5, `Skala tidak wajar: ${p.skala}`);

    // Berada di dalam denah tanah 6x6 m
    const box = hitungKotakPerabot(p);
    assert.ok(box.min[0] >= 0 && box.max[0] <= 6.0, `${p.id} keluar denah X: [${box.min[0]}, ${box.max[0]}]`);
    assert.ok(box.min[1] >= 0 && box.max[1] <= 6.0, `${p.id} keluar denah Y: [${box.min[1]}, ${box.max[1]}]`);
  }
});
