import * as THREE from 'three';
import type { StoredSmallProp } from '../types/world';

function pMat(
  color: THREE.ColorRepresentation,
  roughness = 0.55,
  metalness = 0.12,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function pGlow(
  color: THREE.ColorRepresentation,
  intensity = 1.4
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.22,
    metalness: 0.1,
  });
}

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function cyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  seg = 12
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function sph(
  parent: THREE.Object3D,
  r: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  scale: [number, number, number] = [1, 1, 1]
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), material);
  m.position.set(x, y, z);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Builds a recognizable, multi-part 3D miniature prop for placement inside openable drawers,
 * cabinets, safes, or tabletop surfaces. Pivot rests flush at bottom-center (y = 0).
 */
export function buildSmallProp3D(propId: string, isActive = false): THREE.Group {
  const g = new THREE.Group();
  const metal = pMat('#cbd5e1', 0.22, 0.85);
  const gold = pMat('#f5c542', 0.22, 0.86);
  const porcelain = pMat('#f8fafc', 0.25, 0.08);
  const darkMetal = pMat('#1e293b', 0.38, 0.55);

  switch (propId) {
    case 'prop-suppressant-syringe': {
      // Medical auto-injector syringe lying horizontally along X
      const glass = pMat('#e0f2fe', 0.12, 0.1, { transparent: true, opacity: 0.55 });
      const barrel = cyl(g, 0.022, 0.022, 0.13, 0, 0.024, 0, glass, 10);
      barrel.rotation.z = Math.PI / 2;
      // Glowing cyan suppressant liquid (drains visibly when injected / active)
      const liqLen = isActive ? 0.03 : 0.095;
      const liquid = cyl(
        g,
        0.017,
        0.017,
        liqLen,
        isActive ? 0.032 : 0.006,
        0.024,
        0,
        pGlow(isActive ? '#f43f5e' : '#38bdf8', isActive ? 0.9 : 1.7),
        10
      );
      liquid.rotation.z = Math.PI / 2;
      // Plunger rod & finger flange
      const plungerX = isActive ? -0.045 : -0.085;
      const plunger = cyl(g, 0.008, 0.008, 0.06, plungerX, 0.024, 0, metal, 8);
      plunger.rotation.z = Math.PI / 2;
      box(g, 0.01, 0.042, 0.036, plungerX - 0.028, 0.024, 0, pMat('#f43f5e', 0.35, 0.25));
      box(g, 0.01, 0.044, 0.038, -0.06, 0.024, 0, metal);
      // Needle hub & needle tip
      const tip = cyl(g, 0.005, 0.012, 0.025, 0.074, 0.024, 0, metal, 8);
      tip.rotation.z = -Math.PI / 2;
      const needle = cyl(g, 0.0025, 0.0025, 0.042, 0.105, 0.024, 0, metal, 6);
      needle.rotation.z = Math.PI / 2;
      break;
    }

    case 'prop-pheromone-vial': {
      // Faceted rose-amber glass ampoule standing upright
      cyl(g, 0.036, 0.04, 0.095, 0, 0.048, 0, pGlow('#f472b6', isActive ? 1.85 : 1.1), 10);
      cyl(g, 0.02, 0.026, 0.03, 0, 0.108, 0, porcelain, 10);
      if (isActive) {
        // Uncapped lid resting beside vial + floating scent halo ring
        cyl(g, 0.022, 0.022, 0.022, 0.065, 0.011, 0.02, gold, 10);
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.055, 0.006, 6, 16),
          pGlow('#f9a8d4', 1.4)
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 0.16, 0);
        g.add(halo);
      } else {
        cyl(g, 0.022, 0.022, 0.024, 0, 0.132, 0, gold, 10);
      }
      break;
    }

    case 'prop-blocker-collar': {
      // Sleek titanium biometric neck collar lying flat
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.072, 0.016, 8, 20),
        darkMetal
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.02, 0);
      g.add(ring);
      box(g, 0.048, 0.034, 0.026, 0, 0.022, 0.072, gold);
      box(
        g,
        0.026,
        0.012,
        0.014,
        0,
        0.026,
        0.086,
        pGlow(isActive ? '#34d399' : '#38bdf8', isActive ? 1.9 : 0.7)
      );
      break;
    }

    case 'prop-macaron-box': {
      // Porcelain plate with colorful stacked macarons
      cyl(g, 0.098, 0.078, 0.014, 0, 0.008, 0, porcelain, 16);
      const macColors = ['#f472b6', '#fde68a', '#34d399', '#c084fc'];
      const coords: [number, number, number][] = [
        [-0.036, 0.026, -0.02],
        [0.036, 0.026, -0.02],
        [0, 0.026, 0.036],
        [0, 0.056, -0.005],
      ];
      const count = isActive ? 2 : 4;
      for (let i = 0; i < count; i += 1) {
        const [mx, my, mz] = coords[i];
        cyl(g, 0.028, 0.028, 0.012, mx, my, mz, pMat(macColors[i], 0.55, 0.02), 12);
        cyl(g, 0.025, 0.025, 0.007, mx, my + 0.009, mz, porcelain, 12);
        cyl(g, 0.028, 0.028, 0.012, mx, my + 0.017, mz, pMat(macColors[i], 0.55, 0.02), 12);
      }
      break;
    }

    case 'prop-strawberry-cake': {
      // Porcelain dessert plate + layered strawberry shortcake + fork
      cyl(g, 0.095, 0.076, 0.014, 0, 0.008, 0, porcelain, 16);
      const cakeW = isActive ? 0.055 : 0.095;
      box(g, cakeW, 0.032, 0.085, -0.01, 0.032, 0, pMat('#fde68a', 0.82, 0.02));
      box(g, cakeW, 0.014, 0.085, -0.01, 0.055, 0, pMat('#fb7185', 0.65, 0.02));
      box(g, cakeW, 0.026, 0.085, -0.01, 0.074, 0, porcelain);
      if (!isActive) {
        sph(g, 0.022, -0.01, 0.098, 0, pMat('#e11d48', 0.35, 0.05), [0.95, 1.15, 0.95]);
        sph(g, 0.01, -0.01, 0.116, 0, pMat('#16a34a', 0.6, 0.02));
      }
      // Silver dessert fork on plate
      box(g, 0.012, 0.008, 0.11, 0.056, 0.018, 0, metal);
      break;
    }

    case 'prop-hot-tea': {
      // Saucer + porcelain teacup + golden Earl Grey tea
      cyl(g, 0.082, 0.06, 0.012, 0, 0.006, 0, porcelain, 16);
      cyl(g, 0.052, 0.036, 0.068, 0, 0.044, 0, porcelain, 14);
      cyl(
        g,
        0.044,
        0.044,
        0.008,
        0,
        isActive ? 0.054 : 0.072,
        0,
        pMat('#92400e', 0.18, 0.15),
        14
      );
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.02, 0.006, 6, 12),
        gold
      );
      handle.position.set(0.054, 0.048, 0);
      g.add(handle);
      if (!isActive) {
        // Subtle warm steam puff bead
        sph(g, 0.018, 0, 0.118, 0, pMat('#f8fafc', 0.9, 0, { transparent: true, opacity: 0.45 }));
      }
      break;
    }

    case 'prop-quantum-pad': {
      // Sleek holographic tablet
      box(g, 0.17, 0.016, 0.125, 0, 0.01, 0, darkMetal);
      box(
        g,
        0.15,
        0.006,
        0.106,
        0,
        0.02,
        0,
        isActive ? pGlow('#22d3ee', 1.85) : pMat('#0f172a', 0.18, 0.35)
      );
      if (isActive) {
        // Floating holographic message card above the tablet!
        const holo = box(
          g,
          0.13,
          0.068,
          0.008,
          0,
          0.076,
          -0.02,
          pGlow('#38bdf8', 1.45)
        );
        holo.rotation.x = -0.25;
      }
      break;
    }

    case 'prop-holo-chip': {
      // Octagonal neural data crystal on alloy base
      box(g, 0.11, 0.018, 0.075, 0, 0.01, 0, darkMetal);
      const crystal = cyl(
        g,
        0.018,
        0.026,
        0.078,
        0,
        isActive ? 0.068 : 0.048,
        0,
        pGlow('#34d399', isActive ? 2.1 : 0.75),
        6
      );
      crystal.rotation.y = Math.PI / 6;
      box(g, 0.09, 0.008, 0.012, 0, 0.021, 0.026, gold);
      break;
    }

    case 'prop-mini-drone': {
      // Quad-rotor tactical micro drone (hovers when active!)
      const liftY = isActive ? 0.11 : 0.022;
      const body = new THREE.Group();
      body.position.set(0, liftY, 0);
      box(body, 0.072, 0.028, 0.09, 0, 0, 0, darkMetal);
      sph(body, 0.016, 0, 0, 0.046, pGlow(isActive ? '#fbbf24' : '#38bdf8', isActive ? 2.0 : 0.8));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          box(body, 0.055, 0.01, 0.01, sx * 0.042, 0.004, sz * 0.042, metal);
          cyl(
            body,
            0.028,
            0.028,
            0.006,
            sx * 0.064,
            0.014,
            sz * 0.062,
            isActive ? pGlow('#38bdf8', 1.2) : metal,
            10
          );
        }
      }
      g.add(body);
      break;
    }

    case 'prop-vr-visor': {
      // Mecha VR headset visor
      box(g, 0.15, 0.068, 0.075, 0, 0.036, 0.018, darkMetal);
      box(
        g,
        0.136,
        0.044,
        0.014,
        0,
        0.038,
        0.055,
        isActive ? pGlow('#818cf8', 1.9) : pMat('#312e81', 0.18, 0.5)
      );
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.012, 6, 16, Math.PI),
        pMat('#334155', 0.7, 0.15)
      );
      strap.rotation.x = Math.PI / 2;
      strap.rotation.z = Math.PI;
      strap.position.set(0, 0.036, 0.015);
      g.add(strap);
      break;
    }

    case 'prop-headphones': {
      // Studio over-ear headphones
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.012, 8, 18, Math.PI),
        darkMetal
      );
      band.position.set(0, 0.048, 0);
      g.add(band);
      for (const sx of [-1, 1]) {
        const cup = cyl(g, 0.036, 0.036, 0.028, sx * 0.066, 0.042, 0, darkMetal, 14);
        cup.rotation.z = Math.PI / 2;
        const glow = cyl(
          g,
          0.022,
          0.022,
          0.032,
          sx * 0.068,
          0.042,
          0,
          isActive ? pGlow('#a855f7', 1.8) : gold,
          12
        );
        glow.rotation.z = Math.PI / 2;
      }
      break;
    }

    case 'prop-diary': {
      const cover = pMat('#9f1239', 0.62, 0.08);
      if (isActive) {
        // Opened flat showing ivory pages
        box(g, 0.19, 0.014, 0.135, 0, 0.008, 0, cover);
        box(g, 0.082, 0.014, 0.122, -0.046, 0.018, 0, porcelain);
        box(g, 0.082, 0.014, 0.122, 0.046, 0.018, 0, porcelain);
        box(g, 0.008, 0.006, 0.138, 0.015, 0.026, 0.01, gold);
      } else {
        // Closed leather diary with brass clasp
        box(g, 0.12, 0.032, 0.15, 0, 0.016, 0, cover);
        box(g, 0.106, 0.022, 0.136, 0.008, 0.016, 0, porcelain);
        box(g, 0.018, 0.034, 0.032, 0.06, 0.017, 0, gold);
      }
      break;
    }

    case 'prop-perfume': {
      // Crystal perfume bottle + atomizer
      box(g, 0.072, 0.082, 0.056, 0, 0.042, 0, pMat('#c084fc', 0.14, 0.15, { transparent: true, opacity: 0.78 }));
      cyl(g, 0.018, 0.022, 0.026, 0, 0.095, 0, gold, 10);
      cyl(g, 0.024, 0.024, 0.026, 0, 0.12, 0, porcelain, 10);
      if (isActive) {
        sph(g, 0.04, 0, 0.16, 0, pGlow('#e9d5ff', 1.1), [1.3, 0.65, 1.3]);
      }
      break;
    }

    case 'prop-star-medal': {
      // Velvet medal box + gleaming imperial gold star
      box(g, 0.13, 0.026, 0.12, 0, 0.014, 0, pMat('#7f1d1d', 0.85, 0.04));
      if (isActive) {
        const lid = box(g, 0.13, 0.014, 0.12, 0, 0.082, -0.058, pMat('#7f1d1d', 0.85, 0.04));
        lid.rotation.x = -1.25;
        cyl(g, 0.036, 0.036, 0.014, 0, 0.034, 0.005, pGlow('#f5c542', 1.65), 6);
        box(g, 0.026, 0.008, 0.042, 0, 0.029, -0.028, pMat('#1d4ed8', 0.75, 0.05));
      } else {
        box(g, 0.132, 0.016, 0.122, 0, 0.034, 0, pMat('#991b1b', 0.82, 0.05));
        box(g, 0.032, 0.01, 0.012, 0, 0.03, 0.062, gold);
      }
      break;
    }

    case 'prop-love-letter': {
      // Ivory envelope + crimson wax seal
      box(g, 0.155, 0.012, 0.105, 0, 0.007, 0, pMat('#fef3c7', 0.78, 0.02));
      cyl(g, 0.018, 0.018, 0.008, 0, 0.016, 0.006, pMat('#e11d48', 0.35, 0.1), 12);
      if (isActive) {
        // Unfolded handwritten letter sheet pulled out
        const page = box(g, 0.13, 0.006, 0.115, 0.01, 0.026, -0.025, porcelain);
        page.rotation.y = 0.16;
      }
      break;
    }

    case 'prop-plush-bunny': {
      // Cute pastel bunny plush figurine
      const fur = pMat('#f9a8d4', 0.9, 0.02);
      const liftY = isActive ? 0.024 : 0;
      sph(g, 0.048, 0, 0.048 + liftY, 0, fur, [1, 1.05, 0.92]);
      sph(g, 0.038, 0, 0.108 + liftY, 0.005, fur);
      // Tall bunny ears
      cyl(g, 0.011, 0.013, 0.062, -0.018, 0.155 + liftY, 0, fur, 8).rotation.z = 0.16;
      cyl(g, 0.011, 0.013, 0.062, 0.018, 0.155 + liftY, 0, fur, 8).rotation.z = -0.16;
      // Satin bow
      box(g, 0.034, 0.014, 0.014, 0, 0.082 + liftY, 0.036, pMat('#f43f5e', 0.5, 0.05));
      // Eyes
      sph(g, 0.006, -0.014, 0.112 + liftY, 0.038, darkMetal);
      sph(g, 0.006, 0.014, 0.112 + liftY, 0.038, darkMetal);
      break;
    }

    default: {
      box(g, 0.08, 0.08, 0.08, 0, 0.04, 0, pGlow('#38bdf8', 1.1));
      break;
    }
  }

  return g;
}

