/**
 * F014 layer keselamatan: status bahaya per ruangan di twin.
 *
 * Aturan 3: setiap layer wajib punya legenda dengan satuan. Di sini satuannya
 * tingkat bahaya, jadi legenda berupa nama tingkat -- warna tanpa arti tidak berguna.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import type { TingkatBahaya } from '@sigap/server';
import type { Ruangan, Titik2D } from '@sigap/shared';

export const WARNA_BAHAYA: Record<TingkatBahaya, string> = {
  normal: '#3fb950',
  waspada: '#e3a008',
  bahaya: '#f0883e',
  kritis: '#e8453c',
};

function bentukDari(polygon: readonly Titik2D[]): THREE.Shape {
  const s = new THREE.Shape();
  const p0 = polygon[0]!;
  s.moveTo(p0[0], p0[1]);
  for (let i = 1; i < polygon.length; i++) {
    const p = polygon[i]!;
    s.lineTo(p[0], p[1]);
  }
  s.closePath();
  return s;
}

function BidangBahaya({ r, tingkat }: { r: Ruangan; tingkat: TingkatBahaya }) {
  const geom = useMemo(() => new THREE.ShapeGeometry(bentukDari(r.polygon)), [r.polygon]);
  return (
    <mesh
      name={`bahaya-${r.id}`}
      geometry={geom}
      position={[0, 0.02, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <meshBasicMaterial
        color={WARNA_BAHAYA[tingkat]}
        transparent
        opacity={tingkat === 'kritis' ? 0.55 : 0.35}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export function LayerKeselamatan({
  ruangan, status,
}: { ruangan: readonly Ruangan[]; status: Map<string, TingkatBahaya> }) {
  return (
    <group name="layer-keselamatan">
      {ruangan.map((r) => {
        const t = status.get(r.id);
        if (!t || t === 'normal') return null;
        return <BidangBahaya key={r.id} r={r} tingkat={t} />;
      })}
    </group>
  );
}
