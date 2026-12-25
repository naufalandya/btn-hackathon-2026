/**
 * F022 - Overlay Perkabelan di Dinding & Plafon As-Built.
 *
 * Kartu orisinalitas produk: tidak ada rumah subsidi yang punya dokumentasi
 * as-built jalur kabel. Di sini jalur itu digambar menembus dinding dan plafon.
 *
 * Dipercantik & dibuat realistis (bukan sekadar silinder polos):
 * - Pipa Conduit PVC pelindung kabel SNI (semi-gloss white/gray).
 * - Jalur kawat inti konduktor beriluminasi warna sirkuit PUIL.
 * - Kotak Sambung T-Dos PVC bundar di titik-titik percabangan plafon/dinding.
 * - Fitting siku (knee conduit 90°) di setiap sudut belokan.
 * - Klem pipa saddle omega di sepanjang instalasi dinding.
 * - Bushing & cable gland di koneksi masuk panel MCB/kWh.
 * - Titik beban (lampu downlight, saklar rocker, stop kontak Indonesia).
 */
import { useState, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  idSegmen, periksaMcbVsKabel, bebanNominalSirkuit, warnaHeatmapBeban,
  type Sirkuit, type Titik3D,
} from '@sigap/shared';
import { ModelLampuPlafon, ModelSaklar, ModelStopKontak } from './ModelMep.tsx';
import {
  type ItemInspeksi,
  bikinInspeksiSirkuit,
  bikinInspeksiTitikBeban,
} from './InspeksiMep.tsx';

/** Warna per sirkuit. Harus sama di semua unit (F022 aturan 2). */
export const WARNA_SIRKUIT: Record<string, string> = {
  'c-penerangan': '#f59e0b', // Kuning Emas PUIL
  'c-outlet': '#f97316',     // Oranye Listrik PUIL (Stop Kontak - kontras tegas dari pipa air biru)
  'c-dapur': '#10b981',      // Hijau Zamrud Listrik (Dapur Beban Berat)
  'c-pompa': '#8b5cf6',      // Ungu Elektrik (Pompa Air Otomatis)
};
const WARNA_CADANGAN = '#9aa0a6';
const WARNA_PELANGGARAN = '#e8453c';
const WARNA_TERSANGKA = '#ff6b2c';

function kordinatKunci(p: Titik3D): string {
  return `${p[0].toFixed(2)},${p[1].toFixed(2)},${p[2].toFixed(2)}`;
}