export interface FurniturePropAnchor {
  parent: THREE.Object3D;
  slots: [number, number, number][];
  mode: 'drawer' | 'cabinet' | 'surface';
}

function disposeObjectSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        m?.dispose();
      }
    }
  });
}

/**
 * Synchronizes user-arranged small props inside a furniture item's 3D drawer/cabinet/surface anchor
 * in-place, cleanly disposing previous prop meshes & hit proxies with zero room rebuild.
 */
export function syncFurnitureProps3D(
  anchor: FurniturePropAnchor,
  storedProps: StoredSmallProp[],
  itemId: string,
  interactables: THREE.Object3D[]
): void {
  const prevProxies = anchor.parent.userData.propProxies as THREE.Object3D[] | undefined;
  if (prevProxies && prevProxies.length > 0) {
    for (const proxy of prevProxies) {
      const idx = interactables.indexOf(proxy);
      if (idx !== -1) interactables.splice(idx, 1);
    }
  }

  let holder = anchor.parent.userData.propsHolder as THREE.Group | undefined;
  if (holder) {
    disposeObjectSubtree(holder);
    anchor.parent.remove(holder);
  }

  const nextProxies: THREE.Object3D[] = [];
  const count = Math.min(storedProps.length, anchor.slots.length);
  if (count === 0) {
    anchor.parent.userData.propsHolder = undefined;
    anchor.parent.userData.propProxies = nextProxies;
    return;
  }

  holder = new THREE.Group();
  anchor.parent.add(holder);

  const requireOpen = anchor.mode !== 'surface';
  for (let i = 0; i < count; i += 1) {
    const entry = storedProps[i];
    const [sx, sy, sz] = anchor.slots[i];
    const propGroup = buildSmallProp3D(entry.propId, Boolean(entry.isActive));
    propGroup.position.set(sx, sy, sz);
    holder.add(propGroup);

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, 0.09, 0);
    hitProxy.userData = {
      kind: 'smallProp',
      itemId,
      storedPropId: entry.id,
      propId: entry.propId,
      requireOpen,
      layer: 'object',
    };
    propGroup.add(hitProxy);
    interactables.push(hitProxy);
    nextProxies.push(hitProxy);
  }

  anchor.parent.userData.propsHolder = holder;
  anchor.parent.userData.propProxies = nextProxies;
}

export function populateFurnitureProps3D(
  anchor: FurniturePropAnchor,
  storedProps: StoredSmallProp[],
  itemId: string,
  _clickable: boolean,
  interactables: THREE.Object3D[]
): void {
  syncFurnitureProps3D(anchor, storedProps, itemId, interactables);
}
