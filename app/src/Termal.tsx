/**
 * F051 - Heatmap Termal per Ruangan.
 *
 * Aturan 3: diwarnai INDEKS PANAS, bukan suhu mentah. Dua ruangan 31 derajat
 * dengan kelembapan berbeda tidak boleh terlihat sama.
 *
 * Aturan 4: ruangan hasil estimasi digambar BERBEDA -- bergaris, lebih
 * transparan, dan labelnya diberi tanda. Heatmap yang terisi rapi tanpa
 * membedakan terukur dan tebakan adalah heatmap yang berbohong, dan itu yang
 * paling cepat diperiksa juri teknis.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { pusatRuangan, type Ruangan, type TingkatTermal } from '@sigap/shared';
import type { StatusTermalRuangan } from '@sigap/shared';

/** Warna per pita indeks panas. Konsisten dengan `PITA_TERMAL` di shared. */
export const WARNA_TERMAL: Readonly<Record<TingkatTermal, string>> = {
  nyaman: '#3f8f5a',
  hangat: '#e3a008',
  panas: '#e8641c',
  berbahaya: '#d1232a',
};

/**
 * Tekstur bergaris untuk menandai ruangan estimasi.
 *
 * Dipakai bersama opasitas yang lebih rendah: satu penanda saja bisa terlewat
 * di layar booth yang terang, dua penanda tidak.
 */
function useTeksturGaris() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const g = c.getContext('2d');
    if (!g) return null;
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-4, 20);
    g.lineTo(20, -4);
    g.moveTo(4, 28);
    g.lineTo(28, 4);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
    return t;
  }, []);
}

export function LayerTermal({
  ruangan, status,
}: { ruangan: readonly Ruangan[]; status: readonly StatusTermalRuangan[] }) {
  const garis = useTeksturGaris();
  const perRuangan = new Map(status.map((s) => [s.ruanganId, s]));

  return (
    <group name="overlay-termal">
      {ruangan.map((r) => {
        const s = perRuangan.get(r.id);
        if (!s) return null;
        const p = pusatRuangan(r);
        const warna = WARNA_TERMAL[s.tingkat];
        const luasPendekatan = Math.max(1, cakupan(r));

        return (
          <mesh
            key={r.id}
            name={`termal-${r.id}`}
            // Sedikit di atas lantai supaya tidak berebut piksel dengan lantai.
            position={[p[0], 0.03, p[1]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[luasPendekatan, luasPendekatan]} />
            <meshBasicMaterial
              color={warna}
              transparent
              // Aturan 4: estimasi lebih pudar DAN bergaris.
              opacity={s.estimasi ? 0.22 : 0.45}
              {...(s.estimasi && garis ? { alphaMap: garis } : {})}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Sisi persegi yang kira-kira menutupi ruangan, tanpa triangulasi polygon. */
function cakupan(r: Ruangan): number {
  const xs = r.polygon.map((p) => p[0]);
  const ys = r.polygon.map((p) => p[1]);
  const lebar = Math.max(...xs) - Math.min(...xs);
  const dalam = Math.max(...ys) - Math.min(...ys);
  return Math.min(lebar, dalam) * 0.9;
}
