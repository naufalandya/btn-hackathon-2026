import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idKelompokBaru, kotakKelompok, layoutGridBaku } from './peta.ts';

test('F127: layout grid baku menempatkan setiap unit tepat satu kali', () => {
  const unitId = Array.from({ length: 47 }, (_, i) => `U-${i + 1}`);
  const layout = layoutGridBaku(unitId, 10);
  assert.equal(layout.length, 47);
  assert.equal(new Set(layout.map((p) => `${p.x},${p.z}`)).size, 47, 'tidak boleh ada posisi dobel');
  assert.equal(layout[0]!.x, 0); assert.equal(layout[0]!.z, 0);
  assert.equal(layout[10]!.x, 0); assert.equal(layout[10]!.z, 1, 'baris kedua dimulai setelah kolom penuh');
});

test('F127: kotakKelompok null bila kelompok kosong atau anggotanya tidak ada di layout', () => {
  const posisi = new Map([['A', { x: 1, z: 1 }]]);
  assert.equal(kotakKelompok(posisi, []), null);
  assert.equal(kotakKelompok(posisi, ['TIDAK-ADA']), null);
});

test('F127: kotakKelompok membungkus seluruh anggota, bukan hanya sebagian', () => {
  const posisi = new Map([
    ['A', { x: 0, z: 0 }], ['B', { x: 3, z: 1 }], ['C', { x: 1, z: 5 }],
  ]);
  const kotak = kotakKelompok(posisi, ['A', 'B', 'C']);
  assert.deepEqual(kotak, { x0: 0, z0: 0, x1: 3, z1: 5 });
});

test('F127: idKelompokBaru tidak pernah bentrok', () => {
  const ada = [{ id: 'kel-1' }, { id: 'kel-2' }, { id: 'kel-3' }];
  const id = idKelompokBaru(ada);
  assert.ok(!ada.some((k) => k.id === id));
});
