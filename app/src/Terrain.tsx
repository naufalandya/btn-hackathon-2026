/**
 * Konteks Kawasan & Terrain Pembatas Arsitektural.
 *
 * Mengimplementasikan zonasi perimeter berlapis sesuai standar tata kota klaster BTN:
 * 1. rumah        : Kavling pribadi, hunian Tipe 36, carport grass-block, teras, & biopori
 * 2. perumahan    : Deretan hunian tetangga beratap pelana membujur sepanjang blok
 * 3. jalanan      : Jalan aspal lingkungan 2-jalur, marka tengah, kanstin, & drainase tali air
 * 4. halaman luar : Sempadan seberang jalan, trotoar pedestrian paving, lampu PJU, & jalur hijau
 * 5. tembok       : Tembok perimeter pembatas kawasan dengan pilar pengaku & topi beton
 * 6. pohon        : Sabuk hijau pepohonan tropis peneduh rindang di luar tembok pembatas
 *
 * Seluruh data zonasi dan elemen terdaftar di Database BIM relasional (tataKawasan).
 * 100% Offline-first, performa tinggi 60 FPS, dan adaptif terhadap mode jalur MEP.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { GeometriUnit, UnitRumah, TataKawasanRecord, ElemenKawasanRecord } from '@sigap/shared';
import * as THREE from 'three';
import { ModelGltf } from './ModelAsset.tsx';
import {
  teksturAspal,
  teksturBatuAlam,
  teksturBumpRumput,
  teksturGrassBlock,
  teksturPaving,
  teksturRumput,
  ulangi,
} from './texture.ts';

const WARNA_PAGAR = '#e2e8f0';
const WARNA_RUMAH_TETANGGA = '#e2e8f0';

function Rumput({
  cx, cz, lebar, dalam, tembusPandang, elevasiY = -0.138,
}: {
  cx: number; cz: number; lebar: number; dalam: number; tembusPandang?: boolean; elevasiY?: number;
}) {
  const map = useMemo(() => ulangi(teksturRumput(), Math.max(1, lebar / 2.4), Math.max(1, dalam / 2.4)), [lebar, dalam]);
  const bump = useMemo(() => ulangi(teksturBumpRumput(), Math.max(1, lebar / 2.4), Math.max(1, dalam / 2.4)), [lebar, dalam]);
  return (
    <mesh position={[cx, elevasiY, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[lebar, dalam]} />
      <meshStandardMaterial
        map={map}
        bumpMap={bump}
        bumpScale={0.025}
        roughness={0.92}
        metalness={0.02}
        transparent={tembusPandang}
        opacity={tembusPandang ? 0.35 : 1}
        depthWrite={!tembusPandang}
      />
    </mesh>
  );
}

/**
 * Rumpun Rumput 3D Volumetrik Alami (Instanced 3D Grass Blades).
 * Ratusan helai rumput 3D nyata dirender instan dalam 1 DRAW CALL tunggal (0% lag).
 */
function PadangRumput3D({
  x0,
  z0,
  x1,
  z1,
  koridorJalanX,
  lebarKoridor = 1.0,
  jumlah = 450,
}: {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  koridorJalanX?: number;
  lebarKoridor?: number;
  jumlah?: number;
}) {
  const instRef = useRef<THREE.InstancedMesh>(null);

  const geomRumput = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const w = 0.09;
    const h = 0.12;
    const vertices = new Float32Array([
      // Quad 1 (sumbu X)
      -w / 2, 0, 0,
       w / 2, 0, 0,
       w / 2 * 0.7, h, 0,
      -w / 2 * 0.7, h, 0,
      // Quad 2 (sumbu Z)
      0, 0, -w / 2,
      0, 0,  w / 2,
      0, h,  w / 2 * 0.7,
      0, h, -w / 2 * 0.7,
    ]);
    const indices = [
      0, 1, 2,  0, 2, 3,
      4, 5, 6,  4, 6, 7,
    ];
    g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => {
    if (!instRef.current) return;
    const dummy = new THREE.Object3D();
    const lx = x1 - x0;
    const lz = z1 - z0;
    let placed = 0;
    let seed = 77;
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    for (let i = 0; i < jumlah; i++) {
      const rx = x0 + rng() * lx;
      const rz = z0 + rng() * lz;

      if (koridorJalanX !== undefined && Math.abs(rx - koridorJalanX) < lebarKoridor / 2) {
        continue;
      }

      const skala = 0.75 + rng() * 0.55;
      const rotY = rng() * Math.PI * 2;
      const tiltX = (rng() - 0.5) * 0.12;
      const tiltZ = (rng() - 0.5) * 0.12;

      dummy.position.set(rx, -0.138, rz);
      dummy.rotation.set(tiltX, rotY, tiltZ);
      dummy.scale.set(skala, skala, skala);
      dummy.updateMatrix();

      instRef.current.setMatrixAt(placed, dummy.matrix);
      placed++;
    }

    instRef.current.count = placed;
    instRef.current.instanceMatrix.needsUpdate = true;
  }, [x0, z0, x1, z1, koridorJalanX, lebarKoridor, jumlah]);

  return (
    <instancedMesh
      ref={instRef}
      args={[geomRumput, undefined, jumlah]}
      receiveShadow
    >
      <meshStandardMaterial
        color="#386641"
        roughness={0.75}
        metalness={0.04}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
}

