/**
 * F012 - Navigasi First-Person, dan F013 - Mode Dollhouse.
 *
 * Dipercantik & dioptimalkan untuk booth pameran BTN Housingpreneur:
 * - Titik awal alami di dekat pintu depan menghadap lapang ke ruang tamu (+X / 90°),
 *   bebas dari orientasi tabrak tembok kamar.
 * - Anti-reset loop: posisi tidak pernah reset ke titik awal saat berjalan/sprint.
 * - Kontrol arah WASD & panah 100% natural (tidak terbalik).
 * - Mouse drag bebas tanpa wajib pointer lock (ramah touchpad / laptop).
 * - Q/E untuk rotasi sudut pandang halus.
 * - Shift untuk sprint (lari cepat).
 * - OrbitControls penuh di mode Dollhouse (bebas putar 360°, zoom, pan).
 * - Deteksi nama ruangan real-time berdasarkan posisi kamera.
 * - Dukungan input virtual D-Pad untuk kemudahan juri.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { pusatRuangan, type GeometriUnit, type Ruangan, type Titik2D, type UnitRumah } from '@sigap/shared';
import { useTwin } from './store.ts';

const TINGGI_MATA = 1.6;   // F012 aturan 1
const KECEPATAN = 1.6;     // m/s jalan natural di rumah subsidi tipe 36
const KECEPATAN_LARI = 2.6; // m/s sprint
const RADIUS_BADAN = 0.14; // Radius aman tubuh agar lancar melewati pintu 0.8m tanpa tersangkut
/** Keping yang menghalangi jalan bila menempati jalur pinggang ke bawah. */
const BATAS_BAND_JALAN = 1.2;

export interface KontrolVirtual {
  maju?: boolean;
  mundur?: boolean;
  kiri?: boolean;
  kanan?: boolean;
  putarKiri?: boolean;
  putarKanan?: boolean;
  lari?: boolean;
}

export type SudutDollhouse = 'isometrik' | 'atas' | 'depan' | 'putar_kiri' | 'putar_kanan';

interface Penghalang { a: Titik2D; b: Titik2D }

function penghalangDari(geo: GeometriUnit): Penghalang[] {
  return geo.dinding
    .filter((w) => w.zBawah < BATAS_BAND_JALAN)
    .map((w) => ({ a: w.dari, b: w.ke }));
}

/** Perpotongan dua segmen garis di denah. */
function segmenBerpotongan(p1: Titik2D, p2: Titik2D, p3: Titik2D, p4: Titik2D): boolean {
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
  if (Math.abs(d) < 1e-12) return false;
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
  const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/** Jarak titik ke segmen, untuk menjaga badan tidak menempel dinding. */
function jarakKeSegmen(p: Titik2D, a: Titik2D, b: Titik2D): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-12) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function bolehPindah(dari: Titik2D, ke: Titik2D, penghalang: Penghalang[]): boolean {
  for (const h of penghalang) {
    if (segmenBerpotongan(dari, ke, h.a, h.b)) return false;
    const jKe = jarakKeSegmen(ke, h.a, h.b);
    if (jKe < RADIUS_BADAN) {
      const jDari = jarakKeSegmen(dari, h.a, h.b);
      // Tolak hanya jika gerakan membuat badan makin mendekat ke dinding di bawah batas aman
      if (jKe <= jDari) return false;
    }
  }
  return true;
}

/**
 * Uji titik di dalam poligon ruangan (ray-casting algorithm).
 */
function titikDalamPolygon(titik: Titik2D, poly: readonly Titik2D[]): boolean {
  if (poly.length < 3) return false;
  const [x, y] = titik;
  let dalam = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]![0], yi = poly[i]![1];
    const xj = poly[j]![0], yj = poly[j]![1];
    const potong = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (potong) dalam = !dalam;
  }
  return dalam;
}

function cariRuanganSaatIni(posisi: Titik2D, ruanganList: readonly Ruangan[]): Ruangan | null {
  for (const r of ruanganList) {
    if (titikDalamPolygon(posisi, r.polygon)) return r;
  }
  return null;
}

/**
 * Posisi awal kamera saat masuk ke ruangan.
 * Khusus ruang tamu, letakkan kamera di dekat pintu depan/foyer yang dinamis
 * sesuai bukaan pintu masuk unit sehingga pengguna langsung merasakan pengalaman masuk rumah yang alami.
 */
