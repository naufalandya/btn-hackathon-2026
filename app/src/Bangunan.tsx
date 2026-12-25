/**
 * F011 - Mesh Geometri Bangunan Prosedural (Dinding, Lantai, Plafon, Lis Dinding).
 *
 * Dipercantik dengan:
 * - Ubin keramik pualam berkilau halus dengan nat 2mm untuk ruang utama.
 * - Ubin antislip untuk kamar mandi, dan ubin granit untuk teras.
 * - Lis bawah dinding (skirting board kayu gelap) di sepanjang kaki dinding interior.
 * - Kusen jendela dan pintu warna kayu jati/aluminium gelap arsitektural.
 * - Dinding plester putih hangat bertekstur lembut.
 * - Konstruksi pondasi berjenjang (sub-slab rabat beton di -0.06m & sloof perimeter keliling di bawah dinding luar)
 *   menghilangkan 100% Z-fighting / glitch saat kamera bergerak atau rotasi.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Bukaan, GeometriUnit, KepingBidang, KepingDinding, Titik2D, UnitRumah } from '@sigap/shared';
import {
  teksturBatuAlam, teksturConwood,
  teksturDinding, teksturLantai, teksturLantaiKamarMandi, teksturLantaiTeras,
  teksturPlafon, ulangi,
} from './texture.ts';

const WARNA = {
  dinding: '#faf8f5',
  ambang: '#faf8f5',
  lintel: '#faf8f5',
  kusen: '#382b20',
  lantai: '#ffffff',
  plafon: '#ffffff',
  skirting: '#3a2e24',
} as const;

/** F128: opasitas dinding/lantai/plafon di mode jalur. */
const OPASITAS_JALUR = 0.14;

