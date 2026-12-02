import * as THREE from 'three';
import type { ExteriorThemeId } from '../utils/map3dRealScaleLogic';

export interface FloorPbrTextureSet {
  map: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
  dispose: () => void;
}

export interface FacadePbrTextureSet {
  map: THREE.CanvasTexture;
  em: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureRepeatTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Generates PBR floor albedo + roughness maps tailored to each exterior/interior theme:
 * - cyber-undercity: dark wet reflective cyberpunk steel plates (matches reference sample)
 * - imperial-noble: polished ivory marble flagstones with brushed gold inlay
 * - academy: clean light slate-blue architectural courtyard panels
 * - imperial-metro: sleek dark sapphire plaza pavers with crisp cyan lines
 * - frontline-war: heavy riveted gunmetal armored deck with caution markings
 * - frontier-jungle: mossy forest terrain & stone research pavers
 * - frontier-ocean: sunlit warm travertine resort deck
 * - galactic-sector: astronomical star-grid tabletop
 */
export function createThemeFloorTexture(
  theme: ExteriorThemeId,
  maxAnisotropy: number
): FloorPbrTextureSet {
  const s = 512;
  const [cd, ctx] = makeCanvas(s, s);
  const [cr, rtx] = makeCanvas(s, s);

  if (theme === 'imperial-noble') {
    // Ivory & warm travertine marble slabs with subtle veining + gold inlay lines
    ctx.fillStyle = '#e7dfd1';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#484848';
    rtx.fillRect(0, 0, s, s);

    const step = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const shade = 224 + ((x * 7 + y * 11) % 14);
        ctx.fillStyle = `rgb(${shade}, ${shade - 7}, ${shade - 18})`;
        ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);

        // Delicate marble veins
        ctx.strokeStyle = 'rgba(180, 165, 140, 0.24)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x * step + 10, y * step + 20 + ((x * 19) % 40));
        ctx.bezierCurveTo(
          x * step + 48,
          y * step + 50,
          x * step + 82,
          y * step + 28,
          x * step + step - 12,
          y * step + step - 20
        );
        ctx.stroke();

        const rv = 42 + ((x * 17 + y * 23) % 34);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rtx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      }
    }
    // Fine brushed gold inlay seam
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, s);
      ctx.moveTo(0, i * step);
      ctx.lineTo(s, i * step);
      ctx.stroke();
    }
  } else if (theme === 'academy') {
    // Clean bright architectural campus plaza tiles (cool white-silver & cobalt accents)
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#787878';
    rtx.fillRect(0, 0, s, s);

    const step = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const sh = 198 + ((x * 5 + y * 9) % 14);
        ctx.fillStyle = `rgb(${sh - 8}, ${sh}, ${sh + 12})`;
        ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
        const rv = 95 + ((x * 19 + y * 27) % 45);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rtx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      }
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, s);
      ctx.moveTo(0, i * step);
      ctx.lineTo(s, i * step);
      ctx.stroke();
    }
  } else if (theme === 'frontline-war') {
    // Heavy riveted armored steel deck with dark red/amber tactical wear
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#9a9a9a';
    rtx.fillRect(0, 0, s, s);

    const step = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const sh = 28 + ((x * 7 + y * 11) % 12);
        ctx.fillStyle = `rgb(${sh + 4}, ${sh + 2}, ${sh + 6})`;
        ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
        // Corner rivets
        ctx.fillStyle = '#475569';
        [
          [10, 10],
          [step - 10, 10],
          [10, step - 10],
          [step - 10, step - 10],
        ].forEach(([rx, ry]) => {
          ctx.fillRect(x * step + rx - 2, y * step + ry - 2, 4, 4);
        });
        const rv = 110 + ((x * 23 + y * 29) % 65);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rtx.fillRect(x * step + 4, y * step + 4, step - 8, step - 8);
      }
    }
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, s - 4, s - 4);
  } else if (theme === 'frontier-jungle') {
    // Lush dark mossy forest floor with organic grass patches & gravel paths
    ctx.fillStyle = '#1b3826';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#d4d4d4';
    rtx.fillRect(0, 0, s, s);

    for (let i = 0; i < 420; i++) {
      const gx = ((i * 73) % s);
      const gy = ((i * 137) % s);
      const gr = 6 + (i % 20);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 94, 56, 0.45)' : i % 3 === 1 ? 'rgba(18, 52, 34, 0.48)' : 'rgba(65, 118, 66, 0.25)';
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
  } else if (theme === 'frontier-ocean') {
    // Sunlit warm resort sandstone terrace
    ctx.fillStyle = '#e6d8be';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#a8a8a8';
    rtx.fillRect(0, 0, s, s);

    const step = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const sh = 218 + ((x * 9 + y * 7) % 16);
        ctx.fillStyle = `rgb(${sh}, ${sh - 12}, ${sh - 34})`;
        ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
      }
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, s - 4, s - 4);
  } else if (theme === 'imperial-metro') {
    // Sleek dark sapphire-slate Imperial Metropolis pavers
    ctx.fillStyle = '#111b2c';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#6c6c6c';
    rtx.fillRect(0, 0, s, s);

    const step = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const sh = 22 + ((x * 7 + y * 13) % 12);
        ctx.fillStyle = `rgb(${sh}, ${sh + 10}, ${sh + 24})`;
        ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
        const rv = 58 + ((x * 29 + y * 37) % 72);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rtx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      }
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
  } else {
    // Default / cyber-undercity / galactic-sector: wet reflective dark cyberpunk steel floor (exact reference style!)
    ctx.fillStyle = '#0d1520';
    ctx.fillRect(0, 0, s, s);
    rtx.fillStyle = '#808080';
    rtx.fillRect(0, 0, s, s);

    const step = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const sh = 14 + ((x * 9 + y * 13) % 10);
        ctx.fillStyle = `rgb(${sh},${sh + 7},${sh + 16})`;
        ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
        const rv = 48 + ((x * 31 + y * 43) % 90);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rtx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
        ctx.strokeStyle = 'rgba(56,189,248,0.08)';
        ctx.strokeRect(x * step + 6, y * step + 6, step - 12, step - 12);
      }
    }
    ctx.strokeStyle = 'rgba(0,240,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
  }

  const map = configureRepeatTex(cd, true, maxAnisotropy);
  const rough = configureRepeatTex(cr, false, maxAnisotropy);
  return {
    map,
    rough,
    dispose: () => {
      map.dispose();
      rough.dispose();
    },
  };
}

