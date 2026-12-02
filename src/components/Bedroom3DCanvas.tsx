import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Camera, ZoomIn } from 'lucide-react';
import type { CharacterBedroom } from '../types/world';
import {
  FURNITURE_BY_ID,
  type BedroomTemplateSpec,
  type FloorThemeSpec,
  type LightingMoodSpec,
  type WallThemeSpec,
} from '../data/bedroomCatalog';
import {
  clampItemToRoom,
  findMountableItemAtTile,
  getRotatedDimensions,
  hasFurnitureCollision,
} from '../utils/bedroomLogic';
import {
  BEDROOM_CAMERA_PRESETS,
  computeAnchoredAvatarWorldPose,
  computeBedroomStructuralKey,
  computeEffectiveRoomLighting,
  computeFocusCameraPreset,
  dampAngle,
  dampScalar,
  getBedroomCameraPreset,
  tileToWorldCenter,
  worldPointToTile,
  worldToTileOrigin,
  type BedroomCameraPresetId,
} from '../utils/bedroom3dLogic';
import { buildBedroom3D, type Bedroom3DSceneHandle } from '../three/buildBedroom3D';

interface Bedroom3DCanvasProps {
  bedroom: CharacterBedroom;
  template: BedroomTemplateSpec;
  floorTheme: FloorThemeSpec;
  wallTheme: WallThemeSpec;
  lightingMood: LightingMoodSpec;
  selectedItemId: string | null;
  editMode: boolean;
  showGrid: boolean;
  showAvatar: boolean;
  avatarInitials: string;
  avatarRingColor: string;
  avatarHairColor?: string;
  onSelectItem: (itemId: string | null) => void;
  onMoveItem: (itemId: string, x: number, y: number) => void;
  onMoveAvatar: (x: number, y: number) => void;
  onInteractItem: (itemId: string) => void;
  onInteractSmallProp: (itemId: string, storedPropId: string) => void;
  onDropAvatarOnItem: (itemId: string) => void;
}

const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _rayHit = new THREE.Vector3();
const _ndc = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''
    );
    const vendorStr = String(
      gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR) || ''
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return (
      /SwiftShader|Subzero|llvmpipe|lavapipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(
        rendererStr
      ) || /Google Inc\.\s*\(Google\)/i.test(vendorStr)
    );
  } catch {
    return true;
  }
}

