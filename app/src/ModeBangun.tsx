/**
 * F132 / F133 / F134 / F135: Mode Bangun Interaktif ("The Sims" Housing Builder).
 *
 * Mengizinkan pengguna/penilai BTN menata denah perabot, bukaan arsitektural
 * (pintu & jendela), jalur MEP (listrik & pipa air), serta modul ruangan secara visual,
 * dengan magnetik grid snap (10 cm & 50 cm), evaluasi anti-clash pintu F131 instan,
 * drag-and-drop interaktif 3D, hotkeys (Q/E, Del, Ctrl+D, Arrow keys), ghost placement preview,
 * kalkulasi beban listrik PUIL 2011, serta simulasi angsuran KPR BTN seketika.
 */
import { useEffect, useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  KATALOG_ASET_BTN,
  KATALOG_BUKAAN_BTN,
  KATALOG_MEP_BTN,
  KATALOG_RUANGAN_BTN,
  evaluasiPenempatan,
  snapKeGrid,
  snapKeSudut,
  tepiDenah,
  proyeksikanKeDinding,
  magnetikSnapPerabotKeDinding,
  type KategoriAset,
  type ItemKatalogAset,
  type ItemKatalogBukaan,
  type ItemKatalogMep,
  type ItemKatalogRuangan,
  type TepiDenah,
  ambilModelUrlPerabot,
} from '@sigap/shared';
import { useTwin } from './store.ts';
import { ModelGltf } from './ModelAsset.tsx';
import {
  ModelStopKontak,
  ModelSaklar,
  ModelLampuPlafon,
  ModelKranAir,
  ModelAcIndoor,
  ModelAcOutdoor,
  ModelKipasPlafon,
} from './ModelMep.tsx';
import { Ikon } from './ui/Ikon.tsx';

function titikDiDalamPolygon(x: number, y: number, poly: readonly (readonly [number, number])[]): boolean {
  let diDalam = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]![0], yi = poly[i]![1];
    const xj = poly[j]![0], yj = poly[j]![1];
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersect) diDalam = !diDalam;
  }
  return diDalam;
}

// ============================================================================
// 1. KOMPONEN 3D DI DALAM CANVAS THREE.JS
// ============================================================================

