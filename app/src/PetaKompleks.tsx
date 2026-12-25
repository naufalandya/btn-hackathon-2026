/**
 * F127 - Peta Kompleks & Pengelompokan Admin.
 *
 * Admin melihat KONDISI RUMAH (listrik, termal, sanitasi -- lewat tingkat
 * terburuk yang sama dengan dashboard grid F092), bukan isi kamera atau
 * perilaku penghuni (F009 aturan 1). Tata letak bisa ditata ulang dan
 * dikelompokkan -- berguna untuk pengelola mengawasi jalan dan kualitas
 * rumah per kelompok, bukan per unit satu-satu.
 *
 * Posisi disimpan dalam satuan SEL (bukan piksel): satu sel = 10 unit SVG,
 * supaya drag bisa snap ke grid tanpa aritmetika piksel yang rumit.
 */
import { useMemo, useRef, useState } from 'react';
import { periksaPagar, type TingkatTerburuk } from '@sigap/shared';
import { useTwin } from './store.ts';
import { WARNA_TINGKAT } from './Klaster.tsx';

const SEL = 10;
const GAP = 1.2;

function titikSvg(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; z: number } {
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, z: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: p.x, z: p.y };
}

export function PetaKompleks({ buka }: { buka: (unitId: string) => void }) {
  const peran = useTwin((s) => s.peran);
  const hierarki = useTwin((s) => s.hierarki);
  const layout = useTwin((s) => s.layoutKompleks);
  const kelompok = useTwin((s) => s.kelompokKompleks);
  const pindahUnitPeta = useTwin((s) => s.pindahUnitPeta);
  const buatKelompokPeta = useTwin((s) => s.buatKelompokPeta);
  const hapusKelompokPeta = useTwin((s) => s.hapusKelompokPeta);

  const svgRef = useRef<SVGSVGElement>(null);
  const seret = useRef<{ unitId: string; mulaiX: number; mulaiZ: number; gerak: number } | null>(null);
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set());
  const [namaKelompokBaru, setNamaKelompokBaru] = useState('');

  const bolehEdit = periksaPagar(peran, 'baca_portofolio').diizinkan;

  const tingkatPerUnit = useMemo(() => {
    const m = new Map<string, TingkatTerburuk>();
    for (const u of hierarki?.unit ?? []) m.set(u.unitId, u.tingkatTerburuk);
    return m;
  }, [hierarki]);

  const posisiPerUnit = useMemo(() => new Map(layout.map((p) => [p.unitId, { x: p.x, z: p.z }])), [layout]);

  const batas = useMemo(() => {
    let x1 = 0, z1 = 0;
    for (const p of layout) { if (p.x > x1) x1 = p.x; if (p.z > z1) z1 = p.z; }
    return { lebar: (x1 + 2) * SEL, tinggi: (z1 + 2) * SEL };
  }, [layout]);

  if (!hierarki) return null;

  const mulaiSeret = (unitId: string, e: React.PointerEvent) => {
    if (!bolehEdit) return;
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    const p = posisiPerUnit.get(unitId);
    seret.current = { unitId, mulaiX: p?.x ?? 0, mulaiZ: p?.z ?? 0, gerak: 0 };
  };

  const selamaSeret = (e: React.PointerEvent) => {
    const s = seret.current;
    if (!s || !svgRef.current) return;
    const titik = titikSvg(svgRef.current, e.clientX, e.clientY);
    const x = Math.max(0, Math.round(titik.x / SEL - 0.5));
    const z = Math.max(0, Math.round(titik.z / SEL - 0.5));
    s.gerak += 1;
    pindahUnitPeta(s.unitId, x, z);
  };

  const akhirSeret = (unitId: string) => {
    const s = seret.current;
    seret.current = null;
    // Gerak kecil (di bawah ambang) dianggap klik: toggle seleksi, bukan geser.
    if (!s || s.gerak < 2) {
      setTerpilih((prev) => {
        const next = new Set(prev);
        if (next.has(unitId)) next.delete(unitId); else next.add(unitId);
        return next;
      });
    }
  };

  const buatKelompok = () => {
    if (terpilih.size === 0 || !namaKelompokBaru.trim()) return;
    buatKelompokPeta(namaKelompokBaru.trim(), [...terpilih]);
    setNamaKelompokBaru('');
    setTerpilih(new Set());
  };

  return (
    <div className="peta-admin">
      <div className="peta-admin-toolbar">
        <span className="catatan">
          Kondisi rumah (listrik, termal, sanitasi) -- bukan kamera, bukan perilaku penghuni (F009).
          {!bolehEdit && ' Peran ini hanya bisa melihat, tidak menata layout.'}
        </span>
        {bolehEdit && (
          <div className="tombol-baris">
            <input
              placeholder={`Nama kelompok (${terpilih.size} unit terpilih)`}
              value={namaKelompokBaru}
              onChange={(e) => setNamaKelompokBaru(e.target.value)}
            />
            <button disabled={terpilih.size === 0 || !namaKelompokBaru.trim()} onClick={buatKelompok}>
              Buat kelompok
            </button>
            {terpilih.size > 0 && <button onClick={() => setTerpilih(new Set())}>Batal pilih</button>}
          </div>
        )}
      </div>

      <svg
        ref={svgRef}
        className="peta-admin-svg"
        viewBox={`0 0 ${batas.lebar} ${batas.tinggi}`}
        onPointerMove={selamaSeret}
      >
        {kelompok.map((k) => {
          let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
          for (const id of k.anggota) {
            const p = posisiPerUnit.get(id);
            if (!p) continue;
            if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x;
            if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z;
          }
          if (!Number.isFinite(x0)) return null;
          const px = x0 * SEL - 2, pz = z0 * SEL - 2;
          const lebar = (x1 - x0 + 1) * SEL, tinggi = (z1 - z0 + 1) * SEL;
          return (
            <g key={k.id}>
              <rect
                x={px} y={pz} width={lebar + 4} height={tinggi + 4}
                fill="none" stroke="#4aa3df" strokeDasharray="4 3" strokeWidth={1} rx={4}
              />
              <text x={px + 2} y={pz - 2} fontSize={5} fill="#4aa3df">{k.nama}</text>
              {bolehEdit && (
                <text
                  x={px + lebar} y={pz - 2} fontSize={5} fill="#e8453c" textAnchor="end"
                  className="peta-admin-hapus-kelompok"
                  onClick={() => hapusKelompokPeta(k.id)}
                >
                  ✕ hapus
                </text>
              )}
            </g>
          );
        })}

        {layout.map((p) => {
          const tingkat = tingkatPerUnit.get(p.unitId) ?? 'aman';
          const dipilih = terpilih.has(p.unitId);
          return (
            <rect
              key={p.unitId}
              x={p.x * SEL} y={p.z * SEL} width={SEL - GAP} height={SEL - GAP}
              rx={1.2}
              fill={WARNA_TINGKAT[tingkat]}
              stroke={dipilih ? '#ffffff' : 'none'}
              strokeWidth={dipilih ? 0.8 : 0}
              onPointerDown={(e) => mulaiSeret(p.unitId, e)}
              onPointerUp={() => akhirSeret(p.unitId)}
              onDoubleClick={() => buka(p.unitId)}
            >
              <title>{p.unitId} -- klik untuk pilih, klik dua kali untuk buka twin</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