function posisiAwalRuangan(r: Ruangan, unit?: UnitRumah): Titik2D {
  if (r.fungsi === 'living' || r.id.includes('tamu')) {
    const pintuDepan = unit?.bukaan.find(
      (b) => b.id === 'b-pintu-depan' || (b.tipe === 'pintu' && (b.dariRuangan === 'luar' || b.keRuangan === 'luar')),
    );
    if (pintuDepan) {
      const target: Titik2D = [pintuDepan.posisi[0], pintuDepan.posisi[1] + 0.8];
      if (titikDalamPolygon(target, r.polygon)) return target;
    }
  }
  return pusatRuangan(r);
}

/**
 * Sudut yaw awal kamera saat masuk ke ruangan:
 * - Ruang tamu: menghadap ke arah selatan (+Z / 0 derajat), ke area keluarga yang lapang,
 *   sofa, dan koridor dalam -- BUKAN menghadap tembok pembatas kamar!
 * - Kamar tidur: menghadap ke arah dalam kamar (+Z / 0 derajat).
 * - Dapur & Kamar Mandi: menghadap ke arah area servis (+Z / 0 derajat).
 */
function arahAwalRuangan(r: Ruangan): number {
  if (r.fungsi === 'living' || r.id.includes('tamu')) {
    return 0; // Menghadap +Z (ruang tamu lapang bebas tembok)
  }
  if (r.fungsi === 'kamar') {
    return 0; // Menghadap ke dalam kamar
  }
  if (r.fungsi === 'dapur' || r.fungsi === 'kamar_mandi') {
    return 0; // Menghadap +Z (dinding servis / sanitair)
  }
  return 0;
}

function ruanganAwal(unit: UnitRumah): Ruangan {
  return unit.ruangan.find((r) => r.fungsi === 'living') ?? unit.ruangan[0]!;
}