/**
 * Scale-accurate architectural facade generator:
 * 1 tile = exactly 2 real floors (3.6 units high) × 4 bays (4.0 units wide).
 * Styled distinctly for each architectural theme so Hoàng Cung marble never looks like Undercity neon!
 */
export function createThemedFacadeTexture(
  theme: ExteriorThemeId,
  accentHex: string,
  seed: number,
  maxAnisotropy: number
): FacadePbrTextureSet {
  const w = 256;
  const h = 256;
  const [cd, ctx] = makeCanvas(w, h);
  const [ce, etx] = makeCanvas(w, h);

  let rng = (seed * 9301 + 49297) % 233280;
  const rand = () => {
    rng = (rng * 9301 + 49297) % 233280;
    return rng / 233280;
  };

  etx.fillStyle = '#000000';
  etx.fillRect(0, 0, w, h);

  if (theme === 'imperial-noble') {
    // White marble facade with warm golden aristocratic tall arched windows
    ctx.fillStyle = '#e5ded2';
    ctx.fillRect(0, 0, w, h);

    for (let floor = 0; floor < 2; floor++) {
      const fy = floor * 128;
      // Gold cornice molding between floors
      ctx.fillStyle = '#d4c8b4';
      ctx.fillRect(0, fy, w, 16);
      ctx.fillStyle = '#c9a342';
      ctx.fillRect(0, fy + 16, w, 5);

      for (let col = 0; col < 4; col++) {
        const wx = 12 + col * 62;
        const wy = fy + 30;
        // Fluted marble pilaster divider
        ctx.fillStyle = '#f2ece1';
        ctx.fillRect(wx - 8, fy + 22, 6, 102);

        // Tall arched palace window frame in brushed gold
        ctx.fillStyle = '#bfa054';
        ctx.fillRect(wx - 3, wy - 3, 46, 84);
        const lit = rand();
        if (lit > 0.35) {
          const warm = lit > 0.72 ? '#fef08a' : '#fde68a';
          ctx.fillStyle = warm;
          ctx.fillRect(wx, wy, 40, 78);
          // Mullion crossbars
          ctx.fillStyle = '#bfa054';
          ctx.fillRect(wx + 19, wy, 2, 78);
          ctx.fillRect(wx, wy + 34, 40, 2);

          etx.fillStyle = '#f5c542';
          etx.fillRect(wx + 2, wy + 6, 36, 66);
        } else {
          ctx.fillStyle = '#243044';
          ctx.fillRect(wx, wy, 40, 78);
        }
      }
    }
  } else if (theme === 'academy') {
    // Bright white-ceramic & cobalt-blue modern glass curtain-wall towers
    ctx.fillStyle = '#dbe4ef';
    ctx.fillRect(0, 0, w, h);

    for (let floor = 0; floor < 2; floor++) {
      const fy = floor * 128;
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, fy, w, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, fy + 18, w, 3);

      for (let col = 0; col < 4; col++) {
        const wx = 8 + col * 62;
        const wy = fy + 28;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(wx - 2, wy - 2, 52, 86);
        const lit = rand();
        if (lit > 0.42) {
          const tint = lit > 0.8 ? '#e0f2fe' : '#bae6fd';
          ctx.fillStyle = tint;
          ctx.fillRect(wx, wy, 48, 82);
          // Subtle glass reflection diagonal
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(wx, wy, 48, 22);
          etx.fillStyle = lit > 0.75 ? '#7dd3fc' : '#38bdf8';
          etx.fillRect(wx + 2, wy + 18, 44, 58);
        } else {
          ctx.fillStyle = '#1e3a5f';
          ctx.fillRect(wx, wy, 48, 82);
        }
      }
    }
  } else if (theme === 'frontline-war') {
    // Armored dark gunmetal bunker plates with crimson/amber viewport slits
    ctx.fillStyle = '#202630';
    ctx.fillRect(0, 0, w, h);

    for (let floor = 0; floor < 2; floor++) {
      const fy = floor * 128;
      ctx.fillStyle = '#303947';
      ctx.fillRect(0, fy, w, 24);
      ctx.fillStyle = '#0e1116';
      ctx.fillRect(0, fy + 24, w, 5);

      for (let col = 0; col < 4; col++) {
        const wx = 12 + col * 62;
        const wy = fy + 48;
        ctx.fillStyle = '#12161d';
        ctx.fillRect(wx - 4, wy - 4, 48, 44);
        const lit = rand();
        if (lit > 0.5) {
          const glow = lit > 0.78 ? '#f43f5e' : '#f59e0b';
          ctx.fillStyle = glow;
          ctx.fillRect(wx, wy + 6, 40, 22);
          etx.fillStyle = glow;
          etx.fillRect(wx, wy + 6, 40, 22);
        } else {
          ctx.fillStyle = '#090c11';
          ctx.fillRect(wx, wy + 6, 40, 22);
        }
      }
    }
  } else if (theme === 'frontier-jungle' || theme === 'frontier-ocean') {
    // Eco-modern white plaster & sunlit panoramic glass resort / expedition station
    ctx.fillStyle = theme === 'frontier-ocean' ? '#f3efe6' : '#cfdcd5';
    ctx.fillRect(0, 0, w, h);

    for (let floor = 0; floor < 2; floor++) {
      const fy = floor * 128;
      ctx.fillStyle = theme === 'frontier-ocean' ? '#d4b895' : '#4a6758';
      ctx.fillRect(0, fy, w, 18);

      for (let col = 0; col < 4; col++) {
        const wx = 10 + col * 62;
        const wy = fy + 28;
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx - 2, wy - 2, 48, 82);
        const lit = rand();
        if (lit > 0.4) {
          const glow = theme === 'frontier-ocean' ? '#fef3c7' : '#a7f3d0';
          ctx.fillStyle = glow;
          ctx.fillRect(wx, wy, 44, 78);
          etx.fillStyle = theme === 'frontier-ocean' ? '#fcd34d' : '#34d399';
          etx.fillRect(wx + 2, wy + 18, 40, 52);
        } else {
          ctx.fillStyle = '#163447';
          ctx.fillRect(wx, wy, 44, 78);
        }
      }
    }
  } else {
    // cyber-undercity & imperial-metro: sleek dark steel & luminous architectural windows
    ctx.fillStyle = theme === 'imperial-metro' ? '#152236' : '#111a29';
    ctx.fillRect(0, 0, w, h);

    const extras =
      theme === 'imperial-metro'
        ? [accentHex, '#38bdf8', '#fde68a', '#bae6fd']
        : [accentHex, '#38bdf8', '#fbbf24', '#e879f9'];

    for (let floor = 0; floor < 2; floor++) {
      const fy = floor * 128;
      ctx.fillStyle = theme === 'imperial-metro' ? '#243652' : '#1e2c42';
      ctx.fillRect(0, fy, w, 18);
      ctx.fillStyle = '#0a101b';
      ctx.fillRect(0, fy + 18, w, 4);

      for (let col = 0; col < 4; col++) {
        const wx = 12 + col * 62;
        const wy = fy + 34;
        const lit = rand();
        ctx.fillStyle = '#1d2b40';
        ctx.fillRect(wx - 3, wy - 3, 46, 78);
        if (lit > 0.54) {
          const cPick = lit > 0.85 ? extras[Math.floor(rand() * extras.length)] : accentHex;
          ctx.fillStyle = cPick;
          ctx.fillRect(wx, wy, 40, 72);
          ctx.fillStyle = 'rgba(8,14,26,0.45)';
          ctx.fillRect(wx, wy, 40, 18);
          etx.fillStyle = cPick;
          etx.fillRect(wx, wy + 18, 40, 54);
        } else {
          ctx.fillStyle = '#080e18';
          ctx.fillRect(wx, wy, 40, 72);
        }
      }
    }
  }

  const map = configureRepeatTex(cd, true, maxAnisotropy);
  const em = configureRepeatTex(ce, true, maxAnisotropy);
  return {
    map,
    em,
    dispose: () => {
      map.dispose();
      em.dispose();
    },
  };
}