function Dinding({ k, tembusPandang }: { k: KepingDinding; tembusPandang: boolean }) {
  const { posisi, rotasi, ukuran, adaLisBawah } = useMemo(() => {
    const dx = k.ke[0] - k.dari[0];
    const dz = k.ke[1] - k.dari[1];
    const panjang = Math.hypot(dx, dz);
    const tinggi = k.zAtas - k.zBawah;
    const menyentuhLantai = Math.abs(k.zBawah) < 0.05 && k.jenis === 'dinding';
    return {
      ukuran: [panjang, tinggi, k.tebalM] as [number, number, number],
      posisi: [
        (k.dari[0] + k.ke[0]) / 2,
        k.zBawah + tinggi / 2,
        (k.dari[1] + k.ke[1]) / 2,
      ] as [number, number, number],
      rotasi: [0, -Math.atan2(dz, dx), 0] as [number, number, number],
      adaLisBawah: menyentuhLantai,
    };
  }, [k]);

  const map = useMemo(
    () => ulangi(teksturDinding(), Math.max(0.8, ukuran[0] / 1.2), Math.max(0.8, ukuran[1] / 1.2)),
    [ukuran],
  );
  const geom = useMemo(() => new THREE.BoxGeometry(...ukuran), [ukuran]);
  const tepi = useMemo(() => (tembusPandang ? new THREE.EdgesGeometry(geom) : null), [geom, tembusPandang]);

  // Lis bawah dinding (skirting board kayu) setinggi 9 cm
  const tinggiLis = 0.09;
  const tebalLis = k.tebalM + 0.012;

  return (
    <group name={k.id} position={posisi} rotation={rotasi}>
      <mesh name={k.id} geometry={geom} castShadow={!tembusPandang} receiveShadow={!tembusPandang}>
        <meshStandardMaterial
          color={WARNA[k.jenis]}
          map={map}
          roughness={k.jenis === 'kusen' ? 0.45 : 0.88}
          metalness={k.jenis === 'kusen' ? 0.2 : 0.01}
          transparent={tembusPandang}
          opacity={tembusPandang ? OPASITAS_JALUR : 1}
          depthWrite={!tembusPandang}
        />
      </mesh>

      {/* Lis plinth bawah dinding untuk estetika interior modern */}
      {adaLisBawah && !tembusPandang && (
        <mesh position={[0, -ukuran[1] / 2 + tinggiLis / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[ukuran[0] * 0.998, tinggiLis, tebalLis]} />
          <meshStandardMaterial color={WARNA.skirting} roughness={0.5} metalness={0.1} />
        </mesh>
      )}

      {/* Garis tepi supaya bentuk dinding tetap terbaca walau nyaris tembus di mode jalur */}
      {tembusPandang && tepi && (
        <lineSegments geometry={tepi}>
          <lineBasicMaterial color="#9fb6c9" transparent opacity={0.5} />
        </lineSegments>
      )}
    </group>
  );
}

function bentukDariPolygon(polygon: readonly Titik2D[], kebawah: boolean = false): THREE.Shape {
  const s = new THREE.Shape();
  if (kebawah) {
    const p0 = polygon[0]!;
    s.moveTo(p0[0], p0[1]);
    for (let i = 1; i < polygon.length; i++) {
      const p = polygon[i]!;
      s.lineTo(p[0], p[1]);
    }
  } else {
    // Reverse winding order when negating Y so normal points straight UP (+Y)
    const len = polygon.length;
    const p0 = polygon[0]!;
    s.moveTo(p0[0], -p0[1]);
    for (let i = len - 1; i >= 1; i--) {
      const p = polygon[i]!;
      s.lineTo(p[0], -p[1]);
    }
  }
  s.closePath();
  return s;
}

function Bidang({
  k, warna, kebawah, tekstur, tileM, tembusPandang, kilap = false, onClick,
}: {
  k: KepingBidang; warna: string; kebawah: boolean; tekstur: THREE.Texture; tileM: number;
  tembusPandang: boolean; kilap?: boolean; onClick?: () => void;
}) {
  const geom = useMemo(() => new THREE.ShapeGeometry(bentukDariPolygon(k.polygon, kebawah)), [k.polygon, kebawah]);
  const map = useMemo(() => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of k.polygon) {
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    }
    return ulangi(tekstur, (x1 - x0) / tileM, (y1 - y0) / tileM);
  }, [k.polygon, tekstur, tileM]);

  return (
    <mesh
      name={k.id}
      geometry={geom}
      position={[0, k.z, 0]}
      rotation={[kebawah ? Math.PI / 2 : -Math.PI / 2, 0, 0]}
      receiveShadow={!tembusPandang}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      <meshStandardMaterial
        color={warna}
        map={map}
        roughness={kebawah ? 0.95 : kilap ? 0.3 : 0.65}
        metalness={kilap ? 0.08 : 0.02}
        side={THREE.DoubleSide}
        transparent={tembusPandang}
        opacity={tembusPandang ? OPASITAS_JALUR : 1}
        depthWrite={!tembusPandang}
        polygonOffset={true}
        polygonOffsetFactor={kebawah ? 1 : -1}
        polygonOffsetUnits={kebawah ? 1 : -1}
      />
    </mesh>
  );
}


