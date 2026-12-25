/**
 * F125 - Kamera Keamanan Privat (render 3D).
 *
 * Bodi kamera + kerucut FOV menunjukkan arah hadap lensa apa adanya dari
 * data as-built (arahDerajat, fovDerajat) -- bukan dekorasi. Kerucut ditilt
 * sedikit ke bawah (TILT_DERAJAT) karena kamera keamanan nyata memang
 * dipasang menunduk, bukan karena skema menyimpan sudut itu.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import type { KameraKeamanan } from '@sigap/shared';
import { arahKeVektor, keThree, quatKeArahZ, quatKerucut } from './util3d.ts';

const WARNA_KAMERA: Record<'luar' | 'dalam', string> = {
  luar: '#4aa3df',
  dalam: '#52c27a',
};
const TILT_DERAJAT = 14;
const PANJANG_FOV = 2.4;

function KameraSatu({
  k, terpilih, bolehLihat, onPilih,
}: {
  k: KameraKeamanan; terpilih: boolean; bolehLihat: boolean; onPilih: () => void;
}) {
  const posisi = keThree(k.posisi);
  const arah = useMemo(() => arahKeVektor(k.arahDerajat, TILT_DERAJAT), [k.arahDerajat]);
  const quatBadan = useMemo(() => quatKeArahZ(arah), [arah]);
  const quatFov = useMemo(() => quatKerucut(arah), [arah]);
  const eulerBadan = useMemo(() => new THREE.Euler().setFromQuaternion(quatBadan), [quatBadan]);
  const warna = WARNA_KAMERA[k.jenis];

  // Kerucut FOV: apex di posisi kamera, melebar ke arah hadap.
  const radiusFov = PANJANG_FOV * Math.tan((k.fovDerajat * Math.PI) / 360);
  const fovPos = useMemo(
    () => arah.clone().multiplyScalar(PANJANG_FOV / 2).add(new THREE.Vector3(...posisi)),
    [arah, posisi],
  );

  // F126: dudukan yang belum terhubung ke sistem digambar abu-abu pudar --
  // kosakata visual yang sama dengan ruangan "estimasi" di layer termal.
  const hidup = k.terhubungSistem && k.aktif;
  const warnaEfektif = k.terhubungSistem ? warna : '#6e7681';

  return (
    <group name={k.id} position={posisi}>
      {/* Bodi kamera lengkap terarah: braket, badan, silinder lensa, dan LED status ring */}
      <group rotation={eulerBadan}>
        {/* Dudukan Braket Belakang */}
        <mesh
          position={[0, 0, -0.07]}
          rotation={[Math.PI / 2, 0, 0]}
          onClick={(e) => { e.stopPropagation(); onPilih(); }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'default'; }}
        >
          <cylinderGeometry args={[0.025, 0.025, 0.04, 12]} />
          <meshStandardMaterial
            color={hidup ? warna : '#6e7681'}
            roughness={0.4}
            metalness={0.6}
          />
        </mesh>

        {/* Kotak bodi kamera */}
        <mesh onClick={(e) => { e.stopPropagation(); onPilih(); }}>
          <boxGeometry args={[0.1, 0.08, 0.14]} />
          <meshStandardMaterial color={hidup ? '#20242b' : '#4a4f58'} roughness={0.5} metalness={0.3} />
        </mesh>

        {/* Lensa silinder menghadap +Z lokal (arah hadap) */}
        <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.04, 0.08, 16]} />
          <meshStandardMaterial
            color={warnaEfektif} emissive={warnaEfektif} emissiveIntensity={hidup ? 0.7 : 0.08}
          />
        </mesh>

        {/* LED Cincin Status Kamera di muka lensa */}
        <mesh position={[0, 0, 0.135]}>
          <ringGeometry args={[0.015, 0.025, 16]} />
          <meshStandardMaterial
            color={hidup ? '#3fb950' : '#6e7681'}
            emissive={hidup ? '#3fb950' : '#000'}
            emissiveIntensity={terpilih ? 1.5 : 0.8}
          />
        </mesh>
      </group>

      {/* Kerucut FOV: hanya tampil bila terhubung+aktif dan peran berhak --
          bentuknya sendiri sudah membocorkan arah pandang, jadi digerbangi
          sama seperti feed (F125 aturan 2). Dudukan yang belum terhubung
          tidak punya kerucut sama sekali -- tidak ada yang bisa diawasi. */}
      {hidup && bolehLihat && (
        <mesh position={fovPos.toArray()} quaternion={quatFov}>
          <coneGeometry args={[radiusFov, PANJANG_FOV, 24, 1, true]} />
          <meshBasicMaterial
            color={warna} transparent opacity={terpilih ? 0.18 : 0.08}
            side={THREE.DoubleSide} depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

export function LapisanKamera({
  kamera, kameraDipilih, pilihKamera, bolehLihat,
}: {
  kamera: readonly KameraKeamanan[];
  kameraDipilih: string | null;
  pilihKamera: (id: string | null) => void;
  /** F125 aturan 2: kerucut FOV disembunyikan dari peran yang tidak berhak. */
  bolehLihat: boolean;
}) {
  return (
    <group name="layer-kamera">
      {kamera.map((k) => (
        <KameraSatu
          key={k.id} k={k} terpilih={kameraDipilih === k.id} bolehLihat={bolehLihat}
          onPilih={() => pilihKamera(kameraDipilih === k.id ? null : k.id)}
        />
      ))}
    </group>
  );
}
