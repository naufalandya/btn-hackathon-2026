/**
 * F015 - Hotspot & Interaksi Objek, dan F007 - Mode Nyata vs Tersimulasi.
 *
 * Dipercantik dengan model 3D nyata (kWh meter, sensor gas MQ-4, sensor suhu,
 * smart lock, smart plug) alih-alih bola/sphere polos.
 *
 * F015 aturan 1: indikator visual PERMANEN, bukan hanya muncul saat hover.
 * F007: status nyata vs simulasi tercermin pada LED & aura perangkat.
 */
import * as THREE from 'three';
import type { RingkasanPerangkat } from '@sigap/server';
import type { SlotPerangkat } from '@sigap/shared';
import {
  ModelKwhMeter,
  ModelSensorGas,
  ModelSensorSuhu,
  ModelSmartLock,
  ModelStopKontak,
  ModelSensorAsap,
} from './ModelMep.tsx';

/**
 * F007 aturan visual. Satu-satunya tempat `sumber` memengaruhi tampilan.
 *
 * Warna disetel untuk latar TERANG: dipakai sebagai warna teks di panel dan
 * sekaligus warna material titik perangkat di 3D, jadi harus lolos kontras
 * 4.5:1 di atas kertas putih — bukan sekadar terlihat di latar gelap.
 */
export const GAYA_STATUS: Record<string, { warna: string; ikon: string; teks: string }> = {
  'fisik-daring': { warna: '#0E7C5A', ikon: '●', teks: 'Perangkat nyata, live' },
  'fisik-mati': { warna: '#B3261E', ikon: '○', teks: 'Perangkat nyata, tidak terhubung' },
  'fisik-drift': { warna: '#A45A08', ikon: '◐', teks: 'Menunggu konfirmasi' },
  'simulasi-daring': { warna: '#0C628F', ikon: '◆', teks: 'Tersimulasi' },
  'simulasi-mati': { warna: '#64707F', ikon: '◇', teks: 'Tersimulasi, tidak aktif' },
  'simulasi-drift': { warna: '#A45A08', ikon: '◐', teks: 'Tersimulasi, menunggu konfirmasi' },
  kosong: { warna: '#64707F', ikon: '◌', teks: 'Belum terpasang' },
};

export function kunciGaya(p: RingkasanPerangkat | undefined): string {
  if (!p) return 'kosong';
  return `${p.sumber}-${p.status}`;
}

function ModelPerangkatBerdasarkanSlot({
  slotId,
  kapabilitas,
  warnaStatus,
  terpilih,
  reported,
}: {
  slotId: string;
  kapabilitas: readonly string[];
  warnaStatus: string;
  terpilih: boolean;
  reported?: Record<string, unknown>;
}) {
  if (slotId === 's-panel' || kapabilitas.includes('listrik')) {
    return <ModelKwhMeter warnaStatus={warnaStatus} terpilih={terpilih} />;
  }
  if (slotId === 's-pintu-depan') {
    const terbuka = typeof reported?.set_servo === 'number' && reported.set_servo >= 45;
    return <ModelSmartLock terbuka={terbuka} />;
  }
  if (slotId === 's-garasi' || (kapabilitas.includes('aktuator_servo') && slotId !== 's-pintu-depan')) {
    const terbuka = typeof reported?.set_servo === 'number' && reported.set_servo >= 45;
    return (
      <group rotation={[0, Math.PI, 0]}>
        {/* Kotak Saklar Aktuator Gerbang Otomatis IP65 Outdoor */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.12, 0.03]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Tombol Push Keypad / Intercom Mini */}
        <mesh position={[0, 0.02, 0.016]}>
          <boxGeometry args={[0.05, 0.05, 0.005]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Indikator Status Gerbang (Hijau bila terbuka, warnaStatus bila tertutup) */}
        <mesh position={[0, -0.035, 0.016]}>
          <sphereGeometry args={[0.006, 12, 12]} />
          <meshStandardMaterial
            color={terbuka ? '#22c55e' : warnaStatus}
            emissive={terbuka ? '#22c55e' : warnaStatus}
            emissiveIntensity={1.4}
          />
        </mesh>
      </group>
    );
  }
  if (slotId === 's-plug-ricecooker') {
    return <ModelStopKontak denganSmartPlug warnaStatus={warnaStatus} />;
  }
  if (slotId === 's-dapur-utama' || kapabilitas.includes('gas')) {
    return <ModelSensorGas warnaStatus={warnaStatus} />;
  }
  if (kapabilitas.includes('asap')) {
    return <ModelSensorAsap warnaStatus={warnaStatus} />;
  }
  // Sensor suhu / kelembaban default
  return <ModelSensorSuhu warnaStatus={warnaStatus} />;
}

export function TitikPerangkat({
  slot, ringkasan, terpilih, onPilih,
}: {
  slot: SlotPerangkat;
  ringkasan: RingkasanPerangkat | undefined;
  terpilih: boolean;
  onPilih: () => void;
}) {
  const gaya = GAYA_STATUS[kunciGaya(ringkasan)]!;
  const [x, y, z] = slot.posisi;

  return (
    <group position={[x, z, y]} name={slot.slotId}>
      {/* Objek 3D Nyata perangkat MEP / IoT */}
      <group
        onClick={(e) => { e.stopPropagation(); onPilih(); }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'default'; }}
      >
        <ModelPerangkatBerdasarkanSlot
          slotId={slot.slotId}
          kapabilitas={slot.kapabilitas}
          warnaStatus={gaya.warna}
          terpilih={terpilih}
          reported={ringkasan?.reported}
        />
      </group>

      {/* Aura seleksi saat perangkat dipilih F007 / F015 */}
      {terpilih && (
        <mesh position={[0, 0, slot.posisi[1] < 0 ? -0.02 : 0.02]}>
          <ringGeometry args={[0.16, 0.20, 24]} />
          <meshBasicMaterial color={gaya.warna} transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export function LapisanPerangkat({
  slot, perangkat, slotDipilih, pilihSlot,
}: {
  slot: readonly SlotPerangkat[];
  perangkat: RingkasanPerangkat[];
  slotDipilih: string | null;
  pilihSlot: (id: string | null) => void;
}) {
  return (
    <group name="layer-perangkat">
      {slot.map((s) => (
        <TitikPerangkat
          key={s.slotId}
          slot={s}
          ringkasan={perangkat.find((p) => p.slotId === s.slotId)}
          terpilih={slotDipilih === s.slotId}
          onPilih={() => pilihSlot(slotDipilih === s.slotId ? null : s.slotId)}
        />
      ))}
    </group>
  );
}