export const Bedroom3DCanvas: React.FC<Bedroom3DCanvasProps> = ({
  bedroom,
  template,
  floorTheme,
  wallTheme,
  lightingMood,
  selectedItemId,
  editMode,
  showGrid,
  showAvatar,
  avatarInitials,
  avatarRingColor,
  avatarHairColor,
  onSelectItem,
  onMoveItem,
  onMoveAvatar,
  onInteractItem,
  onInteractSmallProp,
  onDropAvatarOnItem,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<BedroomCameraPresetId | 'focus' | 'free'>('iso');
  const [webglError, setWebglError] = useState<string | null>(null);

  const propsRef = useRef({
    bedroom,
    template,
    floorTheme,
    wallTheme,
    lightingMood,
    selectedItemId,
    editMode,
    showGrid,
    showAvatar,
    avatarInitials,
    avatarRingColor,
    avatarHairColor,
    onSelectItem,
    onMoveItem,
    onMoveAvatar,
    onInteractItem,
    onInteractSmallProp,
    onDropAvatarOnItem,
  });
  propsRef.current = {
    bedroom,
    template,
    floorTheme,
    wallTheme,
    lightingMood,
    selectedItemId,
    editMode,
    showGrid,
    showAvatar,
    avatarInitials,
    avatarRingColor,
    avatarHairColor,
    onSelectItem,
    onMoveItem,
    onMoveAvatar,
    onInteractItem,
    onInteractSmallProp,
    onDropAvatarOnItem,
  };

  const engineRef = useRef<{
    syncScene: () => void;
    applyCameraPreset: (presetId: BedroomCameraPresetId, immediate?: boolean) => void;
    focusActiveSubject: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: isSoftwareGl,
      });
    } catch {
      setWebglError('Trình duyệt không hỗ trợ WebGL 3D.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = Math.max(container.clientWidth, 320);
    const initialH = Math.max(container.clientHeight, 320);
    renderer.setSize(initialW, initialH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment map on every device so metallics & glass never render black
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.52;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, initialW / initialH, 0.1, 140);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 2.2;
    controls.maxDistance = 28;
    controls.minPolarAngle = 0.16;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    const hemiLight = new THREE.HemisphereLight('#60a5fa', '#1b2030', 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#cbe4ff', 2.2);
    keyLight.position.set(8, 14, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(isSoftwareGl ? 512 : 2048, isSoftwareGl ? 512 : 2048);
    keyLight.shadow.radius = 3.5;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.0);
    rimLight.position.set(-9, 8, -9);
    scene.add(rimLight);

    // Hardware-GPU softbox RectAreaLight casting realistic specular window wash across floor & velvet
    let windowAreaLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      windowAreaLight = new THREE.RectAreaLight('#7dd3fc', 2.2, 4.2, 1.75);
      windowAreaLight.position.set(0, 1.62, -4.4);
      windowAreaLight.lookAt(0, 0.4, 2.2);
      scene.add(windowAreaLight);
    }

    let transitionActive = false;
    const goalCamPos = new THREE.Vector3();
    const goalTarget = new THREE.Vector3();
    let goalFov = 38;
    let lastFrameTime = performance.now();

    // Persistent smooth open/close progress per placed furniture item ID
    const openProgressMap = new Map<string, number>();
    let currentRoom: Bedroom3DSceneHandle | null = null;
    let lastStructuralKey = '';
    let lastMoodId = '';
    let rebuildCount = 0;

    // Pre-allocated smooth lighting interpolation targets (zero GC inside rAF)
    const sceneBgColor = new THREE.Color('#070d1b');
    const sceneFog = new THREE.Fog('#070d1b', 26, 65);
    scene.background = sceneBgColor;
    scene.fog = sceneFog;

    let lightingAnimating = false;
    const lightGoal = {
      bgColor: new THREE.Color('#070d1b'),
      fogColor: new THREE.Color('#070d1b'),
      keyColor: new THREE.Color('#c7e0ff'),
      keyPos: new THREE.Vector3(8, 14, 9),
      keyIntensity: 1.65,
      hemiSky: new THREE.Color('#60a5fa'),
      hemiGround: new THREE.Color('#161b2a'),
      hemiIntensity: 0.82,
      rimColor: new THREE.Color('#38bdf8'),
      rimIntensity: 0.88,
      windowColor: new THREE.Color('#7dd3fc'),
      windowGlowIntensity: 0.92,
      windowAreaIntensity: 2.4,
      envIntensity: 0.52,
      exposure: 1.04,
      trimEmissive: 1.05,
      lightPoolOpacity: 0.44,
      moteOpacity: 0.38,
    };

    // Smooth hover highlight state (updated on throttled pointermove)
    let hoveredItemId: string | null = null;
    let hoverAlpha = 0;
    let hoverTargetAlpha = 0;
    let lastHoverRaycastMs = 0;

    // Smooth drag & in-place transform/avatar visual targets (zero GC inside rAF)
    const dragTargetPos = new THREE.Vector3();
    const itemGoalVec = new THREE.Vector3();
    let dragLerpingItemId: string | null = null;
    let dragLerpingAvatar = false;
    let avatarTransitioning = false;
    const avatarGoalPos = new THREE.Vector3();
    let avatarGoalRotY = 0;

    let pointerDownPos: { x: number; y: number } | null = null;
    let orbitCommitted = false;
    let activeDrag:
      | {
          kind: 'furniture';
          itemId: string;
          offsetTx: number;
          offsetTy: number;
          previewX: number;
          previewY: number;
          origX: number;
          origY: number;
          valid: boolean;
          moved: boolean;
        }
      | {
          kind: 'avatar';
          offsetTx: number;
          offsetTy: number;
          previewX: number;
          previewY: number;
          origX: number;
          origY: number;
          mountItemId: string | null;
          moved: boolean;
        }
      | null = null;

    const colorClose = (a: THREE.Color, b: THREE.Color) =>
      Math.abs(a.r - b.r) < 0.002 &&
      Math.abs(a.g - b.g) < 0.002 &&
      Math.abs(a.b - b.b) < 0.002;

    const applyLightingImmediate = () => {
      sceneBgColor.copy(lightGoal.bgColor);
      sceneFog.color.copy(lightGoal.fogColor);
      scene.environmentIntensity = lightGoal.envIntensity;
      renderer.toneMappingExposure = lightGoal.exposure;
      hemiLight.color.copy(lightGoal.hemiSky);
      hemiLight.groundColor.copy(lightGoal.hemiGround);
      hemiLight.intensity = lightGoal.hemiIntensity;
      keyLight.color.copy(lightGoal.keyColor);
      keyLight.intensity = lightGoal.keyIntensity;
      keyLight.position.copy(lightGoal.keyPos);
      rimLight.color.copy(lightGoal.rimColor);
      rimLight.intensity = lightGoal.rimIntensity;
      if (windowAreaLight) {
        windowAreaLight.color.copy(lightGoal.windowColor);
        windowAreaLight.intensity = lightGoal.windowAreaIntensity;
      }
      if (currentRoom) {
        const refs = currentRoom.lightingRefs;
        refs.trimGlowMat.emissiveIntensity = lightGoal.trimEmissive;
        refs.vistaMat.emissive.copy(lightGoal.windowColor);
        refs.vistaMat.emissiveIntensity = lightGoal.windowGlowIntensity;
        refs.windowGlassMat.color.copy(lightGoal.windowColor);
        refs.lightPoolMat.opacity = lightGoal.lightPoolOpacity;
        refs.moteMat.color.copy(lightGoal.windowColor);
        refs.moteMat.opacity = lightGoal.moteOpacity;
        for (const group of currentRoom.itemGroups.values()) {
          const pt = group.userData.pointLight as THREE.PointLight | null;
          if (pt) {
            pt.intensity = group.userData.targetLightIntensity ?? 0;
            pt.distance = group.userData.targetLightDistance ?? 5.6;
          }
        }
      }
      lightingAnimating = false;
    };

    const setLightingGoalsFromProps = () => {
      const p = propsRef.current;
      const lightsOn = p.bedroom.roomLightsOn !== false;
      const lSpec = computeEffectiveRoomLighting(p.lightingMood.id, lightsOn, p.bedroom.items);
      lightGoal.bgColor.set(lSpec.bgColor);
      lightGoal.fogColor.set(lSpec.fogColor);
      lightGoal.keyColor.set(lSpec.keyColor);
      lightGoal.keyPos.set(lSpec.keyPosition[0], lSpec.keyPosition[1], lSpec.keyPosition[2]);
      lightGoal.keyIntensity = lSpec.keyIntensity;
      lightGoal.hemiSky.set(lSpec.hemiSkyColor);
      lightGoal.hemiGround.set(lSpec.hemiGroundColor);
      lightGoal.hemiIntensity = lSpec.hemiIntensity;
      lightGoal.rimColor.set(lSpec.rimColor);
      lightGoal.rimIntensity = lSpec.rimIntensity;
      lightGoal.windowColor.set(lSpec.windowGlowColor);
      lightGoal.windowGlowIntensity = lSpec.windowGlowIntensity;
      lightGoal.windowAreaIntensity = lightsOn ? 2.4 : 0.72;
      lightGoal.envIntensity = lSpec.environmentIntensity;
      lightGoal.exposure = lSpec.exposure;
      lightGoal.trimEmissive = lSpec.trimEmissiveIntensity;
      lightGoal.lightPoolOpacity = lightsOn ? 0.44 : 0.2;
      lightGoal.moteOpacity = lightsOn ? 0.38 : 0.22;

      if (windowAreaLight) {
        const winStartX = p.template.windowSpan.startCol - p.template.cols / 2;
        const winEndX = p.template.windowSpan.endCol - p.template.cols / 2;
        windowAreaLight.width = Math.max(1.2, winEndX - winStartX);
        windowAreaLight.position.set(
          (winStartX + winEndX) / 2,
          1.62,
          -p.template.rows / 2 + 0.08
        );
        windowAreaLight.lookAt((winStartX + winEndX) / 2, 0.25, p.template.rows * 0.25);
      }

      if (currentRoom) {
        for (const it of p.bedroom.items) {
          const group = currentRoom.itemGroups.get(it.id);
          if (!group) continue;
          const powered = it.isPoweredOn !== false;
          const ptScale: number = group.userData.pointLightScale ?? 1;
          group.userData.targetLightIntensity = powered ? lSpec.lampPointIntensity * ptScale : 0;
          group.userData.targetLightDistance = lightsOn ? 5.6 : 6.8;
          const pt = group.userData.pointLight as THREE.PointLight | null;
          if (pt && !group.userData.isBedsideLight && !group.userData.customLampColor) {
            pt.color.set(lSpec.lampColor);
          }
        }
      }
    };

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let loopActive = false;
    let pendingResize: { w: number; h: number } | null = null;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 16);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const rawDt = loopActive ? Math.max(0, (now - lastFrameTime) / 1000) : 1 / 60;
        const dt = Math.min(rawDt, 0.05);
        lastFrameTime = now;

        let needsMore = false;

        // 1. Smoothly animate drawer/door/canopy articulation & in-place transforms
        if (currentRoom) {
          for (const [id, group] of currentRoom.itemGroups.entries()) {
            const targetOpen: number = group.userData.targetOpen ?? 0;
            const poweredOn: boolean = group.userData.poweredOn !== false;
            const prev = openProgressMap.get(id) ?? targetOpen;
            if (isSoftwareGl) {
              if (prev !== targetOpen) {
                openProgressMap.set(id, targetOpen);
                group.userData.applyInteraction?.(targetOpen, poweredOn);
              }
            } else if (Math.abs(prev - targetOpen) > 0.002) {
              const next = dampScalar(prev, targetOpen, 12, dt);
              openProgressMap.set(id, next);
              group.userData.applyInteraction?.(next, poweredOn);
              if (next !== targetOpen) needsMore = true;
            } else if (prev !== targetOpen) {
              openProgressMap.set(id, targetOpen);
              group.userData.applyInteraction?.(targetOpen, poweredOn);
            }

            if (group.userData.transformAnimating && dragLerpingItemId !== id) {
              const gx: number = group.userData.worldX ?? group.position.x;
              const gz: number = group.userData.worldZ ?? group.position.z;
              const gRotY: number = group.userData.goalRotY ?? 0;
              const model = group.userData.model as THREE.Object3D | undefined;
              itemGoalVec.set(gx, 0, gz);
              if (isSoftwareGl) {
                group.position.copy(itemGoalVec);
                if (model) model.rotation.y = gRotY;
                group.userData.transformAnimating = false;
              } else {
                const tk = 1 - Math.exp(-18 * dt);
                group.position.lerp(itemGoalVec, tk);
                let rotSettled = true;
                if (model) {
                  model.rotation.y = dampAngle(model.rotation.y, gRotY, 16, dt);
                  rotSettled = Math.abs(dampAngle(model.rotation.y, gRotY, 1, 1) - model.rotation.y) < 0.002;
                  if (rotSettled) model.rotation.y = gRotY;
                }
                if (group.position.distanceTo(itemGoalVec) < 0.003 && rotSettled) {
                  group.position.copy(itemGoalVec);
                  group.userData.transformAnimating = false;
                } else {
                  needsMore = true;
                }
                if (id === propsRef.current.selectedItemId) {
                  currentRoom.selectionFrame.setBounds(
                    group.position.x,
                    group.position.z,
                    group.userData.footprintW,
                    group.userData.footprintH,
                    true
                  );
                }
              }
            }
          }

          // 1b. Smoothly glide character avatar between bed, chair, sofa, and floor in-place
          if (
            avatarTransitioning &&
            currentRoom.avatarGroup &&
            !dragLerpingAvatar &&
            (!activeDrag || activeDrag.kind !== 'avatar')
          ) {
            if (isSoftwareGl) {
              currentRoom.avatarGroup.position.copy(avatarGoalPos);
              currentRoom.avatarGroup.rotation.y = avatarGoalRotY;
              avatarTransitioning = false;
            } else {
              const ak = 1 - Math.exp(-14 * dt);
              currentRoom.avatarGroup.position.lerp(avatarGoalPos, ak);
              currentRoom.avatarGroup.rotation.y = dampAngle(
                currentRoom.avatarGroup.rotation.y,
                avatarGoalRotY,
                14,
                dt
              );
              const rotRemaining = Math.abs(
                dampAngle(currentRoom.avatarGroup.rotation.y, avatarGoalRotY, 1, 1) -
                  currentRoom.avatarGroup.rotation.y
              );
              if (
                currentRoom.avatarGroup.position.distanceTo(avatarGoalPos) < 0.004 &&
                rotRemaining < 0.003
              ) {
                currentRoom.avatarGroup.position.copy(avatarGoalPos);
                currentRoom.avatarGroup.rotation.y = avatarGoalRotY;
                avatarTransitioning = false;
              } else {
                needsMore = true;
              }
            }
          }

          // 2. Smoothly cross-fade room lights, mood colors, IBL, trim LED, and lamp point lights
          if (lightingAnimating) {
            if (isSoftwareGl) {
              applyLightingImmediate();
            } else {
              const lk = 1 - Math.exp(-8.5 * dt);
              let stillMoving = false;
              sceneBgColor.lerp(lightGoal.bgColor, lk);
              sceneFog.color.lerp(lightGoal.fogColor, lk);
              scene.environmentIntensity = dampScalar(
                scene.environmentIntensity,
                lightGoal.envIntensity,
                8.5,
                dt
              );
              renderer.toneMappingExposure = dampScalar(
                renderer.toneMappingExposure,
                lightGoal.exposure,
                8.5,
                dt
              );
              hemiLight.color.lerp(lightGoal.hemiSky, lk);
              hemiLight.groundColor.lerp(lightGoal.hemiGround, lk);
              hemiLight.intensity = dampScalar(hemiLight.intensity, lightGoal.hemiIntensity, 8.5, dt);
              keyLight.color.lerp(lightGoal.keyColor, lk);
              keyLight.intensity = dampScalar(keyLight.intensity, lightGoal.keyIntensity, 8.5, dt);
              keyLight.position.lerp(lightGoal.keyPos, lk);
              rimLight.color.lerp(lightGoal.rimColor, lk);
              rimLight.intensity = dampScalar(rimLight.intensity, lightGoal.rimIntensity, 8.5, dt);
              if (windowAreaLight) {
                windowAreaLight.color.lerp(lightGoal.windowColor, lk);
                windowAreaLight.intensity = dampScalar(
                  windowAreaLight.intensity,
                  lightGoal.windowAreaIntensity,
                  8.5,
                  dt
                );
              }

              const refs = currentRoom.lightingRefs;
              refs.trimGlowMat.emissiveIntensity = dampScalar(
                refs.trimGlowMat.emissiveIntensity,
                lightGoal.trimEmissive,
                8.5,
                dt
              );
              refs.vistaMat.emissive.lerp(lightGoal.windowColor, lk);
              refs.vistaMat.emissiveIntensity = dampScalar(
                refs.vistaMat.emissiveIntensity,
                lightGoal.windowGlowIntensity,
                8.5,
                dt
              );
              refs.windowGlassMat.color.lerp(lightGoal.windowColor, lk);
              refs.lightPoolMat.opacity = dampScalar(
                refs.lightPoolMat.opacity,
                lightGoal.lightPoolOpacity,
                8.5,
                dt
              );
              refs.moteMat.color.lerp(lightGoal.windowColor, lk);
              refs.moteMat.opacity = dampScalar(
                refs.moteMat.opacity,
                lightGoal.moteOpacity,
                8.5,
                dt
              );

              for (const group of currentRoom.itemGroups.values()) {
                const pt = group.userData.pointLight as THREE.PointLight | null;
                if (!pt) continue;
                const tgtI: number = group.userData.targetLightIntensity ?? 0;
                const tgtD: number = group.userData.targetLightDistance ?? 5.6;
                pt.intensity = dampScalar(pt.intensity, tgtI, 10, dt);
                pt.distance = dampScalar(pt.distance, tgtD, 10, dt);
                if (Math.abs(pt.intensity - tgtI) > 0.005) stillMoving = true;
              }

              if (
                stillMoving ||
                !colorClose(sceneBgColor, lightGoal.bgColor) ||
                !colorClose(keyLight.color, lightGoal.keyColor) ||
                Math.abs(keyLight.intensity - lightGoal.keyIntensity) > 0.004 ||
                Math.abs(hemiLight.intensity - lightGoal.hemiIntensity) > 0.004 ||
                Math.abs(scene.environmentIntensity - lightGoal.envIntensity) > 0.003 ||
                Math.abs(renderer.toneMappingExposure - lightGoal.exposure) > 0.003 ||
                keyLight.position.distanceTo(lightGoal.keyPos) > 0.02
              ) {
                needsMore = true;
              } else {
                applyLightingImmediate();
              }
            }
          }

          // 3. Smooth hover frame fade-in / fade-out
          if (Math.abs(hoverAlpha - hoverTargetAlpha) > 0.002) {
            hoverAlpha = isSoftwareGl
              ? hoverTargetAlpha
              : dampScalar(hoverAlpha, hoverTargetAlpha, 16, dt);
            currentRoom.hoverFrame.setOpacity(hoverAlpha * 0.11, hoverAlpha * 0.52);
            if (hoverAlpha !== hoverTargetAlpha) needsMore = true;
          }

          // 4. Smooth live drag glide on hardware GPUs
          if (dragLerpingItemId) {
            const grp = currentRoom.itemGroups.get(dragLerpingItemId);
            if (grp) {
              if (isSoftwareGl) {
                grp.position.copy(dragTargetPos);
                dragLerpingItemId = null;
              } else {
                const dk = 1 - Math.exp(-22 * dt);
                grp.position.lerp(dragTargetPos, dk);
                if (grp.position.distanceTo(dragTargetPos) < 0.004) {
                  grp.position.copy(dragTargetPos);
                  dragLerpingItemId = null;
                } else {
                  needsMore = true;
                }
              }
            } else {
              dragLerpingItemId = null;
            }
          }
          if (dragLerpingAvatar && currentRoom.avatarGroup) {
            if (isSoftwareGl) {
              currentRoom.avatarGroup.position.copy(dragTargetPos);
              dragLerpingAvatar = false;
            } else {
              const dk = 1 - Math.exp(-22 * dt);
              currentRoom.avatarGroup.position.lerp(dragTargetPos, dk);
              if (currentRoom.avatarGroup.position.distanceTo(dragTargetPos) < 0.004) {
                currentRoom.avatarGroup.position.copy(dragTargetPos);
                dragLerpingAvatar = false;
              } else {
                needsMore = true;
              }
            }
          }
        }

        // 5. Smooth exponential camera preset / focus glide
        if (transitionActive) {
          if (isSoftwareGl) {
            camera.position.copy(goalCamPos);
            controls.target.copy(goalTarget);
            camera.fov = goalFov;
            camera.updateProjectionMatrix();
            transitionActive = false;
          } else {
            const k = 1 - Math.exp(-8.5 * dt);
            camera.position.lerp(goalCamPos, k);
            controls.target.lerp(goalTarget, k);
            camera.fov = dampScalar(camera.fov, goalFov, 8.5, dt);
            camera.updateProjectionMatrix();
            if (
              camera.position.distanceTo(goalCamPos) < 0.03 &&
              controls.target.distanceTo(goalTarget) < 0.03 &&
              Math.abs(camera.fov - goalFov) < 0.05
            ) {
              camera.position.copy(goalCamPos);
              controls.target.copy(goalTarget);
              camera.fov = goalFov;
              camera.updateProjectionMatrix();
              transitionActive = false;
            } else {
              needsMore = true;
            }
          }
        }

        if (pendingResize) {
          const { w, h } = pendingResize;
          pendingResize = null;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          const keepGoing = !disposed && (renderDirty || needsMore);
          loopActive = keepGoing;
          if (keepGoing) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('start', () => {
      transitionActive = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    const applyCameraPreset = (presetId: BedroomCameraPresetId, immediate = false) => {
      const { template: tpl } = propsRef.current;
      const preset = getBedroomCameraPreset(presetId, tpl.cols, tpl.rows);
      const aspect = Math.max(0.45, camera.aspect);
      const isPortrait = aspect < 0.85;
      const distScale = isPortrait ? 1 + (0.85 - aspect) * 0.9 : 1;
      const portraitBoost = isPortrait ? (0.85 - aspect) * 18 : 0;

      goalCamPos.set(
        preset.position[0] * distScale,
        preset.position[1] * distScale,
        preset.position[2] * distScale
      );
      goalTarget.set(preset.target[0], preset.target[1], preset.target[2]);
      goalFov = Math.min(54, preset.fov + portraitBoost);

      if (immediate || isSoftwareGl) {
        camera.position.copy(goalCamPos);
        controls.target.copy(goalTarget);
        camera.fov = goalFov;
        camera.updateProjectionMatrix();
        transitionActive = false;
      } else {
        lastFrameTime = performance.now();
        transitionActive = true;
      }
      requestRender();
    };

    const focusActiveSubject = () => {
      const { bedroom: room, template: tpl, selectedItemId: selId } = propsRef.current;
      let fx = 0;
      let fy = 0.25;
      let fz = 0;

      const selItem = selId ? room.items.find((it) => it.id === selId) : null;
      const selCat = selItem ? FURNITURE_BY_ID[selItem.catalogId] : null;
      if (selItem && selCat) {
        const wPos = tileToWorldCenter(
          selItem.x,
          selItem.y,
          selCat.w,
          selCat.h,
          selItem.rotation,
          tpl.cols,
          tpl.rows
        );
        fx = wPos.x;
        fy = selCat.layer === 'floor' ? 0.1 : 0.35;
        fz = wPos.z;
      } else if (room.avatarAnchorItemId) {
        const anch = room.items.find((it) => it.id === room.avatarAnchorItemId);
        const anchCat = anch ? FURNITURE_BY_ID[anch.catalogId] : null;
        if (anch && anchCat) {
          const ap = computeAnchoredAvatarWorldPose(anch, anchCat, tpl.cols, tpl.rows);
          fx = ap.x;
          fy = ap.y;
          fz = ap.z;
        }
      } else {
        const pos = room.avatarPos || {
          x: Math.floor(tpl.cols / 2),
          y: Math.max(1, tpl.rows - 2),
        };
        const avW = tileToWorldCenter(pos.x, pos.y, 1, 1, 0, tpl.cols, tpl.rows);
        fx = avW.x;
        fy = 0.45;
        fz = avW.z;
      }

      const isCompactStorage =
        Boolean(selItem && selCat) && selCat!.w <= 2 && selCat!.h <= 2 && selCat!.layer !== 'floor';
      const focusPreset = computeFocusCameraPreset(fx, fy, fz);
      if (isCompactStorage) {
        goalCamPos.set(fx + 1.45, fy + 1.18, fz + 1.65);
        goalTarget.set(fx, fy + 0.24, fz + 0.14);
        goalFov = 32;
      } else {
        goalCamPos.set(focusPreset.position[0], focusPreset.position[1], focusPreset.position[2]);
        goalTarget.set(focusPreset.target[0], focusPreset.target[1], focusPreset.target[2]);
        goalFov = focusPreset.fov;
      }

      if (isSoftwareGl) {
        camera.position.copy(goalCamPos);
        controls.target.copy(goalTarget);
        camera.fov = goalFov;
        camera.updateProjectionMatrix();
        transitionActive = false;
      } else {
        lastFrameTime = performance.now();
        transitionActive = true;
      }
      requestRender();
    };

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const syncSelectionFrame = () => {
      if (!currentRoom) return;
      const selId = propsRef.current.selectedItemId;
      if (selId) {
        const grp = currentRoom.itemGroups.get(selId);
        if (grp) {
          currentRoom.selectionFrame.setBounds(
            grp.userData.worldX,
            grp.userData.worldZ,
            grp.userData.footprintW,
            grp.userData.footprintH,
            true
          );
          if (hoveredItemId === selId) {
            hoveredItemId = null;
            hoverTargetAlpha = 0;
          }
          return;
        }
      }
      currentRoom.selectionFrame.setBounds(0, 0, 1, 1, false);
    };

    const rebuildRoom = () => {
      const p = propsRef.current;
      if (currentRoom) {
        scene.remove(currentRoom.root);
        currentRoom.dispose();
        currentRoom = null;
      }

      // Prune stale IDs from openProgressMap
      const validIds = new Set(p.bedroom.items.map((it) => it.id));
      for (const key of openProgressMap.keys()) {
        if (!validIds.has(key)) openProgressMap.delete(key);
      }
      if (isSoftwareGl) {
        for (const it of p.bedroom.items) {
          openProgressMap.set(it.id, it.isOpen ? 1 : 0);
        }
      } else {
        for (const it of p.bedroom.items) {
          if (!openProgressMap.has(it.id)) {
            openProgressMap.set(it.id, it.isOpen ? 1 : 0);
          }
        }
      }

      currentRoom = buildBedroom3D({
        bedroom: p.bedroom,
        template: p.template,
        floorTheme: p.floorTheme,
        wallTheme: p.wallTheme,
        lightingMood: p.lightingMood,
        selectedItemId: p.selectedItemId,
        showGrid: p.showGrid,
        showAvatar: p.showAvatar,
        avatarInitials: p.avatarInitials,
        avatarRingColor: p.avatarRingColor,
        avatarHairColor: p.avatarHairColor,
        openProgressMap,
        maxAnisotropy,
        isSoftwareGl,
      });
      scene.add(currentRoom.root);

      setLightingGoalsFromProps();
      applyLightingImmediate();
      syncSelectionFrame();

      hoveredItemId = null;
      hoverAlpha = 0;
      hoverTargetAlpha = 0;
      dragLerpingItemId = null;
      dragLerpingAvatar = false;
      avatarTransitioning = false;

      lastMoodId = p.lightingMood.id;
      rebuildCount += 1;
      if (wrapperRef.current) {
        wrapperRef.current.dataset.rebuildCount = String(rebuildCount);
      }
      requestRender();
    };

    const syncScene = () => {
      const p = propsRef.current;
      const nextKey = computeBedroomStructuralKey({
        bedroom: p.bedroom,
        templateId: p.template.id,
        floorThemeId: p.floorTheme.id,
        wallThemeId: p.wallTheme.id,
      });

      if (!currentRoom || nextKey !== lastStructuralKey) {
        lastStructuralKey = nextKey;
        rebuildRoom();
        return;
      }

      // === ZERO-REBUILD IN-PLACE FAST PATH ===
      currentRoom.setGridVisible(p.showGrid);

      // 1. Update mood window/art/light-pool textures in-place if only mood changed
      if (p.lightingMood.id !== lastMoodId) {
        currentRoom.lightingRefs.applyMoodTextures(p.lightingMood, p.wallTheme.trimColor);
        lastMoodId = p.lightingMood.id;
      }

      // 2. Update item transforms, drawer/door open targets, power states, and small props in-place
      for (const it of p.bedroom.items) {
        const group = currentRoom.itemGroups.get(it.id);
        if (!group) continue;
        const cat = FURNITURE_BY_ID[it.catalogId];
        if (cat) {
          const transform = tileToWorldCenter(
            it.x,
            it.y,
            cat.w,
            cat.h,
            it.rotation,
            p.template.cols,
            p.template.rows
          );
          group.userData.worldX = transform.x;
          group.userData.worldZ = transform.z;
          group.userData.footprintW = transform.footprintW;
          group.userData.footprintH = transform.footprintH;
          group.userData.goalRotY = transform.rotY;

          if (!activeDrag || activeDrag.kind !== 'furniture' || activeDrag.itemId !== it.id) {
            const model = group.userData.model as THREE.Object3D | undefined;
            if (isSoftwareGl) {
              group.position.set(transform.x, 0, transform.z);
              if (model) model.rotation.y = transform.rotY;
              group.userData.transformAnimating = false;
            } else {
              const posDist = Math.hypot(
                group.position.x - transform.x,
                group.position.z - transform.z
              );
              const rotDiff = model
                ? Math.abs(dampAngle(model.rotation.y, transform.rotY, 1, 1) - model.rotation.y)
                : 0;
              if (posDist > 0.002 || Math.abs(group.position.y) > 0.002 || rotDiff > 0.002) {
                group.userData.transformAnimating = true;
              }
            }
          }
        }

        const nextTargetOpen = it.isOpen ? 1 : 0;
        const nextPowered = it.isPoweredOn !== false;
        const prevPowered = group.userData.poweredOn !== false;
        group.userData.targetOpen = nextTargetOpen;
        group.userData.poweredOn = nextPowered;

        if (isSoftwareGl) {
          openProgressMap.set(it.id, nextTargetOpen);
          group.userData.applyInteraction?.(nextTargetOpen, nextPowered);
        } else if (prevPowered !== nextPowered) {
          const curOpen = openProgressMap.get(it.id) ?? nextTargetOpen;
          group.userData.applyInteraction?.(curOpen, nextPowered);
        }

        currentRoom.syncItemProps(it.id, it.storedProps || []);
      }

      // 3. Synchronize character avatar pose & position in-place (zero room rebuild!)
      const av = currentRoom.syncAvatar({
        bedroom: p.bedroom,
        showAvatar: p.showAvatar,
        avatarInitials: p.avatarInitials,
        avatarRingColor: p.avatarRingColor,
        avatarHairColor: p.avatarHairColor,
      });
      if (av.visible && currentRoom.avatarGroup) {
        if (!activeDrag || activeDrag.kind !== 'avatar') {
          avatarGoalPos.set(av.x, av.y, av.z);
          avatarGoalRotY = av.rotY;
          if (isSoftwareGl) {
            currentRoom.avatarGroup.position.copy(avatarGoalPos);
            currentRoom.avatarGroup.rotation.y = avatarGoalRotY;
            avatarTransitioning = false;
          } else {
            const dist = currentRoom.avatarGroup.position.distanceTo(avatarGoalPos);
            const rotDiff = Math.abs(
              dampAngle(currentRoom.avatarGroup.rotation.y, avatarGoalRotY, 1, 1) -
                currentRoom.avatarGroup.rotation.y
            );
            if (dist > 0.002 || rotDiff > 0.002) {
              avatarTransitioning = true;
            }
          }
        }
      } else {
        avatarTransitioning = false;
      }

      // 4. Smoothly transition room lights / mood / individual lamp intensities in-place
      setLightingGoalsFromProps();
      if (isSoftwareGl) {
        applyLightingImmediate();
      } else {
        lightingAnimating = true;
      }

      // 5. Reposition reusable selection frame in-place
      syncSelectionFrame();

      requestRender();
    };

    engineRef.current = { syncScene, applyCameraPreset, focusActiveSubject };

    syncScene();
    applyCameraPreset('iso', true);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ==================== INTERACTIVE 3D PICKING, DOUBLE-CLICK & FLOOR-PLANE DRAG ====================
    const raycaster = new THREE.Raycaster();

    const updateNdc = (e: MouseEvent | PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const raycastFloor = (e: MouseEvent | PointerEvent): THREE.Vector3 | null => {
      updateNdc(e);
      raycaster.setFromCamera(_ndc, camera);
      const hit = raycaster.ray.intersectPlane(FLOOR_PLANE, _rayHit);
      return hit ? _rayHit : null;
    };

    type PickResult =
      | { kind: 'smallProp'; itemId: string; storedPropId: string }
      | { kind: 'avatar' }
      | { kind: 'furniture'; itemId: string }
      | null;

    const pickInteractable = (e: MouseEvent | PointerEvent): PickResult => {
      if (!currentRoom) return null;
      updateNdc(e);
      raycaster.setFromCamera(_ndc, camera);
      const hits = raycaster.intersectObjects(currentRoom.interactables, false);
      if (hits.length === 0) return null;

      // Priority: 1) Visible small props inside open drawers / tabletops, 2) Character avatar, 3) Standing furniture, 4) Rugs
      const propHit = hits.find((h) => {
        const d = h.object.userData;
        if (d?.kind !== 'smallProp' || typeof d.itemId !== 'string') return false;
        if (!d.requireOpen) return true;
        const host = propsRef.current.bedroom.items.find((it) => it.id === d.itemId);
        return Boolean(host?.isOpen);
      });
      if (propHit) {
        const d = propHit.object.userData;
        if (typeof d.itemId === 'string' && typeof d.storedPropId === 'string') {
          return { kind: 'smallProp', itemId: d.itemId, storedPropId: d.storedPropId };
        }
      }
      const avatarHit = hits.find((h) => h.object.userData?.kind === 'avatar');
      if (avatarHit) return { kind: 'avatar' };

      const preferred = hits.find((h) => h.object.userData?.layer === 'object') || hits[0];
      const data = preferred.object.userData;
      if (data?.kind === 'furniture' && typeof data.itemId === 'string') {
        return { kind: 'furniture', itemId: data.itemId };
      }
      return null;
    };

    const onDoubleClick = (e: MouseEvent) => {
      // In Edit Mode, double-click still triggers quick interaction without leaving Edit Mode
      if (!propsRef.current.editMode) return;
      const picked = pickInteractable(e);
      if (picked?.kind === 'smallProp') {
        propsRef.current.onSelectItem(picked.itemId);
        propsRef.current.onInteractSmallProp(picked.itemId, picked.storedPropId);
      } else if (picked?.kind === 'furniture') {
        propsRef.current.onSelectItem(picked.itemId);
        propsRef.current.onInteractItem(picked.itemId);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      orbitCommitted = false;

      const picked = pickInteractable(e);
      if (!picked) {
        activeDrag = null;
        return;
      }

      // Clicking a small prop never starts a furniture drag — handled cleanly on pointerup
      if (picked.kind === 'smallProp') {
        activeDrag = null;
        return;
      }

      const floorPt = raycastFloor(e);
      if (!floorPt) return;
      const { bedroom: room, template: tpl, editMode: isEditMode } = propsRef.current;

      if (picked.kind === 'avatar') {
        const cur = room.avatarPos || {
          x: Math.floor(tpl.cols / 2),
          y: Math.max(1, tpl.rows - 2),
        };
        const tilePt = worldPointToTile(floorPt.x, floorPt.z, tpl.cols, tpl.rows);
        activeDrag = {
          kind: 'avatar',
          offsetTx: room.avatarAnchorItemId ? 0 : tilePt.tx - (cur.x + 0.5),
          offsetTy: room.avatarAnchorItemId ? 0 : tilePt.ty - (cur.y + 0.5),
          previewX: cur.x,
          previewY: cur.y,
          origX: cur.x,
          origY: cur.y,
          mountItemId: room.avatarAnchorItemId || null,
          moved: false,
        };
        controls.enabled = false;
        renderer.domElement.setPointerCapture?.(e.pointerId);
        return;
      }

      // In Interact Mode (editMode === false), NEVER drag furniture so interactions are 100% safe
      if (!isEditMode) {
        activeDrag = null;
        return;
      }

      if (picked.kind === 'furniture') {
        const item = room.items.find((i) => i.id === picked.itemId);
        if (!item) return;
        const cat = FURNITURE_BY_ID[item.catalogId];
        if (!cat) return;

        propsRef.current.onSelectItem(item.id);
        const originTile = worldToTileOrigin(
          floorPt.x,
          floorPt.z,
          cat.w,
          cat.h,
          item.rotation,
          tpl.cols,
          tpl.rows
        );
        activeDrag = {
          kind: 'furniture',
          itemId: item.id,
          offsetTx: originTile.tx - item.x,
          offsetTy: originTile.ty - item.y,
          previewX: item.x,
          previewY: item.y,
          origX: item.x,
          origY: item.y,
          valid: true,
          moved: false,
        };
        controls.enabled = false;
        renderer.domElement.setPointerCapture?.(e.pointerId);
      }
    };

    const updateHoverHighlight = (targetId: string | null) => {
      if (isSoftwareGl || !currentRoom) return;
      if (targetId && targetId !== propsRef.current.selectedItemId) {
        const grp = currentRoom.itemGroups.get(targetId);
        if (grp) {
          currentRoom.hoverFrame.setBounds(
            grp.userData.worldX,
            grp.userData.worldZ,
            grp.userData.footprintW,
            grp.userData.footprintH,
            true
          );
          if (hoveredItemId !== targetId || hoverTargetAlpha !== 1) {
            hoveredItemId = targetId;
            hoverTargetAlpha = 1;
            lastFrameTime = performance.now();
            requestRender();
          }
          return;
        }
      }
      if (hoveredItemId !== null || hoverTargetAlpha > 0) {
        hoveredItemId = null;
        hoverTargetAlpha = 0;
        requestRender();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeDrag) {
        if (currentRoom && !pointerDownPos) {
          const now = performance.now();
          if (now - lastHoverRaycastMs < 32) return;
          lastHoverRaycastMs = now;
          const hovered = pickInteractable(e);
          if (!hovered) {
            renderer.domElement.style.cursor = 'default';
            updateHoverHighlight(null);
          } else if (hovered.kind === 'smallProp' || !propsRef.current.editMode) {
            renderer.domElement.style.cursor = 'pointer';
            updateHoverHighlight(hovered.kind === 'furniture' ? hovered.itemId : null);
          } else {
            renderer.domElement.style.cursor = 'grab';
            updateHoverHighlight(hovered.kind === 'furniture' ? hovered.itemId : null);
          }
        }
        return;
      }
      if (!currentRoom) return;
      if (pointerDownPos) {
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dist > 5) activeDrag.moved = true;
      }
      if (!activeDrag.moved) return;

      const floorPt = raycastFloor(e);
      if (!floorPt) return;
      const { bedroom: room, template: tpl } = propsRef.current;

      if (activeDrag.kind === 'avatar') {
        const tilePt = worldPointToTile(floorPt.x, floorPt.z, tpl.cols, tpl.rows);
        const clamped = clampItemToRoom(
          tilePt.tx - activeDrag.offsetTx - 0.5,
          tilePt.ty - activeDrag.offsetTy - 0.5,
          1,
          1,
          tpl.cols,
          tpl.rows
        );
        activeDrag.previewX = clamped.x;
        activeDrag.previewY = clamped.y;

        // Check if hovering over a mountable bed / chair / sofa / spa / nest!
        const mountTarget = findMountableItemAtTile(room.items, clamped.x, clamped.y);
        activeDrag.mountItemId = mountTarget ? mountTarget.id : null;

        if (mountTarget) {
          const mCat = FURNITURE_BY_ID[mountTarget.catalogId];
          if (mCat) {
            const mWorld = tileToWorldCenter(
              mountTarget.x,
              mountTarget.y,
              mCat.w,
              mCat.h,
              mountTarget.rotation,
              tpl.cols,
              tpl.rows
            );
            const mPose = computeAnchoredAvatarWorldPose(mountTarget, mCat, tpl.cols, tpl.rows);
            if (currentRoom.avatarGroup) {
              if (isSoftwareGl) {
                currentRoom.avatarGroup.position.set(mPose.x, mPose.y + 0.08, mPose.z);
              } else {
                dragTargetPos.set(mPose.x, mPose.y + 0.08, mPose.z);
                dragLerpingAvatar = true;
              }
              currentRoom.avatarGroup.rotation.y = mPose.rotY;
            }
            currentRoom.dragPad.visible = true;
            currentRoom.dragPad.scale.set(mWorld.footprintW, mWorld.footprintH, 1);
            currentRoom.dragPad.position.set(mWorld.x, 0.042, mWorld.z);
            (currentRoom.dragPad.material as THREE.MeshBasicMaterial).color.set('#f59e0b');
            requestRender();
            return;
          }
        }

        const wPos = tileToWorldCenter(clamped.x, clamped.y, 1, 1, 0, tpl.cols, tpl.rows);
        if (currentRoom.avatarGroup) {
          if (isSoftwareGl) {
            currentRoom.avatarGroup.position.set(wPos.x, 0.08, wPos.z);
          } else {
            dragTargetPos.set(wPos.x, 0.08, wPos.z);
            dragLerpingAvatar = true;
          }
          currentRoom.avatarGroup.rotation.y = 0;
        }
        currentRoom.dragPad.visible = true;
        currentRoom.dragPad.scale.set(1, 1, 1);
        currentRoom.dragPad.position.set(wPos.x, 0.038, wPos.z);
        (currentRoom.dragPad.material as THREE.MeshBasicMaterial).color.set('#22d3ee');
        requestRender();
        return;
      }

      const furnitureDrag = activeDrag;
      const item = room.items.find((i) => i.id === furnitureDrag.itemId);
      if (!item) return;
      const cat = FURNITURE_BY_ID[item.catalogId];
      if (!cat) return;

      const dims = getRotatedDimensions(cat.w, cat.h, item.rotation);
      const originTile = worldToTileOrigin(
        floorPt.x,
        floorPt.z,
        cat.w,
        cat.h,
        item.rotation,
        tpl.cols,
        tpl.rows
      );
      const clamped = clampItemToRoom(
        originTile.tx - activeDrag.offsetTx,
        originTile.ty - activeDrag.offsetTy,
        dims.w,
        dims.h,
        tpl.cols,
        tpl.rows
      );
      const valid = !hasFurnitureCollision(
        room.items,
        { catalogId: item.catalogId, x: clamped.x, y: clamped.y, rotation: item.rotation },
        tpl.cols,
        tpl.rows,
        item.id
      );

      activeDrag.previewX = clamped.x;
      activeDrag.previewY = clamped.y;
      activeDrag.valid = valid;

      const wPos = tileToWorldCenter(
        clamped.x,
        clamped.y,
        cat.w,
        cat.h,
        item.rotation,
        tpl.cols,
        tpl.rows
      );
      const group = currentRoom.itemGroups.get(item.id);
      if (group) {
        const liftY = cat.layer === 'floor' ? 0.02 : 0.08;
        if (isSoftwareGl) {
          group.position.set(wPos.x, liftY, wPos.z);
        } else {
          dragTargetPos.set(wPos.x, liftY, wPos.z);
          dragLerpingItemId = item.id;
        }
        currentRoom.selectionFrame.setBounds(
          wPos.x,
          wPos.z,
          wPos.footprintW,
          wPos.footprintH,
          true
        );
      }
      // Keep sleeping/seated character riding smoothly if anchored to this furniture!
      if (room.avatarAnchorItemId === item.id && currentRoom.avatarGroup && cat.mount) {
        const previewPose = computeAnchoredAvatarWorldPose(
          { ...item, x: clamped.x, y: clamped.y },
          cat,
          tpl.cols,
          tpl.rows
        );
        currentRoom.avatarGroup.position.set(previewPose.x, previewPose.y + 0.08, previewPose.z);
      }

      currentRoom.dragPad.visible = true;
      currentRoom.dragPad.scale.set(wPos.footprintW, wPos.footprintH, 1);
      currentRoom.dragPad.position.set(wPos.x, 0.038, wPos.z);
      (currentRoom.dragPad.material as THREE.MeshBasicMaterial).color.set(
        valid ? '#22d3ee' : '#f43f5e'
      );
      requestRender();
    };

    const finishDrag = (e: PointerEvent) => {
      if (activeDrag) {
        const drag = activeDrag;
        activeDrag = null;
        controls.enabled = true;
        if (currentRoom) {
          currentRoom.dragPad.visible = false;
        }

        if (drag.moved) {
          if (drag.kind === 'avatar') {
            if (drag.mountItemId) {
              propsRef.current.onDropAvatarOnItem(drag.mountItemId);
            } else {
              propsRef.current.onMoveAvatar(drag.previewX, drag.previewY);
            }
          } else if (drag.kind === 'furniture') {
            if (drag.valid && (drag.previewX !== drag.origX || drag.previewY !== drag.origY)) {
              propsRef.current.onMoveItem(drag.itemId, drag.previewX, drag.previewY);
            } else if (currentRoom) {
              // Smoothly glide back to original spot in-place without rebuilding geometry!
              const grp = currentRoom.itemGroups.get(drag.itemId);
              if (grp) {
                dragTargetPos.set(grp.userData.worldX, 0, grp.userData.worldZ);
                if (isSoftwareGl) {
                  grp.position.copy(dragTargetPos);
                  dragLerpingItemId = null;
                } else {
                  dragLerpingItemId = drag.itemId;
                }
                syncSelectionFrame();
              }
            }
          }
        }
        pointerDownPos = null;
        orbitCommitted = false;
        requestRender();
        return;
      }

      if (pointerDownPos) {
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dist < 5) {
          const picked = pickInteractable(e);
          if (!picked) {
            propsRef.current.onSelectItem(null);
          } else if (picked.kind === 'smallProp') {
            propsRef.current.onSelectItem(picked.itemId);
            propsRef.current.onInteractSmallProp(picked.itemId, picked.storedPropId);
          } else if (picked.kind === 'furniture' && !propsRef.current.editMode) {
            propsRef.current.onSelectItem(picked.itemId);
            propsRef.current.onInteractItem(picked.itemId);
          }
        }
      }
      pointerDownPos = null;
      orbitCommitted = false;
    };

    // 5px click-deadzone capture guard before OrbitControls' document-level pointermove:
    // prevents natural 1-4px hand tremor during object-to-object clicks from twitching the camera.
    const onWindowPointerMoveCapture = (e: PointerEvent) => {
      if (!pointerDownPos || activeDrag || orbitCommitted) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 5) {
        e.stopImmediatePropagation();
      } else {
        orbitCommitted = true;
        setCameraPreset((prev) => (prev === 'focus' ? 'free' : prev));
      }
    };

    const onWindowPointerEnd = () => {
      if (!activeDrag) {
        pointerDownPos = null;
        orbitCommitted = false;
      }
    };

    const onPointerLeave = () => {
      if (hoveredItemId !== null || hoverTargetAlpha > 0) {
        hoveredItemId = null;
        hoverTargetAlpha = 0;
        requestRender();
      }
    };

    const dom = renderer.domElement;
    window.addEventListener('pointermove', onWindowPointerMoveCapture, { capture: true });
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', finishDrag);
    dom.addEventListener('pointercancel', finishDrag);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('dblclick', onDoubleClick);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('Kết nối đồ họa 3D bị gián đoạn. Hãy tải lại trang để khôi phục.');
    };
    dom.addEventListener('webglcontextlost', onContextLost);

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      pendingResize = { w, h };
      requestRender();
    });
    ro.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('pointermove', onWindowPointerMoveCapture, { capture: true });
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', finishDrag);
      dom.removeEventListener('pointercancel', finishDrag);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('dblclick', onDoubleClick);
      dom.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      if (currentRoom) {
        scene.remove(currentRoom.root);
        currentRoom.dispose();
      }
      envTarget.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.syncScene();
  }, [
    bedroom,
    template,
    floorTheme,
    wallTheme,
    lightingMood,
    selectedItemId,
    showGrid,
    showAvatar,
    avatarInitials,
    avatarRingColor,
    avatarHairColor,
  ]);

  useEffect(() => {
    if (cameraPreset !== 'focus' && cameraPreset !== 'free') {
      engineRef.current?.applyCameraPreset(cameraPreset, false);
    }
  }, [bedroom.id, template.id, cameraPreset]);

  useEffect(() => {
    if (cameraPreset === 'focus') {
      engineRef.current?.focusActiveSubject();
    }
  }, [cameraPreset, bedroom.id]);

  return (
    <div
      ref={wrapperRef}
      data-testid="bedroom-canvas"
      data-lights-on={bedroom.roomLightsOn !== false ? 'true' : 'false'}
      data-edit-mode={editMode ? 'true' : 'false'}
      className="relative flex-1 w-full h-full min-h-[260px] overflow-hidden bg-[#060912] select-none"
    >
      <div ref={mountRef} className="absolute inset-0" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#060912]/95 p-6 text-center">
          <p className="text-xs text-rose-300 max-w-sm">{webglError}</p>
        </div>
      )}

      {/* Compact 3D Camera Preset Dock (top-center, single-line on mobile, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-2 sm:top-3 inset-x-2 sm:inset-x-3 z-10 flex justify-center">
        <div className="pointer-events-auto inline-flex flex-nowrap overflow-x-auto no-scrollbar max-w-full items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl bg-[#0a1122]/92 border border-slate-700/80 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
          <span className="hidden md:inline-flex items-center gap-1 px-1.5 text-[11px] font-medium text-slate-400 shrink-0">
            <Camera className="w-3.5 h-3.5 text-cyan-400" />
            Góc nhìn 3D
          </span>
          {BEDROOM_CAMERA_PRESETS.map((preset) => {
            const active = cameraPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`bedroom-cam-${preset.id}`}
                onClick={() => setCameraPreset(preset.id)}
                className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            data-testid="bedroom-cam-focus"
            onClick={() => {
              setCameraPreset('focus');
              engineRef.current?.focusActiveSubject();
            }}
            className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-medium inline-flex items-center gap-1 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0 ${
              cameraPreset === 'focus'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/50'
                : 'text-amber-200/90 border border-transparent hover:bg-slate-800/80 hover:text-amber-100'
            }`}
          >
            <ZoomIn className="w-3 h-3" />
            <span>Cận cảnh</span>
          </button>
        </div>
      </div>
    </div>
  );
};
