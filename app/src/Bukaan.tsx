/**
 * Daun pintu dan kaca jendela, menembus lubang yang sudah dibuat F011.
 *
 * Tidak menghitung ulang posisi/arah dari ruangan: tiap Bukaan mengambil
 * `dari`/`ke` dari keping 'lintel' (atau 'ambang' bila lintel tidak ada)
 * yang SUDAH dipotong tepat oleh generator geometri untuk bukaan itu --
 * supaya daun pintu dan kaca tidak pernah sedikit meleset dari lubangnya.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TEBAL_DINDING_M, type Bukaan, type GeometriUnit, type Titik2D, type UnitRumah } from '@sigap/shared';
import { teksturKayu } from './texture.ts';

const WARNA_KUSEN = '#2d241e';
const WARNA_DAUN_PINTU = '#50361f';
const WARNA_DAUN_GARASI = '#94a3b8';
/** Negatif = terbuka ke arah luar bingkai (lihat F126). */
const SUDUT_TERBUKA = -1.3;

function transformasi(dari: Titik2D, ke: Titik2D) {
  const dx = ke[0] - dari[0];
  const dz = ke[1] - dari[1];
  const panjang = Math.hypot(dx, dz);
  return {
    panjang,
    posisiXZ: [(dari[0] + ke[0]) / 2, (dari[1] + ke[1]) / 2] as Titik2D,
    rotasiY: -Math.atan2(dz, dx),
  };
}

function Jendela({ b, dari, ke }: { b: Bukaan; dari: Titik2D; ke: Titik2D }) {
  const { panjang, posisiXZ, rotasiY } = useMemo(() => transformasi(dari, ke), [dari, ke]);
  const tengahY = b.ambangM + b.tinggiM / 2;
  const t = TEBAL_DINDING_M;
  return (
    <group position={[posisiXZ[0], tengahY, posisiXZ[1]]} rotation={[0, rotasiY, 0]}>
      {/* Kaca jendela reflektif semi-transparan modern */}
      <mesh>
        <boxGeometry args={[panjang * 0.95, b.tinggiM * 0.92, t * 0.25]} />
        <meshPhysicalMaterial
          color="#cbe5f7"
          transmission={0.88}
          roughness={0.06}
          thickness={0.05}
          ior={1.5}
          transparent
          opacity={0.65}
        />
      </mesh>
      {/* Kusen arsitektural di keempat sisi */}
      {[-1, 1].map((s) => (
        <mesh key={`v${s}`} position={[s * panjang * 0.485, 0, 0]}>
          <boxGeometry args={[panjang * 0.03, b.tinggiM, t * 1.05]} />
          <meshStandardMaterial color={WARNA_KUSEN} roughness={0.4} metalness={0.2} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`h${s}`} position={[0, s * b.tinggiM * 0.485, 0]}>
          <boxGeometry args={[panjang, b.tinggiM * 0.03, t * 1.05]} />
          <meshStandardMaterial color={WARNA_KUSEN} roughness={0.4} metalness={0.2} />
        </mesh>
      ))}
      {/* Mullion pembagi kaca tengah vertikal untuk gaya tipe-36 minimalis */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.025, b.tinggiM * 0.92, t * 0.4]} />
        <meshStandardMaterial color={WARNA_KUSEN} roughness={0.4} metalness={0.2} />
      </mesh>
    </group>
  );
}

