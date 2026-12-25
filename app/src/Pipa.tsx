/**
 * F063 - Overlay Pipa Air As-Built & Sanitasi (3D).
 *
 * Menggambar jalur pipa air bersih dan air kotor as-built menembus lantai
 * dan dinding, serta posisi septic tank dan sumur air di luar kavling.
 *
 * Dipercantik & realistis:
 * - Pipa PVC (Rucika/Wavin AW & D) dengan sambungan soket collar.
 * - Fitting Knee (Elbow 90°) PVC di setiap sudut belokan.
 * - Fitting Tee PVC di setiap percabangan jalur pipa.
 * - Inti air beriluminasi (air bersih #29b6f6 vs air kotor #8d6e63).
 * - Kloset duduk keramik, shower mandi tiang, wastafel cuci piring.
 * - Tangki septic beton dengan tutup manhole ganda & sumur gali dengan pompa air.
 */
import { useState, useMemo } from 'react';
import * as THREE from 'three';
import {
  WARNA_PIPA,
  type Pipa, type SepticTank, type SumberAir, type TandonAir, type Titik3D,
} from '@sigap/shared';
import { ModelKranAir, ModelTandonAir, ModelSepticTank, ModelSumurAir } from './ModelMep.tsx';
import {
  type ItemInspeksi,
  bikinInspeksiPipa,
  bikinInspeksiKeluaran,
  bikinInspeksiTandon,
  bikinInspeksiSeptic,
  bikinInspeksiSumur,
} from './InspeksiMep.tsx';

function kordinatKunci(p: Titik3D): string {
  return `${p[0].toFixed(2)},${p[1].toFixed(2)},${p[2].toFixed(2)}`;
}

