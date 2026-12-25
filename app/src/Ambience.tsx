/**
 * Pencahayaan, Langit 3D (Sky Dome), Matahari Nyata, dan Awan Tropis Berarak.
 * 100% Prosedural tanpa CDN (100% offline-first).
 * Menghasilkan atmosfer tropis alami: langit cerah bergradasi Rayleigh,
 * piringan matahari bersinar dengan halo korona keemasan, awan kumulus melayang halus,
 * serta bayangan arsitektural tajam lembut pada 60 FPS stabil.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import * as THREE from 'three';

// Vektor arah sinar matahari pagi tropis (~9:30 WIB, elevasi ~48 deg)
const ARAH_MATAHARI_NORMAL = new THREE.Vector3(14, 20, 11).normalize();
const JARAK_MATAHARI = 135;
const POSISI_MATAHARI: [number, number, number] = [
  3 + ARAH_MATAHARI_NORMAL.x * JARAK_MATAHARI,
  ARAH_MATAHARI_NORMAL.y * JARAK_MATAHARI,
  3 + ARAH_MATAHARI_NORMAL.z * JARAK_MATAHARI,
];

// Posisi lampu directional sejajar arah matahari untuk resolusi bayangan optimal
const POSISI_LAMPU_MATAHARI: [number, number, number] = [
  3 + ARAH_MATAHARI_NORMAL.x * 45,
  ARAH_MATAHARI_NORMAL.y * 45,
  3 + ARAH_MATAHARI_NORMAL.z * 45,
];

/**
 * Tekstur pendaran korona halo matahari (solar flare glow).
 */
