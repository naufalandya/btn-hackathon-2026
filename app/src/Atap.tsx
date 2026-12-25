/**
 * F011 - Komponen 3D Atap Pelana Rumah Standar Subsidi & Komersial BTN.
 *
 * Konstruksi atap pelana tropis (gable roof) standar PUPR/SNI untuk Rumah Tipe 36:
 * - Kemiringan atap 25-30 derajat optimal untuk curah hujan tropis.
 * - Sopi-sopi (dinding segitiga gunungan bata ringan) di fasad depan & belakang dengan loster ventilasi.
 * - Overstek / teritisan 50 cm di sekeliling kavling untuk melindungi dinding dari tampias hujan.
 * - Bubungan nok genteng setengah lingkaran membujur sepanjang sumbu tengah.
 * - Lisplang tepi keliling kayu jati/GRP warna gelap arsitektural.
 * - Penutup genteng beton/metal pasir modern dengan bayangan realistis.
 * - Mode tembus pandang otomatis saat mode visual jalur MEP aktif.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { teksturGenteng, ulangi } from './texture.ts';

interface AtapRumahProps {
  tembusPandang?: boolean;
}

export function AtapRumah({ tembusPandang = false }: AtapRumahProps) {
  // Dimensi denah tipe 36: X: 0..6 m, Y: 0..6 m, Tinggi dinding: 2.8 m
  // Overstek: 0.5 m -> X: -0.5..6.5, Y: -0.5..6.5
  // Nok tengah: X = 3.0 m, Z = 4.25 m (Three.js: X=3.0, Y=4.25, Z=3.0)
  // Tepi atap: X = -0.5 & 6.5, Z = 2.65 m (Three.js: Y=2.65)
  // Sumbu Three.js: X = denah X, Y = denah Z (tinggi), Z = denah Y (kedalaman)

  const {
    kemiringanRad,
    panjangLereng,
    posisiLerengKiri,
    posisiLerengKanan,
    ukuranLereng,
    rotasiKiri,
    rotasiKanan,
    geometriSopiSopiDepan,
    geometriSopiSopiBelakang,
  } = useMemo(() => {
    const lebarSetengah = 3.5; // dari X=3.0 ke tepi X=-0.5 atau X=6.5
    const tinggiAtap = 1.6;    // 4.25 - 2.65
    const kemiringan = Math.atan2(tinggiAtap, lebarSetengah);
    const lereng = Math.hypot(lebarSetengah, tinggiAtap);
    const panjangY = 7.1; // -0.55 sampai 6.55 (lebar membujur)
    const tebalAtap = 0.055;

    // Sopi-sopi segitiga depan (Z_denah Y = 0)
    const shapeDepan = new THREE.Shape();
    shapeDepan.moveTo(0, 2.8);
    shapeDepan.lineTo(6, 2.8);
    shapeDepan.lineTo(3, 4.2);
    shapeDepan.closePath();

    const geomSopiDepan = new THREE.ExtrudeGeometry(shapeDepan, {
      depth: 0.15,
      bevelEnabled: false,
    });
    // Pindahkan ke Z=0
    geomSopiDepan.translate(0, 0, -0.075);

    // Sopi-sopi belakang (Z_denah Y = 6)
    const shapeBelakang = new THREE.Shape();
    shapeBelakang.moveTo(0, 2.8);
    shapeBelakang.lineTo(6, 2.8);
    shapeBelakang.lineTo(3, 4.2);
    shapeBelakang.closePath();

    const geomSopiBelakang = new THREE.ExtrudeGeometry(shapeBelakang, {
      depth: 0.15,
      bevelEnabled: false,
    });
    geomSopiBelakang.translate(0, 0, 5.925);

    return {
      kemiringanRad: kemiringan,
      panjangLereng: lereng,
      ukuranLereng: [lereng, tebalAtap, panjangY] as [number, number, number],
      posisiLerengKiri: [1.25, 3.45, 3.0] as [number, number, number],
      posisiLerengKanan: [4.75, 3.45, 3.0] as [number, number, number],
      rotasiKiri: [0, 0, kemiringan] as [number, number, number],
      rotasiKanan: [0, 0, -kemiringan] as [number, number, number],
      geometriSopiSopiDepan: geomSopiDepan,
      geometriSopiSopiBelakang: geomSopiBelakang,
    };
  }, []);

  const mapGenteng = useMemo(() => ulangi(teksturGenteng(), 6, 12), []);
  const opasitas = tembusPandang ? 0.15 : 1.0;

  return (
    <group name="atap-bangunan-t36">
      {/* 1. Bidang Atap Sisi Kiri (Barat) Bertekstur Genteng Gelombang */}
      <mesh
        position={posisiLerengKiri}
        rotation={rotasiKiri}
        castShadow={!tembusPandang}
        receiveShadow={!tembusPandang}
      >
        <boxGeometry args={ukuranLereng} />
        <meshStandardMaterial
          color="#e2e8f0"
          map={mapGenteng}
          roughness={0.65}
          metalness={0.12}
          transparent={tembusPandang}
          opacity={opasitas}
          depthWrite={!tembusPandang}
        />
      </mesh>

      {/* 2. Bidang Atap Sisi Kanan (Timur) Bertekstur Genteng Gelombang */}
      <mesh
        position={posisiLerengKanan}
        rotation={rotasiKanan}
        castShadow={!tembusPandang}
        receiveShadow={!tembusPandang}
      >
        <boxGeometry args={ukuranLereng} />
        <meshStandardMaterial
          color="#e2e8f0"
          map={mapGenteng}
          roughness={0.65}
          metalness={0.12}
          transparent={tembusPandang}
          opacity={opasitas}
          depthWrite={!tembusPandang}
        />
      </mesh>

      {/* 3. Bubungan Nok Genteng (Ridge Cap Half-Round) */}
      <mesh position={[3.0, 4.28, 3.0]} rotation={[Math.PI / 2, 0, 0]} castShadow={!tembusPandang}>
        <cylinderGeometry args={[0.09, 0.09, 7.15, 16, 1, false, 0, Math.PI]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.65}
          metalness={0.2}
          transparent={tembusPandang}
          opacity={opasitas}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 4. Dinding Sopi-Sopi Gunungan Segitiga Fasad Depan */}
      <mesh geometry={geometriSopiSopiDepan} castShadow={!tembusPandang} receiveShadow={!tembusPandang}>
        <meshStandardMaterial
          color="#faf8f5"
          roughness={0.88}
          metalness={0.02}
          transparent={tembusPandang}
          opacity={opasitas}
          depthWrite={!tembusPandang}
        />
      </mesh>

      {/* Kisi Loster Ventilasi Segitiga Sopi-Sopi Depan */}
      {!tembusPandang && (
        <group position={[3.0, 3.3, -0.09]}>
          <mesh>
            <circleGeometry args={[0.22, 24]} />
            <meshStandardMaterial color="#382b20" roughness={0.5} />
          </mesh>
          {[-0.08, 0, 0.08].map((y, i) => (
            <mesh key={i} position={[0, y, 0.005]}>
              <boxGeometry args={[0.34, 0.025, 0.01]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. Dinding Sopi-Sopi Gunungan Segitiga Fasad Belakang */}
      <mesh geometry={geometriSopiSopiBelakang} castShadow={!tembusPandang} receiveShadow={!tembusPandang}>
        <meshStandardMaterial
          color="#faf8f5"
          roughness={0.88}
          metalness={0.02}
          transparent={tembusPandang}
          opacity={opasitas}
          depthWrite={!tembusPandang}
        />
      </mesh>

      {/* 6. Lisplang Eaves Perimeter (Kayu / GRP Arsitektural) */}
      {!tembusPandang && (
        <>
          {/* Lisplang Kiri (X = -0.5) */}
          <mesh position={[-0.5, 2.65, 3.0]} castShadow>
            <boxGeometry args={[0.03, 0.16, 7.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          {/* Lisplang Kanan (X = 6.5) */}
          <mesh position={[6.5, 2.65, 3.0]} castShadow>
            <boxGeometry args={[0.03, 0.16, 7.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>

          {/* Lisplang Jurai Miring Depan Sisi Kiri */}
          <mesh position={[1.25, 3.48, -0.52]} rotation={rotasiKiri}>
            <boxGeometry args={[panjangLereng, 0.12, 0.025]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          {/* Lisplang Jurai Miring Depan Sisi Kanan */}
          <mesh position={[4.75, 3.48, -0.52]} rotation={rotasiKanan}>
            <boxGeometry args={[panjangLereng, 0.12, 0.025]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>

          {/* 7. Talang Air Hujan (Rain Gutters) Aluminium Half-Round */}
          {/* Talang Kiri */}
          <mesh position={[-0.54, 2.58, 3.0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 7.1, 16, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.6} side={THREE.DoubleSide} />
          </mesh>
          {/* Talang Kanan */}
          <mesh position={[6.54, 2.58, 3.0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 7.1, 16, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.6} side={THREE.DoubleSide} />
          </mesh>

          {/* 8. Pipa Talang Tegak Turun ke Tanah (Downspout PVC Abu-abu) */}
          <group position={[6.52, 1.25, -0.45]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.035, 0.035, 2.65, 12]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.2} />
            </mesh>
            {/* Klem pipa penahan dinding */}
            {[-0.8, 0, 0.8].map((y, idx) => (
              <mesh key={idx} position={[-0.02, y, 0]}>
                <boxGeometry args={[0.05, 0.03, 0.08]} />
                <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.8} />
              </mesh>
            ))}
            {/* Corong elbow bawah buang ke parit */}
            <mesh position={[-0.04, -1.35, 0]} rotation={[0, 0, Math.PI / 4]}>
              <cylinderGeometry args={[0.038, 0.035, 0.12, 12]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} />
            </mesh>
          </group>
        </>
      )}
    </group>
  );
}