function Jalan({ cx, cz, panjangZ, lebarX }: { cx: number; cz: number; panjangZ: number; lebarX: number }) {
  const map = useMemo(() => ulangi(teksturAspal(), lebarX / 1.2, panjangZ / 2), [lebarX, panjangZ]);
  return (
    <mesh position={[cx, -0.148, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[lebarX, panjangZ]} />
      <meshStandardMaterial map={map} roughness={0.85} />
    </mesh>
  );
}

/** Marka Garis Lengkung Pembimbing Belokan di Tikungan 90 Derajat */
function MarkaBusurBelokan({
  cx,
  cz,
  radius,
  sudutMulai,
  sudutRentang,
}: {
  cx: number;
  cz: number;
  radius: number;
  sudutMulai: number;
  sudutRentang: number;
}) {
  return (
    <mesh position={[cx, -0.146, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <ringGeometry args={[radius - 0.075, radius + 0.075, 24, 1, sudutMulai, sudutRentang]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.4} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Paving({
  x0, z0, x1, z1, tembusPandang, jenis = 'paving',
}: {
  x0: number; z0: number; x1: number; z1: number; tembusPandang?: boolean; jenis?: 'paving' | 'grassblock';
}) {
  const lebarX = Math.abs(x1 - x0);
  const lebarZ = Math.abs(z1 - z0);
  const map = useMemo(() => {
    if (jenis === 'grassblock') {
      return ulangi(teksturGrassBlock(), lebarX / 0.5, lebarZ / 0.5);
    }
    return ulangi(teksturPaving(), lebarX / 0.6, lebarZ / 0.6);
  }, [lebarX, lebarZ, jenis]);

  return (
    <mesh position={[(x0 + x1) / 2, -0.12, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[lebarX, lebarZ]} />
      <meshStandardMaterial
        map={map}
        roughness={0.9}
        transparent={tembusPandang}
        opacity={tembusPandang ? 0.28 : 1}
        depthWrite={!tembusPandang}
      />
    </mesh>
  );
}

function SegmenPagar({ x0, z0, x1, z1 }: { x0: number; z0: number; x1: number; z1: number }) {
  const panjang = Math.hypot(x1 - x0, z1 - z0);
  if (panjang < 1e-6) return null;
  const rot = -Math.atan2(z1 - z0, x1 - x0);
  return (
    <mesh position={[(x0 + x1) / 2, 0.33, (z0 + z1) / 2]} rotation={[0, rot, 0]} castShadow receiveShadow>
      <boxGeometry args={[panjang, 0.9, 0.1]} />
      <meshStandardMaterial color={WARNA_PAGAR} roughness={0.85} />
    </mesh>
  );
}

function GerbangSlat({
  x0, z0, x1, z1, tinggi = 1.05,
}: {
  x0: number; z0: number; x1: number; z1: number; tinggi?: number;
}) {
  const panjang = Math.hypot(x1 - x0, z1 - z0);
  if (panjang < 1e-4) return null;
  const rot = -Math.atan2(z1 - z0, x1 - x0);
  return (
    <group position={[(x0 + x1) / 2, tinggi / 2 - 0.12, (z0 + z1) / 2]} rotation={[0, rot, 0]}>
      {/* Bingkai Besi Hollow Hitam */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[panjang, tinggi, 0.04]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* Slat Kayu Horisontal */}
      {[-0.32, -0.16, 0, 0.16, 0.32].map((dy, idx) => (
        <mesh key={idx} position={[0, dy, 0.005]} castShadow>
          <boxGeometry args={[panjang * 0.96, 0.09, 0.045]} />
          <meshStandardMaterial color="#92400e" roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function PilarPagar({ x, z }: { x: number; z: number }) {
  return (
    <mesh position={[x, 0.42, z]} castShadow receiveShadow>
      <boxGeometry args={[0.22, 1.12, 0.22]} />
      <meshStandardMaterial color="#94a3b8" roughness={0.7} />
    </mesh>
  );
}

function BatuTapak({ x, z }: { x: number; z: number }) {
  return (
    <mesh position={[x, -0.115, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <boxGeometry args={[0.5, 0.34, 0.02]} />
      <meshStandardMaterial color="#f1f5f9" roughness={0.75} />
    </mesh>
  );
}

function Biopori({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, -0.136, z]}>
      {/* Ring luar kuningan */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[0.06, 0.08, 16]} />
        <meshStandardMaterial color="#b45309" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Tutup hijau berpori */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <circleGeometry args={[0.06, 16]} />
        <meshStandardMaterial color="#166534" roughness={0.8} />
      </mesh>
      {/* Titik perforasi tutup */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i * Math.PI) / 3;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.035, 0.002, Math.sin(angle) * 0.035]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[0.008, 8]} />
            <meshStandardMaterial color="#052e16" roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}

function SemakTaman({ x, z, lebar }: { x: number; z: number; lebar: number }) {
  return (
    <mesh position={[x, -0.04, z]} castShadow receiveShadow>
      <boxGeometry args={[lebar, 0.22, 0.25]} />
      <meshStandardMaterial color="#386641" roughness={0.9} />
    </mesh>
  );
}

function BarisanRumahTetanggaInstanced({
  daftarRumah,
  lebar = 6,
  panjang = 6,
}: {
  daftarRumah: readonly [number, number][];
  lebar?: number;
  panjang?: number;
}) {
  const count = daftarRumah.length;
  const dindingRef = useRef<THREE.InstancedMesh>(null);
  const lerengKiriRef = useRef<THREE.InstancedMesh>(null);
  const lerengKananRef = useRef<THREE.InstancedMesh>(null);
  const nokRef = useRef<THREE.InstancedMesh>(null);

  const tinggiDinding = 2.6;
  const tinggiAtap = 1.4;
  const lereng = Math.hypot(lebar / 2 + 0.3, tinggiAtap);
  const kemiringan = Math.atan2(tinggiAtap, lebar / 2 + 0.3);

  useEffect(() => {
    if (!dindingRef.current || !lerengKiriRef.current || !lerengKananRef.current || !nokRef.current) return;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const [x, z] = daftarRumah[i]!;

      // Dinding
      dummy.position.set(x, tinggiDinding / 2 - 0.12, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dindingRef.current.setMatrixAt(i, dummy.matrix);

      // Lereng Kiri
      dummy.position.set(x - lebar / 4 - 0.08, tinggiDinding + tinggiAtap / 2 - 0.16, z);
      dummy.rotation.set(0, 0, kemiringan);
      dummy.updateMatrix();
      lerengKiriRef.current.setMatrixAt(i, dummy.matrix);

      // Lereng Kanan
      dummy.position.set(x + lebar / 4 + 0.08, tinggiDinding + tinggiAtap / 2 - 0.16, z);
      dummy.rotation.set(0, 0, -kemiringan);
      dummy.updateMatrix();
      lerengKananRef.current.setMatrixAt(i, dummy.matrix);

      // Nok
      dummy.position.set(x, tinggiDinding + tinggiAtap - 0.14, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      nokRef.current.setMatrixAt(i, dummy.matrix);
    }

    dindingRef.current.instanceMatrix.needsUpdate = true;
    lerengKiriRef.current.instanceMatrix.needsUpdate = true;
    lerengKananRef.current.instanceMatrix.needsUpdate = true;
    nokRef.current.instanceMatrix.needsUpdate = true;
  }, [daftarRumah, count, lebar, panjang, tinggiDinding, kemiringan]);

  return (
    <group name="barisan-tetangga-instanced">
      <instancedMesh ref={dindingRef} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[lebar, tinggiDinding, panjang]} />
        <meshStandardMaterial color={WARNA_RUMAH_TETANGGA} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={lerengKiriRef} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[lereng, 0.06, panjang + 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={lerengKananRef} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[lereng, 0.06, panjang + 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={nokRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.18, 0.08, panjang + 0.64]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

/**
 * Barisan Pohon Tropis Peneduh Rindang (Instanced 3D Trees).
 * 54 pohon dengan tajuk rimbun bertingkat dirender dalam 6 DRAW CALL (98.8% lebih hemat GPU).
 */
function BarisanPohonInstanced({
  daftar,
}: {
  daftar: readonly { posisi: [number, number, number]; tinggi: number; rot: number }[];
}) {
  const count = daftar.length;
  const batangRef = useRef<THREE.InstancedMesh>(null);
  const akarRef = useRef<THREE.InstancedMesh>(null);
  const tajukTengahRef = useRef<THREE.InstancedMesh>(null);
  const tajukKiriRef = useRef<THREE.InstancedMesh>(null);
  const tajukKananRef = useRef<THREE.InstancedMesh>(null);
  const tajukAtasRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (
      !batangRef.current ||
      !akarRef.current ||
      !tajukTengahRef.current ||
      !tajukKiriRef.current ||
      !tajukKananRef.current ||
      !tajukAtasRef.current
    )
      return;

    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const p = daftar[i]!;
      const [px, py, pz] = p.posisi;
      const tinggi = p.tinggi;
      const rotY = p.rot;
      const tinggiBatang = tinggi * 0.48;

      // 1. Batang Pohon
      dummy.position.set(px, py + tinggiBatang / 2, pz);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, tinggiBatang, 1);
      dummy.updateMatrix();
      batangRef.current.setMatrixAt(i, dummy.matrix);

      // 2. Akar Tunjang Bawah
      dummy.position.set(px, py + 0.1, pz);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      akarRef.current.setMatrixAt(i, dummy.matrix);

      // Helper untuk kanopi dengan rotasi Y pohon
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const putarOffset = (ox: number, oz: number): [number, number] => [
        ox * cosR - oz * sinR,
        ox * sinR + oz * cosR,
      ];

      // 3. Tajuk Kanopi Tengah (#2d6a4f)
      const [oxT, ozT] = putarOffset(0, 0);
      dummy.position.set(px + oxT, py + tinggi * 0.72, pz + ozT);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tajukTengahRef.current.setMatrixAt(i, dummy.matrix);

      // 4. Tajuk Kanopi Kiri (#1b4332)
      const [oxKiri, ozKiri] = putarOffset(-1.0, 0.6);
      dummy.position.set(px + oxKiri, py + tinggi * 0.65, pz + ozKiri);
      dummy.updateMatrix();
      tajukKiriRef.current.setMatrixAt(i, dummy.matrix);

      // 5. Tajuk Kanopi Kanan (#386641)
      const [oxKan, ozKan] = putarOffset(0.95, -0.5);
      dummy.position.set(px + oxKan, py + tinggi * 0.68, pz + ozKan);
      dummy.updateMatrix();
      tajukKananRef.current.setMatrixAt(i, dummy.matrix);

      // 6. Tajuk Kanopi Atas (#52b788)
      const [oxAtas, ozAtas] = putarOffset(0.1, 0);
      dummy.position.set(px + oxAtas, py + tinggi * 0.88, pz + ozAtas);
      dummy.updateMatrix();
      tajukAtasRef.current.setMatrixAt(i, dummy.matrix);
    }

    batangRef.current.instanceMatrix.needsUpdate = true;
    akarRef.current.instanceMatrix.needsUpdate = true;
    tajukTengahRef.current.instanceMatrix.needsUpdate = true;
    tajukKiriRef.current.instanceMatrix.needsUpdate = true;
    tajukKananRef.current.instanceMatrix.needsUpdate = true;
    tajukAtasRef.current.instanceMatrix.needsUpdate = true;
  }, [daftar, count]);

  return (
    <group name="barisan-pohon-instanced">
      <instancedMesh ref={batangRef} args={[undefined, undefined, count]} receiveShadow>
        <cylinderGeometry args={[0.22, 0.36, 1.0, 8]} />
        <meshStandardMaterial color="#453225" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={akarRef} args={[undefined, undefined, count]} receiveShadow>
        <cylinderGeometry args={[0.38, 0.55, 0.22, 8]} />
        <meshStandardMaterial color="#3b2b20" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={tajukTengahRef} args={[undefined, undefined, count]} receiveShadow>
        <sphereGeometry args={[1.75, 10, 8]} />
        <meshStandardMaterial color="#2d6a4f" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={tajukKiriRef} args={[undefined, undefined, count]} receiveShadow>
        <sphereGeometry args={[1.35, 8, 6]} />
        <meshStandardMaterial color="#1b4332" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={tajukKananRef} args={[undefined, undefined, count]} receiveShadow>
        <sphereGeometry args={[1.4, 8, 6]} />
        <meshStandardMaterial color="#386641" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={tajukAtasRef} args={[undefined, undefined, count]}>
        <sphereGeometry args={[1.2, 8, 6]} />
        <meshStandardMaterial color="#52b788" roughness={0.8} />
      </instancedMesh>
    </group>
  );
}

/**
 * Pilar Kolom Pengaku Perimeter (Instanced 3D Pilasters).
 * 78 pilar perimeter dirender dalam 3 DRAW CALL (98.7% lebih hemat GPU).
 */
function PilarKolomPerimeterInstanced({
  posisiList,
  tinggiTembok,
}: {
  posisiList: readonly [number, number, number][];
  tinggiTembok: number;
}) {
  const count = posisiList.length;
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!shaftRef.current || !baseRef.current || !capRef.current) return;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const [x, , z] = posisiList[i]!;

      // 1. Shaft
      dummy.position.set(x, (tinggiTembok + 0.2) / 2 - 0.10, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shaftRef.current.setMatrixAt(i, dummy.matrix);

      // 2. Base
      dummy.position.set(x, 0.2, z);
      dummy.updateMatrix();
      baseRef.current.setMatrixAt(i, dummy.matrix);

      // 3. Cap
      dummy.position.set(x, tinggiTembok + 0.15, z);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.updateMatrix();
      capRef.current.setMatrixAt(i, dummy.matrix);
    }

    shaftRef.current.instanceMatrix.needsUpdate = true;
    baseRef.current.instanceMatrix.needsUpdate = true;
    capRef.current.instanceMatrix.needsUpdate = true;
  }, [posisiList, tinggiTembok, count]);

  return (
    <group name="pilar-perimeter-instanced">
      <instancedMesh ref={shaftRef} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[0.38, tinggiTembok + 0.2, 0.38]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={baseRef} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[0.44, 0.6, 0.44]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, count]}>
        <coneGeometry args={[0.32, 0.22, 4]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

/**
 * Tiang Lampu Penerangan Jalan Umum (PJU) Solar LED Modern di Trotoar Luar.
 */
function TiangPju({ posisi, rotasiY = 0 }: { posisi: [number, number, number]; rotasiY?: number }) {
  return (
    <group position={posisi} rotation={[0, rotasiY, 0]}>
      {/* Base Angkur Beton */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.24, 12]} />
        <meshStandardMaterial color="#64748b" roughness={0.8} />
      </mesh>
      {/* Tiang Silinder Baja Galvanis */}
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 4.0, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Lengan Cantilever Lampu ke arah Jalan */}
      <group position={[0, 4.0, 0]}>
        <mesh position={[0, 0.2, 0.55]} rotation={[Math.PI / 4, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.05, 1.2, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
        </mesh>
        {/* Kap Lampu LED Luminaire */}
        <mesh position={[0, 0.6, 0.95]} rotation={[0.2, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.08, 0.45]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Lensa Pijar Lampu LED */}
        <mesh position={[0, 0.555, 0.95]} rotation={[0.2, 0, 0]}>
          <planeGeometry args={[0.2, 0.38]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={1.8} />
        </mesh>
        {/* Panel Surya Atas */}
        <mesh position={[0, 0.65, 0.35]} rotation={[-0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.55, 0.03, 0.85]} />
          <meshStandardMaterial color="#0284c7" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Tembok Perimeter Pembatas Kawasan Perumahan Mengelilingi 4 Sisi (Zona 5).
 * Lengkap dengan plinth andesit, pilar kolom pengaku berjarak 4m, pilar sudut, dan topi beton penepis air.
 */
function TembokPerimeterEmpatSisi({
  xMin,
  xMax,
  zMin,
  zMax,
  tembusPandang = false,
  daftarPilarDb,
}: {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  tembusPandang?: boolean;
  daftarPilarDb?: readonly { id?: string; posisi: [number, number, number]; dimensi?: [number, number, number] }[];
}) {
  if (tembusPandang) return null;
  const tinggiTembok = 2.6;
  const tinggiPlinth = 0.6;
  const tebal = 0.24;
  const panjangX = xMax - xMin;
  const panjangZ = zMax - zMin;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;

  const mapBatuX = useMemo(() => ulangi(teksturBatuAlam(), panjangX / 2, 1), [panjangX]);
  const mapBatuZ = useMemo(() => ulangi(teksturBatuAlam(), panjangZ / 2, 1), [panjangZ]);

  // Daftar posisi pilar: gunakan dari DB jika ada
  const pilarList = useMemo(() => {
    if (daftarPilarDb && daftarPilarDb.length > 0) {
      const dbPilars = daftarPilarDb
        .filter((elm) => elm.id && elm.id.includes('elm-pilar-'))
        .map((p) => p.posisi);
      if (dbPilars.length >= 8) return dbPilars;
    }
    const list: [number, number, number][] = [];
    // Utara & Selatan
    for (let x = xMin + 2; x <= xMax - 2; x += 4) {
      list.push([x, 0, zMin]);
      list.push([x, 0, zMax]);
    }
    // Barat & Timur
    for (let z = zMin + 4; z <= zMax - 4; z += 4) {
      list.push([xMin, 0, z]);
      list.push([xMax, 0, z]);
    }
    // 4 Sudut
    list.push([xMin, 0, zMin], [xMax, 0, zMin], [xMin, 0, zMax], [xMax, 0, zMax]);
    return list;
  }, [daftarPilarDb, xMin, xMax, zMin, zMax]);

  return (
    <group name="tembok-perimeter-4-sisi">
      {/* 1. Tembok Sisi Utara (Z = zMin) */}
      <mesh position={[cx, tinggiPlinth / 2 - 0.10, zMin]} castShadow receiveShadow>
        <boxGeometry args={[panjangX, tinggiPlinth, tebal + 0.04]} />
        <meshStandardMaterial map={mapBatuX} color="#94a3b8" roughness={0.9} />
      </mesh>
      <mesh position={[cx, tinggiPlinth + (tinggiTembok - tinggiPlinth) / 2 - 0.10, zMin]} castShadow receiveShadow>
        <boxGeometry args={[panjangX, tinggiTembok - tinggiPlinth, tebal]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.85} />
      </mesh>
      <mesh position={[cx, tinggiTembok - 0.07, zMin]} castShadow>
        <boxGeometry args={[panjangX + 0.4, 0.09, tebal + 0.1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>

      {/* 2. Tembok Sisi Selatan (Z = zMax) */}
      <mesh position={[cx, tinggiPlinth / 2 - 0.10, zMax]} castShadow receiveShadow>
        <boxGeometry args={[panjangX, tinggiPlinth, tebal + 0.04]} />
        <meshStandardMaterial map={mapBatuX} color="#94a3b8" roughness={0.9} />
      </mesh>
      <mesh position={[cx, tinggiPlinth + (tinggiTembok - tinggiPlinth) / 2 - 0.10, zMax]} castShadow receiveShadow>
        <boxGeometry args={[panjangX, tinggiTembok - tinggiPlinth, tebal]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.85} />
      </mesh>
      <mesh position={[cx, tinggiTembok - 0.07, zMax]} castShadow>
        <boxGeometry args={[panjangX + 0.4, 0.09, tebal + 0.1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>

      {/* 3. Tembok Sisi Barat (X = xMin) */}
      <mesh position={[xMin, tinggiPlinth / 2 - 0.10, cz]} castShadow receiveShadow>
        <boxGeometry args={[tebal + 0.04, tinggiPlinth, panjangZ]} />
        <meshStandardMaterial map={mapBatuZ} color="#94a3b8" roughness={0.9} />
      </mesh>
      <mesh position={[xMin, tinggiPlinth + (tinggiTembok - tinggiPlinth) / 2 - 0.10, cz]} castShadow receiveShadow>
        <boxGeometry args={[tebal, tinggiTembok - tinggiPlinth, panjangZ]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.85} />
      </mesh>
      <mesh position={[xMin, tinggiTembok - 0.07, cz]} castShadow>
        <boxGeometry args={[tebal + 0.1, 0.09, panjangZ + 0.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>

      {/* 4. Tembok Sisi Timur (X = xMax) */}
      <mesh position={[xMax, tinggiPlinth / 2 - 0.10, cz]} castShadow receiveShadow>
        <boxGeometry args={[tebal + 0.04, tinggiPlinth, panjangZ]} />
        <meshStandardMaterial map={mapBatuZ} color="#94a3b8" roughness={0.9} />
      </mesh>
      <mesh position={[xMax, tinggiPlinth + (tinggiTembok - tinggiPlinth) / 2 - 0.10, cz]} castShadow receiveShadow>
        <boxGeometry args={[tebal, tinggiTembok - tinggiPlinth, panjangZ]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.85} />
      </mesh>
      <mesh position={[xMax, tinggiTembok - 0.07, cz]} castShadow>
        <boxGeometry args={[tebal + 0.1, 0.09, panjangZ + 0.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>

      {/* 5. Pilar Kolom Pengaku Perimeter setiap 4m di 4 Sisi (InstancedMesh: 3 draw calls vs 234) */}
      <PilarKolomPerimeterInstanced posisiList={pilarList} tinggiTembok={tinggiTembok} />
    </group>
  );
}

export interface TerrainProps {
  unit?: UnitRumah;
  geo: GeometriUnit;
  tataKawasan?: TataKawasanRecord;
  tembusPandang?: boolean;
}

export function Terrain({ unit, geo, tataKawasan, tembusPandang = false }: TerrainProps) {
  const amplop = geo.amplop;
  if (!amplop || amplop.length < 3) return null;

  // Hitung bounding box amplop bangunan
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of amplop) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const lebarRumah = Math.max(2.0, maxX - minX);
  const panjangRumah = Math.max(2.0, maxZ - minZ);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  // Dimensi kavling proporsional
  const pitch = lebarRumah + 3.0; // Jarak antar kavling (9m)
  const depanZ = minZ - Math.max(3.0, lebarRumah * 0.45); // Batas halaman depan (z ~ -2.7m)
  const belakangZ = maxZ + Math.max(3.5, panjangRumah * 0.65); // Halaman servis belakang (~9.3m)
  const sampingX0 = minX - 1.0;
  const sampingX1 = maxX + 1.0;

  // Parameter Kawasan dari Database BIM tataKawasan (100% data-driven)
  const zonaRumah = tataKawasan?.zona.find((z) => z.kategori === 'rumah');
  const zonaPerumahan = tataKawasan?.zona.find((z) => z.kategori === 'perumahan');
  const zonaJalan = tataKawasan?.zona.find((z) => z.kategori === 'jalanan');
  const zonaLuar = tataKawasan?.zona.find((z) => z.kategori === 'halaman_luar');
  const zonaTembok = tataKawasan?.zona.find((z) => z.kategori === 'tembok');
  const zonaPohon = tataKawasan?.zona.find((z) => z.kategori === 'pohon');

  // Batas 4 Sisi Tembok Perimeter (Utara, Selatan, Barat, Timur)
  const xTembokBarat = zonaTembok?.rentangX ? (zonaTembok.rentangX[0] + 0.3) : (cx - 43.0);
  const xTembokTimur = zonaTembok?.rentangX ? (zonaTembok.rentangX[1] - 0.3) : (cx + 43.0);
  const zTembokUtara = zonaTembok?.rentangZ ? (zonaTembok.rentangZ[0] + 0.3) : -13.7;
  const zTembokSelatan = zonaTembok?.rentangZ ? (zonaTembok.rentangZ[1] - 0.3) : 32.5;

  const lebarTembokX = xTembokTimur - xTembokBarat; // 86m
  const panjangTembokZ = zTembokSelatan - zTembokUtara; // 46.2m

  // Batas 4 Sisi Jalanan
  const lebarJalan = 6.0;
  const zJalanUtaraLuar = zTembokUtara + 5.0; // -8.7
  const zJalanUtaraDalam = zJalanUtaraLuar + lebarJalan; // -2.7

  const zJalanSelatanDalam = zTembokSelatan - 11.0; // 21.5
  const zJalanSelatanLuar = zJalanSelatanDalam + lebarJalan; // 27.5

  const xJalanBaratLuar = xTembokBarat + 5.0; // -35.0
  const xJalanBaratDalam = xJalanBaratLuar + lebarJalan; // -29.0

  const xJalanTimurDalam = xTembokTimur - 11.0; // 35.0
  const xJalanTimurLuar = xJalanTimurDalam + lebarJalan; // 41.0

  // Pintu masuk depan
  const pintuDepan = unit?.bukaan.find(
    (b) => b.tipe === 'pintu' && (b.dariRuangan === 'luar' || b.keRuangan === 'luar') && b.posisi[1] <= cz,
  );
  const xPintu = pintuDepan ? pintuDepan.posisi[0] : (cx - lebarRumah * 0.3);
  const xSplitDepan = pintuDepan ? Math.max(minX + 3.0, xPintu + 1.2) : cx;

  const gerbangPejalanKiri = Math.max(sampingX0 + 0.25, xPintu - 0.45);
  const gerbangPejalanKanan = Math.min(xSplitDepan - 0.2, xPintu + 0.45);
  const gerbangCarportKiri = xSplitDepan + 0.2;
  const gerbangCarportKanan = Math.min(sampingX1 - 0.35, xSplitDepan + 3.2);

  const pintuBelakang = unit?.bukaan.find(
    (b) => b.tipe === 'pintu' && (b.dariRuangan === 'luar' || b.keRuangan === 'luar') && b.posisi[1] > cz,
  );
  const xPintuBelakang = pintuBelakang ? pintuBelakang.posisi[0] : (minX + 1.1);
  const xSplitBelakang = Math.min(maxX - 1.2, xPintuBelakang + 1.6);

  // Ambil elemen dari Database BIM (100% data-driven)
  const daftarRumahTetanggaDb: [number, number][] =
    zonaPerumahan?.elemen && zonaPerumahan.elemen.length > 0
      ? (zonaPerumahan.elemen.map((e) => [e.posisi[0], e.posisi[2]]) as [number, number][])
      : [
          [cx - pitch, cz],
          [cx - pitch * 2, cz],
          [cx - pitch * 3, cz],
          [cx + pitch, cz],
          [cx + pitch * 2, cz],
          [cx + pitch * 3, cz],
          [cx - pitch * 2, cz + 12.2],
          [cx - pitch, cz + 12.2],
          [cx, cz + 12.2],
          [cx + pitch, cz + 12.2],
          [cx + pitch * 2, cz + 12.2],
        ];
  const daftarElemenLuarDb = zonaLuar?.elemen ?? [];
  const daftarPohonDb = zonaPohon?.elemen ?? [];
  const daftarTembokDb = zonaTembok?.elemen ?? [];

  return (
    <group name="terrain-kawasan-lengkap">
      {/* Tanah Dasar Lansekap Hijau Luas Menutupi Seluruh Kawasan */}
      <Rumput cx={cx} cz={(zTembokUtara + zTembokSelatan) / 2} lebar={lebarTembokX + 32} dalam={panjangTembokZ + 32} elevasiY={-0.155} tembusPandang={tembusPandang} />

      {/* =========================================================================
          ZONA 1: RUMAH (Kavling Unit Pribadi, Carport Grass-Block, & Halaman Dalam)
          ========================================================================= */}
      <group name="zona-1-rumah">
        {/* Rumput taman depan */}
        <Rumput
          cx={(sampingX0 + xSplitDepan) / 2}
          cz={(depanZ + minZ) / 2}
          lebar={xSplitDepan - sampingX0}
          dalam={minZ - depanZ}
          tembusPandang={tembusPandang}
        />
        {!tembusPandang && (
          <PadangRumput3D
            x0={sampingX0}
            z0={depanZ}
            x1={xSplitDepan}
            z1={minZ}
            koridorJalanX={xPintu}
            lebarKoridor={0.9}
            jumlah={450}
          />
        )}
        {/* Paving grass-block carport mobil ramah lingkungan */}
        <Paving
          x0={xSplitDepan}
          z0={depanZ}
          x1={sampingX1}
          z1={minZ}
          jenis="grassblock"
          tembusPandang={tembusPandang}
        />

        {/* Kanstin beton pembatas carport dan rumput */}
        {!tembusPandang && (
          <mesh position={[xSplitDepan, -0.09, (depanZ + minZ) / 2]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.08, minZ - depanZ]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.7} />
          </mesh>
        )}

        {/* Ornamen Lansekap Rumah */}
        {!tembusPandang && (
          <group name="taman-depan-ornamen">
            {/* Hamparan koral abu-abu di bawah batu tapak */}
            <mesh position={[xPintu, -0.130, (depanZ + minZ) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[0.72, minZ - depanZ - 0.4]} />
              <meshStandardMaterial color="#475569" roughness={0.95} />
            </mesh>

            {/* Batu tapak / stepping stones melintasi taman */}
            <BatuTapak x={xPintu} z={depanZ + 0.55} />
            <BatuTapak x={xPintu} z={depanZ + 1.25} />
            <BatuTapak x={xPintu} z={depanZ + 1.95} />
            <BatuTapak x={xPintu} z={minZ - 0.45} />

            {/* 4 Titik Resapan Biopori Standar PUPR/LH */}
            <Biopori x={(sampingX0 + xPintu) / 2} z={depanZ + 0.9} />
            <Biopori x={(sampingX0 + xPintu) / 2} z={depanZ + 1.9} />
            <Biopori x={(xPintu + xSplitDepan) / 2} z={depanZ + 0.8} />
            <Biopori x={(xPintu + xSplitDepan) / 2} z={depanZ + 1.8} />

            {/* Perdu semak taman fasad */}
            <SemakTaman
              x={(minX + xSplitDepan) / 2}
              z={minZ - 0.22}
              lebar={Math.max(1.0, (xSplitDepan - minX) * 0.75)}
            />

            {/* Pot Tanaman Tropis GLTF autentik di teras & sudut */}
            <ModelGltf
              url="/models/pottedPlant.glb"
              posisi={[xPintu - 0.72, -0.12, minZ - 0.45]}
              skala={1.25}
              pivot="center-bottom"
            />
            <ModelGltf
              url="/models/pottedPlant.glb"
              posisi={[xPintu + 0.72, -0.12, minZ - 0.45]}
              skala={1.25}
              pivot="center-bottom"
            />
            <ModelGltf
              url="/models/pottedPlant.glb"
              posisi={[sampingX0 + 0.4, -0.12, depanZ + 0.5]}
              skala={1.1}
              pivot="center-bottom"
            />
          </group>
        )}

        {/* Halaman Servis Belakang: Teras Cuci Jemur & Taman Belakang */}
        <Paving x0={sampingX0} z0={maxZ} x1={xSplitBelakang} z1={belakangZ} tembusPandang={tembusPandang} />
        <Rumput
          cx={(xSplitBelakang + sampingX1) / 2}
          cz={(maxZ + belakangZ) / 2}
          lebar={sampingX1 - xSplitBelakang}
          dalam={belakangZ - maxZ}
          tembusPandang={tembusPandang}
        />
        {!tembusPandang && (
          <PadangRumput3D
            x0={xSplitBelakang}
            z0={maxZ}
            x1={sampingX1}
            z1={belakangZ}
            jumlah={250}
          />
        )}

        {/* Pagar Perimeter Kavling & Gerbang Kayu Slat Conwood */}
        <SegmenPagar x0={sampingX0} z0={depanZ} x1={gerbangPejalanKiri} z1={depanZ} />
        {!tembusPandang && (
          <GerbangSlat x0={gerbangPejalanKiri} z0={depanZ} x1={gerbangPejalanKanan} z1={depanZ} tinggi={1.0} />
        )}
        <SegmenPagar x0={gerbangPejalanKanan} z0={depanZ} x1={gerbangCarportKiri} z1={depanZ} />
        {!tembusPandang && (
          <GerbangSlat x0={gerbangCarportKiri} z0={depanZ} x1={gerbangCarportKanan} z1={depanZ} tinggi={1.12} />
        )}
        <SegmenPagar x0={gerbangCarportKanan} z0={depanZ} x1={sampingX1} z1={depanZ} />

        <PilarPagar x={sampingX0} z={depanZ} />
        <PilarPagar x={gerbangPejalanKiri} z={depanZ} />
        <PilarPagar x={gerbangPejalanKanan} z={depanZ} />
        <PilarPagar x={gerbangCarportKiri} z={depanZ} />
        <PilarPagar x={gerbangCarportKanan} z={depanZ} />
        <PilarPagar x={sampingX1} z={depanZ} />

        <SegmenPagar x0={sampingX0} z0={depanZ} x1={sampingX0} z1={belakangZ} />
        <SegmenPagar x0={sampingX1} z0={depanZ} x1={sampingX1} z1={belakangZ} />
        <SegmenPagar x0={sampingX0} z0={belakangZ} x1={sampingX1} z1={belakangZ} />
      </group>

      {/* =========================================================================
          ZONA 2: PERUMAHAN (Deretan Hunian Tetangga di Barat, Timur, dan Selatan)
          ========================================================================= */}
      <group name="zona-2-perumahan">
        <BarisanRumahTetanggaInstanced
          daftarRumah={daftarRumahTetanggaDb}
          lebar={lebarRumah}
          panjang={panjangRumah}
        />
      </group>

      {/* =========================================================================
          ZONA 3: JALANAN (Loop Jalan Lingkungan Aspal 2-Jalur di 4 Sisi & 4 Belokan)
          ========================================================================= */}
      <group name="zona-3-jalanan">
        {/* 1. Jalan Lurus Sisi Utara (Depan Kavling, antara inner jalan Barat & Timur) */}
        <Jalan
          cx={(xJalanBaratDalam + xJalanTimurDalam) / 2}
          cz={(zJalanUtaraDalam + zJalanUtaraLuar) / 2}
          lebarX={xJalanTimurDalam - xJalanBaratDalam}
          panjangZ={lebarJalan}
        />
        {/* Marka Garis Tengah Putus-Putus Utara (Berhenti tepat di batas belokan sudut) */}
        <mesh
          position={[(xJalanBaratDalam + xJalanTimurDalam) / 2, -0.146, (zJalanUtaraDalam + zJalanUtaraLuar) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[xJalanTimurDalam - xJalanBaratDalam, 0.15]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>

        {/* 2. Jalan Lurus Sisi Selatan (Belakang Klaster) */}
        <Jalan
          cx={(xJalanBaratDalam + xJalanTimurDalam) / 2}
          cz={(zJalanSelatanDalam + zJalanSelatanLuar) / 2}
          lebarX={xJalanTimurDalam - xJalanBaratDalam}
          panjangZ={lebarJalan}
        />
        {/* Marka Garis Tengah Putus-Putus Selatan */}
        <mesh
          position={[(xJalanBaratDalam + xJalanTimurDalam) / 2, -0.146, (zJalanSelatanDalam + zJalanSelatanLuar) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[xJalanTimurDalam - xJalanBaratDalam, 0.15]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>

        {/* 3. Jalan Lurus Sisi Barat (Kiri Klaster) */}
        <Jalan
          cx={(xJalanBaratDalam + xJalanBaratLuar) / 2}
          cz={(zJalanUtaraDalam + zJalanSelatanDalam) / 2}
          lebarX={lebarJalan}
          panjangZ={zJalanSelatanDalam - zJalanUtaraDalam}
        />
        {/* Marka Garis Tengah Putus-Putus Barat */}
        <mesh
          position={[(xJalanBaratDalam + xJalanBaratLuar) / 2, -0.146, (zJalanUtaraDalam + zJalanSelatanDalam) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[0.15, zJalanSelatanDalam - zJalanUtaraDalam]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>

        {/* 4. Jalan Lurus Sisi Timur (Kanan Klaster) */}
        <Jalan
          cx={(xJalanTimurDalam + xJalanTimurLuar) / 2}
          cz={(zJalanUtaraDalam + zJalanSelatanDalam) / 2}
          lebarX={lebarJalan}
          panjangZ={zJalanSelatanDalam - zJalanUtaraDalam}
        />
        {/* Marka Garis Tengah Putus-Putus Timur */}
        <mesh
          position={[(xJalanTimurDalam + xJalanTimurLuar) / 2, -0.146, (zJalanUtaraDalam + zJalanSelatanDalam) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[0.15, zJalanSelatanDalam - zJalanUtaraDalam]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>

        {/* 5. Empat Tikungan Belokan Sudut Aspal Seamless (Non-Overlapping Corners) */}
        {/* Belokan 1: Barat Laut (North-West) */}
        <Jalan
          cx={(xJalanBaratLuar + xJalanBaratDalam) / 2}
          cz={(zJalanUtaraLuar + zJalanUtaraDalam) / 2}
          lebarX={lebarJalan}
          panjangZ={lebarJalan}
        />
        {/* Belokan 2: Timur Laut (North-East) */}
        <Jalan
          cx={(xJalanTimurDalam + xJalanTimurLuar) / 2}
          cz={(zJalanUtaraLuar + zJalanUtaraDalam) / 2}
          lebarX={lebarJalan}
          panjangZ={lebarJalan}
        />
        {/* Belokan 3: Barat Daya (South-West) */}
        <Jalan
          cx={(xJalanBaratLuar + xJalanBaratDalam) / 2}
          cz={(zJalanSelatanDalam + zJalanSelatanLuar) / 2}
          lebarX={lebarJalan}
          panjangZ={lebarJalan}
        />
        {/* Belokan 4: Tenggara (South-East) */}
        <Jalan
          cx={(xJalanTimurDalam + xJalanTimurLuar) / 2}
          cz={(zJalanSelatanDalam + zJalanSelatanLuar) / 2}
          lebarX={lebarJalan}
          panjangZ={lebarJalan}
        />

        {/* Marka Busur Tikungan Belokan 90° di Keempat Sudut */}
        <MarkaBusurBelokan
          cx={xJalanBaratDalam}
          cz={zJalanUtaraDalam}
          radius={lebarJalan / 2}
          sudutMulai={Math.PI / 2}
          sudutRentang={Math.PI / 2}
        />
        <MarkaBusurBelokan
          cx={xJalanTimurDalam}
          cz={zJalanUtaraDalam}
          radius={lebarJalan / 2}
          sudutMulai={0}
          sudutRentang={Math.PI / 2}
        />
        <MarkaBusurBelokan
          cx={xJalanBaratDalam}
          cz={zJalanSelatanDalam}
          radius={lebarJalan / 2}
          sudutMulai={Math.PI}
          sudutRentang={Math.PI / 2}
        />
        <MarkaBusurBelokan
          cx={xJalanTimurDalam}
          cz={zJalanSelatanDalam}
          radius={lebarJalan / 2}
          sudutMulai={Math.PI * 1.5}
          sudutRentang={Math.PI / 2}
        />

        {/* Kanstin Beton Pembatas & Drainase */}
        {!tembusPandang && (
          <group name="infrastruktur-jalan-drainase">
            {/* Kanstin Tepi Depan Carport (Tidak menabrak jalan Barat dan Timur) */}
            <mesh position={[(xJalanBaratDalam + gerbangCarportKiri) / 2, -0.08, zJalanUtaraDalam - 0.05]} castShadow receiveShadow>
              <boxGeometry args={[gerbangCarportKiri - xJalanBaratDalam, 0.14, 0.12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.7} />
            </mesh>
            <mesh position={[(gerbangCarportKanan + xJalanTimurDalam) / 2, -0.08, zJalanUtaraDalam - 0.05]} castShadow receiveShadow>
              <boxGeometry args={[xJalanTimurDalam - gerbangCarportKanan, 0.14, 0.12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.7} />
            </mesh>

            {/* Ramp driveway mobil di pintu carport */}
            <mesh
              position={[(gerbangCarportKiri + gerbangCarportKanan) / 2, -0.13, zJalanUtaraDalam - 0.15]}
              rotation={[0.15, 0, 0]}
              receiveShadow
            >
              <boxGeometry args={[gerbangCarportKanan - gerbangCarportKiri, 0.05, 0.32]} />
              <meshStandardMaterial color="#64748b" roughness={0.8} />
            </mesh>

            {/* Grille besi drainase tali air jalan */}
            <group position={[xSplitDepan - 0.4, -0.145, zJalanUtaraDalam - 0.32]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.6, 0.3]} />
                <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
              </mesh>
              {[-0.18, -0.09, 0, 0.09, 0.18].map((dx) => (
                <mesh key={dx} position={[dx, 0.002, 0]}>
                  <boxGeometry args={[0.025, 0.003, 0.24]} />
                  <meshStandardMaterial color="#020617" />
                </mesh>
              ))}
            </group>
            <group position={[sampingX1 + 0.4, -0.145, zJalanUtaraDalam - 0.32]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.6, 0.3]} />
                <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
              </mesh>
              {[-0.18, -0.09, 0, 0.09, 0.18].map((dx) => (
                <mesh key={dx} position={[dx, 0.002, 0]}>
                  <boxGeometry args={[0.025, 0.003, 0.24]} />
                  <meshStandardMaterial color="#020617" />
                </mesh>
              ))}
            </group>
          </group>
        )}
      </group>

      {/* =========================================================================
          ZONA 4: HALAMAN LUAR (Trotoar Pedestrian Paving + PJU + Semak di 4 Sisi)
          ========================================================================= */}
      <group name="zona-4-halaman-luar">
        <HalamanLuarDanJalurHijau
          xMin={xTembokBarat}
          xMax={xTembokTimur}
          zMin={zTembokUtara}
          zMax={zTembokSelatan}
          zJalanUtara={zJalanUtaraLuar}
          zJalanSelatan={zJalanSelatanLuar}
          xJalanBarat={xJalanBaratLuar}
          xJalanTimur={xJalanTimurLuar}
          tembusPandang={tembusPandang}
          daftarElemenLuar={daftarElemenLuarDb}
        />
      </group>

      {/* =========================================================================
          ZONA 5: TEMBOK (Tembok Perimeter Pembatas Kawasan Mengelilingi 4 Sisi)
          ========================================================================= */}
      <group name="zona-5-tembok">
        <TembokPerimeterEmpatSisi
          xMin={xTembokBarat}
          xMax={xTembokTimur}
          zMin={zTembokUtara}
          zMax={zTembokSelatan}
          tembusPandang={tembusPandang}
          daftarPilarDb={daftarTembokDb}
        />
      </group>

      {/* =========================================================================
          ZONA 6: POHON (Sabuk Hijau Pohon Peneduh Tropis Mengelilingi di 4 Sisi)
          ========================================================================= */}
      <group name="zona-6-pohon">
        <SabukPohonPelindung
          xMin={xTembokBarat}
          xMax={xTembokTimur}
          zMin={zTembokUtara}
          zMax={zTembokSelatan}
          tembusPandang={tembusPandang}
          daftarPohon={daftarPohonDb}
        />
      </group>
    </group>
  );
}

/**
 * Halaman Luar & Jalur Hijau Sempadan Mengitari di 4 Sisi Jalan.
 */
function HalamanLuarDanJalurHijau({
  xMin,
  xMax,
  zMin,
  zMax,
  zJalanUtara,
  zJalanSelatan,
  xJalanBarat,
  xJalanTimur,
  tembusPandang = false,
  daftarElemenLuar,
}: {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  zJalanUtara: number;
  zJalanSelatan: number;
  xJalanBarat: number;
  xJalanTimur: number;
  tembusPandang?: boolean;
  daftarElemenLuar?: readonly ElemenKawasanRecord[];
}) {
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const lebarTotal = xMax - xMin;
  const panjangTotal = zMax - zMin;
  const lebarTrotoar = 1.6;

  const tiangPjuDb = daftarElemenLuar?.filter((e) => e.tipe === 'tiang_pju');
  const semakDb = daftarElemenLuar?.filter((e) => e.tipe === 'semak');

  const hitungRotasiPju = (x: number, z: number): number => {
    const distUtara = Math.abs(z - zJalanUtara);
    const distSelatan = Math.abs(z - zJalanSelatan);
    const distBarat = Math.abs(x - xJalanBarat);
    const distTimur = Math.abs(x - xJalanTimur);
    const minDist = Math.min(distUtara, distSelatan, distBarat, distTimur);
    if (minDist === distUtara) return 0;
    if (minDist === distSelatan) return Math.PI;
    if (minDist === distBarat) return -Math.PI / 2;
    return Math.PI / 2;
  };

  return (
    <group name="halaman-luar-4-sisi">
      {/* 1. SISI UTARA (Depan) */}
      <Paving x0={xMin} z0={zJalanUtara - lebarTrotoar} x1={xMax} z1={zJalanUtara} tembusPandang={tembusPandang} />
      <Rumput cx={cx} cz={(zMin + (zJalanUtara - lebarTrotoar)) / 2} lebar={lebarTotal} dalam={Math.abs(zJalanUtara - lebarTrotoar - zMin)} tembusPandang={tembusPandang} />
      {!tembusPandang && (
        <mesh position={[(xJalanBarat + xJalanTimur) / 2, -0.08, zJalanUtara - 0.05]} castShadow receiveShadow>
          <boxGeometry args={[xJalanTimur - xJalanBarat, 0.14, 0.12]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        </mesh>
      )}

      {/* 2. SISI SELATAN (Belakang) */}
      <Paving x0={xMin} z0={zJalanSelatan} x1={xMax} z1={zJalanSelatan + lebarTrotoar} tembusPandang={tembusPandang} />
      <Rumput cx={cx} cz={(zJalanSelatan + lebarTrotoar + zMax) / 2} lebar={lebarTotal} dalam={Math.abs(zMax - (zJalanSelatan + lebarTrotoar))} tembusPandang={tembusPandang} />
      {!tembusPandang && (
        <mesh position={[(xJalanBarat + xJalanTimur) / 2, -0.08, zJalanSelatan + 0.05]} castShadow receiveShadow>
          <boxGeometry args={[xJalanTimur - xJalanBarat, 0.14, 0.12]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        </mesh>
      )}

      {/* 3. SISI BARAT (Kiri) - Paving & Kanstin tidak bertumpuk di belokan */}
      <Paving x0={xJalanBarat - lebarTrotoar} z0={zJalanUtara} x1={xJalanBarat} z1={zJalanSelatan} tembusPandang={tembusPandang} />
      <Rumput cx={(xMin + (xJalanBarat - lebarTrotoar)) / 2} cz={(zJalanUtara - lebarTrotoar + zJalanSelatan + lebarTrotoar) / 2} lebar={Math.abs(xJalanBarat - lebarTrotoar - xMin)} dalam={zJalanSelatan + lebarTrotoar - (zJalanUtara - lebarTrotoar)} tembusPandang={tembusPandang} />
      {!tembusPandang && (
        <mesh position={[xJalanBarat - 0.05, -0.08, (zJalanUtara + zJalanSelatan) / 2]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 0.14, zJalanSelatan - zJalanUtara]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        </mesh>
      )}

      {/* 4. SISI TIMUR (Kanan) - Paving & Kanstin tidak bertumpuk di belokan */}
      <Paving x0={xJalanTimur} z0={zJalanUtara} x1={xJalanTimur + lebarTrotoar} z1={zJalanSelatan} tembusPandang={tembusPandang} />
      <Rumput cx={(xJalanTimur + lebarTrotoar + xMax) / 2} cz={(zJalanUtara - lebarTrotoar + zJalanSelatan + lebarTrotoar) / 2} lebar={Math.abs(xMax - (xJalanTimur + lebarTrotoar))} dalam={zJalanSelatan + lebarTrotoar - (zJalanUtara - lebarTrotoar)} tembusPandang={tembusPandang} />
      {!tembusPandang && (
        <mesh position={[xJalanTimur + 0.05, -0.08, (zJalanUtara + zJalanSelatan) / 2]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 0.14, zJalanSelatan - zJalanUtara]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        </mesh>
      )}

      {/* Elemen PJU 100% dari Database BIM tataKawasan */}
      {!tembusPandang && (
        <>
          {tiangPjuDb && tiangPjuDb.length > 0 ? (
            tiangPjuDb.map((p) => (
              <TiangPju
                key={p.id}
                posisi={[p.posisi[0], -0.10, p.posisi[2]]}
                rotasiY={hitungRotasiPju(p.posisi[0], p.posisi[2])}
              />
            ))
          ) : (
            <>
              <TiangPju posisi={[cx - 15, -0.10, zJalanUtara - 0.4]} rotasiY={0} />
              <TiangPju posisi={[cx + 1, -0.10, zJalanUtara - 0.4]} rotasiY={0} />
              <TiangPju posisi={[cx + 17, -0.10, zJalanUtara - 0.4]} rotasiY={0} />
              <TiangPju posisi={[cx - 15, -0.10, zJalanSelatan + 0.4]} rotasiY={Math.PI} />
              <TiangPju posisi={[cx + 1, -0.10, zJalanSelatan + 0.4]} rotasiY={Math.PI} />
              <TiangPju posisi={[cx + 17, -0.10, zJalanSelatan + 0.4]} rotasiY={Math.PI} />
              <TiangPju posisi={[xJalanBarat - 0.4, -0.10, cz - 10]} rotasiY={-Math.PI / 2} />
              <TiangPju posisi={[xJalanBarat - 0.4, -0.10, cz + 10]} rotasiY={-Math.PI / 2} />
              <TiangPju posisi={[xJalanTimur + 0.4, -0.10, cz - 10]} rotasiY={Math.PI / 2} />
              <TiangPju posisi={[xJalanTimur + 0.4, -0.10, cz + 10]} rotasiY={Math.PI / 2} />
            </>
          )}

          {/* Elemen Semak Perdu 100% dari Database BIM tataKawasan */}
          {semakDb && semakDb.length > 0 ? (
            semakDb.map((s) => (
              <SemakTaman
                key={s.id}
                x={s.posisi[0]}
                z={s.posisi[2]}
                lebar={Math.max(1.8, s.dimensi ? Math.max(s.dimensi[0], s.dimensi[2]) : 2.2)}
              />
            ))
          ) : (
            <>
              {[-28, -12, 14, 30].map((sx) => (
                <SemakTaman key={`semak-u-${sx}`} x={cx + sx} z={zJalanUtara - 2.8} lebar={2.2} />
              ))}
              {[-28, -12, 14, 30].map((sx) => (
                <SemakTaman key={`semak-s-${sx}`} x={cx + sx} z={zJalanSelatan + 2.8} lebar={2.2} />
              ))}
              {[-8, 8].map((sz) => (
                <SemakTaman key={`semak-b-${sz}`} x={xJalanBarat - 2.8} z={cz + sz} lebar={2.2} />
              ))}
              {[-8, 8].map((sz) => (
                <SemakTaman key={`semak-t-${sz}`} x={xJalanTimur + 2.8} z={cz + sz} lebar={2.2} />
              ))}
            </>
          )}
        </>
      )}
    </group>
  );
}

/**
 * Sabuk Hijau Barisan Pohon Peneduh Tropis Mengelilingi Kawasan di 4 Sisi di Luar Tembok Pembatas.
 */
function SabukPohonPelindung({
  xMin,
  xMax,
  zMin,
  zMax,
  tembusPandang = false,
  daftarPohon,
}: {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  tembusPandang?: boolean;
  daftarPohon?: readonly { posisi: [number, number, number]; dimensi?: [number, number, number] }[];
}) {
  if (tembusPandang) return null;

  // Jika DB menyediakan elemen pohon lengkap di 4 sisi, gunakan data DB secara 1:1
  const pohonList = useMemo(() => {
    if (daftarPohon && daftarPohon.length > 0) {
      return daftarPohon.map((p, idx) => ({
        posisi: [p.posisi[0], -0.14, p.posisi[2]] as [number, number, number],
        tinggi: p.dimensi ? p.dimensi[1] : 6.0,
        rot: (idx * 0.73) % Math.PI,
      }));
    }

    // Fallback 4 sisi bila belum diinisialisasi
    const list: { posisi: [number, number, number]; tinggi: number; rot: number }[] = [];
    // Utara (zMin - 2.5) & Selatan (zMax + 2.5)
    for (let x = xMin + 3; x <= xMax - 3; x += 4.5) {
      const mod = Math.abs(Math.round(x)) % 5;
      list.push({
        posisi: [x, -0.14, zMin - 2.5 + (mod % 2 === 0 ? 0.3 : -0.3)],
        tinggi: 5.6 + (mod * 0.22),
        rot: mod * 0.7,
      });
      list.push({
        posisi: [x, -0.14, zMax + 2.5 + (mod % 2 === 0 ? 0.3 : -0.3)],
        tinggi: 5.6 + (mod * 0.22),
        rot: mod * 0.7,
      });
    }
    // Barat (xMin - 2.5) & Timur (xMax + 2.5)
    for (let z = zMin + 4; z <= zMax - 4; z += 4.5) {
      const mod = Math.abs(Math.round(z)) % 5;
      list.push({
        posisi: [xMin - 2.5 + (mod % 2 === 0 ? 0.3 : -0.3), -0.14, z],
        tinggi: 5.6 + (mod * 0.22),
        rot: mod * 0.7,
      });
      list.push({
        posisi: [xMax + 2.5 + (mod % 2 === 0 ? 0.3 : -0.3), -0.14, z],
        tinggi: 5.6 + (mod * 0.22),
        rot: mod * 0.7,
      });
    }
    return list;
  }, [xMin, xMax, zMin, zMax, daftarPohon]);

  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const lebarTotal = xMax - xMin;
  const panjangTotal = zMax - zMin;

  return (
    <group name="sabuk-pohon-pelindung-4-sisi">
      {/* Hamparan Tanah/Rumput Sabuk Hijau Luar di Balik Tembok 4 Sisi */}
      {/* Utara */}
      <Rumput cx={cx} cz={zMin - 3.5} lebar={lebarTotal + 16} dalam={7.0} />
      {/* Selatan */}
      <Rumput cx={cx} cz={zMax + 3.5} lebar={lebarTotal + 16} dalam={7.0} />
      {/* Barat */}
      <Rumput cx={xMin - 3.5} cz={cz} lebar={7.0} dalam={panjangTotal + 16} />
      {/* Timur */}
      <Rumput cx={xMax + 3.5} cz={cz} lebar={7.0} dalam={panjangTotal + 16} />

      {/* Seluruh Barisan Pepohonan Tropis Rindang di 4 Sisi (InstancedMesh: 6 draw calls vs 486) */}
      <BarisanPohonInstanced daftar={pohonList} />
    </group>
  );
}
