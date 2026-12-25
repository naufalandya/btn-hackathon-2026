/**
 * Loader & Renderer Model GLTF / GLB untuk Tampilan Digital Twin.
 *
 * 100% Offline-first: membaca aset biner .glb dari folder lokal app/public/models.
 * Dilengkapi pengklonan node mesh agar aman digunakan di multi-instance.
 * Fitur pivot: normalisasi otomatis titik tumpu (center-bottom) agar perabot
 * tidak tenggelam di bawah lantai dan berotasi tepat di sumbu tengahnya.
 * Dilengkapi cache offset bounding box dan preloading untuk performa 60 FPS tanpa jeda (zero-stutter).
 */
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export interface ModelGltfProps {
  url: string;
  posisi?: [number, number, number];
  rotasi?: [number, number, number];
  skala?: number | [number, number, number];
  pivot?: 'raw' | 'center-bottom' | 'center-top';
  onClick?: () => void;
}

/** Cache bounding-box offset per model URL & pivot agar tidak menghitung ulang iterasi vertex */
const cacheOffsetModel = new Map<string, [number, number, number]>();

function hitungOffset(c: THREE.Object3D, pivot: 'raw' | 'center-bottom' | 'center-top', kunci: string): [number, number, number] {
  if (pivot === 'raw') return [0, 0, 0];
  const sudahAda = cacheOffsetModel.get(kunci);
  if (sudahAda) return sudahAda;

  const box = new THREE.Box3().setFromObject(c);
  const center = box.getCenter(new THREE.Vector3());
  let hasil: [number, number, number];
  if (pivot === 'center-bottom') {
    hasil = [-center.x, -box.min.y, -center.z];
  } else {
    hasil = [-center.x, -box.max.y, -center.z];
  }
  cacheOffsetModel.set(kunci, hasil);
  return hasil;
}

export function ModelGltf({
  url,
  posisi = [0, 0, 0],
  rotasi = [0, 0, 0],
  skala = 1,
  pivot = 'center-bottom',
  onClick,
}: ModelGltfProps) {
  const { scene } = useGLTF(url);
  const { clone, offset } = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    const kunci = `${url}_${pivot}`;
    const off = hitungOffset(c, pivot, kunci);
    return { clone: c, offset: off };
  }, [scene, pivot, url]);

  const s: [number, number, number] =
    typeof skala === 'number' ? [skala, skala, skala] : skala;

  return (
    <group position={posisi} rotation={rotasi} scale={s} onClick={onClick}>
      <primitive object={clone} position={offset} />
    </group>
  );
}

/** Seluruh aset GLTF 3D standar katalog BTN */
export const DAFTAR_MODEL_KATALOG = [
  '/models/loungeSofa.glb',
  '/models/tableCoffee.glb',
  '/models/televisionModern.glb',
  '/models/cabinetTelevision.glb',
  '/models/pottedPlant.glb',
  '/models/lampRoundFloor.glb',
  '/models/bedDouble.glb',
  '/models/bedSingle.glb',
  '/models/cabinetBed.glb',
  '/models/desk.glb',
  '/models/chair.glb',
  '/models/kitchenSink.glb',
  '/models/kitchenStove.glb',
  '/models/kitchenFridge.glb',
  '/models/kitchenCabinet.glb',
  '/models/toilet.glb',
  '/models/shower.glb',
  '/models/bathroomSink.glb',
  '/models/airConditioner.glb',
  '/models/acOutdoor.glb',
  '/models/ceilingFan.glb',
];

/** Memuat ke dalam memori peramban terlebih dahulu (preload) agar tidak ada lag saat penempatan perabot */
export function pramuatSemuaModel(): void {
  for (const url of DAFTAR_MODEL_KATALOG) {
    useGLTF.preload(url);
  }
}