export function KontrolKamera({
  unit,
  geo,
  mode,
  tujuanRuangan,
  selesaiTeleport,
  kontrolVirtual,
  sudutDollhouse,
  onRuanganGanti,
}: {
  unit: UnitRumah;
  geo: GeometriUnit;
  mode: 'first-person' | 'dollhouse';
  tujuanRuangan: string | null;
  selesaiTeleport: () => void;
  kontrolVirtual?: KontrolVirtual;
  sudutDollhouse?: SudutDollhouse | null;
  onRuanganGanti?: (ruangan: Ruangan | null) => void;
}) {
  const { camera, gl } = useThree();
  const t = useTwin();
  const penghalang = useMemo(() => penghalangDari(geo), [geo]);
  const tekan = useRef<Set<string>>(new Set());

  const awal = ruanganAwal(unit);
  const posisi = useRef<Titik2D>(posisiAwalRuangan(awal, unit));
  const yaw = useRef(arahAwalRuangan(awal));
  const pitch = useRef(0);
  const lampu = useRef<THREE.PointLight>(null);
  const orbitRef = useRef<OrbitControlsImpl>(null);
  const ruanganLamaId = useRef<string | null>(awal.id);
  const unitIdTerakhir = useRef<string>(unit.unitId);
  const tujuanTerakhir = useRef<string | null>(null);

  // Referensi stabil untuk callback agar tidak memicu re-trigger effect / reset loop
  const onRuanganGantiRef = useRef(onRuanganGanti);
  useEffect(() => {
    onRuanganGantiRef.current = onRuanganGanti;
  }, [onRuanganGanti]);

  const selesaiTeleportRef = useRef(selesaiTeleport);
  useEffect(() => {
    selesaiTeleportRef.current = selesaiTeleport;
  }, [selesaiTeleport]);

  // Referensi kontrol virtual agar selalu mutakhir tanpa re-binding event listener
  const kontrolVirtualRef = useRef<KontrolVirtual>(kontrolVirtual ?? {});
  useEffect(() => {
    kontrolVirtualRef.current = kontrolVirtual ?? {};
  }, [kontrolVirtual]);

  // Parameter pusat & bentang amplop bangunan
  const { cx, cz, bentang } = useMemo(() => {
    const a = geo.amplop;
    if (a.length === 4) {
      return {
        cx: (a[0]![0] + a[2]![0]) / 2,
        cz: (a[0]![1] + a[2]![1]) / 2,
        bentang: Math.max(a[2]![0] - a[0]![0], a[2]![1] - a[0]![1]),
      };
    }
    return { cx: 3, cz: 3.5, bentang: 7 };
  }, [geo]);

  // 1. Reset posisi HANYA jika unitId berganti (ganti rumah di klaster)
  useEffect(() => {
    if (unitIdTerakhir.current !== unit.unitId) {
      unitIdTerakhir.current = unit.unitId;
      const targetAwal = ruanganAwal(unit);
      posisi.current = posisiAwalRuangan(targetAwal, unit);
      yaw.current = arahAwalRuangan(targetAwal);
      pitch.current = 0;
      ruanganLamaId.current = targetAwal.id;
      onRuanganGantiRef.current?.(targetAwal);
      if (mode === 'first-person') {
        camera.position.set(posisi.current[0], TINGGI_MATA, posisi.current[1]);
        const arah = new THREE.Vector3(
          -Math.sin(yaw.current) * Math.cos(pitch.current),
          Math.sin(pitch.current),
          Math.cos(yaw.current) * Math.cos(pitch.current),
        );
        camera.lookAt(camera.position.clone().add(arah));
      }
    }
  }, [unit.unitId, unit, mode, camera]);

  // 2. Teleport HANYA jika tujuanRuangan bukan null (misalnya pengguna klik ruangan di UI)
  useEffect(() => {
    if (!tujuanRuangan || tujuanRuangan === tujuanTerakhir.current) return;
    tujuanTerakhir.current = tujuanRuangan;
    const tujuan = unit.ruangan.find((x) => x.id === tujuanRuangan);
    if (tujuan) {
      posisi.current = posisiAwalRuangan(tujuan, unit);
      yaw.current = arahAwalRuangan(tujuan);
      pitch.current = 0;
      ruanganLamaId.current = tujuan.id;
      onRuanganGantiRef.current?.(tujuan);
      if (mode === 'first-person') {
        camera.position.set(posisi.current[0], TINGGI_MATA, posisi.current[1]);
        const arah = new THREE.Vector3(
          -Math.sin(yaw.current) * Math.cos(pitch.current),
          Math.sin(pitch.current),
          Math.cos(yaw.current) * Math.cos(pitch.current),
        );
        camera.lookAt(camera.position.clone().add(arah));
      }
    }
    selesaiTeleportRef.current?.();
  }, [tujuanRuangan, unit, mode, camera]);

  useEffect(() => {
    if (!tujuanRuangan) tujuanTerakhir.current = null;
  }, [tujuanRuangan]);

  // 3. Inisialisasi kamera Dollhouse saat beralih mode
  const modeLama = useRef(mode);
  useEffect(() => {
    if (mode === 'dollhouse') {
      camera.position.set(cx + bentang * 0.85, bentang * 1.15, cz - bentang * 0.95);
      camera.lookAt(cx, 0.4, cz);
      if (orbitRef.current) {
        orbitRef.current.target.set(cx, 0.4, cz);
        orbitRef.current.update();
      }
    } else if (modeLama.current !== 'first-person') {
      // Saat baru kembali ke first-person dari dollhouse, posisikan kamera di posisi jalan
      camera.position.set(posisi.current[0], TINGGI_MATA, posisi.current[1]);
      const arah = new THREE.Vector3(
        -Math.sin(yaw.current) * Math.cos(pitch.current),
        Math.sin(pitch.current),
        Math.cos(yaw.current) * Math.cos(pitch.current),
      );
      camera.lookAt(camera.position.clone().add(arah));
    }
    modeLama.current = mode;
  }, [mode, cx, cz, bentang, camera]);

  // Presets sudut kamera dollhouse (isometrik, atas, depan, rotasi bertahap 45°)
  useEffect(() => {
    if (mode !== 'dollhouse' || !sudutDollhouse) return;
    if (sudutDollhouse === 'isometrik') {
      camera.position.set(cx + bentang * 0.85, bentang * 1.15, cz - bentang * 0.95);
      orbitRef.current?.target.set(cx, 0.4, cz);
    } else if (sudutDollhouse === 'atas') {
      camera.position.set(cx, bentang * 1.55, cz + 0.001);
      orbitRef.current?.target.set(cx, 0.4, cz);
    } else if (sudutDollhouse === 'depan') {
      camera.position.set(cx, bentang * 0.45, cz - bentang * 1.45);
      orbitRef.current?.target.set(cx, 1.2, cz);
    } else if (sudutDollhouse === 'putar_kiri') {
      if (orbitRef.current) {
        const target = orbitRef.current.target;
        const pos = camera.position.clone().sub(target);
        pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 4);
        camera.position.copy(target).add(pos);
        camera.lookAt(target);
      }
    } else if (sudutDollhouse === 'putar_kanan') {
      if (orbitRef.current) {
        const target = orbitRef.current.target;
        const pos = camera.position.clone().sub(target);
        pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
        camera.position.copy(target).add(pos);
        camera.lookAt(target);
      }
    }
    orbitRef.current?.update();
  }, [sudutDollhouse, mode, cx, cz, bentang, camera]);

  // Event listener keyboard dan interaksi mouse / drag
  useEffect(() => {
    const turun = (e: KeyboardEvent) => {
      // Jangan cegah shortcut sistem atau form input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      tekan.current.add(e.code);
    };

    const naik = (e: KeyboardEvent) => {
      tekan.current.delete(e.code);
    };

    window.addEventListener('keydown', turun);
    window.addEventListener('keyup', naik);

    if (mode !== 'first-person') {
      return () => {
        window.removeEventListener('keydown', turun);
        window.removeEventListener('keyup', naik);
      };
    }

    const kanvas = gl.domElement;
    let sedangDrag = false;
    let dragAwalX = 0;
    let dragAwalY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return; // Hanya klik kiri
      sedangDrag = true;
      dragAwalX = e.clientX;
      dragAwalY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      // 1. Jika pointer lock aktif: gerak mouse kanan -> putar kanan (+yaw)
      if (document.pointerLockElement === kanvas) {
        yaw.current += e.movementX * 0.0024;
        pitch.current = Math.max(-1.15, Math.min(1.15, pitch.current - e.movementY * 0.0024));
        return;
      }

      // 2. Drag interaktif tanpa pointer lock: geser mouse kanan -> putar kanan (+yaw)
      if (!sedangDrag) return;
      const dx = e.clientX - dragAwalX;
      const dy = e.clientY - dragAwalY;
      dragAwalX = e.clientX;
      dragAwalY = e.clientY;

      yaw.current += dx * 0.0028;
      pitch.current = Math.max(-1.15, Math.min(1.15, pitch.current - dy * 0.0028));
    };

    const onPointerUp = () => {
      sedangDrag = false;
    };

    const onDblClick = () => {
      void kanvas.requestPointerLock?.();
    };

    kanvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    kanvas.addEventListener('dblclick', onDblClick);

    return () => {
      window.removeEventListener('keydown', turun);
      window.removeEventListener('keyup', naik);
      kanvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      kanvas.removeEventListener('dblclick', onDblClick);
      if (document.pointerLockElement === kanvas) document.exitPointerLock();
    };
  }, [gl, mode]);

  // Loop animasi first-person & rotasi dollhouse
  useFrame((_, delta) => {
    if (mode === 'dollhouse') {
      const kv = kontrolVirtualRef.current;
      const key = (code: string) => tekan.current.has(code);
      if (orbitRef.current) {
        // 1. Rotasi sudut kamera via tombol Q / E
        let deltaPutar = 0;
        if (key('KeyQ') || kv.putarKiri) {
          deltaPutar -= 1.8 * delta;
        }
        if (key('KeyE') || kv.putarKanan) {
          deltaPutar += 1.8 * delta;
        }
        if (deltaPutar !== 0) {
          const target = orbitRef.current.target;
          const pos = camera.position.clone().sub(target);
          pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaPutar);
          camera.position.copy(target).add(pos);
          camera.lookAt(target);
          orbitRef.current.update();
        }

        // 2. Panning kamera halus via tombol WASD (atau panah saat tidak memilih perabot)
        if (!t.sedangDragId) {
          let panX = 0;
          let panZ = 0;
          const speed = 7.0 * delta; // 7 m/s cepat & responsif
          if (key('KeyW') || kv.maju) panZ -= speed;
          if (key('KeyS') || kv.mundur) panZ += speed;
          if (key('KeyA') || kv.kiri) panX -= speed;
          if (key('KeyD') || kv.kanan) panX += speed;

          // Panah bisa menggeser kamera jika tidak ada perabot terpilih
          if (!t.itemTerpilihId) {
            if (key('ArrowUp')) panZ -= speed;
            if (key('ArrowDown')) panZ += speed;
            if (key('ArrowLeft')) panX -= speed;
            if (key('ArrowRight')) panX += speed;
          }

          if (panX !== 0 || panZ !== 0) {
            // Vektor pan sesuai orientasi horizontal kamera
            const sudutKamera = Math.atan2(
              camera.position.x - orbitRef.current.target.x,
              camera.position.z - orbitRef.current.target.z,
            );
            const dx = panX * Math.cos(sudutKamera) + panZ * Math.sin(sudutKamera);
            const dz = -panX * Math.sin(sudutKamera) + panZ * Math.cos(sudutKamera);

            orbitRef.current.target.x += dx;
            orbitRef.current.target.z += dz;
            camera.position.x += dx;
            camera.position.z += dz;
            orbitRef.current.update();
          }
        }
      }
      return;
    }

    const kv = kontrolVirtualRef.current;
    const key = (code: string) => tekan.current.has(code);

    // Rotasi yaw via keyboard Q / E atau Panah Kiri / Kanan (natural tanpa invert)
    if (key('KeyQ') || key('ArrowLeft') || kv.putarKiri) {
      yaw.current -= 2.0 * delta; // Belok kiri (putar ke -X)
    }
    if (key('KeyE') || key('ArrowRight') || kv.putarKanan) {
      yaw.current += 2.0 * delta; // Belok kanan (putar ke +X)
    }

    // Maju / Mundur: W / S atau Panah Atas / Bawah
    const maju = ((key('KeyW') || key('ArrowUp') || kv.maju) ? 1 : 0)
      - ((key('KeyS') || key('ArrowDown') || kv.mundur) ? 1 : 0);

    // Geser Samping: D / A
    const samping = ((key('KeyD') || kv.kanan) ? 1 : 0)
      - ((key('KeyA') || kv.kiri) ? 1 : 0);

    // Sprint lari cepat dengan Shift
    const lari = key('ShiftLeft') || key('ShiftRight') || kv.lari;
    const kecepatan = (lari ? KECEPATAN_LARI : KECEPATAN) * delta;

    if (maju !== 0 || samping !== 0) {
      const panjang = Math.hypot(maju, samping);
      const langkah = kecepatan / panjang;

      // PERHITUNGAN VEKTOR GERAK NATURAL KONSISTEN:
      // Forward F = (-sin(yaw), cos(yaw)).
      // Right R = (-cos(yaw), -sin(yaw)).
      // Maju (+maju) bergerak searah F.
      // Geser kanan (+samping) bergerak searah R.
      const dx = (-Math.sin(yaw.current) * maju - Math.cos(yaw.current) * samping) * langkah;
      const dz = (Math.cos(yaw.current) * maju - Math.sin(yaw.current) * samping) * langkah;
      const dari = posisi.current;

      // Coba gerakan penuh, lalu geser halus per sumbu bila menabrak dinding
      const kandidat: Titik2D[] = [
        [dari[0] + dx, dari[1] + dz],
        [dari[0] + dx, dari[1]],
        [dari[0], dari[1] + dz],
        [dari[0] + dx * 0.5, dari[1] + dz * 0.5],
      ];
      for (const k of kandidat) {
        if (bolehPindah(dari, k, penghalang)) {
          posisi.current = k;
          break;
        }
      }

      // Periksa perpindahan ruangan saat ini
      const r = cariRuanganSaatIni(posisi.current, unit.ruangan);
      if (r && r.id !== ruanganLamaId.current) {
        ruanganLamaId.current = r.id;
        onRuanganGantiRef.current?.(r);
      }
    }

    camera.position.set(posisi.current[0], TINGGI_MATA, posisi.current[1]);
    const arah = new THREE.Vector3(
      -Math.sin(yaw.current) * Math.cos(pitch.current),
      Math.sin(pitch.current),
      Math.cos(yaw.current) * Math.cos(pitch.current),
    );
    camera.lookAt(camera.position.clone().add(arah));
    if (lampu.current) lampu.current.position.copy(camera.position);
  });

  if (mode === 'dollhouse') {
    const sedangDrag = Boolean(t.sedangDragId);
    return (
      <OrbitControls
        ref={orbitRef}
        makeDefault
        maxPolarAngle={Math.PI / 2 - 0.02}
        minDistance={2.5}
        maxDistance={45}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.75}
        zoomSpeed={1.05}
        panSpeed={0.9}
        screenSpacePanning
        enabled={!sedangDrag}
        mouseButtons={
          t.modeBangunAktif
            ? {
                RIGHT: THREE.MOUSE.ROTATE, // Drag klik kanan: rotasi kamera bebas (Shift+klik kanan: pan kamera)
                MIDDLE: THREE.MOUSE.PAN,   // Klik roda tengah / 3-jari touchpad: geser (pan) kamera
              }
            : {
                LEFT: THREE.MOUSE.ROTATE,
                MIDDLE: THREE.MOUSE.DOLLY,
                RIGHT: THREE.MOUSE.PAN,
              }
        }
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        }}
      />
    );
  }

  return (
    <pointLight ref={lampu} intensity={1.15} distance={6.5} decay={2} color="#fffaf0" />
  );
}
