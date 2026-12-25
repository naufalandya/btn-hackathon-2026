/**
 * Model 3D Realistis untuk Perangkat MEP (Mekanikal, Elektrikal, Plumbing & IoT).
 *
 * Menggantikan bentuk bola/sphere generik dengan objek arsitektural nyata:
 * - kWh Meter & Panel Listrik PLN
 * - Stop Kontak Dinding (Colokan standard Indonesia + Smart Plug)
 * - Saklar Dinding (Rocker switch)
 * - Lampu Plafon Downlight LED
 * - Sensor Gas LPG (MQ-4 dengan grill stainless)
 * - Sensor Suhu & Kelembaban Digital
 * - Smart Door Lock (Keypad digital & tuas)
 * - Sensor Asap Plafon (Smoke detector disc)
 * - Kran Air Dinding (Chrome tap & valve handle)
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Material bersama untuk efisiensi memori & render
const matPutihPlastik = new THREE.MeshStandardMaterial({ color: '#f0f3f6', roughness: 0.35, metalness: 0.05 });
const matAbuPanel = new THREE.MeshStandardMaterial({ color: '#2d333b', roughness: 0.5, metalness: 0.2 });
const matChrome = new THREE.MeshStandardMaterial({ color: '#d0d7de', roughness: 0.2, metalness: 0.85 });
const matHitam = new THREE.MeshStandardMaterial({ color: '#161b22', roughness: 0.6, metalness: 0.1 });
const matKuningan = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.3, metalness: 0.7 });

/** kWh Meter & Panel MCB PLN Realistis */
export function ModelKwhMeter({ warnaStatus, terpilih }: { warnaStatus: string; terpilih?: boolean }) {
  return (
    <group>
      {/* Kotak Bodi Meteran */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 0.32, 0.12]} />
        <primitive object={matAbuPanel} />
      </mesh>
      {/* Jendela Kaca LCD Display */}
      <mesh position={[0, 0.06, 0.062]}>
        <boxGeometry args={[0.15, 0.08, 0.005]} />
        <meshStandardMaterial color="#091824" roughness={0.1} metalness={0.8} />
      </mesh>
      {/* Angka LCD Glow */}
      <mesh position={[0, 0.06, 0.065]}>
        <planeGeometry args={[0.13, 0.05]} />
        <meshBasicMaterial color="#58a6ff" />
      </mesh>
      {/* Tombol Keypad Prabayar */}
      <mesh position={[0, -0.04, 0.062]}>
        <boxGeometry args={[0.14, 0.07, 0.008]} />
        <primitive object={matHitam} />
      </mesh>
      {/* Tuas MCB Miniatur */}
      <mesh position={[0.05, -0.11, 0.065]}>
        <boxGeometry args={[0.025, 0.04, 0.02]} />
        <meshStandardMaterial color="#e8453c" roughness={0.4} />
      </mesh>
      {/* LED Indikator Status Pulsa / Daya */}
      <mesh position={[-0.05, -0.11, 0.065]}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshStandardMaterial color={warnaStatus} emissive={warnaStatus} emissiveIntensity={terpilih ? 1.5 : 0.8} />
      </mesh>
      {/* Penutup Segel Bawah */}
      <mesh position={[0, -0.135, 0.061]}>
        <boxGeometry args={[0.18, 0.04, 0.01]} />
        <primitive object={matAbuPanel} />
      </mesh>
    </group>
  );
}