/**
 * Generates theme-appropriate building signage:
 * - imperial-noble: refined marble/navy heraldic gold plaque (NO black-market neon)
 * - academy: clean luminous glass faculty nameplate
 * - frontline-war: tactical military stencil hazard sign
 * - cyber-undercity / metro: vibrant hologram neon signboard with scanlines
 */
export function createThemedSignTexture(
  title: string,
  sub: string,
  accentHex: string,
  theme: ExteriorThemeId,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 200);
  const cleanTitle = title.length > 20 ? `${title.slice(0, 19)}…` : title;
  const cleanSub = sub.length > 34 ? `${sub.slice(0, 33)}…` : sub;

  if (theme === 'imperial-noble') {
    ctx.fillStyle = '#141e33';
    ctx.fillRect(0, 0, 512, 200);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 184);
    ctx.strokeStyle = 'rgba(212,175,55,0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 160);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(cleanTitle, 256, 102);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(cleanSub, 256, 148);
  } else if (theme === 'academy') {
    ctx.fillStyle = 'rgba(12, 28, 52, 0.92)';
    ctx.fillRect(0, 0, 512, 200);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 184);
    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, 496, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cleanTitle, 256, 104);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 20px monospace';
    ctx.fillText(cleanSub, 256, 150);
  } else if (theme === 'frontline-war') {
    ctx.fillStyle = '#14171e';
    ctx.fillRect(0, 0, 512, 200);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 184);
    // Hazard diagonal stripe top bar
    ctx.fillStyle = accentHex;
    for (let i = -30; i < 540; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 8);
      ctx.lineTo(i + 14, 8);
      ctx.lineTo(i + 2, 28);
      ctx.lineTo(i - 12, 28);
      ctx.fill();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cleanTitle, 256, 108);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(cleanSub, 256, 152);
  } else {
    // Cyberpunk / Metro neon hologram
    ctx.fillStyle = 'rgba(10, 6, 24, 0.92)';
    ctx.fillRect(0, 0, 512, 200);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 184);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 12; y < 188; y += 8) ctx.fillRect(12, y, 488, 2);
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cleanTitle, 256, 102);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 21px monospace';
    ctx.fillText(cleanSub, 256, 150);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

export function createBayDecalTexture(
  codeText: string,
  col: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = col;
  for (let i = -256; i < 512; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 10);
    ctx.lineTo(i + 14, 10);
    ctx.lineTo(i - 6, 38);
    ctx.lineTo(i - 20, 38);
    ctx.fill();
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 48, 236, 196);
  ctx.font = 'bold 104px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = col;
  ctx.fillText(codeText, 128, 185);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

export function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
