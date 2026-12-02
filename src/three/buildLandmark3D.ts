import * as THREE from 'three';
import type { Map3DNode } from '../utils/map3dLogic';

export interface SharedLandmarkPalette {
  stoneLightMat: THREE.MeshStandardMaterial;
  stoneWarmMat: THREE.MeshStandardMaterial;
  stoneSlateMat: THREE.MeshStandardMaterial;
  darkSteelMat: THREE.MeshStandardMaterial;
  brassGoldMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  glassDomeMat: THREE.MeshPhysicalMaterial;
  foliageMat: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  zergShellMat: THREE.MeshStandardMaterial;
  cyanBoxMats: THREE.Material[];
  goldBoxMats: THREE.Material[];
  neonBoxMats: THREE.Material[];
  purpleBoxMats: THREE.Material[];
  cyanTowerMat: THREE.MeshStandardMaterial;
  goldTowerMat: THREE.MeshStandardMaterial;
  domeGeo: THREE.BufferGeometry;
  arenaBowlGeo: THREE.BufferGeometry;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

/**
 * Builds one of 22 completely distinct 5–12 part composite procedural 3D architectural landmarks.
 * Returns an optional animated rotor/ring object for subtle idle life.
 */
export function buildLandmarkStructure3D(
  node: Map3DNode,
  group: THREE.Group,
  accentGlowMat: THREE.MeshStandardMaterial,
  palette: SharedLandmarkPalette
): THREE.Object3D | undefined {
  const {
    stoneLightMat,
    stoneWarmMat,
    stoneSlateMat,
    darkSteelMat,
    brassGoldMat,
    copperMat,
    glassDomeMat,
    foliageMat,
    trunkMat,
    zergShellMat,
    cyanBoxMats,
    goldBoxMats,
    neonBoxMats,
    purpleBoxMats,
    domeGeo,
    arenaBowlGeo,
    trackGeo,
    trackMat,
  } = palette;

  const h = node.buildingHeight;
  let hoverRing: THREE.Object3D | undefined;

  switch (node.archetype) {
    // =========================================================================
    // LAYER 1: 6 COMPLETELY UNIQUE GALACTIC WORLD DIORAMAS
    // =========================================================================
    case 'imperial-capital-world': {
      // Sapphire Imperial Core Planet ringed by Twin Golden Orbital Defense Rings + Crown Spire
      const pedestal = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.65, 0.95, 0.36, 8)),
        darkSteelMat
      );
      pedestal.position.y = 0.24;
      group.add(pedestal);

