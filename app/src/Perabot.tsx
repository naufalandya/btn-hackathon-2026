/**
 * F014 / F131: Tata Ruang & Perabotan Interior Rumah Realistis.
 *
 * Menggunakan data master PERABOT_BAKU_T36 (@sigap/shared) yang telah tervalidasi
 * bebas tabrakan (anti-clash pintu, dinding masif, sirkulasi ergonomis).
 *
 * Dirender dengan ModelGltf (pivot center-bottom) sehingga:
 * - 100% presisi di atas lantai (tidak tenggelam di bawah plat).
 * - Rotasi yaw presisi pada sumbu tengah objek.
 * - Sangat mudah dimodifikasi, ditambah, atau ditata ulang oleh AI secara deklaratif.
 */
import { useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import {
  PERABOT_BAKU_T36,
  KATALOG_ASET_BTN,
  ambilModelUrlPerabot,
  type PerabotDef,
  type InstancePerabot,
} from '@sigap/shared';
import { ModelGltf } from './ModelAsset.tsx';

function KipasPlafonAnimasi({
  id,
  posisi,
  rotasiY,
  skala,
  onPilih,
}: {
  id: string;
  posisi: [number, number, number];
  rotasiY: number;
  skala: number | [number, number, number];
  onPilih?: (id: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 4.0;
    }
  });

  return (
    <group position={posisi} rotation={[0, rotasiY, 0]} onClick={() => onPilih?.(id)}>
      <group ref={ref}>
        <ModelGltf
          url="/models/ceilingFan.glb"
          skala={skala}
          pivot="center-top"
        />
      </group>
    </group>
  );
}

interface PerabotRumahProps {
  daftarPerabot?: readonly (PerabotDef | InstancePerabot)[];
  ruanganFilter?: string | null;
  onPilihPerabot?: (id: string) => void;
}

export function PerabotRumah({
  daftarPerabot = PERABOT_BAKU_T36,
  ruanganFilter = null,
  onPilihPerabot,
}: PerabotRumahProps) {
  const itemAktif = ruanganFilter
    ? daftarPerabot.filter((p) => p.ruangan === ruanganFilter)
    : daftarPerabot;

  return (
    <group name="perabotan-interior">
      {itemAktif.map((item) => {
        const id = 'instanceId' in item ? item.instanceId : item.id;
        const katalogId = 'katalogId' in item ? item.katalogId : undefined;
        const modelUrl = ('modelUrl' in item && item.modelUrl)
          ? item.modelUrl
          : ambilModelUrlPerabot(katalogId, item.nama);

        // Koordinat denah: [x, y, z] -> Tiga dimensi Three.js: [x, z, y]
        const posisi3D: [number, number, number] = [
          item.posisi[0],
          item.posisi[2],
          item.posisi[1],
        ];
        const rotasiYRad = (item.rotasiDeg * Math.PI) / 180;

        // 1. Kipas angin plafon berputar dengan model GLTF 3D nyata
        if (modelUrl.includes('ceilingFan') || modelUrl === 'mep://fan-ceiling' || katalogId === 'ast-fan-ceiling') {
          return (
            <KipasPlafonAnimasi
              key={id}
              id={id}
              posisi={posisi3D}
              rotasiY={rotasiYRad}
              skala={item.skala}
              onPilih={onPilihPerabot}
            />
          );
        }

        // 2. AC Indoor unit split wall-mounted dengan model GLTF 3D nyata
        if (modelUrl.includes('airConditioner') || modelUrl === 'mep://ac-indoor' || katalogId === 'ast-ac-split') {
          return (
            <group
              key={id}
              position={posisi3D}
              rotation={[0, rotasiYRad, 0]}
              onClick={() => onPilihPerabot?.(id)}
            >
              <ModelGltf
                url="/models/airConditioner.glb"
                skala={item.skala}
                pivot="center-bottom"
              />
            </group>
          );
        }

        // 3. AC Outdoor unit kompresor dengan model GLTF 3D nyata
        if (modelUrl.includes('acOutdoor') || modelUrl === 'mep://ac-outdoor' || katalogId === 'ast-ac-outdoor') {
          return (
            <group
              key={id}
              position={posisi3D}
              rotation={[0, rotasiYRad, 0]}
              onClick={() => onPilihPerabot?.(id)}
            >
              <ModelGltf
                url="/models/acOutdoor.glb"
                skala={item.skala}
                pivot="center-bottom"
              />
            </group>
          );
        }

        return (
          <ModelGltf
            key={id}
            url={modelUrl}
            posisi={posisi3D}
            rotasi={[0, rotasiYRad, 0]}
            skala={item.skala}
            pivot="center-bottom"
            onClick={() => onPilihPerabot?.(id)}
          />
        );
      })}
    </group>
  );
}

// Preload seluruh model biner GLTF lokal untuk rendering instan
[
  '/models/toilet.glb',
  '/models/shower.glb',
  '/models/bathroomSink.glb',
  '/models/kitchenSink.glb',
  '/models/kitchenStove.glb',
  '/models/kitchenFridge.glb',
  '/models/kitchenCabinet.glb',
  '/models/loungeSofa.glb',
  '/models/tableCoffee.glb',
  '/models/televisionModern.glb',
  '/models/cabinetTelevision.glb',
  '/models/bedDouble.glb',
  '/models/bedSingle.glb',
  '/models/cabinetBed.glb',
  '/models/desk.glb',
  '/models/chair.glb',
  '/models/pottedPlant.glb',
  '/models/lampRoundFloor.glb',
  '/models/airConditioner.glb',
  '/models/ceilingFan.glb',
  '/models/acOutdoor.glb',
].forEach((url) => useGLTF.preload(url));