function FasadArsitekturModern({
  amplopBox,
  pintuEksterior,
}: {
  amplopBox: { minX: number; minZ: number; maxX: number; maxZ: number; lx: number; lz: number; cx: number; cz: number };
  pintuEksterior: readonly Bukaan[];
}) {
  const pintuDepan = pintuEksterior.find((p) => p.posisi[1] <= amplopBox.cz);
  const xPintu = pintuDepan ? pintuDepan.posisi[0] : amplopBox.minX + 1.0;

  // Garis muka dinding luar depan (exterior front wall surface: z = amplopBox.minZ - 0.075)
  const zDindingMuka = amplopBox.minZ - 0.075;

  // 1. Dak Kanopi Beton Teras Depan / Atap Cor Balkon (Cantilevered concrete porch slab)
  const lebarKanopi = Math.min(3.30, amplopBox.lx * 0.55);
  const kedalamanKanopi = 1.30;
  const tebalSlab = 0.10; // tebal plat beton cor
  const yBawahSlab = 2.40;
  const yAtasSlab = yBawahSlab + tebalSlab; // 2.50
  const ySlab = (yBawahSlab + yAtasSlab) / 2; // 2.45
  const xSlab = amplopBox.minX + lebarKanopi / 2;
  const zDepanSlab = zDindingMuka - kedalamanKanopi;
  const zSlab = (zDindingMuka + zDepanSlab) / 2;

  // Lisplang keliling / parapet pembatas air (Dark architectural fascia trim)
  const tebalLis = 0.04; // tebal profil lisplang 4 cm
  const tinggiLis = 0.16; // 16 cm (menonjol 3cm di atas dan 3cm di bawah slab untuk anti Z-fighting & tali air)
  const yLis = ySlab; // 2.45 (top: 2.53 > 2.50, bottom: 2.37 < 2.40)

  // Lisplang Depan: membentang selebar kanopi plus kedua lis samping, tepat di depan slab
  const lebarLisDepan = lebarKanopi + 2 * tebalLis;
  const xLisDepan = xSlab;
  const zLisDepan = zDepanSlab - tebalLis / 2;

  // Lisplang Samping Kanan: membentang dari dinding muka ke batas depan slab
  const xLisKanan = amplopBox.minX + lebarKanopi + tebalLis / 2;
  const zLisKanan = zSlab;

  // Lisplang Samping Kiri: membentang dari dinding muka ke batas depan slab
  const xLisKiri = amplopBox.minX - tebalLis / 2;
  const zLisKiri = zSlab;

  // 2. Tiang teras modern (Square porch column)
  const lebarTiang = 0.22;
  const xTiang = amplopBox.minX + lebarKanopi - lebarTiang / 2 - 0.08;
  const zTiang = zDepanSlab + lebarTiang / 2 + 0.08;
  const yDasarTiang = -0.05;
  const tinggiTiang = yBawahSlab - yDasarTiang; // 2.40 - (-0.05) = 2.45m
  const yTiang = yDasarTiang + tinggiTiang / 2; // 1.175m

  // 3. Dinding aksen batu alam Andesit (Andesite stone cladding panel)
  const lebarAksen = Math.max(0.65, Math.min(0.92, xPintu - amplopBox.minX - 0.08));
  const xAksen = amplopBox.minX + lebarAksen / 2 + 0.02;
  const tinggiAksen = 2.70;
  const yAksen = tinggiAksen / 2;
  const tebalAksen = 0.025;
  const zAksen = zDindingMuka - tebalAksen / 2; // Sisi belakang menempel presisi di dinding muka luar

  // 4. Slat kayu Conwood / louvers peneduh di atas jendela kamar
  const xKamar = amplopBox.minX + lebarKanopi + (amplopBox.maxX - (amplopBox.minX + lebarKanopi)) / 2;
  const yKisi = 2.35;
  const kedalamanKisi = 0.10;
  const zKisi = zDindingMuka - kedalamanKisi / 2 - 0.01;
  const lebarKisi = Math.max(0.6, Math.min(1.8, amplopBox.lx - lebarKanopi - 0.6));

  const mapBatuAlam = useMemo(() => ulangi(teksturBatuAlam(), 1, 3.2), []);
  const mapConwood = useMemo(() => ulangi(teksturConwood(), 2, 2), []);

  return (
    <group name="fasad-arsitektur-modern">
      {/* 1. Dak Kanopi Beton Teras Depan / Atap Cor Balkon */}
      <mesh position={[xSlab, ySlab, zSlab]} castShadow receiveShadow>
        <boxGeometry args={[lebarKanopi, tebalSlab, kedalamanKanopi]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.75} metalness={0.05} />
      </mesh>

      {/* Lisplang Tepi Kanopi Depan (Parapet Muka) */}
      <mesh position={[xLisDepan, yLis, zLisDepan]} castShadow receiveShadow>
        <boxGeometry args={[lebarLisDepan, tinggiLis, tebalLis]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>

      {/* Lisplang Tepi Kanopi Samping Kanan */}
      <mesh position={[xLisKanan, yLis, zLisKanan]} castShadow receiveShadow>
        <boxGeometry args={[tebalLis, tinggiLis, kedalamanKanopi]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>

      {/* Lisplang Tepi Kanopi Samping Kiri */}
      <mesh position={[xLisKiri, yLis, zLisKiri]} castShadow receiveShadow>
        <boxGeometry args={[tebalLis, tinggiLis, kedalamanKanopi]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>

      {/* Lampu Downlight LED Tanam di Plafon Kanopi Teras */}
      <group position={[xPintu, yBawahSlab - 0.003, zDindingMuka - 0.65]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.04, 0.08, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.04, 16]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={1.2} />
        </mesh>
        <pointLight color="#fef3c7" intensity={0.75} distance={3.5} decay={2} />
      </group>
      <group position={[xTiang - 0.55, yBawahSlab - 0.003, zDindingMuka - 0.65]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.04, 0.08, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.04, 16]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={1.2} />
        </mesh>
        <pointLight color="#fef3c7" intensity={0.75} distance={3.5} decay={2} />
      </group>

      {/* 2. Tiang Teras Modern Kotak */}
      <mesh position={[xTiang, yTiang, zTiang]} castShadow receiveShadow>
        <boxGeometry args={[lebarTiang, tinggiTiang, lebarTiang]} />
        <meshStandardMaterial color="#334155" roughness={0.75} metalness={0.05} />
      </mesh>
      {/* Plinth Alas Tiang */}
      <mesh position={[xTiang, yDasarTiang, zTiang]} castShadow receiveShadow>
        <boxGeometry args={[lebarTiang + 0.06, 0.10, lebarTiang + 0.06]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>

      {/* Lampu Dinding Up-Down Arsitektural pada Tiang Teras */}
      <group position={[xTiang, 1.55, zTiang - lebarTiang / 2 - 0.04]}>
        <mesh castShadow>
          <boxGeometry args={[0.08, 0.18, 0.08]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Lensa Atas */}
        <mesh position={[0, 0.085, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.015, 12]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={1.5} />
        </mesh>
        {/* Lensa Bawah */}
        <mesh position={[0, -0.085, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.015, 12]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* 3. Dinding Aksen Batu Alam Andesit Alur */}
      <mesh position={[xAksen, yAksen, zAksen]} castShadow receiveShadow>
        <boxGeometry args={[lebarAksen, tinggiAksen, tebalAksen]} />
        <meshStandardMaterial map={mapBatuAlam} roughness={0.9} color="#cbd5e1" />
      </mesh>
      {/* Bingkai Lis Dinding Aksen */}
      <mesh position={[xAksen, yAksen, zAksen - tebalAksen / 2 - 0.005]}>
        <boxGeometry args={[lebarAksen + 0.02, 0.04, 0.01]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
      {/* Plat Nomor Rumah Modern */}
      <group position={[xAksen, 1.55, zAksen - tebalAksen / 2 - 0.01]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.15, 0.015]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.02, 0.01]}>
          <boxGeometry args={[0.16, 0.03, 0.005]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.2} metalness={0.8} />
        </mesh>
        <mesh position={[0, -0.03, 0.01]}>
          <boxGeometry args={[0.12, 0.02, 0.005]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
        </mesh>
      </group>

      {/* 4. Kisi-kisi Peneduh Kayu Conwood di Atas Jendela Kamar Depan */}
      {lebarKisi > 0.5 && (
        <group position={[xKamar, yKisi, zKisi]}>
          {[-0.14, 0, 0.14].map((dy, idx) => (
            <mesh key={idx} position={[0, dy, 0]} castShadow>
              <boxGeometry args={[lebarKisi, 0.045, kedalamanKisi]} />
              <meshStandardMaterial map={mapConwood} roughness={0.65} color="#b45309" />
            </mesh>
          ))}
          <mesh position={[-lebarKisi / 2 + 0.02, 0, -0.02]}>
            <boxGeometry args={[0.025, 0.38, kedalamanKisi + 0.02]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[lebarKisi / 2 - 0.02, 0, -0.02]}>
            <boxGeometry args={[0.025, 0.38, kedalamanKisi + 0.02]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function Bangunan({
  unit, geo, tampilkanPlafon, tembusPandang = false, onKlikRuangan,
}: { unit?: UnitRumah; geo: GeometriUnit; tampilkanPlafon: boolean; tembusPandang?: boolean; onKlikRuangan?: (ruanganId: string) => void }) {
  const amplopBox = useMemo(() => {
    if (!geo.amplop || geo.amplop.length < 3) return null;
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const [x, z] of geo.amplop) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const lx = maxX - minX;
    const lz = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    return { minX, minZ, maxX, maxZ, lx, lz, cx, cz };
  }, [geo.amplop]);

  // Pintu eksterior (menghubungkan luar dan dalam rumah) dari data DB
  const pintuEksterior = useMemo(() => {
    if (!unit?.bukaan) return [];
    return unit.bukaan.filter(
      (b) => b.tipe === 'pintu' && (b.dariRuangan === 'luar' || b.keRuangan === 'luar'),
    );
  }, [unit?.bukaan]);

  // Pintu kamar mandi (untuk drop saddle marmer) dari data DB
  const pintuKamarMandi = useMemo(() => {
    if (!unit?.bukaan) return [];
    return unit.bukaan.filter((b) => {
      if (b.tipe !== 'pintu') return false;
      const rDari = unit.ruangan.find((r) => r.id === b.dariRuangan);
      const rKe = unit.ruangan.find((r) => r.id === b.keRuangan);
      return (
        rDari?.fungsi === 'kamar_mandi' ||
        rKe?.fungsi === 'kamar_mandi' ||
        b.dariRuangan.includes('km') ||
        b.keRuangan.includes('km') ||
        b.id.includes('km')
      );
    });
  }, [unit?.bukaan, unit?.ruangan]);

  return (
    <group name={`unit-${geo.unitId}`}>
      {/* 1. Pondasi & Struktur Bawah Bangunan (Elevasi Peil Bebas Tabrakan) */}
      {!tembusPandang && amplopBox && (
        <group name="pondasi-slab-rumah">
          {/* Plat beton rabat bawah (sub-slab) dari y=-0.14m s/d -0.06m (6cm di bawah keramik interior) */}
          <mesh position={[amplopBox.cx, -0.10, amplopBox.cz]} receiveShadow>
            <boxGeometry args={[amplopBox.lx - 0.02, 0.08, amplopBox.lz - 0.02]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} metalness={0.05} />
          </mesh>

          {/* Balok Sloof Beton Perimeter Keliling (Duduk di Bawah Dinding Eksterior dari peil -0.14m s/d -0.005m) */}
          {/* Sisi Luar Utara */}
          <mesh position={[amplopBox.cx, -0.07, amplopBox.minZ + 0.075]} receiveShadow>
            <boxGeometry args={[amplopBox.lx + 0.06, 0.13, 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
          {/* Sisi Luar Selatan */}
          <mesh position={[amplopBox.cx, -0.07, amplopBox.maxZ - 0.075]} receiveShadow>
            <boxGeometry args={[amplopBox.lx + 0.06, 0.13, 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
          {/* Sisi Luar Barat */}
          <mesh position={[amplopBox.minX + 0.075, -0.07, amplopBox.cz]} receiveShadow>
            <boxGeometry args={[0.16, 0.13, amplopBox.lz - 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
          {/* Sisi Luar Timur */}
          <mesh position={[amplopBox.maxX - 0.075, -0.07, amplopBox.cz]} receiveShadow>
            <boxGeometry args={[0.16, 0.13, amplopBox.lz - 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>

          {/* Undakan / Trap Teras di Setiap Pintu Eksterior (100% dinamis dari data bukaan DB) */}
          {pintuEksterior.map((p) => {
            // Tentukan arah luar relatif terhadap pusat bangunan
            const diSisiUtara = p.posisi[1] <= amplopBox.cz;
            const offsetZ = diSisiUtara ? -0.42 : 0.38;
            const lebarTrap = Math.max(0.9, p.lebarM + 0.25);
            const dalamTrap = 0.8;
            return (
              <group key={`trap-${p.id}`} position={[p.posisi[0], -0.065, p.posisi[1] + offsetZ]}>
                <mesh receiveShadow castShadow>
                  <boxGeometry args={[lebarTrap, 0.11, dalamTrap]} />
                  <meshStandardMaterial color="#94a3b8" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.060, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                  <planeGeometry args={[lebarTrap, dalamTrap]} />
                  <meshStandardMaterial map={teksturLantaiTeras()} roughness={0.6} />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* 2. Lantai Ruangan Interior: Ubin Keramik Mengkilap & Ubin Antislip KM */}
      <group name="lantai">
        {geo.lantai.map((f) => {
          const ruangan = unit?.ruangan.find((r) => r.id === f.id);
          const isKM = ruangan?.fungsi === 'kamar_mandi' || f.id.includes('kamar-mandi') || f.id.includes('km');
          const isDapur = ruangan?.fungsi === 'dapur' || f.id.includes('dapur');
          const isTeras = ruangan?.fungsi === 'teras' || f.id.includes('teras');
          const tex = isKM
            ? teksturLantaiKamarMandi()
            : isTeras
            ? teksturLantaiTeras()
            : teksturLantai();
          const tileUkuran = isKM ? 0.35 : isDapur ? 0.45 : 0.6;
          const kilap = !isKM && !isTeras;
          const elevasiLantai = isKM ? -0.02 : 0.00; // drop level air kamar mandi 20mm (anti Z-fighting)

          return (
            <group key={f.id}>
              <Bidang
                k={{ ...f, z: f.z + elevasiLantai }}
                warna={isKM ? '#cbd5e1' : isDapur ? '#fefce8' : WARNA.lantai}
                kebawah={false}
                tekstur={tex}
                tileM={tileUkuran}
                tembusPandang={tembusPandang}
                kilap={kilap}
                onClick={() => onKlikRuangan?.(f.id)}
              />
            </group>
          );
        })}

        {/* Batang pembatas marmer (drop threshold saddle) di setiap pintu kamar mandi */}
        {!tembusPandang && pintuKamarMandi.map((p) => (
          <mesh key={`saddle-${p.id}`} position={[p.posisi[0], 0.003, p.posisi[1]]}>
            <boxGeometry args={[p.lebarM, 0.02, 0.12]} />
            <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Fasad arsitektur modern tropis (dak kanopi teras, tiang teras, lampu up-down, dinding batu alam, kisi peneduh) */}
      {!tembusPandang && amplopBox && (
        <FasadArsitekturModern amplopBox={amplopBox} pintuEksterior={pintuEksterior} />
      )}

      {/* Dinding bangunan */}
      <group name="dinding">
        {geo.dinding.map((w) => (
          <Dinding key={w.id} k={w} tembusPandang={tembusPandang} />
        ))}
      </group>

      {/* Plafon (otomatis terlihat di mode first-person, hilang di dollhouse) */}
      {tampilkanPlafon && (
        <group name="plafon">
          {geo.plafon.map((c) => (
            <Bidang
              key={c.id}
              k={c}
              warna={WARNA.plafon}
              kebawah
              tekstur={teksturPlafon()}
              tileM={2}
              tembusPandang={tembusPandang}
            />
          ))}
        </group>
      )}
    </group>
  );
}