/** Kotak Sambung T-Dos PVC Bundar (Junction Box) */
function KotakTDos({
  posisi,
  warna,
  diameter = 0.09,
}: {
  posisi: Titik3D;
  warna: string;
  diameter?: number;
}) {
  return (
    <group position={[posisi[0], posisi[2], posisi[1]]}>
      {/* Bodi Silinder T-Dos PVC Putih */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[diameter / 2, diameter / 2, 0.036, 18]} />
        <meshStandardMaterial color="#f0f3f6" roughness={0.38} metalness={0.06} />
      </mesh>
      {/* 4 Corong Hub Masuk Pipa Conduit */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((sudut, idx) => (
        <group key={idx} rotation={[0, sudut, 0]}>
          <mesh position={[diameter / 2 + 0.007, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.018, 12]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Tutup Bawah & Sekrup Tengah */}
      <mesh position={[0, -0.019, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[diameter / 2 - 0.006, 18]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.021, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.005, 8]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Cincin Identitas Warna Sirkuit */}
      <mesh position={[0, -0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.018, 16]} />
        <meshStandardMaterial color={warna} emissive={warna} emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

/** Fitting Siku / Knee Conduit 90 Derajat */
function FittingSiku({
  posisi,
  warna,
  radius,
}: {
  posisi: Titik3D;
  warna: string;
  radius: number;
}) {
  return (
    <group position={[posisi[0], posisi[2], posisi[1]]}>
      {/* Knuckle Siku Pelindung Belokan */}
      <mesh>
        <sphereGeometry args={[radius * 1.35, 14, 14]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.35} metalness={0.08} />
      </mesh>
      {/* Cincin Aksen Sirkuit */}
      <mesh>
        <ringGeometry args={[radius * 0.9, radius * 1.36, 14]} />
        <meshStandardMaterial color={warna} emissive={warna} emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

/** Cable Gland Konektor Masuk Panel MCB */
function GlandPanel({ posisi, warna }: { posisi: Titik3D; warna: string }) {
  return (
    <group position={[posisi[0], posisi[2], posisi[1]]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.035, 6]} />
        <meshStandardMaterial color="#374151" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0.02, 0, 0]}>
        <ringGeometry args={[0.014, 0.022, 16]} />
        <meshStandardMaterial color={warna} emissive={warna} emissiveIntensity={0.7} />
      </mesh>
    </group>
  );
}

function SegmenConduit({
  dari, ke, warna, radius, pelanggaran, tersangka, diredupkan, jalur,
  onHover, onUnhover, onPilih,
}: {
  dari: Titik3D; ke: Titik3D; warna: string; radius: number;
  pelanggaran: boolean; tersangka: boolean; diredupkan: boolean; jalur: string;
  onHover?: () => void; onUnhover?: () => void; onPilih?: () => void;
}) {
  const refInti = useRef<THREE.Mesh>(null);
  const refPipa = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const { posisi, rotasi, panjang } = useMemo(() => {
    const a = new THREE.Vector3(dari[0], dari[2], dari[1]);
    const b = new THREE.Vector3(ke[0], ke[2], ke[1]);
    const arah = b.clone().sub(a);
    const l = arah.length();
    const tengah = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), arah.clone().normalize(),
    );
    const e = new THREE.Euler().setFromQuaternion(q);
    return {
      posisi: [tengah.x, tengah.y, tengah.z] as [number, number, number],
      rotasi: [e.x, e.y, e.z] as [number, number, number],
      panjang: l,
    };
  }, [dari, ke]);

  // Aturan 5: berkedip pelan, bukan cepat saat pelanggaran atau tersangka
  useFrame(({ clock }) => {
    if (!pelanggaran && !tersangka) return;
    const laju = tersangka ? 4.5 : 3.0;
    const puncak = tersangka ? 1.8 : 1.1;
    const intensitas = puncak * (0.4 + 0.6 * Math.sin(clock.elapsedTime * laju));
    if (refInti.current) {
      (refInti.current.material as THREE.MeshStandardMaterial).emissiveIntensity = intensitas;
    }
  });

  if (panjang < 1e-6) return null;

  const dasar = tersangka ? WARNA_TERSANGKA : pelanggaran ? WARNA_PELANGGARAN : warna;
  const rPipa = tersangka ? radius * 2.2 : radius;
  const rInti = rPipa * 0.65;

  // Hitung posisi klem saddle dinding (tiap ~1 meter untuk segmen dinding)
  const jumlahKlem = jalur === 'dinding' && panjang > 0.6 ? Math.floor(panjang / 0.8) : 0;
  const klemOffsets = useMemo(() => {
    const list: number[] = [];
    if (jumlahKlem > 0) {
      const step = panjang / (jumlahKlem + 1);
      for (let i = 1; i <= jumlahKlem; i++) {
        list.push(-panjang / 2 + i * step);
      }
    }
    return list;
  }, [jumlahKlem, panjang]);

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
      {/* 1. Inti Kawat Konduktor Listrik Beriluminasi */}
      <mesh ref={refInti}>
        <cylinderGeometry args={[rInti, rInti, panjang, 12]} />
        <meshStandardMaterial
          color={dasar}
          emissive={dasar}
          emissiveIntensity={hovered ? 1.5 : tersangka ? 1.4 : pelanggaran ? 0.9 : 0.6}
          roughness={0.2}
          metalness={0.7}
        />
      </mesh>

      {/* 2. Pipa Conduit PVC Pelindung (Transparan Semi-Gloss) */}
      <mesh ref={refPipa}>
        <cylinderGeometry args={[rPipa, rPipa, panjang, 16]} />
        <meshStandardMaterial
          color={hovered ? '#ffffff' : '#f4f6f8'}
          roughness={0.3}
          metalness={0.05}
          transparent
          opacity={diredupkan ? 0.15 : hovered ? 0.95 : 0.82}
        />
      </mesh>

      {/* 3. Sleeve / Coupling Collar di Kedua Ujung Pipa */}
      <mesh position={[0, panjang / 2 - 0.02, 0]}>
        <cylinderGeometry args={[rPipa * 1.18, rPipa * 1.18, 0.035, 14]} />
        <meshStandardMaterial color={hovered ? warna : '#e5e7eb'} roughness={0.4} />
      </mesh>
      <mesh position={[0, -panjang / 2 + 0.02, 0]}>
        <cylinderGeometry args={[rPipa * 1.18, rPipa * 1.18, 0.035, 14]} />
        <meshStandardMaterial color={hovered ? warna : '#e5e7eb'} roughness={0.4} />
      </mesh>

      {/* 4. Klem Dinding Saddle Omega Penahan Pipa */}
      {klemOffsets.map((yOffset, idx) => (
        <group key={idx} position={[0, yOffset, 0]}>
          <mesh>
            <boxGeometry args={[rPipa * 2.8, 0.016, rPipa * 1.6]} />
            <meshStandardMaterial color="#9ca3af" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function OverlayKabel({
  sirkuit,
  posisiPanel,
  sirkuitTersorot,
  segmenTersangka = [],
  modeHeatmap = false,
  onHoverItem,
  onPilihItem,
}: {
  sirkuit: readonly Sirkuit[];
  posisiPanel?: Titik3D;
  sirkuitTersorot: string | null;
  /** F026: id segmen bentuk `c-outlet#2`, dari diagnosa. */
  segmenTersangka?: readonly string[];
  /** F025: visualisasi heatmap beban terhadap kapasitas MCB. */
  modeHeatmap?: boolean;
  onHoverItem?: (item: ItemInspeksi | null) => void;
  onPilihItem?: (item: ItemInspeksi | null) => void;
}) {
  const tersangka = new Set(segmenTersangka);
  const adaTersangka = tersangka.size > 0;

  return (
    <group name="overlay-kelistrikan">
      {sirkuit.map((c) => {
        const periksa = periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2);
        const pelanggaran = periksa.tingkat === 'pelanggaran' || periksa.tingkat === 'marginal';
        const diredupkan = sirkuitTersorot !== null && sirkuitTersorot !== c.id;
        // Radius conduit proporsional terhadap luas kabel mm2
        const radius = Math.max(0.015, Math.sqrt(c.kabel.luasMm2) * 0.012);
        const beban = bebanNominalSirkuit(c);
        const warnaStandar = WARNA_SIRKUIT[c.id] ?? WARNA_CADANGAN;
        const warna = modeHeatmap ? warnaHeatmapBeban(beban.rasioMcb, pelanggaran) : warnaStandar;

        // Analisis topologi titik sambung (T-Dos, Knee Siku, Gland Panel)
        const derajatTitik = new Map<string, { titik: Titik3D; derajat: number }>();
        for (const s of c.segmen) {
          const k1 = kordinatKunci(s.dari);
          const k2 = kordinatKunci(s.ke);
          const e1 = derajatTitik.get(k1) ?? { titik: s.dari, derajat: 0 };
          e1.derajat += 1;
          derajatTitik.set(k1, e1);
          const e2 = derajatTitik.get(k2) ?? { titik: s.ke, derajat: 0 };
          e2.derajat += 1;
          derajatTitik.set(k2, e2);
        }

        return (
          <group key={c.id} name={c.id} visible={!diredupkan}>
            {/* Segmen-segmen Conduit Listrik */}
            {c.segmen.map((s, i) => {
              const id = idSegmen(c.id, i);
              const ini = tersangka.has(id);
              return (
                <SegmenConduit
                  key={`${c.id}-s${i}`}
                  dari={s.dari}
                  ke={s.ke}
                  warna={warna}
                  radius={radius}
                  pelanggaran={pelanggaran}
                  tersangka={ini}
                  diredupkan={adaTersangka && !ini}
                  jalur={s.jalur}
                  onHover={() => onHoverItem?.(bikinInspeksiSirkuit(c, i, s.jalur))}
                  onUnhover={() => onHoverItem?.(null)}
                  onPilih={() => onPilihItem?.(bikinInspeksiSirkuit(c, i, s.jalur))}
                />
              );
            })}

            {/* Kotak Sambung T-Dos & Fitting Siku di Setiap Pertemuan Jalur */}
            {Array.from(derajatTitik.values()).map(({ titik, derajat }, idx) => {
              // Jika titik di panel distribusi utama (dinamis dari DB posisiPanel)
              const dekatPanel = posisiPanel
                ? Math.hypot(titik[0] - posisiPanel[0], titik[1] - posisiPanel[1], titik[2] - posisiPanel[2]) < 0.2
                : false;
              if (dekatPanel) {
                return <GlandPanel key={`gland-${c.id}-${idx}`} posisi={titik} warna={warna} />;
              }
              // Jika percabangan 3 jalur atau lebih -> Kotak T-Dos
              if (derajat >= 3) {
                return (
                  <KotakTDos
                    key={`tdos-${c.id}-${idx}`}
                    posisi={titik}
                    warna={warna}
                    diameter={0.095}
                  />
                );
              }
              // Jika belokan 2 jalur (siku)
              if (derajat === 2) {
                return (
                  <FittingSiku
                    key={`siku-${c.id}-${idx}`}
                    posisi={titik}
                    warna={warna}
                    radius={radius}
                  />
                );
              }
              return null;
            })}

            {/* Titik Beban Arsitektural (Lampu LED, Saklar, Stop Kontak) */}
            {c.titikBeban.map((t) => {
              const pos: [number, number, number] = [t.posisi[0], t.posisi[2], t.posisi[1]];
              return (
                <group
                  key={t.id}
                  name={t.id}
                  position={pos}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    onHoverItem?.(bikinInspeksiTitikBeban(t, c));
                    document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={(e) => {
                    e.stopPropagation();
                    onHoverItem?.(null);
                    document.body.style.cursor = 'default';
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPilihItem?.(bikinInspeksiTitikBeban(t, c));
                  }}
                >
                  {t.jenis === 'lampu' && <ModelLampuPlafon />}
                  {t.jenis === 'sakelar' && <ModelSaklar />}
                  {t.jenis === 'outlet' && (
                    <ModelStopKontak denganSmartPlug={t.kontrolSlotId === 's-plug-ricecooker'} />
                  )}
                  {/* Cincin penanda warna sirkuit as-built kecil */}
                  <mesh position={[0, -0.06, 0]}>
                    <ringGeometry args={[0.02, 0.035, 16]} />
                    <meshBasicMaterial color={warna} transparent opacity={adaTersangka ? 0.3 : 0.85} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
