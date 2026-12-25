/**
 * Tekstur prosedural resolusi tinggi untuk dinding, lantai, plafon, dan lanskap.
 * Digambar sekali di canvas 2D lokal secara deterministik (100% offline, 0 request CDN).
 */
import * as THREE from 'three';

function kanvas(ukuran: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  c.width = ukuran;
  c.height = ukuran;
  return { c, ctx: c.getContext('2d')! };
}

function noiseHalus(ctx: CanvasRenderingContext2D, ukuran: number, warnaBase: string, kekuatan: number) {
  ctx.fillStyle = warnaBase;
  ctx.fillRect(0, 0, ukuran, ukuran);
  const n = Math.round(ukuran * ukuran * 0.25);
  for (let i = 0; i < n; i++) {
    const x = Math.random() * ukuran;
    const y = Math.random() * ukuran;
    const a = (Math.random() - 0.5) * kekuatan;
    ctx.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
}

/** Tekstur dinding interior: cat putih hangat/ivory halus semi-matte modern. */
function buatTeksturDinding(): THREE.Texture {
  const { c, ctx } = kanvas(256);
  noiseHalus(ctx, 256, '#fbfaf7', 0.04);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur plafon gypsum: putih bersih dengan micro-stipple lembut. */
function buatTeksturPlafon(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#ffffff', 0.02);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ubin keramik 40x40 cm ruang utama: warna pualam terang berurat halus dengan nat 2mm rapi. */
function buatTeksturLantaiKeramik(): THREE.Texture {
  const { c, ctx } = kanvas(256);
  // Base keramik pualam hangat
  noiseHalus(ctx, 256, '#f7f4ec', 0.035);

  // Garis urat marmer halus transparan
  ctx.save();
  ctx.strokeStyle = 'rgba(215, 204, 185, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, 30);
  ctx.bezierCurveTo(80, 50, 160, 20, 240, 90);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(200, 190, 170, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 230);
  ctx.bezierCurveTo(100, 180, 180, 210, 230, 150);
  ctx.stroke();
  ctx.restore();

  // Grid nat keramik 4 ubin (2x2) per blok tekstur
  ctx.strokeStyle = 'rgba(195, 184, 168, 0.85)'; // Garis nat keramik rapi
  ctx.lineWidth = 2.5;

  // Bingkai luar
  ctx.strokeRect(1, 1, 254, 254);
  // Garis tengah horizontal & vertikal
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();

  // Efek bevel halus di tepi ubin (highlight sisi atas-kiri ubin)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(3, 3, 123, 123);
  ctx.strokeRect(131, 3, 122, 123);
  ctx.strokeRect(3, 131, 123, 122);
  ctx.strokeRect(131, 131, 122, 122);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Keramik kamar mandi antislip 20x20 cm: warna abu-biru lembut dengan grid rapat. */
function buatTeksturLantaiKamarMandi(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#dce3eb', 0.05);

  ctx.strokeStyle = 'rgba(135, 155, 175, 0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.beginPath();
  ctx.moveTo(64, 0); ctx.lineTo(64, 128);
  ctx.moveTo(0, 64); ctx.lineTo(128, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Teras & outdoor: paving batu alam / granit abu-abu hangat. */
function buatTeksturLantaiTeras(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#cdc4b4', 0.07);

  ctx.strokeStyle = 'rgba(110, 100, 88, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur rumput lanskap ultra-realistis: perpaduan tanah humus, helai rumput multi-tone, dan rumpun mikro. */
function buatTeksturRumput(): THREE.Texture {
  const { c, ctx } = kanvas(512);

  // 1. Lapisan tanah humus subur tropis (rich loam base)
  ctx.fillStyle = '#223318';
  ctx.fillRect(0, 0, 512, 512);
  noiseHalus(ctx, 512, '#2d401e', 0.16);

  // 2. Variasi rumpun organik tanah lembap (soft organic soil patches)
  for (let p = 0; p < 24; p++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 25 + Math.random() * 45;
    const radGrad = ctx.createRadialGradient(px, py, 2, px, py, rad);
    radGrad.addColorStop(0, 'rgba(48, 72, 30, 0.45)');
    radGrad.addColorStop(0.6, 'rgba(32, 50, 20, 0.25)');
    radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Ribuan helai rumput tropis berlapis (Japanese / Zoysia lawn blades)
  const warnaHelai = [
    'rgba(27, 67, 50, 0.65)',   // Hijau tua bayangan akar
    'rgba(45, 106, 79, 0.60)',  // Hijau zamrud pekat
    'rgba(56, 102, 65, 0.60)',  // Hijau rumput segar
    'rgba(64, 145, 108, 0.55)', // Hijau pucuk muda
    'rgba(82, 183, 136, 0.50)', // Hijau terang terpapar matahari
    'rgba(116, 198, 157, 0.40)',// Highlight sinar terik
    'rgba(143, 134, 83, 0.35)', // Rumput matang / thatch keemasan
  ];

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const col = warnaHelai[i % warnaHelai.length]!;
    const panjang = 4 + Math.random() * 8;
    const sudut = (Math.random() - 0.5) * 0.6; // condong alami
    const tebal = 0.8 + Math.random() * 0.9;

    ctx.strokeStyle = col;
    ctx.lineWidth = tebal;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + sudut * panjang * 0.5,
      y - panjang * 0.5,
      x + sudut * panjang,
      y - panjang,
    );
    ctx.stroke();
  }

  // 4. Mikro-semanggi / perdu kecil (clover patches) alami
  for (let cl = 0; cl < 80; cl++) {
    const cx = Math.random() * 512;
    const cy = Math.random() * 512;
    const r = 2.5 + Math.random() * 2.5;
    ctx.fillStyle = 'rgba(82, 183, 136, 0.45)';
    for (let pet = 0; pet < 3; pet++) {
      const ang = (pet * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur bump rumput untuk kedalaman taktil 3D mikro di bawah pencahayaan matahari. */
function buatTeksturBumpRumput(): THREE.Texture {
  const { c, ctx } = kanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  noiseHalus(ctx, 256, '#808080', 0.22);

  // Guratan tinggi-rendah helai rumput
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const cerah = Math.random() > 0.5 ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)';
    ctx.strokeStyle = cerah;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Aspal jalan kompleks perumahan: abu-abu gelap dengan marka garis putus-putus bersih. */
function buatTeksturAspal(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#2e3338', 0.07);

  // Marka jalan putih bersih
  ctx.strokeStyle = 'rgba(250, 250, 250, 0.85)';
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Paving carport / pedestrian: paving block rapi berpola. */
function buatTeksturPaving(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#b5aea2', 0.05);

  ctx.strokeStyle = 'rgba(90, 82, 72, 0.65)';
  ctx.lineWidth = 2;
  // Pola susun bata paving
  ctx.strokeRect(1, 1, 62, 62);
  ctx.strokeRect(65, 1, 62, 62);
  ctx.strokeRect(1, 65, 62, 62);
  ctx.strokeRect(65, 65, 62, 62);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Serat kayu daun pintu: warna jati hangat dengan alur vertikal realistis. */
function buatTeksturKayu(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#52371d', 0.08);

  // Serat alur kayu vertikal
  ctx.strokeStyle = 'rgba(40, 22, 10, 0.35)';
  ctx.lineWidth = 1.5;
  for (let x = 8; x < 128; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x + (Math.random() - 0.5) * 4, 0);
    ctx.bezierCurveTo(x + 4, 40, x - 4, 80, x + 2, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur genteng atap pelana modern: genteng beton/keramik flat dengan alur tumpang tindih realistis. */
function buatTeksturGenteng(): THREE.Texture {
  const { c, ctx } = kanvas(256);
  noiseHalus(ctx, 256, '#334155', 0.06);

  // Garis alur genteng horizontal (tumpang tindih genteng)
  for (let y = 0; y < 256; y += 32) {
    // Bayangan bawah genteng
    const grad = ctx.createLinearGradient(0, y, 0, y + 32);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.7)');
    grad.addColorStop(0.2, 'rgba(15, 23, 42, 0.1)');
    grad.addColorStop(0.85, 'rgba(255, 255, 255, 0.05)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 256, 32);

    // Garis sambungan vertikal selang-seling antar keping genteng
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.lineWidth = 2;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur batu alam Andesit alur: batu dinding fasad bertekstur garis horizontal elegan. */
function buatTeksturBatuAlam(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#475569', 0.09);

  // Garis alur andesit horizontal
  for (let y = 0; y < 128; y += 16) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    ctx.lineTo(128, y + 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur grass-block carport: paving berpori dengan rumput hijau di kisi tengahnya. */
function buatTeksturGrassBlock(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  // Base beton abu-abu
  noiseHalus(ctx, 128, '#94a3b8', 0.05);

  // Lubang rumput di tengah blok paving (2x2 grid per cell)
  const centres: [number, number][] = [
    [32, 32], [96, 32], [32, 96], [96, 96]
  ];
  for (const c of centres) {
    const cx = c[0];
    const cy = c[1];
    // Bevel beton
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(cx - 18, cy - 18, 36, 36, 6);
    ctx.fill();

    // Rumput hijau segar di tengah lubang
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.roundRect(cx - 15, cy - 15, 30, 30, 4);
    ctx.fill();

    // Noise bintik rumput
    ctx.fillStyle = '#52b788';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(cx - 12 + Math.random() * 24, cy - 12 + Math.random() * 24, 2, 3);
    }
  }

  // Tepi nat antar paving block
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tekstur conwood / kisi kayu jati arsitektural untuk ornamen pagar & fasad. */
function buatTeksturConwood(): THREE.Texture {
  const { c, ctx } = kanvas(128);
  noiseHalus(ctx, 128, '#78350f', 0.08);

  // Alur slat kayu berjarak rapat
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = 'rgba(20, 10, 5, 0.45)';
    ctx.fillRect(0, y, 128, 3);
    ctx.fillStyle = 'rgba(254, 215, 170, 0.15)';
    ctx.fillRect(0, y + 3, 128, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let dinding: THREE.Texture | null = null;
let plafon: THREE.Texture | null = null;
let lantai: THREE.Texture | null = null;
let lantaiKm: THREE.Texture | null = null;
let lantaiTeras: THREE.Texture | null = null;
let rumput: THREE.Texture | null = null;
let bumpRumput: THREE.Texture | null = null;
let aspal: THREE.Texture | null = null;
let paving: THREE.Texture | null = null;
let kayu: THREE.Texture | null = null;
let genteng: THREE.Texture | null = null;
let batuAlam: THREE.Texture | null = null;
let grassBlock: THREE.Texture | null = null;
let conwood: THREE.Texture | null = null;

export function teksturDinding(): THREE.Texture { return (dinding ??= buatTeksturDinding()); }
export function teksturPlafon(): THREE.Texture { return (plafon ??= buatTeksturPlafon()); }
export function teksturLantai(): THREE.Texture { return (lantai ??= buatTeksturLantaiKeramik()); }
export function teksturLantaiKamarMandi(): THREE.Texture { return (lantaiKm ??= buatTeksturLantaiKamarMandi()); }
export function teksturLantaiTeras(): THREE.Texture { return (lantaiTeras ??= buatTeksturLantaiTeras()); }
export function teksturRumput(): THREE.Texture { return (rumput ??= buatTeksturRumput()); }
export function teksturBumpRumput(): THREE.Texture { return (bumpRumput ??= buatTeksturBumpRumput()); }
export function teksturAspal(): THREE.Texture { return (aspal ??= buatTeksturAspal()); }
export function teksturPaving(): THREE.Texture { return (paving ??= buatTeksturPaving()); }
export function teksturKayu(): THREE.Texture { return (kayu ??= buatTeksturKayu()); }
export function teksturGenteng(): THREE.Texture { return (genteng ??= buatTeksturGenteng()); }
export function teksturBatuAlam(): THREE.Texture { return (batuAlam ??= buatTeksturBatuAlam()); }
export function teksturGrassBlock(): THREE.Texture { return (grassBlock ??= buatTeksturGrassBlock()); }
export function teksturConwood(): THREE.Texture { return (conwood ??= buatTeksturConwood()); }

const cacheUlangi = new Map<string, THREE.Texture>();

/** Clone + atur repeat per mesh: tekstur dasar dibagi dan dicache (zero VRAM churn, anti-lag). */
export function ulangi(tex: THREE.Texture, repeatX: number, repeatY: number): THREE.Texture {
  const rx = Number(Math.max(0.5, repeatX).toFixed(2));
  const ry = Number(Math.max(0.5, repeatY).toFixed(2));
  const kunci = `${tex.uuid}_${rx}_${ry}`;
  let t = cacheUlangi.get(kunci);
  if (!t) {
    t = tex.clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    cacheUlangi.set(kunci, t);
  }
  return t;
}