/** Stop Kontak Dinding Realistis (Colokan 2 Pin + Pin Grounding) */
export function ModelStopKontak({
  denganSmartPlug,
  warnaStatus,
}: {
  denganSmartPlug?: boolean;
  warnaStatus?: string;
}) {
  return (
    <group>
      {/* Pelat Dinding (Faceplate) */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.09, 0.015]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Cekungan Lubang Soket */}
      <mesh position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.004, 16]} />
        <primitive object={matHitam} />
      </mesh>
      {/* Lubang Pin 1 & 2 */}
      <mesh position={[-0.01, 0, 0.01]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.005, 8]} />
        <primitive object={matHitam} />
      </mesh>
      <mesh position={[0.01, 0, 0.01]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.005, 8]} />
        <primitive object={matHitam} />
      </mesh>
      {/* Strip Grounding Samping */}
      <mesh position={[0, 0.02, 0.008]}>
        <boxGeometry args={[0.006, 0.004, 0.004]} />
        <primitive object={matKuningan} />
      </mesh>
      <mesh position={[0, -0.02, 0.008]}>
        <boxGeometry args={[0.006, 0.004, 0.004]} />
        <primitive object={matKuningan} />
      </mesh>

      {/* Smart Plug Adaptor Tambahan bila terpasang */}
      {denganSmartPlug && (
        <group position={[0, 0, 0.035]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.028, 0.045, 20]} />
            <primitive object={matPutihPlastik} />
          </mesh>
          {/* Cincin LED Status Smart Plug */}
          <mesh position={[0, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.024, 0.029, 24]} />
            <meshStandardMaterial
              color={warnaStatus ?? '#4aa3df'}
              emissive={warnaStatus ?? '#4aa3df'}
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Saklar Dinding (Wall Switch Plate) */
export function ModelSaklar({ warnaStatus }: { warnaStatus?: string } = {}) {
  return (
    <group>
      {/* Pelat Dinding */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.09, 0.014]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Bingkai Tombol */}
      <mesh position={[0, 0, 0.008]}>
        <boxGeometry args={[0.045, 0.065, 0.004]} />
        <primitive object={matHitam} />
      </mesh>
      {/* Tuas Rocker Switch Miring */}
      <mesh position={[0, 0, 0.012]} rotation={[0.15, 0, 0]}>
        <boxGeometry args={[0.038, 0.058, 0.006]} />
        <primitive object={matPutihPlastik} />
      </mesh>
    </group>
  );
}

/** Lampu Plafon LED Downlight */
export function ModelLampuPlafon({ warna = '#fff2cf' }: { warna?: string }) {
  return (
    <group>
      {/* Bezel Ring Luar */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.02, 24]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Ring Logam Chrome */}
      <mesh position={[0, -0.011, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.105, 24]} />
        <primitive object={matChrome} />
      </mesh>
      {/* Lensa Kaca Emisif Lampu */}
      <mesh position={[0, -0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.08, 24]} />
        <meshStandardMaterial
          color={warna}
          emissive={warna}
          emissiveIntensity={1.2}
          roughness={0.1}
        />
      </mesh>
      {/* Cahaya Lembut Terarah ke Bawah */}
      <pointLight position={[0, -0.2, 0]} intensity={0.45} distance={3.5} color={warna} decay={2} />
    </group>
  );
}

/** Sensor Gas LPG (MQ-4 Solenoid) */
export function ModelSensorGas({ warnaStatus }: { warnaStatus: string }) {
  return (
    <group>
      {/* Bodi Casing Sensor */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.11, 0.15, 0.045]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Grill Logam Sensor Gas Bulat */}
      <mesh position={[0, 0.025, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.012, 18]} />
        <primitive object={matChrome} />
      </mesh>
      <mesh position={[0, 0.025, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.028, 18]} />
        <primitive object={matHitam} />
      </mesh>
      {/* Lubang Suara Alarm Buzzer */}
      <mesh position={[0, -0.035, 0.023]}>
        <boxGeometry args={[0.04, 0.015, 0.002]} />
        <primitive object={matHitam} />
      </mesh>
      {/* LED Indikator Daya & Bahaya Gas */}
      <mesh position={[-0.03, -0.05, 0.024]}>
        <sphereGeometry args={[0.006, 8, 8]} />
        <meshStandardMaterial color={warnaStatus} emissive={warnaStatus} emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0.03, -0.05, 0.024]}>
        <sphereGeometry args={[0.006, 8, 8]} />
        <meshStandardMaterial color="#3fb950" emissive="#3fb950" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

/** Sensor Suhu & Kelembaban Digital Wall Mount */
export function ModelSensorSuhu({ warnaStatus }: { warnaStatus: string }) {
  return (
    <group>
      {/* Casing Segi Empat Minimalis */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.09, 0.025]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Layar Digital LCD Mini */}
      <mesh position={[0, 0.008, 0.013]}>
        <boxGeometry args={[0.065, 0.045, 0.002]} />
        <meshStandardMaterial color="#0d1b2a" roughness={0.2} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.008, 0.015]}>
        <planeGeometry args={[0.058, 0.038]} />
        <meshBasicMaterial color="#79c0ff" />
      </mesh>
      {/* LED Status Lingkungan */}
      <mesh position={[0, -0.03, 0.014]}>
        <sphereGeometry args={[0.005, 8, 8]} />
        <meshStandardMaterial color={warnaStatus} emissive={warnaStatus} emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

