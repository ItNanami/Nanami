import * as THREE from 'three';
import type { CharacterAvatarPose } from '../types/world';
import type { FloorThemeSpec, LightingMoodSpec } from '../data/bedroomCatalog';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function mixHex(hex: string, lift: number): string {
  const c = new THREE.Color(hex);
  if (lift > 0) {
    c.lerp(new THREE.Color('#ffffff'), lift);
  } else if (lift < 0) {
    c.lerp(new THREE.Color('#000000'), -lift);
  }
  return `#${c.getHexString()}`;
}

export interface FloorTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  roughness: number;
  metalness: number;
}

/**
 * Procedurally generates seamless 512x512 tileable floor albedo + bump + roughness PBR textures
 * for all 8 bedroom floor themes (wood, marble, carpet, alloy, stone, glass, herringbone, terrazzo).
 */
export function createBedroomFloorTextures(
  theme: FloorThemeSpec,
  cols: number,
  rows: number,
  maxAnisotropy: number
): FloorTextureBundle {
  const size = maxAnisotropy <= 1 ? 256 : 512;
  const [albedoCanvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bCtx] = makeCanvas(size, size);
  const [roughCanvas, rCtx] = makeCanvas(size, size);

  const base =
    theme.pattern === 'wood'
      ? '#6e4a31'
      : theme.pattern === 'herringbone'
      ? '#4e3322'
      : theme.pattern === 'marble'
      ? '#1b273d'
      : theme.pattern === 'carpet'
      ? '#3f2947'
      : theme.pattern === 'alloy'
      ? '#273240'
      : theme.pattern === 'stone'
      ? '#302820'
      : theme.pattern === 'terrazzo'
      ? '#3c2b36'
      : '#112a40';
  const dark = mixHex(base, -0.34);
  const highlight = mixHex(base, 0.32);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#999999';
  rCtx.fillRect(0, 0, size, size);

  let roughness = 0.65;
  let metalness = 0.08;

  if (theme.pattern === 'wood') {
    roughness = 0.52;
    metalness = 0.05;
    rCtx.fillStyle = '#858585';
    rCtx.fillRect(0, 0, size, size);

    const plankCount = 6;
    const plankH = size / plankCount;
    for (let i = 0; i < plankCount; i += 1) {
      const y = i * plankH;
      const shade = i % 3 === 0 ? base : i % 3 === 1 ? mixHex(base, 0.07) : mixHex(base, -0.06);
      ctx.fillStyle = shade;
      ctx.fillRect(0, y, size, plankH);

      // Subtle glossy varnish variation per plank
      rCtx.fillStyle = i % 2 === 0 ? '#787878' : '#949494';
      rCtx.fillRect(0, y, size, plankH);

      // Rich organic oak wood grain streaks & knots
      ctx.strokeStyle = dark;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 1.6;
      for (let g = 0; g < 8; g += 1) {
        const gy = y + 5 + g * (plankH / 8.5);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          size * 0.33,
          gy + ((i + g) % 5) - 2,
          size * 0.66,
          gy - ((i + g) % 4) + 1,
          size,
          gy
        );
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Crisp plank bevel seams
      ctx.fillStyle = dark;
      ctx.fillRect(0, y, size, 3);
      bCtx.fillStyle = '#303030';
      bCtx.fillRect(0, y, size, 3.5);
      rCtx.fillStyle = '#e0e0e0';
      rCtx.fillRect(0, y, size, 4);

      const jointX = ((i * 173 + 64) % (size - 64)) + 32;
      ctx.fillRect(jointX, y, 3, plankH);
      bCtx.fillRect(jointX, y, 3.5, plankH);
      rCtx.fillRect(jointX, y, 4, plankH);
    }
  } else if (theme.pattern === 'herringbone') {
    roughness = 0.44;
    metalness = 0.06;
    rCtx.fillStyle = '#747474';
    rCtx.fillRect(0, 0, size, size);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // True palace chevron / herringbone hardwood parquet columns
    const colCount = 4;
    const colW = size / colCount;
    const stripH = size / 8;
    for (let c = 0; c < colCount; c += 1) {
      const x0 = c * colW;
      const dir = c % 2 === 0 ? 1 : -1;
      for (let r = -2; r < 10; r += 1) {
        const y0 = r * stripH;
        const delta = ((c * 3 + r) % 4 - 1.5) * 0.045;
        ctx.fillStyle = mixHex(base, delta);
        ctx.beginPath();
        if (dir === 1) {
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + colW, y0 + stripH * 0.75);
          ctx.lineTo(x0 + colW, y0 + stripH * 1.75);
          ctx.lineTo(x0, y0 + stripH);
        } else {
          ctx.moveTo(x0, y0 + stripH * 0.75);
          ctx.lineTo(x0 + colW, y0);
          ctx.lineTo(x0 + colW, y0 + stripH);
          ctx.lineTo(x0, y0 + stripH * 1.75);
        }
        ctx.closePath();
        ctx.fill();

        // Subtle satin varnish roughness per plank
        rCtx.fillStyle = (c + r) % 2 === 0 ? '#686868' : '#828282';
        rCtx.beginPath();
        if (dir === 1) {
          rCtx.moveTo(x0, y0);
          rCtx.lineTo(x0 + colW, y0 + stripH * 0.75);
          rCtx.lineTo(x0 + colW, y0 + stripH * 1.75);
          rCtx.lineTo(x0, y0 + stripH);
        } else {
          rCtx.moveTo(x0, y0 + stripH * 0.75);
          rCtx.lineTo(x0 + colW, y0);
          rCtx.lineTo(x0 + colW, y0 + stripH);
          rCtx.lineTo(x0, y0 + stripH * 1.75);
        }
        rCtx.closePath();
        rCtx.fill();

        // Crisp bevel grout seams
        ctx.strokeStyle = dark;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.globalAlpha = 1;

        bCtx.strokeStyle = '#383838';
        bCtx.lineWidth = 2.2;
        bCtx.beginPath();
        if (dir === 1) {
          bCtx.moveTo(x0, y0);
          bCtx.lineTo(x0 + colW, y0 + stripH * 0.75);
        } else {
          bCtx.moveTo(x0, y0 + stripH * 0.75);
          bCtx.lineTo(x0 + colW, y0);
        }
        bCtx.stroke();
      }
    }
  } else if (theme.pattern === 'marble') {
    roughness = 0.22;
    metalness = 0.14;
    rCtx.fillStyle = '#484848';
    rCtx.fillRect(0, 0, size, size);

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = mixHex(base, 0.08);
    ctx.fillRect(0, 0, size / 2, size / 2);
    ctx.fillRect(size / 2, size / 2, size / 2, size / 2);

    // Multi-pass mineral & gold kintsugi veins
    for (const [color, alpha, lw, pts] of [
      ['#94a3b8', 0.24, 2.4, [16, size - 24, size * 0.48, size * 0.44, size - 18, 28]],
      ['#cbd5e1', 0.16, 1.4, [size * 0.1, 20, size * 0.62, size * 0.55, size - 12, size - 36]],
      ['#e5c158', 0.34, 1.6, [0, size * 0.36, size * 0.36, size * 0.64, size * 0.88, size * 0.14]],
      ['#e5c158', 0.24, 1.2, [size * 0.22, size, size * 0.54, size * 0.72, size, size * 0.45]],
    ] as [string, number, number, number[]][]) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();

    bCtx.strokeStyle = '#383838';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(1.5, 1.5, size - 3, size - 3);
    bCtx.beginPath();
    bCtx.moveTo(size / 2, 0);
    bCtx.lineTo(size / 2, size);
    bCtx.moveTo(0, size / 2);
    bCtx.lineTo(size, size / 2);
    bCtx.stroke();

    rCtx.strokeStyle = '#d4d4d4';
    rCtx.lineWidth = 5;
    rCtx.strokeRect(1.5, 1.5, size - 3, size - 3);
    rCtx.beginPath();
    rCtx.moveTo(size / 2, 0);
    rCtx.lineTo(size / 2, size);
    rCtx.moveTo(0, size / 2);
    rCtx.lineTo(size, size / 2);
    rCtx.stroke();
  } else if (theme.pattern === 'terrazzo') {
    roughness = 0.34;
    metalness = 0.08;
    rCtx.fillStyle = '#626262';
    rCtx.fillRect(0, 0, size, size);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    const chips = ['#f9a8d4', '#fde68a', '#f8fafc', '#c084fc', '#94a3b8', '#fb7185'];
    for (let i = 0; i < 160; i += 1) {
      const cx = (i * 97 + 19) % size;
      const cy = (i * 151 + 43) % size;
      const rad = 5 + (i % 9) * 1.6;
      ctx.fillStyle = chips[i % chips.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(cx + rad, cy);
      ctx.lineTo(cx + rad * 0.2, cy + rad * 0.85);
      ctx.lineTo(cx - rad * 0.8, cy + rad * 0.35);
      ctx.lineTo(cx - rad * 0.5, cy - rad * 0.75);
      ctx.lineTo(cx + rad * 0.5, cy - rad * 0.6);
      ctx.closePath();
      ctx.fill();

      rCtx.fillStyle = i % 2 === 0 ? '#383838' : '#787878';
      rCtx.fillRect(cx - rad * 0.5, cy - rad * 0.5, rad, rad);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#d4af37';
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.globalAlpha = 1;
  } else if (theme.pattern === 'carpet') {
    roughness = 0.94;
    metalness = 0.0;
    rCtx.fillStyle = '#ebebeb';
    rCtx.fillRect(0, 0, size, size);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    for (let y = 4; y < size; y += 8) {
      for (let x = 4; x < size; x += 8) {
        const alt = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = alt ? highlight : dark;
        ctx.globalAlpha = alt ? 0.17 : 0.21;
        ctx.fillRect(x, y, 4, 3);
        bCtx.fillStyle = alt ? '#a8a8a8' : '#646464';
        bCtx.fillRect(x, y, 4, 4);
      }
    }
    ctx.globalAlpha = 1;
  } else if (theme.pattern === 'alloy') {
    roughness = 0.34;
    metalness = 0.52;
    rCtx.fillStyle = '#5c5c5c';
    rCtx.fillRect(0, 0, size, size);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = highlight;
    ctx.globalAlpha = 0.14;
    for (let y = 2; y < size; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    bCtx.strokeStyle = '#2e2e2e';
    bCtx.lineWidth = 5;
    bCtx.strokeRect(2, 2, size - 4, size - 4);

    const rivets: [number, number][] = [
      [22, 22],
      [size - 22, 22],
      [22, size - 22],
      [size - 22, size - 22],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
      bCtx.fillStyle = '#d4d4d4';
      bCtx.beginPath();
      bCtx.arc(rx, ry, 6, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (theme.pattern === 'stone') {
    roughness = 0.52;
    metalness = 0.14;
    rCtx.fillStyle = '#848484';
    rCtx.fillRect(0, 0, size, size);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = mixHex(base, 0.08);
    ctx.fillRect(0, 0, size / 2, size / 2);
    ctx.fillRect(size / 2, size / 2, size / 2, size / 2);

    ctx.strokeStyle = '#d4af37';
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, size - 6, size - 6);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    bCtx.strokeStyle = '#424242';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(3, 3, size - 6, size - 6);
  } else {
    // quantum-glass
    roughness = 0.18;
    metalness = 0.26;
    rCtx.fillStyle = '#363636';
    rCtx.fillRect(0, 0, size, size);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#38bdf8';
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(3, 3, size - 6, size - 6);
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, size);
    ctx.moveTo(size, 0);
    ctx.lineTo(0, size);
    ctx.stroke();
    // Glowing corner micro-nodes
    ctx.fillStyle = '#7dd3fc';
    ctx.globalAlpha = 0.5;
    for (const [nx, ny] of [
      [18, 18],
      [size - 18, 18],
      [18, size - 18],
      [size - 18, size - 18],
    ]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(cols / 2, rows / 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(cols / 2, rows / 2);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(cols / 2, rows / 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap, roughness, metalness };
}

/**
 * Generates an atmospheric panoramic view seen through the back bedroom window,
 * matched to the active LightingMoodSpec (starry Imperial skyline, sunset towers, neon spires, etc.).
 */
export function createPanoramicWindowTexture(
  mood: LightingMoodSpec,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, mood.skyTop);
  grad.addColorStop(0.68, mood.skyBottom);
  grad.addColorStop(1, mixHex(mood.lampGlow, -0.25));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Distant celestial body / sun / ringed planet
  const cx = w * 0.74;
  const cy = h * 0.32;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78);
  glow.addColorStop(0, mood.lampGlow);
  glow.addColorStop(0.45, `${mood.ambientTint}66`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = mood.id === 'daylight' ? '#fffbeb' : mood.lampGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, mood.id === 'daylight' ? 20 : 16, 0, Math.PI * 2);
  ctx.fill();

  if (mood.id === 'starlight' || mood.id === 'neon') {
    // Subtle planetary ring
    ctx.strokeStyle = `${mood.lampGlow}aa`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 7, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stars (non-daylight) or soft clouds (daylight)
  if (mood.id !== 'daylight') {
    for (let i = 0; i < 65; i += 1) {
      const sx = (i * 97 + 23) % w;
      const sy = (i * 53 + 11) % Math.floor(h * 0.65);
      const r = i % 5 === 0 ? 1.8 : 1.0;
      ctx.fillStyle = i % 7 === 0 ? mood.lampGlow : '#ffffff';
      ctx.globalAlpha = 0.4 + (i % 5) * 0.12;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 6; i += 1) {
      const bx = 40 + i * 86;
      const by = 44 + (i % 3) * 26;
      ctx.beginPath();
      ctx.ellipse(bx, by, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Distant Imperial Capital skyline silhouette
  const towerColor =
    mood.id === 'daylight' ? 'rgba(30, 58, 95, 0.55)' : 'rgba(9, 14, 29, 0.85)';
  ctx.fillStyle = towerColor;
  const towers = [
    [16, 84, 34],
    [54, 118, 28],
    [92, 68, 42],
    [144, 134, 24],
    [176, 92, 38],
    [224, 148, 30],
    [262, 102, 44],
    [318, 78, 36],
    [362, 126, 26],
    [396, 94, 42],
    [448, 112, 32],
    [484, 74, 28],
  ];
  for (const [tx, th, tw] of towers) {
    ctx.fillRect(tx, h - th, tw, th);
    // Pointed spire top on tall towers
    if (th > 110) {
      ctx.beginPath();
      ctx.moveTo(tx + tw / 2, h - th - 26);
      ctx.lineTo(tx + tw * 0.25, h - th);
      ctx.lineTo(tx + tw * 0.75, h - th);
      ctx.closePath();
      ctx.fill();
    }
    // Glowing skyline windows
    ctx.fillStyle = mood.lampGlow;
    ctx.globalAlpha = mood.id === 'daylight' ? 0.35 : 0.72;
    for (let wy = h - th + 10; wy < h - 10; wy += 12) {
      for (let wx = tx + 6; wx < tx + tw - 6; wx += 9) {
        if ((wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 4, 5);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = towerColor;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft radial contact shadow disc texture for grounding furniture and the avatar.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 6, 18, 0.56)');
  grad.addColorStop(0.55, 'rgba(2, 6, 18, 0.25)');
  grad.addColorStop(1, 'rgba(2, 6, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a crisp circular avatar medallion texture showing the character initials, caste ring,
 * and optional calm sleep indicator ('Zzz') when sleeping.
 */
export function createAvatarBadgeTexture(
  initials: string,
  ringColor: string,
  pose: CharacterAvatarPose = 'stand'
): THREE.CanvasTexture {
  const size = 160;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const cx = 80;
  const cy = 88;
  ctx.fillStyle = '#091226';
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 38px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials.slice(0, 2).toUpperCase(), cx, cy + 2);

  if (pose === 'sleep') {
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Zzz', cx + 34, 26);
  } else if (pose === 'relax') {
    ctx.fillStyle = '#fbcfe8';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('✦', cx + 36, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a clean floating label sprite texture for furniture items with a customLabel.
 */
export function createCustomLabelTexture(text: string): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(6, 11, 24, 0.92)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  const pad = 6;
  const r = 14;
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(w - pad - r, pad);
  ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
  ctx.lineTo(w - pad, h - pad - r);
  ctx.quadraticCurveTo(w - pad, h - pad, w - pad - r, h - pad);
  ctx.lineTo(pad + r, h - pad);
  ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const trimmed = text.length > 18 ? `${text.slice(0, 17)}…` : text;
  ctx.fillText(trimmed, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a detailed sci-fi holographic display UI texture (star-chart, orbital rings & waveform)
 * for desk-holo monitors and optical sheet music stands.
 */
export function createHoloScreenTexture(accentHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#071226';
  ctx.fillRect(0, 0, w, h);

  // Outer HUD border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle scanlines
  ctx.fillStyle = `${accentHex}18`;
  for (let y = 8; y < h - 8; y += 6) {
    ctx.fillRect(8, y, w - 16, 2);
  }

  // Left orbital star radar
  const rx = 68;
  const ry = 64;
  ctx.strokeStyle = `${accentHex}bb`;
  ctx.lineWidth = 1.6;
  for (const rad of [14, 28, 42]) {
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(rx, ry, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(rx + 20, ry - 18, 3.5, 0, Math.PI * 2);
  ctx.arc(rx - 26, ry + 14, 3, 0, Math.PI * 2);
  ctx.fill();

  // Right telemetry bars & waveform
  for (let i = 0; i < 5; i += 1) {
    const bw = 42 + ((i * 29) % 68);
    ctx.fillStyle = i % 2 === 0 ? accentHex : '#e0f2fe';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(132, 18 + i * 14, bw, 7);
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 132; x <= 238; x += 6) {
    const y = 102 + Math.sin(x * 0.14) * 10;
    if (x === 132) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates an atmospheric framed celestial / Imperial constellation painting texture for the bedroom wall.
 */
export function createFramedWallArtTexture(
  trimHex: string,
  mood: LightingMoodSpec,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const [canvas, ctx] = makeCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, mood.skyTop);
  grad.addColorStop(0.55, '#172554');
  grad.addColorStop(1, mixHex(trimHex, -0.45));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Golden celestial astrolabe arcs
  ctx.strokeStyle = `${trimHex}cc`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.52, 48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.52, 78, 28, -0.24, 0, Math.PI * 2);
  ctx.stroke();

  // Luminous crescent moon & constellation nodes
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#172554';
  ctx.beginPath();
  ctx.arc(w * 0.5 + 7, h * 0.5 - 4, 15, 0, Math.PI * 2);
  ctx.fill();

  const pts: [number, number][] = [
    [46, 42],
    [82, 28],
    [128, 34],
    [178, 48],
    [214, 34],
    [64, 118],
    [196, 116],
  ];
  ctx.strokeStyle = `${trimHex}88`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  pts.slice(0, 5).forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  for (const [px, py] of pts) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner mat border
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a subtle quilted/woven fabric grayscale bump texture for bedding, velvet sofas, and rugs.
 */
export function createFabricBumpTexture(): THREE.CanvasTexture {
  const size = 64;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#a8a8a8';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5c5c5c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, size);
  ctx.moveTo(size, 0);
  ctx.lineTo(0, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Generates seamless fluted/wainscoted architectural wall albedo + bump textures
 * so bedroom walls display tactile acoustic slats, subtle fabric wallpaper grain, and metallic pinstripes.
 */
export function createWallPanelTexture(
  wallHex: string,
  trimHex: string,
  maxAnisotropy = 4
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [albedoCanvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bCtx] = makeCanvas(size, size);

  const lifted = mixHex(wallHex, 0.14);
  const darker = mixHex(lifted, -0.22);
  const lighter = mixHex(lifted, 0.16);

  ctx.fillStyle = lifted;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine vertical architectural flutes / acoustic slats
  const slatW = 16;
  for (let x = 0; x < size; x += slatW) {
    const grad = ctx.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0, darker);
    grad.addColorStop(0.25, lighter);
    grad.addColorStop(0.75, lifted);
    grad.addColorStop(1, darker);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, slatW, size);

    const bGrad = bCtx.createLinearGradient(x, 0, x + slatW, 0);
    bGrad.addColorStop(0, '#444444');
    bGrad.addColorStop(0.45, '#b8b8b8');
    bGrad.addColorStop(1, '#444444');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x, 0, slatW, size);
  }

  // Horizontal subtle plaster weave + delicate metallic chair-rail accent
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = `${trimHex}44`;
  ctx.fillRect(0, size * 0.64, size, 3);
  ctx.fillRect(0, size * 0.66, size, 1.5);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generates an ornate woven medallion / geometric border rug texture for rug-round & rug-rect.
 */
export function createRugPatternTexture(
  accentHex: string,
  shape: 'round' | 'rect',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const dark = mixHex(accentHex, -0.35);
  const light = mixHex(accentHex, 0.35);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven fiber texture
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < size; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < size; x += 6) {
      ctx.fillRect(x, y, 3, 2);
    }
  }

  if (shape === 'round') {
    const cx = size / 2;
    const cy = size / 2;
    // Outer dark & gold woven borders
    ctx.strokeStyle = dark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fde68a';
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.39, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    // 12-petal celestial compass rosette
    ctx.strokeStyle = light;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      ctx.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
      ctx.stroke();
    }
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // Rectangular geometric diamond & double-frame woven border
    ctx.strokeStyle = dark;
    ctx.lineWidth = 12;
    ctx.strokeRect(14, 14, size - 28, size - 28);

    ctx.strokeStyle = '#fde68a';
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, size - 52, size - 52);

    ctx.strokeStyle = light;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    for (let y = 52; y <= size - 52; y += 36) {
      for (let x = 52; x <= size - 52; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x, y + 12);
        ctx.lineTo(x - 12, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft feathered window sunbeam / moonbeam light-spill plane texture for the bedroom floor.
 */
export function createWindowLightPoolTexture(glowHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, `${glowHex}77`);
  grad.addColorStop(0.55, `${glowHex}28`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(14, 0, w - 28, h);

  // Subtle vertical window mullion shadows
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(w * 0.33 - 4, 0, 8, h);
  ctx.fillRect(w * 0.66 - 4, 0, 8, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a rich artistic painting texture (2 variants) for the interactive artist easel.
 */
export function createEaselCanvasTexture(
  accentHex: string,
  variant: 'nebula' | 'blossom'
): THREE.CanvasTexture {
  const w = 160;
  const h = 200;
  const [canvas, ctx] = makeCanvas(w, h);

  if (variant === 'nebula') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#312e81');
    grad.addColorStop(1, accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Swirling galaxy & golden ringed star
    const rad = ctx.createRadialGradient(84, 82, 8, 84, 82, 62);
    rad.addColorStop(0, '#fef08a');
    rad.addColorStop(0.45, `${accentHex}99`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(84, 82, 54, 15, -0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 146);
    ctx.lineTo(44, 122);
    ctx.lineTo(96, 148);
    ctx.lineTo(132, 118);
    ctx.lineTo(w, 140);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fdf2f8');
    grad.addColorStop(0.55, '#fbcfe8');
    grad.addColorStop(1, '#f9a8d4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stylized botanical cherry branch & blossoms
    ctx.strokeStyle = '#4c1d24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, 178);
    ctx.quadraticCurveTo(64, 120, 138, 42);
    ctx.stroke();

    const blooms = [
      [54, 128, 16],
      [88, 92, 20],
      [118, 62, 17],
      [68, 72, 14],
      [126, 108, 15],
    ];
    for (const [bx, by, br] of blooms) {
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a vibrant retro-futuristic mecha duel screen texture for the arcade cabinet.
 */
export function createArcadeScreenTexture(accentHex: string): THREE.CanvasTexture {
  const w = 160;
  const h = 128;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#090b1a';
  ctx.fillRect(0, 0, w, h);

  // Retro perspective synth grid
  ctx.strokeStyle = `${accentHex}55`;
  ctx.lineWidth = 1.5;
  for (let y = 76; y < h; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = -40; x <= w + 40; x += 28) {
    ctx.beginPath();
    ctx.moveTo(w / 2, 76);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Health bars
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(10, 10, 56, 8);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(w - 66, 10, 56, 8);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(w / 2 - 8, 8, 16, 12);

  // Two pixel-style dueling mechas + energy beam
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(28, 46, 18, 32);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(32, 36, 10, 10);

  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(112, 46, 18, 32);
  ctx.fillStyle = '#fecdd3';
  ctx.fillRect(116, 36, 10, 10);

  ctx.fillStyle = accentHex;
  ctx.fillRect(48, 56, 60, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(48, 58, 60, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