export function LayerModeBangun3D() {
  const t = useTwin();
  const unit = t.unit;

  // Tangkap pelepasan klik/touch global agar drag tidak pernah tersangkut
  useEffect(() => {
    const onWindowPointerUp = () => {
      if (t.sedangDragId) {
        t.setSedangDragId(null);
      }
    };
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
    };
  }, [t.sedangDragId, t.setSedangDragId]);

  useEffect(() => {
    if (t.sedangDragId) {
      document.body.style.cursor = 'grabbing';
    } else {
      document.body.style.cursor = 'default';
    }
  }, [t.sedangDragId]);

  // Evaluasi anti-clash dan kepatuhan pintu F131 untuk item yang sedang dipilih
  const itemTerpilih = useMemo(() => {
    return t.perabotInstances.find((p) => p.instanceId === t.itemTerpilihId);
  }, [t.perabotInstances, t.itemTerpilihId]);

  // Semua tepi denah dinding untuk snapping bukaan & utilitas dinding
  const semuaTepi = useMemo(() => tepiDenah(unit.ruangan), [unit.ruangan]);

  // Bounding box amplop bangunan untuk grid dan clamp penempatan perabot dinamis
  const batasAmplop = useMemo(() => {
    const amplop = t.geometri.amplop;
    let minX = 0, minZ = 0, maxX = 6, maxZ = 6;
    if (amplop && amplop.length >= 3) {
      minX = Infinity; minZ = Infinity; maxX = -Infinity; maxZ = -Infinity;
      for (const [x, z] of amplop) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
    }
    const sizeX = Math.max(2, maxX - minX);
    const sizeZ = Math.max(2, maxZ - minZ);
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const sizeMax = Math.max(sizeX, sizeZ);
    return { minX, minZ, maxX, maxZ, sizeX, sizeZ, cx, cz, sizeMax };
  }, [t.geometri.amplop]);

  const evaluasiItem = useMemo(() => {
    if (!itemTerpilih) return null;
    const k = KATALOG_ASET_BTN.find((a) => a.id === itemTerpilih.katalogId);
    const dimensi = k ? k.dimensi : [0.8, 0.8, 0.8] as [number, number, number];
    return evaluasiPenempatan(itemTerpilih.posisi, dimensi, unit);
  }, [itemTerpilih, unit]);

  // Evaluasi penempatan untuk ghost preview kursor penempatan katalog perabot
  const evaluasiGhostPerabot = useMemo(() => {
    if (!t.modePenempatanKatalog || !t.posisiKursorLantai) return null;
    return evaluasiPenempatan(
      t.posisiKursorLantai,
      t.modePenempatanKatalog.dimensi,
      unit,
    );
  }, [t.modePenempatanKatalog, t.posisiKursorLantai, unit]);

  // Snapping bukaan (pintu & jendela) ke segmen dinding terdekat
  const snapDindingBukaan = useMemo(() => {
    if (!t.modePenempatanBukaan || !t.posisiKursorLantai) return null;
    const [kx, kz] = [t.posisiKursorLantai[0], t.posisiKursorLantai[1]];
    let tepiTerdekat: TepiDenah | null = null;
    let hasilProyeksi = null;
    let jarakMin = Infinity;

    for (const tepi of semuaTepi) {
      const pr = proyeksikanKeDinding([kx, kz], [tepi.dari[0], tepi.dari[1]], [tepi.ke[0], tepi.ke[1]], 1.2);
      if (pr.jarakKeDinding < jarakMin) {
        jarakMin = pr.jarakKeDinding;
        tepiTerdekat = tepi;
        hasilProyeksi = pr;
      }
    }

    if (!tepiTerdekat || !hasilProyeksi || jarakMin > 1.2) return null;

    const dx = tepiTerdekat.ke[0] - tepiTerdekat.dari[0];
    const dz = tepiTerdekat.ke[1] - tepiTerdekat.dari[1];
    const rotasiY = -Math.atan2(dz, dx);

    return {
      tepi: tepiTerdekat,
      posisi: [hasilProyeksi.titikSnap[0], hasilProyeksi.titikSnap[1]] as [number, number],
      rotasiY,
      jarak: jarakMin,
      aman: jarakMin <= 0.6,
    };
  }, [t.modePenempatanBukaan, t.posisiKursorLantai, semuaTepi]);

  // Snapping titik MEP ke dinding atau plafon
  const snapMep = useMemo(() => {
    if (!t.modePenempatanMep || !t.posisiKursorLantai) return null;
    const [kx, kz] = [t.posisiKursorLantai[0], t.posisiKursorLantai[1]];
    const tinggi = t.modePenempatanMep.tinggiStandarM;

    if (
      t.modePenempatanMep.jenis === 'outlet' ||
      t.modePenempatanMep.jenis === 'sakelar' ||
      t.modePenempatanMep.jenis === 'keran' ||
      t.modePenempatanMep.jenis === 'shower'
    ) {
      let tepiTerdekat: TepiDenah | null = null;
      let hasilProyeksi = null;
      let jarakMin = Infinity;

      for (const tepi of semuaTepi) {
        const pr = proyeksikanKeDinding([kx, kz], [tepi.dari[0], tepi.dari[1]], [tepi.ke[0], tepi.ke[1]], 1.0);
        if (pr.jarakKeDinding < jarakMin) {
          jarakMin = pr.jarakKeDinding;
          tepiTerdekat = tepi;
          hasilProyeksi = pr;
        }
      }

      if (tepiTerdekat && hasilProyeksi && jarakMin <= 1.0) {
        const dx = tepiTerdekat.ke[0] - tepiTerdekat.dari[0];
        const dz = tepiTerdekat.ke[1] - tepiTerdekat.dari[1];
        const rotasiY = -Math.atan2(dz, dx);
        return {
          posisi: [hasilProyeksi.titikSnap[0], tinggi, hasilProyeksi.titikSnap[1]] as [number, number, number],
          rotasiY,
          ruanganId: tepiTerdekat.ruangan[0] || 'r-ruang-tamu',
        };
      }
    }

    const ruangan = unit.ruangan.find((r) => titikDiDalamPolygon(kx, kz, r.polygon));
    return {
      posisi: [kx, tinggi, kz] as [number, number, number],
      rotasiY: 0,
      ruanganId: ruangan?.id || (unit.ruangan[0]?.id ?? 'r-ruang-tamu'),
    };
  }, [t.modePenempatanMep, t.posisiKursorLantai, semuaTepi, unit.ruangan]);

  // Handle pointer move di bidang lantai kavling (dinamis dari dimensi bangunan)
  const onLantaiPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!t.modeBangunAktif) return;
    const x = e.point.x;
    const y = e.point.z;
    const xFine = snapKeGrid(Math.max(-30, Math.min(30, x)), 0.05);
    const yFine = snapKeGrid(Math.max(-30, Math.min(30, y)), 0.05);

    if (
      t.modePenempatanKatalog ||
      t.modePenempatanBukaan ||
      t.modePenempatanMep ||
      t.modePenempatanRuangan
    ) {
      if (t.modePenempatanKatalog) {
        // Terapkan snapping magnetik ke dinding terdekat untuk katalog yang akan dipasang
        const snap = magnetikSnapPerabotKeDinding(
          [xFine, yFine],
          t.modePenempatanKatalog.dimensi,
          0,
          semuaTepi,
          0.22,
        );
        t.setPosisiKursorLantai([snap.posisiSnap[0], snap.posisiSnap[1], 0]);
      } else {
        t.setPosisiKursorLantai([xFine, yFine, 0]);
      }
    } else if (t.sedangDragId) {
      const draggedItem = t.perabotInstances.find((p) => p.instanceId === t.sedangDragId);
      const k = draggedItem ? KATALOG_ASET_BTN.find((a) => a.id === draggedItem.katalogId) : null;
      const dimensi = k ? k.dimensi : [0.8, 0.8, 0.8] as [number, number, number];
      // Snapping magnetik presisi menempel pas pada muka dinding interior maupun perimeter
      const snap = magnetikSnapPerabotKeDinding(
        [xFine, yFine],
        dimensi,
        draggedItem?.rotasiDeg ?? 0,
        semuaTepi,
        0.22,
      );
      t.setPosisiPerabot(t.sedangDragId, snap.posisiSnap[0], snap.posisiSnap[1]);
    }
  };

  const onLantaiPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!t.modeBangunAktif) return;
    if (e.button !== 0) return; // Hanya klik kiri untuk menaruh/membatalkan; klik kanan dilewatkan ke kamera
    const x = e.point.x;
    const y = e.point.z;
    const xFine = snapKeGrid(Math.max(-30, Math.min(30, x)), 0.05);
    const yFine = snapKeGrid(Math.max(-30, Math.min(30, y)), 0.05);

    if (t.modePenempatanKatalog) {
      e.stopPropagation();
      const snap = magnetikSnapPerabotKeDinding(
        [xFine, yFine],
        t.modePenempatanKatalog.dimensi,
        0,
        semuaTepi,
        0.22,
      );
      t.pasangPerabotDiKoordinat(t.modePenempatanKatalog.id, snap.posisiSnap[0], snap.posisiSnap[1]);
    } else if (t.modePenempatanBukaan && snapDindingBukaan) {
      e.stopPropagation();
      t.pasangBukaanDiTembok(
        t.modePenempatanBukaan.id,
        snapDindingBukaan.posisi,
        snapDindingBukaan.tepi.ruangan[0] || 'luar',
        snapDindingBukaan.tepi.ruangan[1] || 'luar',
      );
    } else if (t.modePenempatanMep && snapMep) {
      e.stopPropagation();
      t.pasangTitikMep(
        t.modePenempatanMep.id,
        [snapMep.posisi[0], snapMep.posisi[2], snapMep.posisi[1]],
        snapMep.ruanganId,
      );
    } else if (t.modePenempatanRuangan) {
      e.stopPropagation();
      t.pasangRuanganDiDenah(t.modePenempatanRuangan.id, [xFine, yFine]);
    } else {
      // Klik di lantai kosong -> batalkan pilihan
      t.pilihItem(null);
    }
  };

  const onLantaiPointerUp = () => {
    if (t.sedangDragId) {
      t.setSedangDragId(null);
    }
  };

  return (
    <group name="mode-bangun-3d">
      {/* Kisi-kisi magnetik (10 cm) di atas plat lantai kavling dinamis */}
      {t.modeBangunAktif && (
        <gridHelper
          args={[batasAmplop.sizeMax + 4, Math.round((batasAmplop.sizeMax + 4) * 10), '#0284c7', '#334155']}
          position={[batasAmplop.cx, 0.005, batasAmplop.cz]}
        />
      )}

      {/* Bidang transparan penangkap interaksi pointer mouse di lantai */}
      {t.modeBangunAktif && (
        <mesh
          position={[0, 0.001, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={onLantaiPointerMove}
          onPointerDown={onLantaiPointerDown}
          onPointerUp={onLantaiPointerUp}
        >
          <planeGeometry args={[120, 120]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* 1. RENDER SELURUH INSTANCE PERABOT DI DENAH */}
      {t.perabotInstances.map((item) => {
        const isSelected = item.instanceId === t.itemTerpilihId;
        const url = ('modelUrl' in item && item.modelUrl)
          ? item.modelUrl
          : ambilModelUrlPerabot(item.katalogId, item.nama);

        // Denah [X, Y, Z] -> Three.js [X, Z, Y]
        const posisi3D: [number, number, number] = [
          item.posisi[0],
          item.posisi[2],
          item.posisi[1],
        ];
        const rotasiYRad = (item.rotasiDeg * Math.PI) / 180;

        return (
          <group
            key={item.instanceId}
            onPointerDown={(e) => {
              if (!t.modeBangunAktif) return;
              if (e.button !== 0) return; // Hanya klik kiri untuk memindahkan perabot
              e.stopPropagation();
              t.pilihItem(item.instanceId, 'perabot');
              t.setSedangDragId(item.instanceId);
            }}
            onPointerOver={() => {
              if (t.modeBangunAktif && !t.modePenempatanKatalog) {
                document.body.style.cursor = 'grab';
              }
            }}
            onPointerOut={() => {
              if (t.modeBangunAktif && !t.sedangDragId) {
                document.body.style.cursor = 'default';
              }
            }}
          >
            {url.includes('ceilingFan') || url === 'mep://fan-ceiling' || item.katalogId === 'ast-fan-ceiling' ? (
              <ModelGltf
                url="/models/ceilingFan.glb"
                posisi={posisi3D}
                rotasi={[0, rotasiYRad, 0]}
                skala={item.skala}
                pivot="center-top"
                onClick={() => {
                  t.pilihItem(item.instanceId, 'perabot');
                }}
              />
            ) : url.includes('airConditioner') || url === 'mep://ac-indoor' || item.katalogId === 'ast-ac-split' ? (
              <ModelGltf
                url="/models/airConditioner.glb"
                posisi={posisi3D}
                rotasi={[0, rotasiYRad, 0]}
                skala={item.skala}
                pivot="center-bottom"
                onClick={() => {
                  t.pilihItem(item.instanceId, 'perabot');
                }}
              />
            ) : url.includes('acOutdoor') || url === 'mep://ac-outdoor' || item.katalogId === 'ast-ac-outdoor' ? (
              <ModelGltf
                url="/models/acOutdoor.glb"
                posisi={posisi3D}
                rotasi={[0, rotasiYRad, 0]}
                skala={item.skala}
                pivot="center-bottom"
                onClick={() => {
                  t.pilihItem(item.instanceId, 'perabot');
                }}
              />
            ) : (
              <ModelGltf
                url={url}
                posisi={posisi3D}
                rotasi={[0, rotasiYRad, 0]}
                skala={item.skala}
                pivot="center-bottom"
                onClick={() => {
                  t.pilihItem(item.instanceId, 'perabot');
                }}
              />
            )}

            {/* Indikator visual tapak perabot (footprint) presisi pas seukuran objek tanpa lingkar mengambang */}
            {isSelected && (() => {
              const k = KATALOG_ASET_BTN.find((a) => a.id === item.katalogId);
              const pX = k ? k.dimensi[0] : 0.8;
              const lZ = k ? k.dimensi[1] : 0.8;
              const isBulat = item.katalogId === 'ast-plant-pot' || item.katalogId === 'ast-lamp-floor';
              const rBulat = Math.max(pX, lZ) / 2 + 0.03;
              const warna = evaluasiItem?.aman ? '#10b981' : '#ef4444';

              if (isBulat) {
                return (
                  <mesh position={[posisi3D[0], 0.015, posisi3D[2]]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[Math.max(0.08, rBulat - 0.04), rBulat + 0.02, 32]} />
                    <meshBasicMaterial color={warna} transparent opacity={0.85} side={THREE.DoubleSide} />
                  </mesh>
                );
              }

              return (
                <group position={[posisi3D[0], 0.015, posisi3D[2]]} rotation={[0, rotasiYRad, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[pX, lZ]} />
                    <meshBasicMaterial color={warna} transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
                  </mesh>
                  <lineSegments rotation={[-Math.PI / 2, 0, 0]}>
                    <edgesGeometry args={[new THREE.PlaneGeometry(pX + 0.02, lZ + 0.02)]} />
                    <lineBasicMaterial color={warna} linewidth={2} />
                  </lineSegments>
                </group>
              );
            })()}
          </group>
        );
      })}

      {/* 2. RENDER AREA INTERAKTIF BUKAAN (PINTU & JENDELA) */}
      {t.modeBangunAktif && unit.bukaan.map((b) => {
        const isSelected = b.id === t.itemTerpilihId;
        const kd = t.geometri.dinding.find((k) => k.bukaanId === b.id && k.jenis === 'lintel')
          ?? t.geometri.dinding.find((k) => k.bukaanId === b.id);
        const rotY = kd ? -Math.atan2(kd.ke[1] - kd.dari[1], kd.ke[0] - kd.dari[0]) : 0;
        const posXZ: [number, number] = kd
          ? [(kd.dari[0] + kd.ke[0]) / 2, (kd.dari[1] + kd.ke[1]) / 2]
          : [b.posisi[0], b.posisi[1]];
        const tengahY = b.ambangM + b.tinggiM / 2;
        const pjg = kd ? Math.hypot(kd.ke[0] - kd.dari[0], kd.ke[1] - kd.dari[1]) : b.lebarM;
        return (
          <group
            key={b.id}
            position={[posXZ[0], tengahY, posXZ[1]]}
            rotation={[0, rotY, 0]}
            onClick={(e) => {
              e.stopPropagation();
              t.pilihItem(b.id, 'bukaan');
            }}
            onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'default'; }}
          >
            <mesh>
              <boxGeometry args={[pjg, b.tinggiM, 0.35]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {isSelected && (
              <mesh>
                <boxGeometry args={[pjg * 1.04, b.tinggiM * 1.04, 0.22]} />
                <meshStandardMaterial color="#38bdf8" wireframe />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 3. RENDER TITIK MEP ELEKTRIKAL REALISTIS */}
      {t.modeBangunAktif && unit.sirkuitListrik.flatMap((s) => s.titikBeban).map((tb) => {
        const isSelected = tb.id === t.itemTerpilihId;
        const pos3D: [number, number, number] = [tb.posisi[0], tb.posisi[2], tb.posisi[1]];
        return (
          <group
            key={tb.id}
            position={pos3D}
            onClick={(e) => {
              e.stopPropagation();
              t.pilihItem(tb.id, 'mep_listrik');
            }}
            onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'default'; }}
          >
            {tb.jenis === 'outlet' && <ModelStopKontak warnaStatus={isSelected ? "#38bdf8" : undefined} />}
            {tb.jenis === 'sakelar' && <ModelSaklar />}
            {tb.jenis === 'lampu' && <ModelLampuPlafon warna={isSelected ? "#38bdf8" : undefined} />}
            {tb.jenis !== 'outlet' && tb.jenis !== 'sakelar' && tb.jenis !== 'lampu' && (
              <mesh>
                <sphereGeometry args={[0.07, 12, 12]} />
                <meshStandardMaterial color={isSelected ? '#38bdf8' : '#e2e8f0'} />
              </mesh>
            )}
            {isSelected && (
              <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.16, 0.24, 16]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 4. RENDER TITIK MEP SANITAIR / PLUMBING REALISTIS */}
      {t.modeBangunAktif && unit.jalurPipa.flatMap((p) => p.keluaran).map((ko) => {
        const isSelected = ko.id === t.itemTerpilihId;
        const pos3D: [number, number, number] = [ko.posisi[0], ko.posisi[2], ko.posisi[1]];
        return (
          <group
            key={ko.id}
            position={pos3D}
            onClick={(e) => {
              e.stopPropagation();
              t.pilihItem(ko.id, 'mep_pipa');
            }}
            onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'default'; }}
          >
            {ko.jenis === 'keran' && <ModelKranAir />}
            {ko.jenis === 'shower' && <ModelKranAir />}
            {ko.jenis === 'floor_drain' && (
              <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.08, 16]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
              </mesh>
            )}
            {isSelected && (
              <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.16, 0.24, 16]} />
                <meshBasicMaterial color="#0284c7" transparent opacity={0.85} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 5. BADGE RUANGAN INTERAKTIF */}
      {t.modeBangunAktif && unit.ruangan.map((r) => {
        let cx = 0, cz = 0;
        for (const p of r.polygon) { cx += p[0]; cz += p[1]; }
        cx /= r.polygon.length; cz /= r.polygon.length;
        const isSelected = r.id === t.itemTerpilihId;

        return (
          <group
            key={r.id}
            position={[cx, 0.015, cz]}
            onClick={(e) => {
              e.stopPropagation();
              t.pilihItem(r.id, 'ruangan');
            }}
          >
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.55, 24]} />
                <meshBasicMaterial color="#0284c7" transparent opacity={0.35} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 6. GHOST PREVIEWS (PENEMPATAN INTERAKTIF) */}
      {/* Ghost Perabot */}
      {t.modePenempatanKatalog && t.posisiKursorLantai && (
        <group
          position={[
            t.posisiKursorLantai[0],
            t.posisiKursorLantai[2],
            t.posisiKursorLantai[1],
          ]}
        >
          <ModelGltf
            url={t.modePenempatanKatalog.modelUrl}
            posisi={[0, 0, 0]}
            rotasi={[0, 0, 0]}
            skala={1.0}
            pivot="center-bottom"
          />
          {(() => {
            const pX = t.modePenempatanKatalog.dimensi[0];
            const lZ = t.modePenempatanKatalog.dimensi[1];
            const isBulat = t.modePenempatanKatalog.id === 'ast-plant-pot' || t.modePenempatanKatalog.id === 'ast-lamp-floor';
            const rBulat = Math.max(pX, lZ) / 2 + 0.03;
            const warna = evaluasiGhostPerabot?.aman ? '#38bdf8' : '#ef4444';

            if (isBulat) {
              return (
                <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[Math.max(0.08, rBulat - 0.04), rBulat + 0.02, 32]} />
                  <meshBasicMaterial color={warna} transparent opacity={0.85} side={THREE.DoubleSide} />
                </mesh>
              );
            }

            return (
              <group position={[0, 0.015, 0]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[pX, lZ]} />
                  <meshBasicMaterial color={warna} transparent opacity={0.25} depthWrite={false} side={THREE.DoubleSide} />
                </mesh>
                <lineSegments rotation={[-Math.PI / 2, 0, 0]}>
                  <edgesGeometry args={[new THREE.PlaneGeometry(pX + 0.02, lZ + 0.02)]} />
                  <lineBasicMaterial color={warna} linewidth={2} />
                </lineSegments>
              </group>
            );
          })()}
        </group>
      )}

      {/* Ghost Bukaan (Pintu & Jendela) menempel pada dinding */}
      {t.modePenempatanBukaan && snapDindingBukaan && (
        <group
          position={[
            snapDindingBukaan.posisi[0],
            t.modePenempatanBukaan.ambangM + t.modePenempatanBukaan.tinggiM / 2,
            snapDindingBukaan.posisi[1],
          ]}
          rotation={[0, snapDindingBukaan.rotasiY, 0]}
        >
          <mesh>
            <boxGeometry args={[t.modePenempatanBukaan.lebarM, t.modePenempatanBukaan.tinggiM, 0.22]} />
            <meshStandardMaterial
              color={snapDindingBukaan.aman ? '#38bdf8' : '#ef4444'}
              transparent
              opacity={0.7}
              wireframe
            />
          </mesh>
          <mesh position={[0, -t.modePenempatanBukaan.tinggiM / 2 + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.35, 0.45, 16]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} />
          </mesh>
        </group>
      )}

      {/* Ghost MEP (Listrik / Sanitair) */}
      {t.modePenempatanMep && snapMep && (
        <group
          position={[snapMep.posisi[0], snapMep.posisi[1], snapMep.posisi[2]]}
          rotation={[0, snapMep.rotasiY, 0]}
        >
          {t.modePenempatanMep.jenis === 'outlet' && <ModelStopKontak warnaStatus="#38bdf8" />}
          {t.modePenempatanMep.jenis === 'sakelar' && <ModelSaklar />}
          {t.modePenempatanMep.jenis === 'lampu' && <ModelLampuPlafon warna="#38bdf8" />}
          {t.modePenempatanMep.jenis === 'keran' && <ModelKranAir />}
          {t.modePenempatanMep.jenis === 'shower' && <ModelKranAir />}
          {t.modePenempatanMep.jenis === 'floor_drain' && (
            <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.08, 16]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
          )}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshBasicMaterial color="#38bdf8" wireframe />
          </mesh>
        </group>
      )}

      {/* Ghost Ruangan (Modul Ekstensi) */}
      {t.modePenempatanRuangan && t.posisiKursorLantai && (
        <group
          position={[
            t.posisiKursorLantai[0] + t.modePenempatanRuangan.lebarM / 2,
            0.02,
            t.posisiKursorLantai[1] + t.modePenempatanRuangan.panjangM / 2,
          ]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[t.modePenempatanRuangan.lebarM, t.modePenempatanRuangan.panjangM]} />
            <meshStandardMaterial color="#0284c7" transparent opacity={0.35} />
          </mesh>
          <mesh position={[0, t.modePenempatanRuangan.tinggiM / 2, 0]}>
            <boxGeometry
              args={[
                t.modePenempatanRuangan.lebarM,
                t.modePenempatanRuangan.tinggiM,
                t.modePenempatanRuangan.panjangM,
              ]}
            />
            <meshStandardMaterial color="#38bdf8" wireframe />
          </mesh>
        </group>
      )}
    </group>
  );
}

// ============================================================================
// 2. BAGIAN UI STUDIO
// ============================================================================

/** Hotkey khusus studio untuk seluruh jenis objek yang dipilih. */
export function useHotkeyStudio(beriToast: (p: string) => void) {
  const t = useTwin();
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      if (e.key === 'Escape') {
        if (
          t.modePenempatanKatalog ||
          t.modePenempatanBukaan ||
          t.modePenempatanMep ||
          t.modePenempatanRuangan
        ) {
          t.setModePenempatanKatalog(null);
          t.setModePenempatanBukaan(null);
          t.setModePenempatanMep(null);
          t.setModePenempatanRuangan(null);
          t.setPosisiKursorLantai(null);
        } else if (t.itemTerpilihId) {
          t.pilihItem(null);
        }
        return;
      }
      if (!t.itemTerpilihId) return;

      // Hotkey perabot
      if (t.tipeTerpilih === 'perabot') {
        if (e.key === 'q' || e.key === 'Q') t.putarPerabot(t.itemTerpilihId, -45);
        else if (e.key === 'e' || e.key === 'E') t.putarPerabot(t.itemTerpilihId, 45);
        else if (e.key === 'Delete' || e.key === 'Backspace') {
          t.hapusPerabotDariDenah(t.itemTerpilihId);
          beriToast('Objek dihapus dari denah');
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
          e.preventDefault();
          t.duplikatPerabot(t.itemTerpilihId);
          beriToast('Objek diduplikasi');
        } else if (e.key === 'ArrowUp') t.geserPerabot(t.itemTerpilihId, 0, -0.05);
        else if (e.key === 'ArrowDown') t.geserPerabot(t.itemTerpilihId, 0, 0.05);
        else if (e.key === 'ArrowLeft') t.geserPerabot(t.itemTerpilihId, -0.05, 0);
        else if (e.key === 'ArrowRight') t.geserPerabot(t.itemTerpilihId, 0.05, 0);
      } else if (t.tipeTerpilih === 'bukaan') {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          t.hapusBukaan(t.itemTerpilihId);
          beriToast('Bukaan dihapus dari dinding');
        }
      } else if (t.tipeTerpilih === 'mep_listrik' || t.tipeTerpilih === 'mep_pipa') {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          t.hapusTitikMep(t.itemTerpilihId);
          beriToast('Titik utilitas MEP dihapus');
        }
      } else if (t.tipeTerpilih === 'ruangan') {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          t.hapusRuanganDariDenah(t.itemTerpilihId);
          beriToast('Ruangan dihapus dari denah');
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [t, beriToast]);
}

export const rupiah = (v: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);

const KATEGORI_PERABOT: readonly (KategoriAset | 'semua')[] =
  ['semua', 'ruang_tamu', 'kamar', 'dapur', 'kamar_mandi'];

const LABEL_KATEGORI: Record<string, string> = {
  semua: 'Semua', ruang_tamu: 'Ruang tamu', kamar: 'Kamar',
  dapur: 'Dapur', kamar_mandi: 'Kamar mandi',
};

/* ------------------------------------------------------------------------
   Katalog Aset & Konstruksi Studio — Kolom Kiri
   ---------------------------------------------------------------------- */

export function KatalogStudio({ beriToast }: { beriToast: (p: string) => void }) {
  const t = useTwin();
  const [kategoriPerabot, setKategoriPerabot] = useState<KategoriAset | 'semua'>('semua');
  const [filterBukaan, setFilterBukaan] = useState<'semua' | 'pintu' | 'jendela' | 'ventilasi'>('semua');
  const [filterMep, setFilterMep] = useState<'semua' | 'listrik' | 'plumbing'>('semua');
  const [cari, setCari] = useState('');

  const daftarPerabot = KATALOG_ASET_BTN.filter((item) => {
    const cocokKat = kategoriPerabot === 'semua' || item.kategori === kategoriPerabot;
    const cocokCari = cari.trim() === '' || item.nama.toLowerCase().includes(cari.toLowerCase());
    return cocokKat && cocokCari;
  });

  const daftarBukaan = KATALOG_BUKAAN_BTN.filter((item) => {
    const cocokKat = filterBukaan === 'semua' || item.tipe === filterBukaan;
    const cocokCari = cari.trim() === '' || item.nama.toLowerCase().includes(cari.toLowerCase());
    return cocokKat && cocokCari;
  });

  const daftarMep = KATALOG_MEP_BTN.filter((item) => {
    const cocokKat = filterMep === 'semua' || item.kategori === filterMep;
    const cocokCari = cari.trim() === '' || item.nama.toLowerCase().includes(cari.toLowerCase());
    return cocokKat && cocokCari;
  });

  const daftarRuangan = KATALOG_RUANGAN_BTN.filter((item) => {
    return cari.trim() === '' || item.nama.toLowerCase().includes(cari.toLowerCase());
  });

  const jumlahItemAktif =
    t.tabStudio === 'perabot' ? daftarPerabot.length :
    t.tabStudio === 'bukaan' ? daftarBukaan.length :
    t.tabStudio === 'mep' ? daftarMep.length : daftarRuangan.length;

  return (
    <aside className="studio-katalog" aria-label="Katalog perabot, bukaan, MEP, dan ruangan">
      <div className="studio-katalog-kepala">
        <div className="studio-katalog-judul">
          <span className="label-seksi">
            <Ikon
              nama={
                t.tabStudio === 'perabot' ? 'kubus' :
                t.tabStudio === 'bukaan' ? 'pintu' :
                t.tabStudio === 'mep' ? 'petir' : 'rumah'
              }
              ukuran={14}
            />
            <span>
              {t.tabStudio === 'perabot' && 'Katalog Perabot'}
              {t.tabStudio === 'bukaan' && 'Pintu & Jendela'}
              {t.tabStudio === 'mep' && 'Listrik & Sanitair'}
              {t.tabStudio === 'ruangan' && 'Modul Ruangan'}
            </span>
          </span>
          <span className="pil navy" style={{ fontSize: 10.5, padding: '2px 8px' }}>
            {jumlahItemAktif} opsi
          </span>
        </div>

        {/* Tab Selector Utama Studio */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginTop: 4 }}>
          <button
            type="button"
            className={`btn-kecil${t.tabStudio === 'perabot' ? ' btn-utama' : ''}`}
            onClick={() => t.setTabStudio('perabot')}
            title="Katalog Perabot & Furnitur"
            style={{ padding: '4px 2px', fontSize: 11, textAlign: 'center' }}
          >
            Perabot
          </button>
          <button
            type="button"
            className={`btn-kecil${t.tabStudio === 'bukaan' ? ' btn-utama' : ''}`}
            onClick={() => t.setTabStudio('bukaan')}
            title="Bukaan Dinding (Pintu & Jendela)"
            style={{ padding: '4px 2px', fontSize: 11, textAlign: 'center' }}
          >
            Bukaan
          </button>
          <button
            type="button"
            className={`btn-kecil${t.tabStudio === 'mep' ? ' btn-utama' : ''}`}
            onClick={() => t.setTabStudio('mep')}
            title="Titik Elektrikal & Plumbing"
            style={{ padding: '4px 2px', fontSize: 11, textAlign: 'center' }}
          >
            MEP
          </button>
          <button
            type="button"
            className={`btn-kecil${t.tabStudio === 'ruangan' ? ' btn-utama' : ''}`}
            onClick={() => t.setTabStudio('ruangan')}
            title="Tambah Modul Ruangan"
            style={{ padding: '4px 2px', fontSize: 11, textAlign: 'center' }}
          >
            Ruangan
          </button>
        </div>

        <div className="studio-cari-kotak" style={{ marginTop: 6 }}>
          <Ikon nama="cari" ukuran={14} kelas="studio-cari-ikon" />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder={`Cari di ${t.tabStudio}…`}
            aria-label="Cari di katalog"
            className="studio-cari-input"
          />
          {cari && (
            <button
              type="button"
              className="studio-cari-bersih"
              onClick={() => setCari('')}
              title="Bersihkan pencarian"
              aria-label="Bersihkan pencarian"
            >
              <Ikon nama="silang" ukuran={12} />
            </button>
          )}
        </div>

        {/* Filter sub-kategori sesuai tab aktif */}
        {t.tabStudio === 'perabot' && (
          <div className="studio-kategori-bar" role="tablist" aria-label="Filter kategori perabot">
            {KATEGORI_PERABOT.map((k) => (
              <button
                key={k}
                type="button"
                className={`studio-kategori-chip${kategoriPerabot === k ? ' aktif' : ''}`}
                onClick={() => setKategoriPerabot(k)}
                role="tab"
                aria-selected={kategoriPerabot === k}
              >
                {LABEL_KATEGORI[k]}
              </button>
            ))}
          </div>
        )}

        {t.tabStudio === 'bukaan' && (
          <div className="studio-kategori-bar" role="tablist" aria-label="Filter jenis bukaan">
            {(['semua', 'pintu', 'jendela', 'ventilasi'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`studio-kategori-chip${filterBukaan === k ? ' aktif' : ''}`}
                onClick={() => setFilterBukaan(k)}
                role="tab"
              >
                {k.charAt(0).toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>
        )}

        {t.tabStudio === 'mep' && (
          <div className="studio-kategori-bar" role="tablist" aria-label="Filter kategori utilitas">
            {(['semua', 'listrik', 'plumbing'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`studio-kategori-chip${filterMep === k ? ' aktif' : ''}`}
                onClick={() => setFilterMep(k)}
                role="tab"
              >
                {k === 'plumbing' ? 'Air & Pipa' : k.charAt(0).toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Banner status penempatan aktif */}
      {t.modePenempatanKatalog && (
        <div className="studio-pasang">
          <div className="studio-pasang-atas">
            <span className="studio-pasang-titik" />
            <b>{t.modePenempatanKatalog.nama}</b>
            <button
              type="button"
              className="studio-pasang-batal"
              onClick={() => t.setModePenempatanKatalog(null)}
              title="Batal menaruh (Esc)"
            >
              <Ikon nama="silang" ukuran={11} /> Batal
            </button>
          </div>
          <span className="studio-pasang-ket">
            Klik lantai denah untuk menaruh · <kbd>Q</kbd><kbd>E</kbd> putar · <kbd>Esc</kbd> batal
          </span>
        </div>
      )}

      {t.modePenempatanBukaan && (
        <div className="studio-pasang">
          <div className="studio-pasang-atas">
            <span className="studio-pasang-titik" style={{ background: '#38bdf8' }} />
            <b>{t.modePenempatanBukaan.nama}</b>
            <button
              type="button"
              className="studio-pasang-batal"
              onClick={() => t.setModePenempatanBukaan(null)}
              title="Batal menaruh (Esc)"
            >
              <Ikon nama="silang" ukuran={11} /> Batal
            </button>
          </div>
          <span className="studio-pasang-ket">
            Arahkan ke garis dinding denah untuk menempelkan · Klik untuk melubangi dinding
          </span>
        </div>
      )}

      {t.modePenempatanMep && (
        <div className="studio-pasang">
          <div className="studio-pasang-atas">
            <span className="studio-pasang-titik" style={{ background: '#eab308' }} />
            <b>{t.modePenempatanMep.nama}</b>
            <button
              type="button"
              className="studio-pasang-batal"
              onClick={() => t.setModePenempatanMep(null)}
              title="Batal menaruh (Esc)"
            >
              <Ikon nama="silang" ukuran={11} /> Batal
            </button>
          </div>
          <span className="studio-pasang-ket">
            Klik dinding atau lantai untuk memasang titik utilitas MEP
          </span>
        </div>
      )}

      {t.modePenempatanRuangan && (
        <div className="studio-pasang">
          <div className="studio-pasang-atas">
            <span className="studio-pasang-titik" style={{ background: '#10b981' }} />
            <b>{t.modePenempatanRuangan.nama}</b>
            <button
              type="button"
              className="studio-pasang-batal"
              onClick={() => t.setModePenempatanRuangan(null)}
              title="Batal menaruh (Esc)"
            >
              <Ikon nama="silang" ukuran={11} /> Batal
            </button>
          </div>
          <span className="studio-pasang-ket">
            Klik posisi kavling untuk menempatkan modul ruangan baru
          </span>
        </div>
      )}

      {/* Konten Daftar Item Sesuai Tab */}
      <div className="studio-katalog-daftar gulir">
        {/* TAB 1: PERABOT */}
        {t.tabStudio === 'perabot' && (
          daftarPerabot.length === 0 ? (
            <div className="studio-katalog-kosong">
              <Ikon nama="cari" ukuran={24} />
              <p>Tidak ada perabot yang cocok dengan <b>"{cari}"</b>.</p>
            </div>
          ) : (
            daftarPerabot.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`studio-aset${t.modePenempatanKatalog?.id === item.id ? ' aktif' : ''}`}
                onClick={() => {
                  t.setModePenempatanKatalog(item);
                  beriToast(`Klik lantai untuk menaruh ${item.nama}`);
                }}
                title={`${item.nama} — ${item.dimensi.join(' × ')} m — ${rupiah(item.hargaIdr)}`}
              >
                <span className="studio-aset-atas">
                  <span className="studio-aset-nama">{item.nama}</span>
                  <span className={`pil ${item.standarFlpp ? 'aman' : 'emas'} studio-aset-pil`}>
                    {item.standarFlpp ? 'FLPP' : 'Upgrade'}
                  </span>
                </span>
                <span className="studio-aset-bawah">
                  <span className="studio-aset-dimensi">
                    <Ikon nama="penggaris" ukuran={11} />
                    <span>{item.dimensi.join(' × ')} m</span>
                  </span>
                  <span className="studio-aset-harga">{rupiah(item.hargaIdr)}</span>
                </span>
              </button>
            ))
          )
        )}

        {/* TAB 2: BUKAAN (PINTU & JENDELA) */}
        {t.tabStudio === 'bukaan' && (
          daftarBukaan.length === 0 ? (
            <div className="studio-katalog-kosong">
              <Ikon nama="cari" ukuran={24} />
              <p>Tidak ada bukaan yang cocok.</p>
            </div>
          ) : (
            daftarBukaan.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`studio-aset${t.modePenempatanBukaan?.id === item.id ? ' aktif' : ''}`}
                onClick={() => {
                  t.setModePenempatanBukaan(item);
                  beriToast(`Arahkan ke garis dinding untuk memasang ${item.nama}`);
                }}
                title={`${item.nama} — ${item.lebarM} × ${item.tinggiM} m — ${rupiah(item.hargaIdr)}`}
              >
                <span className="studio-aset-atas">
                  <span className="studio-aset-nama">{item.nama}</span>
                  <span className="pil navy studio-aset-pil">{item.tipe.toUpperCase()}</span>
                </span>
                <span className="studio-aset-bawah">
                  <span className="studio-aset-dimensi">
                    <Ikon nama="penggaris" ukuran={11} />
                    <span>{item.lebarM} × {item.tinggiM} m (ambang {item.ambangM}m)</span>
                  </span>
                  <span className="studio-aset-harga">{rupiah(item.hargaIdr)}</span>
                </span>
              </button>
            ))
          )
        )}

        {/* TAB 3: MEP (LISTRIK & SANITAIR) */}
        {t.tabStudio === 'mep' && (
          daftarMep.length === 0 ? (
            <div className="studio-katalog-kosong">
              <Ikon nama="cari" ukuran={24} />
              <p>Tidak ada utilitas yang cocok.</p>
            </div>
          ) : (
            daftarMep.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`studio-aset${t.modePenempatanMep?.id === item.id ? ' aktif' : ''}`}
                onClick={() => {
                  t.setModePenempatanMep(item);
                  beriToast(`Klik dinding/lantai untuk memasang ${item.nama}`);
                }}
                title={`${item.nama} — ${rupiah(item.hargaIdr)}`}
              >
                <span className="studio-aset-atas">
                  <span className="studio-aset-nama">{item.nama}</span>
                  <span className={`pil ${item.kategori === 'listrik' ? 'emas' : 'navy'} studio-aset-pil`}>
                    {item.kategori.toUpperCase()}
                  </span>
                </span>
                <span className="studio-aset-bawah">
                  <span className="studio-aset-dimensi">
                    <Ikon nama="penggaris" ukuran={11} />
                    <span>Tinggi {item.tinggiStandarM} m {item.vaNominal ? `· ${item.vaNominal} VA` : ''}</span>
                  </span>
                  <span className="studio-aset-harga">{rupiah(item.hargaIdr)}</span>
                </span>
              </button>
            ))
          )
        )}

        {/* TAB 4: MODUL RUANGAN EKSTENSI */}
        {t.tabStudio === 'ruangan' && (
          daftarRuangan.length === 0 ? (
            <div className="studio-katalog-kosong">
              <Ikon nama="cari" ukuran={24} />
              <p>Tidak ada modul ruangan yang cocok.</p>
            </div>
          ) : (
            daftarRuangan.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`studio-aset${t.modePenempatanRuangan?.id === item.id ? ' aktif' : ''}`}
                onClick={() => {
                  t.setModePenempatanRuangan(item);
                  beriToast(`Klik kavling untuk menaruh modul ${item.nama}`);
                }}
                title={`${item.nama} — ${item.lebarM} × ${item.panjangM} m`}
              >
                <span className="studio-aset-atas">
                  <span className="studio-aset-nama">{item.nama}</span>
                  <span className="pil aman studio-aset-pil">{item.lebarM * item.panjangM} m²</span>
                </span>
                <span className="studio-aset-bawah">
                  <span className="studio-aset-dimensi">
                    <Ikon nama="penggaris" ukuran={11} />
                    <span>{item.lebarM} × {item.panjangM} m (Tinggi {item.tinggiM}m)</span>
                  </span>
                  <span className="studio-aset-harga">{rupiah(item.biayaPerM2 * item.lebarM * item.panjangM)}</span>
                </span>
              </button>
            ))
          )
        )}
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------------
   Inspector Objek Terpilih — Panel Kanan Atas
   ---------------------------------------------------------------------- */

export function InspektorStudio() {
  const t = useTwin();

  // 1. Jika Objek Perabot Terpilih
  if (t.tipeTerpilih === 'perabot' || (!t.tipeTerpilih && t.itemTerpilihId)) {
    const item = t.perabotInstances.find((p) => p.instanceId === t.itemTerpilihId);
    const katalog = item ? KATALOG_ASET_BTN.find((a) => a.id === item.katalogId) : null;

    if (item && katalog) {
      const evaluasi = evaluasiPenempatan(item.posisi, katalog.dimensi, t.unit);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 14 }}>{item.nama}</h3>
              <span className="pil mono">{katalog.sku}</span>
            </div>
          </div>

          <div className="kartu" style={{ padding: '2px var(--s3)', boxShadow: 'none' }}>
            <div className="baris-data"><span>Dimensi</span><b>{katalog.dimensi.join(' × ')} m</b></div>
            <div className="baris-data">
              <span>Posisi</span>
              <b>X {item.posisi[0].toFixed(2)} · Y {item.posisi[1].toFixed(2)}</b>
            </div>
            <div className="baris-data"><span>Rotasi</span><b>{item.rotasiDeg}°</b></div>
            <div className="baris-data"><span>Harga satuan</span><b>{rupiah(katalog.hargaIdr)}</b></div>
            {katalog.dayaWatt != null && (
              <div className="baris-data"><span>Daya listrik</span><b>{katalog.dayaWatt} W</b></div>
            )}
          </div>

          <div className="studio-transform">
            <div className="dpad">
              <span className="kosong-sel" />
              <button onClick={() => t.geserPerabot(item.instanceId, 0, -0.05)} title="Geser 5 cm ke atas">↑</button>
              <span className="kosong-sel" />
              <button onClick={() => t.geserPerabot(item.instanceId, -0.05, 0)} title="Geser 5 cm ke kiri">←</button>
              <button onClick={() => t.geserPerabot(item.instanceId, 0, 0.05)} title="Geser 5 cm ke bawah">↓</button>
              <button onClick={() => t.geserPerabot(item.instanceId, 0.05, 0)} title="Geser 5 cm ke kanan">→</button>
            </div>
            <div className="tombol-baris bungkus" style={{ flex: 1 }}>
              <button className="btn-kecil" onClick={() => t.putarPerabot(item.instanceId, -45)}>Putar ⟲ <kbd>Q</kbd></button>
              <button className="btn-kecil" onClick={() => t.putarPerabot(item.instanceId, 45)}>Putar ⟳ <kbd>E</kbd></button>
              <button
                className="btn-kecil btn-primer"
                onClick={() => {
                  const semuaTepi = tepiDenah(t.unit.ruangan);
                  const hasilSnap = magnetikSnapPerabotKeDinding(
                    [item.posisi[0], item.posisi[1]],
                    katalog.dimensi,
                    item.rotasiDeg,
                    semuaTepi,
                    0.8,
                    0.12,
                  );
                  t.setPosisiPerabot(item.instanceId, hasilSnap.posisiSnap[0], hasilSnap.posisiSnap[1]);
                }}
                title="Rapatkan sisi perabot menyentuh dinding terdekat (0 cm celah)"
              >
                Rapatkan Dinding
              </button>
              <button className="btn-kecil" onClick={() => t.duplikatPerabot(item.instanceId)}>Duplikat <kbd>Ctrl+D</kbd></button>
              <button className="btn-kecil btn-danger" onClick={() => t.hapusPerabotDariDenah(item.instanceId)}>
                Hapus <kbd>Del</kbd>
              </button>
            </div>
          </div>

          <div className={`banner ${evaluasi.aman ? 'aman' : 'bahaya'}`}>
            <div>
              <b>{evaluasi.aman ? 'Penempatan aman' : 'Penempatan melanggar tata ruang'}</b>
              {evaluasi.aman
                ? 'Tidak menabrak objek lain dan tidak menghalangi daun pintu.'
                : <ul>{evaluasi.pelanggaran.map((p, i) => <li key={i}>{p}</li>)}</ul>}
            </div>
          </div>
        </div>
      );
    }
  }

  // 2. Jika Bukaan Dinding Terpilih (Pintu / Jendela)
  if (t.tipeTerpilih === 'bukaan' && t.itemTerpilihId) {
    const b = t.unit.bukaan.find((item) => item.id === t.itemTerpilihId);
    if (b) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 14 }}>{b.tipe.toUpperCase()} ({b.id})</h3>
            <span className="pil navy">{b.tipe}</span>
          </div>

          <div className="kartu" style={{ padding: '2px var(--s3)', boxShadow: 'none' }}>
            <div className="baris-data"><span>Lebar bukaan</span><b>{b.lebarM.toFixed(2)} m</b></div>
            <div className="baris-data"><span>Tinggi bukaan</span><b>{b.tinggiM.toFixed(2)} m</b></div>
            <div className="baris-data"><span>Ambang bawah (sill)</span><b>{b.ambangM.toFixed(2)} m</b></div>
            <div className="baris-data"><span>Koordinat denah</span><b>X {b.posisi[0].toFixed(2)} · Y {b.posisi[1].toFixed(2)}</b></div>
            <div className="baris-data"><span>Menghubungkan</span><b>{b.dariRuangan} ➔ {b.keRuangan}</b></div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="label-seksi">Sesuaikan Ambang Bawah</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="btn-kecil" onClick={() => t.ubahBukaan(b.id, { ambangM: 0.0 })}>Pintu (0m)</button>
              <button className="btn-kecil" onClick={() => t.ubahBukaan(b.id, { ambangM: 0.8 })}>Jendela (0.8m)</button>
              <button className="btn-kecil" onClick={() => t.ubahBukaan(b.id, { ambangM: 1.8 })}>Ventilasi (1.8m)</button>
            </div>
          </div>

          <div className="tombol-baris" style={{ marginTop: 6 }}>
            <button
              className="btn-kecil btn-danger"
              style={{ width: '100%' }}
              onClick={() => t.hapusBukaan(b.id)}
            >
              <Ikon nama="sampah" ukuran={12} /> Hapus Bukaan dari Dinding
            </button>
          </div>
        </div>
      );
    }
  }

  // 3. Jika Titik MEP Terpilih (Listrik atau Plumbing)
  if ((t.tipeTerpilih === 'mep_listrik' || t.tipeTerpilih === 'mep_pipa') && t.itemTerpilihId) {
    const titikListrik = t.unit.sirkuitListrik.flatMap((s) => s.titikBeban).find((tb) => tb.id === t.itemTerpilihId);
    const titikAir = t.unit.jalurPipa.flatMap((p) => p.keluaran).find((k) => k.id === t.itemTerpilihId);

    if (titikListrik) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 14 }}>Titik Beban Listrik</h3>
            <span className="pil emas">{titikListrik.jenis.toUpperCase()}</span>
          </div>

          <div className="kartu" style={{ padding: '2px var(--s3)', boxShadow: 'none' }}>
            <div className="baris-data"><span>Jenis titik</span><b>{titikListrik.jenis}</b></div>
            <div className="baris-data"><span>Daya nominal</span><b>{titikListrik.vaNominal} VA</b></div>
            <div className="baris-data"><span>Ruangan</span><b>{titikListrik.ruangan}</b></div>
            <div className="baris-data"><span>Posisi [X, Y, Z]</span><b>{titikListrik.posisi.map((v) => v.toFixed(2)).join(' · ')} m</b></div>
          </div>

          <button
            className="btn-kecil btn-danger"
            style={{ width: '100%', marginTop: 6 }}
            onClick={() => t.hapusTitikMep(titikListrik.id)}
          >
            <Ikon nama="sampah" ukuran={12} /> Hapus Titik Listrik
          </button>
        </div>
      );
    }

    if (titikAir) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 14 }}>Titik Keluaran Air</h3>
            <span className="pil navy">{titikAir.jenis.toUpperCase()}</span>
          </div>

          <div className="kartu" style={{ padding: '2px var(--s3)', boxShadow: 'none' }}>
            <div className="baris-data"><span>Jenis keluaran</span><b>{titikAir.jenis}</b></div>
            <div className="baris-data"><span>Ruangan</span><b>{titikAir.ruangan}</b></div>
            <div className="baris-data"><span>Posisi [X, Y, Z]</span><b>{titikAir.posisi.map((v) => v.toFixed(2)).join(' · ')} m</b></div>
          </div>

          <button
            className="btn-kecil btn-danger"
            style={{ width: '100%', marginTop: 6 }}
            onClick={() => t.hapusTitikMep(titikAir.id)}
          >
            <Ikon nama="sampah" ukuran={12} /> Hapus Titik Sanitair
          </button>
        </div>
      );
    }
  }

  // 4. Jika Ruangan Terpilih
  if (t.tipeTerpilih === 'ruangan' && t.itemTerpilihId) {
    const r = t.unit.ruangan.find((item) => item.id === t.itemTerpilihId);
    if (r) {
      // Hitung luas poligon lantai sederhana
      let luasM2 = 0;
      const poly = r.polygon;
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length;
        luasM2 += poly[i]![0] * poly[j]![1];
        luasM2 -= poly[j]![0] * poly[i]![1];
      }
      luasM2 = Math.abs(luasM2) / 2;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 14 }}>{r.nama}</h3>
            <span className="pil aman">{r.fungsi.toUpperCase()}</span>
          </div>

          <div className="kartu" style={{ padding: '2px var(--s3)', boxShadow: 'none' }}>
            <div className="baris-data"><span>Estimasi luas lantai</span><b>{luasM2.toFixed(2)} m²</b></div>
            <div className="baris-data"><span>Tinggi plafon</span><b>{r.tinggiM} m</b></div>
            <div className="baris-data"><span>Jumlah sudut poligon</span><b>{r.polygon.length} titik</b></div>
          </div>

          <button
            className="btn-kecil btn-danger"
            style={{ width: '100%', marginTop: 6 }}
            onClick={() => t.hapusRuanganDariDenah(r.id)}
          >
            <Ikon nama="sampah" ukuran={12} /> Hapus Ruangan & Dinding
          </button>
        </div>
      );
    }
  }

  // Kosong
  return (
    <div className="kosong">
      <b>Belum ada objek terpilih</b>
      <span>
        Klik perabot, daun pintu, kaca jendela, titik stopkontak/kran, atau lantai ruangan
        pada denah 3D untuk melihat dan mengubah properti.
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------------
   Ringkasan Biaya, Daya & KPR — Panel Kanan Bawah
   ---------------------------------------------------------------------- */

export function RingkasanStudio() {
  const t = useTwin();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s4)' }}>
      <div>
        <span className="label-seksi">Kapasitas listrik <span className="kode-fitur">PUIL 2011</span></span>
        <div className="stat-grid" style={{ marginTop: 'var(--s2)' }}>
          <div className="stat">
            <span className="k">Beban terpasang</span>
            <span className="v">{t.bebanListrikBim.totalWatt}<small>W</small></span>
            <span className="s">{t.bebanListrikBim.totalAmpere} A</span>
          </div>
          <div className="stat">
            <span className="k">Daya PLN disarankan</span>
            <span className="v">{t.bebanListrikBim.dayaKontrakRekomendasiVa}<small>VA</small></span>
          </div>
        </div>
        <p className="catatan">{t.bebanListrikBim.keterangan}</p>
      </div>

      <div>
        <span className="label-seksi">Biaya & pembiayaan</span>
        <div className="kartu" style={{ padding: '2px var(--s3)', marginTop: 'var(--s2)', boxShadow: 'none' }}>
          <div className="baris-data"><span>Total RAB perabot</span><b>{rupiah(t.rabBim.totalBiayaIdr)}</b></div>
          <div className="baris-data"><span>Bagian standar FLPP</span><b>{rupiah(t.rabBim.biayaStandarFlppIdr)}</b></div>
          <div className="baris-data"><span>Upgrade di luar FLPP</span><b>{rupiah(t.rabBim.biayaUpgradeIdr)}</b></div>
        </div>

        <div style={{ marginTop: 'var(--s3)' }}>
          <span className="label-seksi" style={{ marginBottom: 6 }}>Tenor pembiayaan</span>
          <div className="segmen penuh" style={{ marginTop: 6 }}>
            {[5, 10, 15, 20].map((th) => (
              <button key={th} className={t.tenorKpr === th ? 'aktif' : ''} onClick={() => t.setTenorKpr(th)}>
                {th} thn
              </button>
            ))}
          </div>
        </div>

        <div
          className="kartu"
          style={{
            marginTop: 'var(--s3)', padding: 'var(--s4)',
            background: 'var(--navy-soft)', borderColor: 'var(--navy-garis)', boxShadow: 'none',
          }}
        >
          <span className="k" style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--navy)' }}>
            Estimasi cicilan renovasi
          </span>
          <div className="angka" style={{ fontSize: 22, fontWeight: 700, color: 'var(--navy)', marginTop: 2 }}>
            {rupiah(t.rabBim.simulasiKprBtn.angsuranBulananIdr)}
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--tinta-2)' }}> /bulan</span>
          </div>
          <p className="catatan">Anuitas 6,5% per tahun, tenor {t.tenorKpr} tahun.</p>
        </div>
      </div>
    </div>
  );
}