/** Sensor Asap Plafon (Smoke Detector) */
export function ModelSensorAsap({ warnaStatus }: { warnaStatus: string }) {
  return (
    <group>
      {/* Casing Piringan Plafon */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.095, 0.032, 24]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Kisi Ventilasi Masuk Asap */}
      <mesh position={[0, -0.018, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.008, 24]} />
        <primitive object={matHitam} />
      </mesh>
      {/* Tombol Uji / Test Button */}
      <mesh position={[0, -0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.004, 16]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* LED Berkedip Asap */}
      <mesh position={[0.04, -0.02, 0]}>
        <sphereGeometry args={[0.006, 8, 8]} />
        <meshStandardMaterial color={warnaStatus} emissive={warnaStatus} emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

/** Smart Door Lock Elektronik */
export function ModelSmartLock({ terbuka }: { terbuka?: boolean }) {
  return (
    <group>
      {/* Pelat Kunci Luar Metal Hitam */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.075, 0.28, 0.028]} />
        <meshStandardMaterial color="#1a1e24" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Layar Sentuh Keypad Digital Angka */}
      <mesh position={[0, 0.065, 0.015]}>
        <planeGeometry args={[0.055, 0.09]} />
        <meshStandardMaterial
          color="#06090f"
          emissive={terbuka ? '#3fb950' : '#4aa3df'}
          emissiveIntensity={0.5}
        />
      </mesh>
      {/* Sensor Sidik Jari */}
      <mesh position={[0, -0.015, 0.016]}>
        <circleGeometry args={[0.012, 16]} />
        <primitive object={matChrome} />
      </mesh>
      {/* Gagang Tuas Pintu Logam Modern */}
      <group position={[0.02, -0.06, 0.035]} rotation={[0, 0, terbuka ? 0.35 : 0]}>
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.035, 12]} />
          <primitive object={matChrome} />
        </mesh>
        <mesh position={[-0.06, 0, 0.016]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 0.12, 12]} />
          <primitive object={matChrome} />
        </mesh>
      </group>
    </group>
  );
}

/** Kran Air Dinding Logam (Faucet Tap & Handle) */
export function ModelKranAir() {
  return (
    <group>
      {/* Flange Penutup Dinding */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.01, 16]} />
        <primitive object={matChrome} />
      </mesh>
      {/* Pipa Horizontal Kran */}
      <mesh position={[0, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.08, 12]} />
        <primitive object={matChrome} />
      </mesh>
      {/* Moncong Cucur Kran Menghadap ke Bawah */}
      <mesh position={[0, -0.025, 0.08]}>
        <cylinderGeometry args={[0.011, 0.013, 0.045, 12]} />
        <primitive object={matChrome} />
      </mesh>
      {/* Tuas / Putaran Kran Silang */}
      <mesh position={[0, 0.025, 0.06]}>
        <cylinderGeometry args={[0.007, 0.007, 0.025, 8]} />
        <primitive object={matChrome} />
      </mesh>
      <mesh position={[0, 0.038, 0.06]}>
        <boxGeometry args={[0.048, 0.01, 0.012]} />
        <primitive object={matChrome} />
      </mesh>
    </group>
  );
}