/** Fitting Knee / Elbow 90 Derajat Pipa PVC */
function FittingPipaKnee({ posisi, warna, radius }: { posisi: Titik3D; warna: string; radius: number }) {
  return (
    <group position={[posisi[0], posisi[2], posisi[1]]}>
      <mesh>
        <sphereGeometry args={[radius * 1.32, 14, 14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.08} />
      </mesh>
      <mesh>
        <ringGeometry args={[radius * 0.95, radius * 1.33, 14]} />
        <meshStandardMaterial color={warna} emissive={warna} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

/** Fitting Tee / Cabang 3 Pipa PVC */
function FittingPipaTee({ posisi, warna, radius }: { posisi: Titik3D; warna: string; radius: number }) {
  return (
    <group position={[posisi[0], posisi[2], posisi[1]]}>
      <mesh>
        <sphereGeometry args={[radius * 1.45, 16, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.1} />
      </mesh>
      <mesh>
        <ringGeometry args={[radius * 0.95, radius * 1.46, 16]} />
        <meshStandardMaterial color={warna} emissive={warna} emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

function SegmenPipaMesh({
  dari, ke, jenis, warna, diameterInci,
  onHover, onUnhover, onPilih,
}: {
  dari: Titik3D; ke: Titik3D; jenis: 'air_bersih' | 'air_kotor'; warna: string; diameterInci: number;
  onHover?: () => void; onUnhover?: () => void; onPilih?: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const { posisi, rotasi, panjang, radius } = useMemo(() => {
    // Sumbu: Titik3D [x, y, z] -> Three.js [x, z (tinggi), y (denah y)]
    const a = new THREE.Vector3(dari[0], dari[2], dari[1]);
    const b = new THREE.Vector3(ke[0], ke[2], ke[1]);
    const arah = b.clone().sub(a);
    const l = arah.length();
    const tengah = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), arah.clone().normalize(),
    );
    const e = new THREE.Euler().setFromQuaternion(q);
    // Diameter inci ke meter: 0.5 inci ~ 0.02m radius visual
    const r = Math.max(0.016, (diameterInci / 4) * 0.04);
    return {
      posisi: [tengah.x, tengah.y, tengah.z] as [number, number, number],
      rotasi: [e.x, e.y, e.z] as [number, number, number],
      panjang: l,
      radius: r,
    };
  }, [dari, ke, diameterInci]);

  if (panjang < 1e-6) return null;

  const warnaInti = jenis === 'air_bersih' ? '#38bdf8' : '#b45309';
  const warnaDinding = jenis === 'air_bersih' ? '#0284c7' : '#78350f';
  const warnaCollar = jenis === 'air_bersih' ? '#0369a1' : '#5c2409';

  return (
    <group
      position={posisi}
      rotation={rotasi}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHover?.();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        onUnhover?.();
        document.body.style.cursor = 'default';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onPilih?.();
      }}
    >
      {/* 1. Aliran Air Inti di Dalam Pipa */}
      <mesh>
        <cylinderGeometry args={[radius * 0.72, radius * 0.72, panjang, 12]} />
        <meshStandardMaterial
          color={warnaInti}
          emissive={warnaInti}
          emissiveIntensity={hovered ? 1.4 : 0.75}
          roughness={0.15}
          metalness={0.3}
        />
      </mesh>

      {/* 2. Dinding Pipa PVC Berwarna & Semi-Transparan (Biru PVC AW vs Cokelat Bata PVC D) */}
      <mesh>
        <cylinderGeometry args={[radius, radius, panjang, 16]} />
        <meshStandardMaterial
          color={hovered ? '#ffffff' : warnaDinding}
          roughness={0.25}
          metalness={0.08}
          transparent
          opacity={hovered ? 0.95 : jenis === 'air_bersih' ? 0.78 : 0.88}
        />
      </mesh>

      {/* 3. Collar Sambungan Soket PVC di Ujung Pipa */}
      <mesh position={[0, panjang / 2 - 0.025, 0]}>
        <cylinderGeometry args={[radius * 1.18, radius * 1.18, 0.045, 14]} />
        <meshStandardMaterial color={warnaCollar} roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position={[0, -panjang / 2 + 0.025, 0]}>
        <cylinderGeometry args={[radius * 1.18, radius * 1.18, 0.045, 14]} />
        <meshStandardMaterial color={warnaCollar} roughness={0.3} metalness={0.1} />
      </mesh>
    </group>
  );
}

function PipaTunggal({
  p,
  onHoverItem,
  onPilihItem,
}: {
  p: Pipa;
  onHoverItem?: (item: ItemInspeksi | null) => void;
  onPilihItem?: (item: ItemInspeksi | null) => void;
}) {
  const warna = WARNA_PIPA[p.jenis] ?? '#a0a0a0';
  const radius = Math.max(0.016, (p.diameterInci / 4) * 0.04);

  // Topologi titik sambung pipa dihitung hanya ketika segmen pipa berubah
  const fittingList = useMemo(() => {
    const derajatTitik = new Map<string, { titik: Titik3D; derajat: number }>();
    for (const s of p.segmen) {
      const k1 = kordinatKunci(s.dari);
      const k2 = kordinatKunci(s.ke);
      const e1 = derajatTitik.get(k1) ?? { titik: s.dari, derajat: 0 };
      e1.derajat += 1;
      derajatTitik.set(k1, e1);
      const e2 = derajatTitik.get(k2) ?? { titik: s.ke, derajat: 0 };
      e2.derajat += 1;
      derajatTitik.set(k2, e2);
    }
    return Array.from(derajatTitik.values()).filter((item) => item.derajat >= 2);
  }, [p.segmen]);

  return (
    <group name={p.id}>
      {/* Segmen-segmen Pipa */}
      {p.segmen.map((s, i) => (
        <SegmenPipaMesh
          key={`${p.id}-s${i}`}
          dari={s.dari}
          ke={s.ke}
          jenis={p.jenis}
          warna={warna}
          diameterInci={p.diameterInci}
          onHover={() => onHoverItem?.(bikinInspeksiPipa(p, i, s.jalur))}
          onUnhover={() => onHoverItem?.(null)}
          onPilih={() => onPilihItem?.(bikinInspeksiPipa(p, i, s.jalur))}
        />
      ))}

      {/* Fitting Knee & Tee di Pertemuan Jalur Pipa */}
      {fittingList.map(({ titik, derajat }, idx) => {
        if (derajat >= 3) {
          return (
            <FittingPipaTee
              key={`tee-${p.id}-${idx}`}
              posisi={titik}
              warna={warna}
              radius={radius}
            />
          );
        }
        return (
          <FittingPipaKnee
            key={`knee-${p.id}-${idx}`}
            posisi={titik}
            warna={warna}
            radius={radius}
          />
        );
      })}

      {/* Keluaran Sanitasi (Kran Dinding, Flange Kloset, Saringan Floor Drain) */}
      {p.keluaran.map((k) => {
        const pos: [number, number, number] = [k.posisi[0], k.posisi[2], k.posisi[1]];
        return (
          <group
            key={k.id}
            position={pos}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHoverItem?.(bikinInspeksiKeluaran(k, p));
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              onHoverItem?.(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onPilihItem?.(bikinInspeksiKeluaran(k, p));
            }}
          >
            {k.jenis === 'keran' && <ModelKranAir />}
            {k.jenis === 'floor_drain' && (
              <group>
                <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.1, 0.1]} />
                  <meshStandardMaterial color="#9ca3af" roughness={0.2} metalness={0.85} />
                </mesh>
                <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.035, 12]} />
                  <meshStandardMaterial color="#111827" roughness={0.6} />
                </mesh>
              </group>
            )}
            {k.jenis === 'kloset' && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.075, 0.03, 16]} />
                <meshStandardMaterial color="#374151" roughness={0.4} metalness={0.5} />
              </mesh>
            )}
            {k.jenis === 'shower' && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.02, 14]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.8} />
              </mesh>
            )}
            {/* Cincin penanda as-built jenis pipa */}
            <mesh position={[0, -0.04, 0]}>
              <ringGeometry args={[0.018, 0.034, 16]} />
              <meshBasicMaterial color={warna} transparent opacity={0.75} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function OverlayPipa({
  pipa, septicTank, sumberAir, tandonAir,
  onHoverItem, onPilihItem,
}: {
  pipa: readonly Pipa[];
  septicTank: SepticTank | null;
  sumberAir: SumberAir | null;
  tandonAir?: TandonAir | null;
  onHoverItem?: (item: ItemInspeksi | null) => void;
  onPilihItem?: (item: ItemInspeksi | null) => void;
}) {
  return (
    <group name="overlay-sanitasi">
      {/* Jalur Pipa Sanitasi & Air Bersih */}
      {pipa.map((p) => (
        <PipaTunggal
          key={p.id}
          p={p}
          onHoverItem={onHoverItem}
          onPilihItem={onPilihItem}
        />
      ))}

      {/* 1. Tandon Air (Toren) di Atas Rangka / Dak Atap (Hanya render bila ada di DB unit) */}
      {tandonAir && tandonAir.posisi && (
        <group
          position={[tandonAir.posisi[0], tandonAir.posisi[2], tandonAir.posisi[1]]}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverItem?.(bikinInspeksiTandon(tandonAir));
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHoverItem?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPilihItem?.(bikinInspeksiTandon(tandonAir));
          }}
        >
          <ModelTandonAir kapasitasLiter={tandonAir.kapasitasLiter} />
        </group>
      )}

      {/* 2. Septic Tank 2 Kompartemen Bawah Tanah & Manhole (Hanya render bila ada di DB unit) */}
      {septicTank && septicTank.posisi && (
        <group
          position={[septicTank.posisi[0], -0.12, septicTank.posisi[1]]}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverItem?.(bikinInspeksiSeptic(septicTank));
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHoverItem?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPilihItem?.(bikinInspeksiSeptic(septicTank));
          }}
        >
          <ModelSepticTank volumeM3={septicTank.volumeM3 ?? undefined} />
        </group>
      )}

      {/* 3. Sumber Air / Sumur Gali Bawah Tanah & Pompa Air Listrik (Hanya render bila ada di DB unit) */}
      {sumberAir && sumberAir.posisi && (
        <group
          position={[sumberAir.posisi[0], -0.12, sumberAir.posisi[1]]}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverItem?.(bikinInspeksiSumur(sumberAir));
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHoverItem?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPilihItem?.(bikinInspeksiSumur(sumberAir));
          }}
        >
          <ModelSumurAir />
        </group>
      )}
    </group>
  );
}
