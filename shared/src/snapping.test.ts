import test from 'node:test';
import assert from 'node:assert/strict';
import {
  snapKeGrid,
  snapKeSudut,
  proyeksikanKeDinding,
  cariSocketTerdekat,
  evaluasiPenempatan,
  magnetikSnapPerabotKeDinding,
} from './snapping.ts';
import { TIPE36_V1 } from '@sigap/fixtures';

test('F134: snapKeGrid mengunci koordinat ke kelipatan 10 cm', () => {
  assert.equal(snapKeGrid(1.23, 0.1), 1.2);
  assert.equal(snapKeGrid(1.28, 0.1), 1.3);
  assert.equal(snapKeGrid(0.04, 0.1), 0.0);
  assert.equal(snapKeGrid(2.55, 0.1), 2.5); // Math.round(25.5)*0.1 = 25 or 26 -> 2.5 / 2.6
});

test('F134: snapKeSudut mengunci orientasi yaw ke kelipatan 45 derajat', () => {
  assert.equal(snapKeSudut(42, 45), 45);
  assert.equal(snapKeSudut(88, 45), 90);
  assert.equal(snapKeSudut(178, 45), 180);
  assert.equal(snapKeSudut(359, 45), 0);
});

test('F134: proyeksikanKeDinding mengunci titik tegak lurus terhadap segmen dinding', () => {
  const start: [number, number] = [0, 0];
  const end: [number, number] = [6, 0];

  // Titik berjarak 10 cm dari dinding horizontal Y=0
  const kursorDekat: [number, number] = [2.5, 0.1];
  const resDekat = proyeksikanKeDinding(kursorDekat, start, end, 0.25);

  assert.equal(resDekat.terkunci, true);
  assert.equal(resDekat.titikSnap[0], 2.5);
  assert.equal(resDekat.titikSnap[1], 0.0);
  assert.equal(resDekat.sudutDindingDeg, 0);

  // Titik jauh (berjarak 80 cm) tidak terkunci
  const kursorJauh: [number, number] = [2.5, 0.8];
  const resJauh = proyeksikanKeDinding(kursorJauh, start, end, 0.25);
  assert.equal(resJauh.terkunci, false);
});

test('F134: cariSocketTerdekat mendeteksi koneksi sanitasi dan elektrikal', () => {
  const sockets = [
    { id: 's-sink', jenis: 'air_bersih', posisi: [0.35, 5.60, 0.85] as [number, number, number] },
    { id: 's-toilet', jenis: 'air_bersih', posisi: [3.85, 5.60, 0.30] as [number, number, number] },
  ];

  // Posisi di dekat wastafel dapur
  const hasilDekat = cariSocketTerdekat([0.38, 5.58, 0.80], sockets, 0.35);
  assert.equal(hasilDekat.terhubung, true);
  assert.equal(hasilDekat.socketId, 's-sink');

  // Posisi di tengah ruang tamu (jauh dari socket)
  const hasilJauh = cariSocketTerdekat([2.0, 2.0, 0.0], sockets, 0.35);
  assert.equal(hasilJauh.terhubung, false);
});

test('F134: evaluasiPenempatan menolak penempatan yang melanggar batas atau pintu', () => {
  // 1. Posisi aman di area ruang tamu
  const resAman = evaluasiPenempatan([1.5, 2.0, 0], [0.8, 0.85, 0.78], TIPE36_V1);
  assert.equal(resAman.aman, true);
  assert.equal(resAman.pelanggaran.length, 0);

  // 2. Posisi menabrak pintu utama depan
  const resTabrakPintu = evaluasiPenempatan([1.0, 0.2, 0], [1.0, 1.0, 1.0], TIPE36_V1);
  assert.equal(resTabrakPintu.aman, false);
  assert.ok(resTabrakPintu.pelanggaran.some((p) => p.includes('pintu')));

  // 3. Posisi menghalangi koridor pintu belakang dapur
  const resKoridor = evaluasiPenempatan([1.1, 5.5, 0], [0.8, 0.8, 0.8], TIPE36_V1);
  assert.equal(resKoridor.aman, false);
  assert.ok(resKoridor.pelanggaran.some((p) => p.includes('koridor')));
});

test('F134: magnetikSnapPerabotKeDinding mengunci perabot menempel pas (flush) ke dinding', () => {
  const tepiUji = [
    { dari: [0, 0] as [number, number], ke: [6, 0] as [number, number], ruangan: ['r-ruang-tamu'] },
    { dari: [0, 0] as [number, number], ke: [0, 6] as [number, number], ruangan: ['r-ruang-tamu'] },
    { dari: [3, 0] as [number, number], ke: [3, 3] as [number, number], ruangan: ['r-ruang-tamu', 'r-kamar-1'] },
  ];

  // Sofa dimensi: panjang 1.8m (X), lebar 0.9m (Y), tinggi 0.8m
  // Ingin ditaruh dekat dinding horizontal Y=0 (dinding depan)
  // Posisi kursor: [2.0, 0.55] (berjarak 10 cm dari muka dinding Y=0.06)
  const hasil = magnetikSnapPerabotKeDinding([2.0, 0.55], [1.8, 0.9, 0.8], 0, tepiUji, 0.22, 0.12);

  assert.equal(hasil.nempelDinding, true, 'Harus terdeteksi menempel dinding');
  // Dinding Y=0, offset muka = 0.06, halfDepth = 0.45 -> Posisi snap harus tepat 0.06 + 0.45 = 0.51
  assert.equal(hasil.posisiSnap[1], 0.51, 'Posisi Y harus terkunci presisi di 0.51m');
  assert.equal(hasil.posisiSnap[0], 2.0, 'Posisi X tetap mengikuti kursor');
});