      const planetMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#2563eb',
          emissive: '#1d4ed8',
          emissiveIntensity: 0.35,
          roughness: 0.35,
          metalness: 0.45,
        })
      );
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.86, 24, 18)), planetMat);
      globe.position.y = 1.48;
      globe.castShadow = true;
      group.add(globe);

      const shieldRing1 = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.26, 0.048, 10, 36)),
        brassGoldMat
      );
      shieldRing1.rotation.x = Math.PI / 2 - 0.22;
      shieldRing1.position.y = 1.48;
      group.add(shieldRing1);
      hoverRing = shieldRing1;

      const shieldRing2 = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.06, 0.025, 8, 32)),
        accentGlowMat
      );
      shieldRing2.rotation.x = Math.PI / 2 + 0.32;
      shieldRing2.position.y = 1.48;
      group.add(shieldRing2);

      const crownSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.56, 6)), brassGoldMat);
      crownSpire.position.y = 2.52;
      group.add(crownSpire);
      break;
    }

    case 'jungle-planet-world': {
      // Emerald Training Planet M-09 + Orbital Instructor Ring & Drop Satellite
      const planetMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#15803d',
          emissive: '#065f46',
          emissiveIntensity: 0.28,
          roughness: 0.68,
          metalness: 0.14,
        })
      );
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 20, 16)), planetMat);
      globe.position.y = 1.32;
      globe.castShadow = true;
      group.add(globe);

      // Stylized orbital forest canopy crown + teacher observation satellite
      const orbitTrack = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.12, 0.024, 8, 32)),
        accentGlowMat
      );
      orbitTrack.rotation.x = Math.PI / 2 - 0.15;
      orbitTrack.position.y = 1.36;
      group.add(orbitTrack);
      hoverRing = orbitTrack;

      const satBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.2)), stoneLightMat);
      satBody.position.set(1.08, 1.48, 0);
      const satWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.04, 0.62)), accentGlowMat);
      satWing.position.set(1.08, 1.48, 0);
      group.add(satBody, satWing);

      const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.38, 0.65, 8)), darkSteelMat);
      pillar.position.y = 0.42;
      group.add(pillar);
      break;
    }

    case 'ocean-planet-world': {
      // Azurea Translucent Turquoise Ocean Pearl + Floating Luxury Cloud Ring & Resort Beacon
      const oceanMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#06b6d4',
          emissive: '#0284c7',
          emissiveIntensity: 0.32,
          roughness: 0.14,
          metalness: 0.12,
        })
      );
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.78, 24, 18)), oceanMat);
      globe.position.y = 1.35;
      globe.castShadow = true;
      group.add(globe);

      // Equator white cloud/wave band
      const cloudRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.95, 0.055, 10, 32)),
        stoneLightMat
      );
      cloudRing.rotation.x = Math.PI / 2 + 0.16;
      cloudRing.position.y = 1.35;
      group.add(cloudRing);
      hoverRing = cloudRing;

      // Floating resort crystal diamond above pole
      const pearl = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), glassDomeMat);
      pearl.position.y = 2.38;
      group.add(pearl);

      const basePool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.88, 0.96, 0.14, 24)), oceanMat);
      basePool.position.y = 0.18;
      group.add(basePool);
      break;
    }

    case 'asteroid-station-world': {
      // K-47 Faceted Outlaw Basalt Asteroid impaled by Neon Crimson Docking Spikes
      const rockMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#312e42',
          roughness: 0.85,
          metalness: 0.22,
        })
      );
      const asteroid = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.76, 0)), rockMat);
      asteroid.position.y = 1.32;
      asteroid.rotation.set(0.4, 0.6, 0.2);
      asteroid.castShadow = true;
      group.add(asteroid);

      // 3 protruding outlaw docking arms with neon tips
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + 0.3;
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.18)), darkSteelMat);
        arm.position.set(Math.cos(ang) * 0.72, 1.32, Math.sin(ang) * 0.72);
        arm.rotation.y = -ang;
        group.add(arm);

        const beacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.26, 0.24)), accentGlowMat);
        beacon.position.set(Math.cos(ang) * 1.18, 1.32, Math.sin(ang) * 1.18);
        beacon.rotation.y = -ang;
        group.add(beacon);
      }

      const dockRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.16, 0.032, 6, 6)),
        accentGlowMat
      );
      dockRing.rotation.x = Math.PI / 2;
      dockRing.position.y = 1.32;
      group.add(dockRing);
      hoverRing = dockRing;
      break;
    }

    case 'mining-rim-world': {
      // Outer Rim Rust-Amber Planetoid flanked by Heavy Orbital Ore Refinery Gantry Arcs
      const rustMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#9a5024',
          roughness: 0.78,
          metalness: 0.24,
        })
      );
      const planet = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.72, 1)), rustMat);
      planet.position.y = 1.3;
      planet.castShadow = true;
      group.add(planet);

      // Twin industrial refinery gantry rings
      const gantry1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.06, 0.06, 8, 24)), copperMat);
      gantry1.rotation.x = Math.PI / 2 - 0.35;
      gantry1.position.y = 1.3;
      group.add(gantry1);
      hoverRing = gantry1;

      for (const sx of [-0.95, 0.95]) {
        const derrick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.18, 1.45, 6)), darkSteelMat);
        derrick.position.set(sx, 0.88, 0);
        group.add(derrick);

        const furnace = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), accentGlowMat);
        furnace.position.set(sx, 1.66, 0);
        group.add(furnace);
      }
      break;
    }

    case 'redzone-rift-world': {
      // Fractured Red Zone Dimensional Warp Vortex + Zerg Spires Clashing Against Imperial Barrier
      const riftRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.95, 0.085, 10, 28)),
        accentGlowMat
      );
      riftRing.position.y = 1.45;
      group.add(riftRing);
      hoverRing = riftRing;

      const coreVoid = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.45, 0)),
        zergShellMat
      );
      coreVoid.position.y = 1.45;
      group.add(coreVoid);

      // Jagged crimson/violet tendrils rising around the rift
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + 0.4;
        const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 1.25, 5)), zergShellMat);
        horn.position.set(Math.cos(ang) * 0.72, 0.85, Math.sin(ang) * 0.72);
        horn.rotation.z = -Math.cos(ang) * 0.32;
        horn.rotation.x = Math.sin(ang) * 0.32;
        group.add(horn);
      }
      break;
    }

    // =========================================================================
    // LAYER 2–4: 16 COMPLETELY DISTINCT ARCHITECTURAL LANDMARKS
    // =========================================================================
    case 'imperial-palace': {
      // Grand Stepped Imperial Palace: Colonnade + Gilded Dome + Twin Ceremonial Spires
      const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.32, 1.85)), stoneLightMat);
      step.position.y = 0.26;
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);

      const hall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.58, 0.82, 1.32)), goldBoxMats);
      hall.position.y = 0.82;
      hall.castShadow = true;
      group.add(hall);

      const colGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.8, 8));
      for (const cx of [-0.62, -0.22, 0.22, 0.62]) {
        const col = new THREE.Mesh(colGeo, stoneLightMat);
        col.position.set(cx, 0.82, 0.72);
        group.add(col);
      }

      const dome = new THREE.Mesh(domeGeo, brassGoldMat);
      dome.position.y = 1.24;
      dome.scale.set(1.24, 1.24, 1.24);
      dome.castShadow = true;
      group.add(dome);

      const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.075, 0.58, 8)), accentGlowMat);
      finial.position.y = 2.28;
      group.add(finial);

      const spireGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 1.5, 8));
      const tipGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.44, 8));
      for (const sx of [-0.94, 0.94]) {
        const sp = new THREE.Mesh(spireGeo, stoneLightMat);
        sp.position.set(sx, 1.08, -0.56);
        sp.castShadow = true;
        group.add(sp);
        const tp = new THREE.Mesh(tipGeo, brassGoldMat);
        tp.position.set(sx, 2.02, -0.56);
        group.add(tp);
      }
      break;
    }

    case 'noble-chateau': {
      // Four-Corner Aristocratic Chateau Estate around a Central Heraldic Fountain Courtyard!
      const terrace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.25, 0.22, 2.25)),
        stoneWarmMat
      );
      terrace.position.y = 0.2;
      terrace.receiveShadow = true;
      group.add(terrace);

      // 4 distinct corner manor pavilions with pitched slate hip roofs
      const pavGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.72, 0.68));
      const roofGeo = trackGeo(new THREE.ConeGeometry(0.54, 0.42, 4));
      for (const [px, pz] of [
        [-0.7, -0.7],
        [0.7, -0.7],
        [-0.7, 0.7],
        [0.7, 0.7],
      ]) {
        const pav = new THREE.Mesh(pavGeo, goldBoxMats);
        pav.position.set(px, 0.66, pz);
        pav.castShadow = true;
        group.add(pav);

        const roof = new THREE.Mesh(roofGeo, darkSteelMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(px, 1.22, pz);
        group.add(roof);
      }

      // Connecting cloister galleries along N & S
      for (const gz of [-0.7, 0.7]) {
        const gallery = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.42, 0.34)), stoneLightMat);
        gallery.position.set(0, 0.52, gz);
        group.add(gallery);
      }

      // Central illuminated aristocratic heraldry obelisk & fountain basin
      const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 16)), glassDomeMat);
      basin.position.y = 0.36;
      group.add(basin);

      const herald = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2, 0)), accentGlowMat);
      herald.position.y = 0.84;
      group.add(herald);
      hoverRing = herald;
      break;
    }

    case 'grand-academy': {
      // Classic Star Academy Quad: Vaulted Main Hall + Clocktower + Twin Flanking Wings + Courtyard
      const mainHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.84, 0.78)), goldBoxMats);
      mainHall.position.set(0, 0.54, -0.44);
      mainHall.castShadow = true;
      group.add(mainHall);

      const vaultRoof = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.39, 0.39, 1.62, 12, 1, false, 0, Math.PI)),
        darkSteelMat
      );
      vaultRoof.rotation.z = Math.PI / 2;
      vaultRoof.position.set(0, 0.96, -0.44);
      group.add(vaultRoof);

      // Central Academy Bell/Clock Tower rising behind the main hall
      const clockTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 1.55, 0.42)), stoneLightMat);
      clockTower.position.set(0, 1.15, -0.48);
      clockTower.castShadow = true;
      group.add(clockTower);

      const clockCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.52, 4)), brassGoldMat);
      clockCap.rotation.y = Math.PI / 4;
      clockCap.position.set(0, 2.18, -0.48);
      group.add(clockCap);

      // Flanking wings
      const wingGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.62, 1.18));
      for (const wx of [-0.84, 0.84]) {
        const wing = new THREE.Mesh(wingGeo, cyanBoxMats);
        wing.position.set(wx, 0.43, 0.22);
        wing.castShadow = true;
        group.add(wing);

        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.09, 1.22)), stoneLightMat);
        cap.position.set(wx, 0.76, 0.22);
        group.add(cap);
      }

      const plaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.08, 0.94)), stoneLightMat);
      plaza.position.set(0, 0.16, 0.34);
      group.add(plaza);

      const crest = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.032, 8, 24)), accentGlowMat);
      crest.position.set(0, 0.68, 0.34);
      group.add(crest);
      hoverRing = crest;
      break;
    }

    case 'tech-institute': {
      // Sleek Futuristic Beta Tech Institute: Hexagonal Glass Observatory + Twin Crystal Data Spires
      const baseHex = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.06, 1.24, 0.44, 6)),
        stoneSlateMat
      );
      baseHex.position.y = 0.34;
      baseHex.castShadow = true;
      group.add(baseHex);

      const glassRotunda = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.64, 0.72, 0.88, 16)),
        glassDomeMat
      );
      glassRotunda.position.y = 0.96;
      group.add(glassRotunda);

      const haloRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.92, 0.045, 8, 24)),
        accentGlowMat
      );
      haloRing.rotation.x = Math.PI / 2 - 0.18;
      haloRing.position.y = 1.15;
      group.add(haloRing);
      hoverRing = haloRing;

      // Twin angled triangular/hex data-crystal research towers
      for (const sx of [-0.78, 0.78]) {
        const pylon = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.12, 0.26, 1.75, 6)),
          darkSteelMat
        );
        pylon.position.set(sx, 1.12, -0.22);
        pylon.castShadow = true;
        group.add(pylon);

        const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), accentGlowMat);
        crystal.position.set(sx, 2.12, -0.22);
        group.add(crystal);
      }

      // Cantilevered research bridge connecting front terrace
      const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.14, 0.32)), stoneLightMat);
      bridge.position.set(0, 0.92, 0.42);
      group.add(bridge);
      break;
    }

    case 'military-citadel': {
      // Heavy Armored Military Fortress (Bouclier / Royal Guard / Bernard): Sloped Bastion + Watchtowers
      const fortress = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.92, 1.22, 0.68, 8)),
        stoneSlateMat
      );
      fortress.position.y = 0.46;
      fortress.castShadow = true;
      group.add(fortress);

      // 4 armored corner buttress towers with glowing orange/faction beacon slits
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 1.22, 0.38)), darkSteelMat);
        tower.position.set(Math.cos(ang) * 0.92, 0.74, Math.sin(ang) * 0.92);
        tower.castShadow = true;
        group.add(tower);

        const slit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.1, 0.42)), accentGlowMat);
        slit.position.set(Math.cos(ang) * 0.92, 1.18, Math.sin(ang) * 0.92);
        group.add(slit);
      }

      // Central armored command bunker & rotating tactical radar dish
      const keep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.72, 0.86)), darkSteelMat);
      keep.position.y = 1.16;
      keep.castShadow = true;
      group.add(keep);

      const radarBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.12, 0.14)), accentGlowMat);
      radarBar.position.y = 1.72;
      group.add(radarBar);
      hoverRing = radarBar;
      break;
    }

    case 'skyline-metropolis': {
      // Dense Stepped Imperial Metropolis Cluster + Skybridges + Rotating Crown Ring
      const mainTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, h * 0.94, 0.86)), cyanBoxMats);
      mainTower.position.set(0, 0.12 + h * 0.47, 0);
      mainTower.castShadow = true;
      group.add(mainTower);

      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.46, 0.56)), darkSteelMat);
      crown.position.set(0, 0.12 + h * 0.94 + 0.22, 0);
      group.add(crown);

      const antenna = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.05, 0.78, 8)), accentGlowMat);
      antenna.position.set(0, 0.12 + h * 0.94 + 0.78, 0);
      group.add(antenna);

      const side1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, h * 0.68, 0.6)), goldBoxMats);
      side1.position.set(-0.78, 0.12 + h * 0.34, 0.3);
      side1.castShadow = true;
      group.add(side1);

      const side2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, h * 0.56, 0.56)), cyanBoxMats);
      side2.position.set(0.76, 0.12 + h * 0.28, -0.26);
      side2.castShadow = true;
      group.add(side2);

      const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.12, 0.22)), accentGlowMat);
      bridge.position.set(-0.38, 0.12 + h * 0.5, 0.16);
      group.add(bridge);

      const holoRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.72, 0.036, 8, 28)), accentGlowMat);
      holoRing.rotation.x = Math.PI / 2;
      holoRing.position.set(0, 0.12 + h * 0.78, 0);
      group.add(holoRing);
      hoverRing = holoRing;
      break;
    }

    case 'broadcast-spire': {
      // Soaring Tapered Media / Idol Broadcast Needle with 3 Glowing Concert Hologram Rings!
      const stageBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.05, 1.18, 0.34, 24)),
        darkSteelMat
      );
      stageBase.position.y = 0.28;
      group.add(stageBase);

      const needle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.48, h * 0.96, 12)),
        stoneLightMat
      );
      needle.position.y = 0.42 + h * 0.48;
      needle.castShadow = true;
      group.add(needle);

      // Observation/broadcast pod bulge
      const pod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.62, 0.42, 0.34, 16)),
        glassDomeMat
      );
      pod.position.y = 0.42 + h * 0.68;
      group.add(pod);

      // 3 stacked glowing hologram concert/broadcast rings
      for (const [ry, rr] of [
        [h * 0.42, 0.82],
        [h * 0.68, 0.96],
        [h * 0.92, 0.52],
      ]) {
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rr, 0.036, 8, 28)), accentGlowMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.34 + ry;
        group.add(ring);
        if (ry === h * 0.68) hoverRing = ring;
      }

      const mast = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.82, 8)), accentGlowMat);
      mast.position.y = 0.42 + h * 0.96 + 0.4;
      group.add(mast);
      break;
    }

    case 'finance-citadel': {
      // Auclair Twin Stepped Obsidian-and-Violet Prism Towers Linked by Double-Deck Skybridge!
      const podium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.34, 1.35)), darkSteelMat);
      podium.position.y = 0.28;
      group.add(podium);

      for (const sx of [-0.54, 0.54]) {
        const lower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, h * 0.66, 0.78)), purpleBoxMats);
        lower.position.set(sx, 0.45 + h * 0.33, 0);
        lower.castShadow = true;
        group.add(lower);

        const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, h * 0.38, 0.56)), darkSteelMat);
        upper.position.set(sx, 0.45 + h * 0.66 + h * 0.19, 0);
        upper.castShadow = true;
        group.add(upper);

        const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.09, 0.6)), brassGoldMat);
        trim.position.set(sx, 0.45 + h * 0.66, 0);
        group.add(trim);
      }

      // Twin illuminated skybridges linking the twin towers
      for (const by of [h * 0.52, h * 0.82]) {
        const span = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.14, 0.34)), accentGlowMat);
        span.position.set(0, 0.45 + by, 0);
        group.add(span);
      }

      const vaultGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), accentGlowMat);
      vaultGem.position.set(0, 0.45 + h * 1.02, 0);
      group.add(vaultGem);
      hoverRing = vaultGem;
      break;
    }

    case 'hologram-boulevard': {
      // Vibrant Illuminated Shopping Promenade: 4 Glowing Hologram Arch Gates + Bustling Market Kiosks!
      const avenue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.14, 1.48)), stoneSlateMat);
      avenue.position.y = 0.18;
      group.add(avenue);

      // 4 glowing luminous arch portals spanning the boulevard
      for (const ax of [-0.88, -0.3, 0.3, 0.88]) {
        const arch = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.56, 0.042, 8, 20, Math.PI)),
          accentGlowMat
        );
        arch.rotation.y = Math.PI / 2;
        arch.position.set(ax, 0.24, 0);
        group.add(arch);
      }

      // Flanking low boutique shops / food stalls along both sides of the promenade
      const stallGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.44, 0.34));
      for (const sx of [-0.72, 0, 0.72]) {
        for (const sz of [-0.54, 0.54]) {
          const stall = new THREE.Mesh(stallGeo, sz < 0 ? goldBoxMats : neonBoxMats);
          stall.position.set(sx, 0.46, sz);
          stall.castShadow = true;
          group.add(stall);
        }
      }

      // Floating holographic sign cube above center avenue
      const holoSign = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), accentGlowMat);
      holoSign.position.set(0, 1.18, 0);
      group.add(holoSign);
      hoverRing = holoSign;
      break;
    }

    case 'maglev-hub': {
      // Aerodynamic Curved Glass Maglev Transit Terminal / Luxury Sea-Cruiser Pier + Parked Maglev Train!
      const platform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.22, 1.42)), stoneSlateMat);
      platform.position.y = 0.22;
      group.add(platform);

      // Sweeping ribbed curved glass terminal canopy
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.72, 16, 1, false, 0, Math.PI)),
        glassDomeMat
      );
      canopy.rotation.z = Math.PI / 2;
      canopy.scale.set(1, 1, 0.82);
      canopy.position.set(0, 0.34, 0);
      group.add(canopy);

      // Structural metallic ribs arching over canopy
      for (const rx of [-0.66, 0, 0.66]) {
        const rib = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.68, 0.04, 8, 20, Math.PI)),
          brassGoldMat
        );
        rib.rotation.y = Math.PI / 2;
        rib.position.set(rx, 0.34, 0);
        group.add(rib);
      }

      // Dual glowing maglev rail tracks + sleek parked shuttle train
      for (const rz of [-0.3, 0.3]) {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.04, 0.08)), accentGlowMat);
        rail.position.set(0, 0.35, rz);
        group.add(rail);
      }

      const trainBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.13, 0.92, 6, 12)), stoneLightMat);
      trainBody.rotation.z = Math.PI / 2;
      trainBody.position.set(0.32, 0.48, 0.3);
      group.add(trainBody);
      break;
    }

    case 'pharma-lab': {
      // Rousseau Hexagonal Bio-Helix Glass Tower + Glowing DNA Double-Ring Collar + Cold Vault!
      const vaultBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.95, 1.08, 0.42, 6)),
        stoneLightMat
      );
      vaultBase.position.y = 0.32;
      group.add(vaultBase);

      const bioCylinder = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.52, 0.56, 1.56, 12)),
        glassDomeMat
      );
      bioCylinder.position.y = 1.24;
      group.add(bioCylinder);

      // Glowing emerald/faction inner helix core + twin angled molecular rings
      const innerCore = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.48, 10)),
        accentGlowMat
      );
      innerCore.position.y = 1.24;
      group.add(innerCore);

      const dnaRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.04, 8, 28)), accentGlowMat);
      dnaRing1.rotation.x = Math.PI / 2 + 0.38;
      dnaRing1.position.y = 1.28;
      group.add(dnaRing1);
      hoverRing = dnaRing1;

      const dnaRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.032, 8, 28)), brassGoldMat);
      dnaRing2.rotation.x = Math.PI / 2 - 0.38;
      dnaRing2.position.y = 1.28;
      group.add(dnaRing2);

      // 3 external structural lab ribs
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3;
        const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.72, 0.22)), darkSteelMat);
        strut.position.set(Math.cos(ang) * 0.62, 1.24, Math.sin(ang) * 0.62);
        strut.rotation.y = -ang;
        group.add(strut);
      }
      break;
    }

    case 'crystal-opera': {
      // Iconic Sweeping White-and-Gold Shell Opera Sails over a Luminous Reflecting Pool!
      const pool = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.16, 1.24, 0.16, 28)),
        glassDomeMat
      );
      pool.position.y = 0.19;
      group.add(pool);

      // 3 overlapping curved architectural opera shells (Sydney-inspired sci-fi crystal sails)
      const sailConfigs = [
        { x: -0.45, z: 0.1, scale: 1.0, rotY: 0.25 },
        { x: 0.12, z: -0.1, scale: 1.24, rotY: -0.12 },
        { x: 0.62, z: 0.15, scale: 0.84, rotY: -0.42 },
      ];
      for (const s of sailConfigs) {
        const shell = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.65 * s.scale, 16, 12, 0, Math.PI, 0, Math.PI * 0.56)),
          stoneLightMat
        );
        shell.position.set(s.x, 0.26, s.z);
        shell.rotation.y = s.rotY;
        shell.scale.set(0.85, 1.48, 0.92);
        shell.castShadow = true;
        group.add(shell);

        const goldEdge = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.58 * s.scale, 0.025, 8, 20, Math.PI)),
          brassGoldMat
        );
        goldEdge.position.set(s.x, 0.28, s.z);
        goldEdge.rotation.y = s.rotY;
        group.add(goldEdge);
      }

      const stageLight = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), accentGlowMat);
      stageLight.position.set(0, 1.56, 0);
      group.add(stageLight);
      hoverRing = stageLight;
      break;
    }

    case 'residential-terrace': {
      // Warm-Lit Stepped Residential Apartment Terraces with Rooftop Sky Gardens!
      const blocks = [
        { x: -0.58, z: -0.35, w: 0.85, h: 1.32, d: 0.72 },
        { x: 0.48, z: -0.25, w: 0.92, h: 1.05, d: 0.76 },
        { x: -0.2, z: 0.52, w: 1.28, h: 0.72, d: 0.66 },
      ];
      for (const b of blocks) {
        const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, b.h, b.d)), goldBoxMats);
        tower.position.set(b.x, 0.14 + b.h * 0.5, b.z);
        tower.castShadow = true;
        group.add(tower);

        // Warm rooftop terrace parapet + miniature rooftop garden green strip
        const garden = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.w * 0.76, 0.09, b.d * 0.76)),
          foliageMat
        );
        garden.position.set(b.x, 0.14 + b.h + 0.04, b.z);
        group.add(garden);

        // Warm balcony trim strip
        const balcony = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.w + 0.06, 0.06, b.d + 0.06)),
          stoneWarmMat
        );
        balcony.position.set(b.x, 0.14 + b.h * 0.55, b.z);
        group.add(balcony);
      }
      break;
    }

    case 'medical-complex': {
      // Twin Glass-Banded Bio-Medical Towers + Central Glass Atrium + Illuminated Cross Beacon
      const atrium = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 1.06, 16)),
        glassDomeMat
      );
      atrium.position.y = 0.66;
      group.add(atrium);

      const wingGeo = trackGeo(new THREE.BoxGeometry(0.54, 1.62, 0.66));
      for (const wx of [-0.62, 0.62]) {
        const wing = new THREE.Mesh(wingGeo, cyanBoxMats);
        wing.position.set(wx, 0.92, 0);
        wing.castShadow = true;
        group.add(wing);

        const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.12, 0.7)), stoneLightMat);
        parapet.position.set(wx, 1.76, 0);
        group.add(parapet);

        const medStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.09, 0.68)), accentGlowMat);
        medStrip.position.set(wx, 1.54, 0);
        group.add(medStrip);
      }

      const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.48, 0.13)), accentGlowMat);
      crossV.position.y = 1.68;
      const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.13, 0.13)), accentGlowMat);
      crossH.position.y = 1.68;
      group.add(crossV, crossH);
      break;
    }

    case 'colosseum-arena': {
      // Sculpted E-Sports / Mecha Combat Colosseum Bowl + Golden Trim + 4 Floodlight Pylons
      const bowl = new THREE.Mesh(arenaBowlGeo, stoneSlateMat);
      bowl.scale.setScalar(1.22);
      bowl.position.y = 0.12;
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      group.add(bowl);

      const trimRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.052, 10, 32)), brassGoldMat);
      trimRing.rotation.x = Math.PI / 2;
      trimRing.position.y = 0.82;
      group.add(trimRing);

      const combatFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.09, 24)), accentGlowMat);
      combatFloor.position.y = 0.24;
      group.add(combatFloor);

      const pylonGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.12, 0.12));
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const pylon = new THREE.Mesh(pylonGeo, darkSteelMat);
        pylon.position.set(Math.cos(ang) * 1.14, 0.68, Math.sin(ang) * 1.14);
        group.add(pylon);

        const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.1, 0.18)), accentGlowMat);
        lamp.position.set(Math.cos(ang) * 1.14, 1.28, Math.sin(ang) * 1.14);
        group.add(lamp);
      }
      break;
    }

    case 'orbital-starport': {
      // Elevated Orbital Starport / Flagship Deck + Control Tower + Detailed Twin-Nacelle Cruiser
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.22, 0.22, 1.38)), stoneSlateMat);
      deck.position.set(0, 0.22, 0);
      deck.castShadow = true;
      group.add(deck);

      const stripGeo = trackGeo(new THREE.BoxGeometry(1.86, 0.04, 0.08));
      for (const sz of [-0.42, 0.42]) {
        const strip = new THREE.Mesh(stripGeo, accentGlowMat);
        strip.position.set(0, 0.34, sz);
        group.add(strip);
      }

      const towerShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.26, 1.32, 8)), darkSteelMat);
      towerShaft.position.set(-0.78, 0.92, -0.44);
      towerShaft.castShadow = true;
      group.add(towerShaft);

      const cab = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.26, 0.32, 8)), glassDomeMat);
      cab.position.set(-0.78, 1.66, -0.44);
      group.add(cab);

      const hull = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 1.42, 4)), stoneLightMat);
      hull.rotation.z = -Math.PI / 2;
      hull.scale.set(1, 1, 0.56);
      hull.position.set(0.3, 0.58, 0.08);
      hull.castShadow = true;
      group.add(hull);

      const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.16)), darkSteelMat);
      bridge.position.set(0.08, 0.78, 0.08);
      group.add(bridge);

      const nacelleGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.084, 0.76, 8));
      for (const nz of [-0.24, 0.4]) {
        const nac = new THREE.Mesh(nacelleGeo, darkSteelMat);
        nac.rotation.z = Math.PI / 2;
        nac.position.set(-0.04, 0.54, nz);
        group.add(nac);

        const burn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 6)), accentGlowMat);
        burn.position.set(-0.42, 0.54, nz);
        group.add(burn);
      }
      break;
    }

    case 'biosphere-garden': {
      // Botanical Hanging Garden Biosphere Dome + Stepped Green Terraces + Interior Trees
      const terrace = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.18, 1.3, 0.28, 24)),
        foliageMat
      );
      terrace.position.y = 0.24;
      group.add(terrace);

      const bioDome = new THREE.Mesh(domeGeo, glassDomeMat);
      bioDome.scale.set(1.52, 1.46, 1.52);
      bioDome.position.y = 0.38;
      group.add(bioDome);

      const domeRib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.88, 0.036, 8, 28)), brassGoldMat);
      domeRib.rotation.x = Math.PI / 2;
      domeRib.position.y = 0.44;
      group.add(domeRib);

      const miniTreeGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.54, 6));
      for (const [tx, tz] of [
        [-0.28, 0.18],
        [0.26, -0.16],
        [0.04, 0.28],
      ]) {
        const mt = new THREE.Mesh(miniTreeGeo, foliageMat);
        mt.position.set(tx, 0.66, tz);
        group.add(mt);
      }
      break;
    }

    case 'mecha-foundry': {
      // Industrial Mecha Forge & Alloy Refinery: Overhead Gantry Crane Arch + Glowing Furnace Bay!
      const bayFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.24, 1.6)), stoneSlateMat);
      bayFloor.position.y = 0.22;
      group.add(bayFloor);

      // Twin industrial foundry halls with sawtooth roof profiles
      for (const fx of [-0.62, 0.62]) {
        const forge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.92, 1.32)), darkSteelMat);
        forge.position.set(fx, 0.78, 0);
        forge.castShadow = true;
        group.add(forge);

        const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 0.85, 8)), copperMat);
        stack.position.set(fx, 1.55, -0.38);
        group.add(stack);
      }

      // Massive overhead copper-and-steel gantry crane spanning between bays
      const gantryBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.18, 0.28)), copperMat);
      gantryBeam.position.set(0, 1.56, 0.15);
      group.add(gantryBeam);

      // Glowing molten core / mecha repair cradle in center bay
      const cradle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.76, 8)), accentGlowMat);
      cradle.position.set(0, 0.72, 0.15);
      group.add(cradle);
      break;
    }

    case 'cyber-undercity': {
      // Layered Cyberpunk Undercity Canyon Blocks + Tall Neon Sign Fins + Industrial Smokestacks
      const baseBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.76, 1.38)), neonBoxMats);
      baseBlock.position.y = 0.5;
      baseBlock.castShadow = true;
      group.add(baseBlock);

      const upperStack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.88, 0.88)), darkSteelMat);
      upperStack.position.set(-0.28, 1.32, -0.14);
      upperStack.castShadow = true;
      group.add(upperStack);

      const signGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.96, 0.42));
      const sign1 = new THREE.Mesh(signGeo, accentGlowMat);
      sign1.position.set(0.86, 1.08, 0.34);
      const sign2 = new THREE.Mesh(signGeo, accentGlowMat);
      sign2.position.set(-0.86, 1.18, 0.28);
      group.add(sign1, sign2);

      const chimney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 1.15, 8)), stoneSlateMat);
      chimney.position.set(0.48, 1.38, -0.42);
      group.add(chimney);
      break;
    }

    case 'frontline-bastion': {
      // Hexagonal Armored Frontline Artillery Outpost + Twin Railgun Barrels + Rotating Sensor Ring
      const bastion = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.86, 1.18, 0.86, 6)),
        stoneSlateMat
      );
      bastion.position.y = 0.56;
      bastion.castShadow = true;
      group.add(bastion);

      const turret = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.44, 0.76)), darkSteelMat);
      turret.position.y = 1.22;
      group.add(turret);

      const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.072, 1.08, 8));
      for (const bz of [-0.14, 0.14]) {
        const barrel = new THREE.Mesh(barrelGeo, brassGoldMat);
        barrel.rotation.z = Math.PI / 2 - 0.18;
        barrel.position.set(0.56, 1.32, bz);
        group.add(barrel);
      }

      const radar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.042, 8, 20)), accentGlowMat);
      radar.position.set(-0.28, 1.76, -0.14);
      group.add(radar);
      hoverRing = radar;
      break;
    }

    case 'zerg-hive': {
      // Jagged Organic Violet-Obsidian Zerg Queen Hive Spires + Luminous Acid Pool
      const pool = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.12, 1.18, 0.15, 16)),
        accentGlowMat
      );
      pool.position.y = 0.18;
      group.add(pool);

      const mainSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.46, 2.38, 5)), zergShellMat);
      mainSpire.position.y = 1.34;
      mainSpire.castShadow = true;
      group.add(mainSpire);

      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5 + 0.35;
        const sub = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 1.38, 5)), zergShellMat);
        sub.position.set(Math.cos(ang) * 0.62, 0.78, Math.sin(ang) * 0.62);
        sub.rotation.z = -Math.cos(ang) * 0.3;
        sub.rotation.x = Math.sin(ang) * 0.3;
        sub.castShadow = true;
        group.add(sub);
      }
      break;
    }

    case 'island-resort': {
      // Azurea Private Aristocrat Island: Sandy Terrace + White Coastal Villas + Palms + Infinity Deck
      const sand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.22, 1.48, 0.28, 18)),
        stoneWarmMat
      );
      sand.position.y = 0.22;
      group.add(sand);

      // 2 bright white Mediterranean-futuristic oceanfront villas
      const villa1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.48, 0.64)), stoneLightMat);
      villa1.position.set(-0.34, 0.58, -0.2);
      villa1.castShadow = true;
      group.add(villa1);

      const roof1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.08, 0.72)), brassGoldMat);
      roof1.position.set(-0.34, 0.86, -0.2);
      group.add(roof1);

      const villa2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.68, 0.56)), stoneLightMat);
      villa2.position.set(0.44, 0.68, -0.14);
      villa2.castShadow = true;
      group.add(villa2);

      // Glowing turquoise infinity pool deck facing south
      const pool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.08, 0.44)), accentGlowMat);
      pool.position.set(0.05, 0.4, 0.48);
      group.add(pool);

      // Coastal tropical palm trees
      for (const [px, pz] of [
        [-0.84, 0.36],
        [0.86, 0.32],
        [0.12, -0.78],
      ]) {
        const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.06, 0.56, 6)), trunkMat);
        trunk.position.set(px, 0.62, pz);
        const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.32, 6)), foliageMat);
        frond.position.set(px, 0.96, pz);
        group.add(trunk, frond);
      }
      break;
    }
  }

  return hoverRing;
}