function DaunPintu({
  b, dari, ke, terbuka, onPilih,
}: { b: Bukaan; dari: Titik2D; ke: Titik2D; terbuka: boolean; onPilih: () => void }) {
  const { panjang, posisiXZ, rotasiY } = useMemo(() => transformasi(dari, ke), [dari, ke]);
  const t = TEBAL_DINDING_M;
  const garasi = b.tipe === 'pintu_garasi';
  const engsel = useRef<THREE.Group>(null);
  const texKayu = useMemo(() => (garasi ? null : teksturKayu()), [garasi]);

  // F126: daun benar-benar bergerak -- bukan dekorasi statis
  useFrame((_, delta) => {
    if (!engsel.current) return;
    const target = terbuka ? SUDUT_TERBUKA : 0;
    engsel.current.rotation.y = THREE.MathUtils.damp(engsel.current.rotation.y, target, 6, delta);
  });

  return (
    <group position={[posisiXZ[0], 0, posisiXZ[1]]} rotation={[0, rotasiY, 0]}>
      {/* Kusen pintu keliling */}
      {[-1, 1].map((s) => (
        <mesh key={`p-v${s}`} position={[s * panjang * 0.49, b.tinggiM / 2, 0]}>
          <boxGeometry args={[panjang * 0.025, b.tinggiM, t * 1.05]} />
          <meshStandardMaterial color={WARNA_KUSEN} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, b.tinggiM * 0.99, 0]}>
        <boxGeometry args={[panjang, b.tinggiM * 0.025, t * 1.05]} />
        <meshStandardMaterial color={WARNA_KUSEN} roughness={0.5} />
      </mesh>

      {/* Engsel dan Daun Pintu */}
      <group ref={engsel} position={[-panjang / 2, 0, 0]}>
        <mesh
          position={[panjang * 0.46, b.tinggiM / 2, 0]}
          onClick={(e) => { e.stopPropagation(); onPilih(); }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'default'; }}
        >
          <boxGeometry args={[panjang * 0.92, b.tinggiM * 0.98, t * 0.55]} />
          <meshStandardMaterial
            color={garasi ? WARNA_DAUN_GARASI : WARNA_DAUN_PINTU}
            map={texKayu ?? undefined}
            roughness={garasi ? 0.4 : 0.65}
            metalness={garasi ? 0.3 : 0.05}
          />
        </mesh>

        {/* Gagang pintu lever modern (stainless steel) */}
        {!garasi && (
          <group position={[panjang * 0.82, b.tinggiM * 0.48, 0]}>
            {/* Rosette plat kunci depan */}
            <mesh position={[0, 0, t * 0.29]}>
              <cylinderGeometry args={[0.022, 0.022, 0.006, 16]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Gagang tuas depan */}
            <mesh position={[-0.035, 0, t * 0.32]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.007, 0.007, 0.08, 12]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
            </mesh>
            {/* Rosette plat kunci belakang */}
            <mesh position={[0, 0, -t * 0.29]}>
              <cylinderGeometry args={[0.022, 0.022, 0.006, 16]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Gagang tuas belakang */}
            <mesh position={[-0.035, 0, -t * 0.32]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.007, 0.007, 0.08, 12]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

function kunciDindingUntuk(geo: GeometriUnit, bukaanId: string) {
  return geo.dinding.find((k) => k.bukaanId === bukaanId && k.jenis === 'lintel')
    ?? geo.dinding.find((k) => k.bukaanId === bukaanId);
}

export function OverlayBukaan({
  unit, geo, pintuTerbuka, togglePintu,
}: {
  unit: UnitRumah; geo: GeometriUnit;
  pintuTerbuka: (b: Bukaan) => boolean;
  togglePintu: (bukaanId: string) => void;
}) {
  return (
    <group name="layer-bukaan">
      {unit.bukaan.map((b) => {
        if (b.tipe === 'ventilasi') return null; // kisi kecil, bukan kaca/daun.
        const k = kunciDindingUntuk(geo, b.id);
        if (!k) return null;
        return b.tipe === 'jendela'
          ? <Jendela key={b.id} b={b} dari={k.dari} ke={k.ke} />
          : (
            <DaunPintu
              key={b.id} b={b} dari={k.dari} ke={k.ke}
              terbuka={pintuTerbuka(b)} onPilih={() => togglePintu(b.id)}
            />
          );
      })}
    </group>
  );
}