/** Tandon Air (Toren / Water Tank) di Atap Rumah */
export function ModelTandonAir({ kapasitasLiter = 500 }: { kapasitasLiter?: number }) {
  // Ukuran toren standar 500 Liter: diameter 0.82m (radius 0.41m), tinggi 1.15m
  const radius = 0.41;
  const tinggi = 1.15;
  const tinggiKaki = 0.35; // Dudukan menara besi siku di atas dak

  return (
    <group name="tandon-air-atap">
      {/* 1. Rangka Menara Kaki Toren Besi Siku Hollow */}
      <group position={[0, tinggiKaki / 2, 0]}>
        {/* 4 Tiang Kaki Siku */}
        {[-0.32, 0.32].map((x) =>
          [-0.32, 0.32].map((z) => (
            <mesh key={`kaki-${x}-${z}`} position={[x, 0, z]}>
              <boxGeometry args={[0.04, tinggiKaki, 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
            </mesh>
          ))
        )}
        {/* Palang Horisontal Atas & Bawah */}
        <mesh position={[0, tinggiKaki / 2 - 0.02, 0]}>
          <boxGeometry args={[0.68, 0.03, 0.68]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, -tinggiKaki / 2 + 0.04, 0]}>
          <boxGeometry args={[0.68, 0.03, 0.68]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
        </mesh>
        {/* Pelat Landasan Dudukan Tangki */}
        <mesh position={[0, tinggiKaki / 2 + 0.01, 0]}>
          <cylinderGeometry args={[radius * 0.95, radius * 0.95, 0.02, 24]} />
          <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.4} />
        </mesh>
      </group>

      {/* 2. Bodi Silinder Tangki Toren Air Oranye Polyethylene */}
      <group position={[0, tinggiKaki + tinggi / 2, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, tinggi, 24]} />
          <meshStandardMaterial color="#ea580c" roughness={0.32} metalness={0.08} />
        </mesh>
        {/* Rusuk-rusuk Penguat Melingkar (Reinforcing Ribs) */}
        {[-0.35, -0.1, 0.15, 0.4].map((y, i) => (
          <mesh key={`rib-${i}`} position={[0, y, 0]}>
            <torusGeometry args={[radius + 0.008, 0.014, 8, 24]} />
            <meshStandardMaterial color="#c2410c" roughness={0.3} metalness={0.1} />
          </mesh>
        ))}
        {/* Kubah Tutup Ulir Atas Tangki */}
        <mesh position={[0, tinggi / 2 + 0.05, 0]}>
          <cylinderGeometry args={[0.24, 0.26, 0.1, 20]} />
          <meshStandardMaterial color="#c2410c" roughness={0.4} />
        </mesh>
        <mesh position={[0, tinggi / 2 + 0.11, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
        {/* Otomatis Radar Pelampung ST-70AB (Kotak Oranye + Switch) */}
        <group position={[0.16, tinggi / 2 + 0.08, 0.1]}>
          <mesh>
            <boxGeometry args={[0.07, 0.08, 0.07]} />
            <meshStandardMaterial color="#fb923c" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.02, 10]} />
            <meshStandardMaterial color="#0284c7" />
          </mesh>
          {/* Kabel Sensor Otomatis */}
          <mesh position={[-0.03, 0.02, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.12, 6]} />
            <meshStandardMaterial color="#090d16" />
          </mesh>
        </group>
        {/* Stop Kran Ball Valve PVC Outlet Bawah */}
        <group position={[radius - 0.02, -tinggi / 2 + 0.08, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.022, 0.022, 0.08, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.016, 0.03, 0.06]} />
            <meshStandardMaterial color="#dc2626" roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Septic Tank 2 Kompartemen Bawah Tanah & Tutup Manhole */
export function ModelSepticTank({ volumeM3 = 1.2 }: { volumeM3?: number }) {
  return (
    <group name="septic-tank-bawah-tanah">
      {/* 1. Bodi Tangki Beton 2 Kompartemen Tertanam di Bawah Tanah (z < 0) */}
      <group position={[0, -0.65, 0]}>
        {/* Kotak Tangki Beton Utama */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.7, 1.1, 1.2]} />
          <meshStandardMaterial color="#475569" roughness={0.92} metalness={0.05} />
        </mesh>
        {/* Dinding Sekat Baffle di Tengah */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.08, 0.95, 1.16]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
        {/* Pipa Transfer Antar Kompartemen */}
        <mesh position={[0, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.22, 12]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
        </mesh>
      </group>

      {/* 2. Dua Tutup Manhole Besi Cor di Permukaan Tanah */}
      {[-0.45, 0.45].map((x, idx) => (
        <group key={`manhole-${idx}`} position={[x, -0.01, 0]}>
          {/* Bingkai Cincin Manhole */}
          <mesh rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.29, 0.31, 0.03, 20]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
          </mesh>
          {/* Tutup Pelat Besi Cor dengan Handle Cincin */}
          <mesh position={[0, 0.018, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.02, 20]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <torusGeometry args={[0.04, 0.007, 6, 12]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 3. Pipa Ventilasi Hawa (Vent Stack T-Pipe) di Atas Permukaan Tanah */}
      <group position={[0.7, 0.25, 0.45]}>
        {/* Pipa Tegak */}
        <mesh>
          <cylinderGeometry args={[0.03, 0.03, 0.55, 12]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
        </mesh>
        {/* Pipa T Pelindung Hawa di Ujung Atas */}
        <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.16, 12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/** Sumur Air Gali / Bor Bawah Tanah & Pompa Air */
export function ModelSumurAir() {
  return (
    <group name="sumur-air-bawah-tanah">
      {/* 1. Dinding Cincin Sumur Gali Beton Menembus ke Bawah Tanah (z=-2.2m s/d +0.25m) */}
      <group position={[0, -0.9, 0]}>
        {/* Cincin Beton Sumur Luar */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.55, 2.3, 24, 1, true]} />
          <meshStandardMaterial color="#64748b" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        {/* Dasar Sumur */}
        <mesh position={[0, -1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.55, 24]} />
          <meshStandardMaterial color="#334155" roughness={0.95} />
        </mesh>
        {/* Permukaan Air Bersih di Dalam Sumur (z=-1.7m) */}
        <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.52, 24]} />
          <meshStandardMaterial
            color="#0284c7"
            emissive="#0369a1"
            emissiveIntensity={0.3}
            roughness={0.08}
            metalness={0.4}
          />
        </mesh>
        {/* Pipa Isap Turun ke Air Sumur + Foot Valve Saringan Kuningan */}
        <group position={[0.2, -0.3, 0]}>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.4, 12]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
          </mesh>
          <mesh position={[0, -1.02, 0]}>
            <cylinderGeometry args={[0.038, 0.032, 0.1, 12]} />
            <meshStandardMaterial color="#d4a359" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      </group>

      {/* 2. Bibir Pelindung Sumur di Permukaan Tanah */}
      <group position={[0, 0.14, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.58, 0.58, 0.28, 24, 1, true]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {/* Tutup Separuh Beton Pengaman */}
        <mesh position={[0, 0.14, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.58, 24, 0, Math.PI]} />
          <meshStandardMaterial color="#475569" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 3. Mesin Pompa Air Semi-Jet (Warna Hijau Dab/Wasser) */}
      <group position={[0.7, 0.05, 0]}>
        {/* Landasan Beton Pompa */}
        <mesh position={[0, -0.05, 0]}>
          <boxGeometry args={[0.34, 0.08, 0.28]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.9} />
        </mesh>
        {/* Bodi Motor Pompa Air Listrik */}
        <mesh position={[0, 0.09, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.22, 16]} />
          <meshStandardMaterial color="#15803d" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Rumah Impeller / Casing Depan */}
        <mesh position={[-0.13, 0.09, 0]}>
          <boxGeometry args={[0.08, 0.15, 0.14]} />
          <meshStandardMaterial color="#166534" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Tabung Pressure Tank Otomatis Mini */}
        <mesh position={[0, 0.22, 0]} castShadow>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshStandardMaterial color="#dc2626" roughness={0.3} metalness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * AC Split Unit Indoor Wall-Mounted (1/2 PK - 1 PK SNI)
 * Lengkap dengan louver ayun, display suhu 24°C cyan glow, indikator daya hijau,
 * dan sambungan pipa refrigeran / drainase kondensasi belakang.
 */
export function ModelAcIndoor({ menyala = true }: { menyala?: boolean }) {
  return (
    <group name="ac-indoor-unit">
      {/* 1. Bodi Casing Utama AC Putih Aerodinamis */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.28, 0.22]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Kisi Masuk Udara Atas (Intake Grille) */}
      <mesh position={[0, 0.138, 0.02]}>
        <boxGeometry args={[0.74, 0.015, 0.16]} />
        <primitive object={matAbuPanel} />
      </mesh>
      {/* 2. Kisi / Flap Louver Buang Udara Dingin Bawah */}
      <group position={[0, -0.11, 0.08]} rotation={[0.35, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.76, 0.045, 0.015]} />
          <primitive object={matPutihPlastik} />
        </mesh>
      </group>
      {/* 3. Panel Digital Suhu Tersembunyi (Hidden Display 24°C) */}
      {menyala && (
        <group position={[0.22, 0.02, 0.112]}>
          <mesh>
            <planeGeometry args={[0.07, 0.035]} />
            <meshBasicMaterial color="#0284c7" transparent opacity={0.85} />
          </mesh>
          {/* LED Titik Suhu / Power */}
          <mesh position={[0.05, -0.05, 0]}>
            <sphereGeometry args={[0.004, 8, 8]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.5} />
          </mesh>
        </group>
      )}
      {/* 4. Soket / Sleeve Dinding Tembusan Belakang */}
      <mesh position={[-0.28, -0.06, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.05, 14]} />
        <primitive object={matPutihPlastik} />
      </mesh>
    </group>
  );
}

/**
 * Unit Outdoor Kompresor AC (Condenser Box)
 * Casing logam anti karat, kipas kondensor aksial, pelindung kawat ram,
 * dan katup service tembaga/kuningan untuk pipa refrigeran.
 */
export function ModelAcOutdoor() {
  return (
    <group name="ac-outdoor-unit">
      {/* Bodi Logam Utama */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.52, 0.28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* Kaki Karet Peredam Getaran di Bawah */}
      {[-0.24, 0.24].map((x, i) => (
        <mesh key={i} position={[x, -0.27, 0]}>
          <boxGeometry args={[0.09, 0.035, 0.24]} />
          <primitive object={matHitam} />
        </mesh>
      ))}
      {/* Cekungan Kipas Kondensor Depan */}
      <mesh position={[-0.1, 0, 0.141]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.015, 24]} />
        <primitive object={matAbuPanel} />
      </mesh>
      {/* Kisi Kawat Pelindung Kipas (Grille) */}
      <mesh position={[-0.1, 0, 0.148]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.17, 0.007, 8, 24]} />
        <primitive object={matHitam} />
      </mesh>
      <mesh position={[-0.1, 0, 0.148]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.11, 0.006, 8, 24]} />
        <primitive object={matHitam} />
      </mesh>
      {/* 3 Bilah Kipas di Balik Ram */}
      <group position={[-0.1, 0, 0.13]}>
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((rad, idx) => (
          <mesh key={idx} rotation={[0, 0, rad]}>
            <boxGeometry args={[0.04, 0.16, 0.008]} />
            <primitive object={matHitam} />
          </mesh>
        ))}
      </group>
      {/* Katup Kuningan Service Valve Refrigeran (Sisi Kanan) */}
      <group position={[0.32, -0.12, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.014, 0.014, 0.06, 10]} />
          <primitive object={matKuningan} />
        </mesh>
        <mesh position={[0.03, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 0.05, 10]} />
          <primitive object={matKuningan} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Kipas Angin Plafon 3 Baling-Baling Modern (Ceiling Fan)
 * Dilengkapi drop rod, canopy mangkuk plafon, lampu kubah tengah,
 * serta animasi putaran baling-baling halus.
 */
export function ModelKipasPlafon() {
  const refBaling = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (refBaling.current) {
      refBaling.current.rotation.y += delta * 4.5;
    }
  });

  return (
    <group name="kipas-angin-plafon">
      {/* Mangkuk Kanopi Dudukan Plafon */}
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.07, 0.06, 18]} />
        <primitive object={matPutihPlastik} />
      </mesh>
      {/* Tiang Gantungan (Drop Rod) */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.14, 12]} />
        <primitive object={matChrome} />
      </mesh>
      {/* Rumah Motor Dinamo Tengah */}
      <mesh position={[0, -0.04, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.08, 24]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
      </mesh>
      {/* Lampu Kubah Tengah Bawah */}
      <mesh position={[0, -0.082, 0]}>
        <sphereGeometry args={[0.065, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fef08a" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>

      {/* Rombongan 3 Baling-Baling Berputar */}
      <group ref={refBaling} position={[0, -0.035, 0]}>
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((sudut, idx) => (
          <group key={idx} rotation={[0, sudut, 0]}>
            {/* Lengan Besi Penyangga */}
            <mesh position={[0.12, 0, 0]} rotation={[0, 0, 0]}>
              <boxGeometry args={[0.14, 0.012, 0.025]} />
              <primitive object={matChrome} />
            </mesh>
            {/* Bilah Daun Kipas Aerodinamis Miring */}
            <mesh position={[0.34, 0, 0]} rotation={[0.12, 0, 0]} castShadow>
              <boxGeometry args={[0.38, 0.008, 0.11]} />
              <meshStandardMaterial color="#334155" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