function buatTeksturCoronaMatahari(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.12, 'rgba(255, 250, 220, 0.95)');
  g.addColorStop(0.32, 'rgba(254, 240, 138, 0.6)');
  g.addColorStop(0.65, 'rgba(253, 186, 116, 0.22)');
  g.addColorStop(1.0, 'rgba(251, 146, 60, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Piringan Matahari 3D bercahaya dengan korona halo.
 */
function PiringanMatahari({ posisi }: { posisi: [number, number, number] }) {
  const coronaTex = useMemo(() => buatTeksturCoronaMatahari(), []);
  const refGlow = useRef<THREE.Mesh>(null);
  const refFlare = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  useEffect(() => {
    return () => {
      coronaTex.dispose();
    };
  }, [coronaTex]);

  useFrame((state) => {
    if (refGlow.current) {
      refGlow.current.lookAt(camera.position);
    }
    if (refFlare.current) {
      refFlare.current.lookAt(camera.position);
      // Denyut halus korona matahari
      const s = 1.0 + Math.sin(state.clock.elapsedTime * 1.5) * 0.04;
      refFlare.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={posisi} name="matahari-langit">
      {/* 1. Inti piringan matahari (Ultra-bright white core) */}
      <mesh>
        <sphereGeometry args={[2.8, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* 2. Pendaran korona halo matahari (Billboard selalu menghadap kamera) */}
      <mesh ref={refFlare}>
        <planeGeometry args={[24, 24]} />
        <meshBasicMaterial
          map={coronaTex}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3. Cincin aura keemasan sekunder */}
      <mesh ref={refGlow}>
        <planeGeometry args={[44, 44]} />
        <meshBasicMaterial
          map={coronaTex}
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/**
 * Gumpalan Awan Kumulus Tropis Prosedural Ringan.
 */
interface DataAwan {
  x: number;
  y: number;
  z: number;
  skala: number;
  kecepatan: number;
}

const DAFTAR_AWAN_AWAL: DataAwan[] = [
  { x: -55, y: 38, z: -40, skala: 1.2, kecepatan: 0.35 },
  { x: -20, y: 44, z: -65, skala: 1.5, kecepatan: 0.42 },
  { x: 25, y: 40, z: -30, skala: 1.1, kecepatan: 0.38 },
  { x: 60, y: 46, z: -50, skala: 1.4, kecepatan: 0.45 },
  { x: -70, y: 42, z: 20, skala: 1.3, kecepatan: 0.32 },
  { x: -35, y: 36, z: 45, skala: 1.0, kecepatan: 0.40 },
  { x: 15, y: 45, z: 35, skala: 1.6, kecepatan: 0.36 },
  { x: 50, y: 39, z: 60, skala: 1.2, kecepatan: 0.44 },
  { x: 80, y: 43, z: 10, skala: 1.3, kecepatan: 0.39 },
];

function GumpalanAwan({ skala = 1 }: { skala?: number }) {
  return (
    <group scale={skala}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[4.2, 7, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} transparent opacity={0.88} depthWrite={false} />
      </mesh>
      <mesh position={[3.0, -0.3, 0.4]}>
        <sphereGeometry args={[3.4, 7, 7]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.95} transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh position={[-2.8, -0.4, -0.3]}>
        <sphereGeometry args={[3.2, 7, 7]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.95} transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh position={[1.0, 1.4, -0.4]}>
        <sphereGeometry args={[2.9, 7, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} transparent opacity={0.90} depthWrite={false} />
      </mesh>
      <mesh position={[-1.2, 1.1, 0.3]}>
        <sphereGeometry args={[2.6, 7, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} transparent opacity={0.90} depthWrite={false} />
      </mesh>
    </group>
  );
}

function BarisanAwanTropis() {
  const grupAwanRef = useRef<THREE.Group>(null);
  const dataAwan = useRef<DataAwan[]>(DAFTAR_AWAN_AWAL.map((a) => ({ ...a })));

  useFrame((_, delta) => {
    if (!grupAwanRef.current) return;
    const anak = grupAwanRef.current.children;
    for (let i = 0; i < anak.length; i++) {
      const obj = anak[i];
      const d = dataAwan.current[i];
      if (!obj || !d) continue;
      obj.position.x += delta * d.kecepatan * 3.5;
      if (obj.position.x > 110) {
        obj.position.x = -110;
      }
    }
  });

  return (
    <group ref={grupAwanRef} name="barisan-awan-tropis">
      {dataAwan.current.map((a, i) => (
        <group key={`awan-${i}`} position={[a.x, a.y, a.z]}>
          <GumpalanAwan skala={a.skala} />
        </group>
      ))}
    </group>
  );
}

export function Ambience() {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.12;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap; // Native GPU PCF soft shadow
    scene.background = new THREE.Color('#93c5fd'); // Latar langit biru cerah
  }, [gl, scene]);

  return (
    <>
      {/* 1. Langit 3D Atmosferik Tropis (Preetham Scattering Shader) */}
      <Sky
        distance={450}
        sunPosition={POSISI_MATAHARI}
        turbidity={6.5}
        rayleigh={0.62}
        mieCoefficient={0.0035}
        mieDirectionalG={0.82}
      />

      {/* 2. Piringan Matahari Bersinar Nyata & Korona Halo di Langit */}
      <PiringanMatahari posisi={POSISI_MATAHARI} />

      {/* 3. Awan Kumulus Tropis Melayang Halus di Ketinggian */}
      <BarisanAwanTropis />

      {/* 4. Cahaya Hemisfer Langit ke Tanah */}
      <hemisphereLight args={['#e0f2fe', '#64748b', 0.85]} />

      {/* 5. Sinar Matahari Utama (Directional Light dengan Bayangan Tajam Lembut) */}
      <directionalLight
        position={POSISI_LAMPU_MATAHARI}
        target-position={[3, 1, 3]}
        intensity={1.85}
        color="#fffdf5"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00004}
        shadow-normalBias={0.035}
        shadow-camera-near={5}
        shadow-camera-far={85}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
      />

      {/* 6. Fill Light Sejuk dari Langit untuk Bayangan Teritisan Atap */}
      <directionalLight position={[-14, 18, -12]} intensity={0.45} color="#bfdbfe" />

      {/* 7. Pantulan Lembut Tanah & Lansekap untuk Bagian Bawah Kanopi */}
      <directionalLight position={[0, -6, 2]} intensity={0.12} color="#f8fafc" />
    </>
  );
}
