import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

interface CoinMeta {
  group: THREE.Group;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  phase: number;
  speed: number;
  spinRate: number;
  bobAmp: number;
  depthFactor: number;
}

const _tmpVec = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpMat = new THREE.Matrix4();
const _tmpScale = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRupeeFaceTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.36, size * 0.32, 16, size * 0.5, size * 0.5, size * 0.52);
  grad.addColorStop(0, '#f7df94');
  grad.addColorStop(0.55, '#c99b2e');
  grad.addColorStop(1, '#705112');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Brushed circular metallic rings
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.14)';
  for (let r = 24; r < size * 0.48; r += 5) {
    ctx.lineWidth = r % 20 === 0 ? 1.5 : 0.7;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outer medallion ring & beaded border
  ctx.strokeStyle = '#f9e6a8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(55, 36, 4, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  const ticks = 32;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const x = size / 2 + Math.cos(a) * size * 0.452;
    const y = size / 2 + Math.sin(a) * size * 0.452;
    ctx.fillStyle = '#fae5a2';
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle geometric rays
  ctx.strokeStyle = 'rgba(255, 232, 162, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(size / 2 + Math.cos(a) * 95, size / 2 + Math.sin(a) * 95);
    ctx.lineTo(size / 2 + Math.cos(a) * 185, size / 2 + Math.sin(a) * 185);
    ctx.stroke();
  }

  // Crisp embossed Rupee symbol
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 220px Outfit, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(50, 32, 5, 0.48)';
  ctx.fillText('₹', size / 2 + 5, size / 2 + 12);
  ctx.fillStyle = '#fff0b8';
  ctx.fillText('₹', size / 2, size / 2 + 6);

  // Bump canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#ffffff';
  bCtx.lineWidth = 10;
  bCtx.beginPath();
  bCtx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.font = '700 220px Outfit, system-ui, sans-serif';
  bCtx.fillStyle = '#ffffff';
  bCtx.fillText('₹', size / 2, size / 2 + 6);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Radial studio glow subtle base
  const rad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.48);
  rad.addColorStop(0, 'rgba(16, 185, 129, 0.08)');
  rad.addColorStop(0.45, 'rgba(212, 175, 55, 0.04)');
  rad.addColorStop(1, 'rgba(7, 11, 18, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural concentric arcs
  for (let r = 80; r <= 480; r += 80) {
    ctx.strokeStyle = r === 240 ? 'rgba(212, 175, 55, 0.14)' : 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = r === 240 ? 2 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Orthogonal faint ledger lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 244, 214, 0.8)');
  grad.addColorStop(0.65, 'rgba(255, 244, 214, 0.14)');
  grad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRupeeCoin(
  radius: number,
  thickness: number,
  faceMat: THREE.MeshPhysicalMaterial,
  edgeMat: THREE.MeshPhysicalMaterial,
  bevelMat: THREE.MeshPhysicalMaterial,
): THREE.Group {
  const group = new THREE.Group();

  // Milled core cylinder with embossed faces
  const coreGeo = new THREE.CylinderGeometry(radius, radius, thickness, 48);
  const core = new THREE.Mesh(coreGeo, [edgeMat, faceMat, faceMat]);
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // Dual beveled outer chamfer rings
  const rimGeo = new THREE.TorusGeometry(radius * 0.985, thickness * 0.24, 14, 56);
  const topRim = new THREE.Mesh(rimGeo, bevelMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = thickness * 0.42;
  topRim.castShadow = true;
  group.add(topRim);

  const bottomRim = new THREE.Mesh(rimGeo, bevelMat);
  bottomRim.rotation.x = Math.PI / 2;
  bottomRim.position.y = -thickness * 0.42;
  bottomRim.castShadow = true;
  group.add(bottomRim);

  return group;
}

export type ScenePage = 'overview' | 'dashboard' | 'history' | 'goals' | 'insights';

interface MoneyWiseSceneProps {
  activePage: ScenePage;
}

const PAGE_MOODS: Record<
  ScenePage,
  { rim: string; crystal: string; vaultX: number; vaultY: number }
> = {
  overview: { rim: '#10b981', crystal: '#059669', vaultX: 5.4, vaultY: 0.55 },
  dashboard: { rim: '#22d3ee', crystal: '#0891b2', vaultX: 6.1, vaultY: 1.0 },
  history: { rim: '#a78bfa', crystal: '#7c3aed', vaultX: -5.4, vaultY: 0.7 },
  goals: { rim: '#f5cb5c', crystal: '#d97706', vaultX: 4.9, vaultY: 0.25 },
  insights: { rim: '#34d399', crystal: '#10b981', vaultX: 5.8, vaultY: -0.1 },
};

const _targetRimColor = new THREE.Color('#10b981');
const _targetCrystalColor = new THREE.Color('#059669');

export function MoneyWiseScene({ activePage }: MoneyWiseSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<ScenePage>(activePage);

  useEffect(() => {
    pageRef.current = activePage;
  }, [activePage]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#070b12');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#070b12', 0.036);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 100);
    camera.position.set(0, 1.35, 12.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Procedural studio environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Post-processing bloom (on hardware GPUs)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.38, // subtle luxury glow
        0.55,
        0.84,
      );
      composer.addPass(bloomPass);
    }

    // ---- Lighting Rig ----
    // Cool ambient hemisphere contrast
    const hemiLight = new THREE.HemisphereLight('#9cc5ff', '#161b24', 0.72);
    hemiLight.position.set(0, 18, 0);
    scene.add(hemiLight);

    // Warm champagne directional key light casting soft shadows
    const keyLight = new THREE.DirectionalLight('#ffefd0', 2.4);
    keyLight.position.set(8, 12, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    const d = 14;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 3.5;
    scene.add(keyLight);

    // Rim backlight for dark obsidian separation
    const rimLight = new THREE.DirectionalLight('#10b981', 1.35);
    rimLight.position.set(-10, 6, -9);
    scene.add(rimLight);

    // Cursor-responsive dynamic point lights
    const cursorGoldLight = new THREE.PointLight('#f5cb5c', 36, 22, 1.8);
    cursorGoldLight.position.set(2, 2.5, 5.5);
    scene.add(cursorGoldLight);

    const cursorEmeraldLight = new THREE.PointLight('#10b981', 26, 20, 1.8);
    cursorEmeraldLight.position.set(-4, 0.5, 4.5);
    scene.add(cursorEmeraldLight);

    // Subtle studio softbox reflection panels on hardware GPUs
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#ffe8b6', 3.4, 8, 2.4);
      softbox.position.set(0, 8.5, 4);
      softbox.lookAt(0, 0, -2);
      scene.add(softbox);
    }

    // ---- Shared Procedural Textures & Materials ----
    const rupeeTextures = createRupeeFaceTexture(maxAniso);
    const floorGridTex = createFloorGridTexture(maxAniso);
    const particleTex = createSoftParticleTexture();

    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#d4af37',
      metalness: 0.94,
      roughness: 0.22,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
    });

    const brightGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#f2d27a',
      metalness: 0.96,
      roughness: 0.14,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
    });

    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: '#0d1420',
      metalness: 0.35,
      roughness: 0.52,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });

    const emeraldCrystalMat = new THREE.MeshPhysicalMaterial({
      color: '#10b981',
      emissive: '#059669',
      emissiveIntensity: 1.45,
      metalness: 0.18,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const emeraldRingMat = new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#10b981',
      emissiveIntensity: 1.25,
      metalness: 0.6,
      roughness: 0.25,
    });

    const coinFaceMat = new THREE.MeshPhysicalMaterial({
      map: rupeeTextures.map,
      bumpMap: rupeeTextures.bumpMap,
      bumpScale: 0.035,
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.5,
    });

    const coinEdgeMat = new THREE.MeshPhysicalMaterial({
      color: '#b78a22',
      metalness: 0.94,
      roughness: 0.36,
    });

    // ---- Architectural Obsidian Floor Plane ----
    const floorGeo = new THREE.CircleGeometry(30, 72);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorGridTex,
      roughness: 0.78,
      metalness: 0.28,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -4.6;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Subtle elevated dark plinth ring directly beneath hero vault
    const plinthGeo = new THREE.RingGeometry(2.6, 3.1, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      emissive: '#9a7514',
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const plinthRing = new THREE.Mesh(plinthGeo, plinthMat);
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.set(5.4, -4.58, -4.2);
    scene.add(plinthRing);

    // ---- Hero Composite Sculpture: Chronometer Vault Ring Assembly ----
    const vaultGroup = new THREE.Group();
    vaultGroup.position.set(5.4, 0.55, -4.2);

    // 1. Outer brushed obsidian vault collar
    const outerObsidian = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.28, 24, 96),
      obsidianMat,
    );
    outerObsidian.castShadow = true;
    outerObsidian.receiveShadow = true;
    vaultGroup.add(outerObsidian);

    // 2. Chamfered gold outer rail
    const outerGoldRail = new THREE.Mesh(
      new THREE.TorusGeometry(3.48, 0.055, 16, 96),
      brightGoldMat,
    );
    outerGoldRail.castShadow = true;
    vaultGroup.add(outerGoldRail);

    // 3. Instanced radial precision brass ticks around vault perimeter
    const tickCount = 36;
    const tickGeo = new THREE.BoxGeometry(0.06, 0.32, 0.14);
    const ticksMesh = new THREE.InstancedMesh(tickGeo, brushedGoldMat, tickCount);
    ticksMesh.castShadow = true;
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      const isMajor = i % 3 === 0;
      const r = isMajor ? 2.86 : 2.94;
      _tmpVec.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
      _tmpEuler.set(0, 0, angle + Math.PI / 2);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(isMajor ? 1.5 : 0.85, isMajor ? 1.3 : 0.72, 1);
      _tmpMat.compose(_tmpVec, _tmpQuat, _tmpScale);
      ticksMesh.setMatrixAt(i, _tmpMat);
    }
    ticksMesh.instanceMatrix.needsUpdate = true;
    ticksMesh.computeBoundingSphere();
    vaultGroup.add(ticksMesh);

    // 4. Inner counter-rotating emerald emissive gyro ring
    const gyroRingGroup = new THREE.Group();
    const gyroRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.042, 16, 84),
      emeraldRingMat,
    );
    gyroRingGroup.add(gyroRing);

    const gyroGold = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.08, 18, 72),
      obsidianMat,
    );
    gyroGold.rotation.x = Math.PI / 2;
    gyroRingGroup.add(gyroGold);
    vaultGroup.add(gyroRingGroup);

    // 5. Floating multi-faceted emerald savings core + wireframe brass cage
    const coreGroup = new THREE.Group();
    const crystalGeo = new THREE.OctahedronGeometry(0.95, 0);
    const crystalMesh = new THREE.Mesh(crystalGeo, emeraldCrystalMat);
    crystalMesh.castShadow = true;
    coreGroup.add(crystalMesh);

    const cageGeo = new THREE.IcosahedronGeometry(1.26, 0);
    const cageEdges = new THREE.EdgesGeometry(cageGeo);
    const cageLineMat = new THREE.LineBasicMaterial({
      color: '#f2d27a',
      transparent: true,
      opacity: 0.72,
    });
    const cageLines = new THREE.LineSegments(cageEdges, cageLineMat);
    coreGroup.add(cageLines);
    vaultGroup.add(coreGroup);

    scene.add(vaultGroup);

    // ---- Secondary Architectural Framing Sculpture (Left Depth Flank) ----
    const leftArchGroup = new THREE.Group();
    leftArchGroup.position.set(-6.1, -0.4, -5.2);

    const leftRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.16, 20, 80),
      obsidianMat,
    );
    leftRingOuter.castShadow = true;
    leftArchGroup.add(leftRingOuter);

    const leftRingTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.036, 12, 80),
      brushedGoldMat,
    );
    leftRingTrim.position.z = 0.15;
    leftArchGroup.add(leftRingTrim);

    const leftEmeraldArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.8, 0.03, 12, 64, Math.PI * 1.35),
      emeraldRingMat,
    );
    leftArchGroup.add(leftEmeraldArc);
    scene.add(leftArchGroup);

    // ---- Sculpted Floating Rupee Coin Medallions ----
    const coinConfigs = [
      { pos: new THREE.Vector3(-4.8, 2.35, -1.6), rot: new THREE.Euler(1.15, 0.4, 0.25), r: 0.72, t: 0.13, phase: 0.4, speed: 0.72, spin: 0.38, amp: 0.28, depth: 1.0 },
      { pos: new THREE.Vector3(-5.9, -2.1, -0.8), rot: new THREE.Euler(0.95, -0.35, 0.4), r: 0.56, t: 0.11, phase: 2.1, speed: 0.85, spin: -0.44, amp: 0.24, depth: 0.85 },
      { pos: new THREE.Vector3(6.2, -2.3, -0.6), rot: new THREE.Euler(1.2, -0.5, -0.25), r: 0.62, t: 0.12, phase: 3.8, speed: 0.68, spin: 0.35, amp: 0.26, depth: 0.9 },
      { pos: new THREE.Vector3(3.4, 3.2, -3.1), rot: new THREE.Euler(1.0, 0.25, -0.35), r: 0.44, t: 0.09, phase: 1.3, speed: 0.92, spin: -0.52, amp: 0.22, depth: 0.65 },
      { pos: new THREE.Vector3(-1.4, -3.15, -4.4), rot: new THREE.Euler(1.3, 0.15, 0.2), r: 0.48, t: 0.1, phase: 5.0, speed: 0.64, spin: 0.28, amp: 0.2, depth: 0.6 },
    ];

    const coins: CoinMeta[] = coinConfigs.map((cfg) => {
      const group = createRupeeCoin(cfg.r, cfg.t, coinFaceMat, coinEdgeMat, brightGoldMat);
      group.position.copy(cfg.pos);
      group.rotation.copy(cfg.rot);
      scene.add(group);
      return {
        group,
        basePos: cfg.pos,
        baseRot: cfg.rot,
        phase: cfg.phase,
        speed: cfg.speed,
        spinRate: cfg.spin,
        bobAmp: cfg.amp,
        depthFactor: cfg.depth,
      };
    });

    // ---- Floating Luminous Particles Field ----
    const particleCount = 340;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    const pPhases = new Float32Array(particleCount);

    const colGold = new THREE.Color('#f7d56e');
    const colEmerald = new THREE.Color('#34d399');
    const colIvory = new THREE.Color('#dbeafe');

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      pPositions[i3] = (Math.random() - 0.5) * 26;
      pPositions[i3 + 1] = (Math.random() - 0.5) * 14;
      pPositions[i3 + 2] = -Math.random() * 14 + 3.5;

      const pick = Math.random();
      const chosen = pick < 0.48 ? colGold : pick < 0.8 ? colEmerald : colIvory;
      pColors[i3] = chosen.r;
      pColors[i3 + 1] = chosen.g;
      pColors[i3 + 2] = chosen.b;

      pSpeeds[i] = 0.08 + Math.random() * 0.2;
      pPhases[i] = Math.random() * Math.PI * 2;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.22,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Pre-compile shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ---- Pointer & Scroll State (No React Re-renders) ----
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    let scrollTarget = 0;
    let scrollSmooth = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const handleScroll = () => {
      scrollTarget = Math.min(window.scrollY / 900, 1.5);
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    // ---- Animation Loop with Proper Software-WebGL Pacing ----
    let frameId = 0;
    let isTimeout = false;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          isTimeout = true;
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          isTimeout = true;
          frameId = window.setTimeout(cb, 80);
        }
      };
      isTimeout = true;
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      const motionScale = prefersReducedMotion ? 0.15 : 1;
      elapsed += delta * motionScale;

      // Exponentially damp mouse and scroll targets
      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, delta);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, delta);
      scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollTarget, 4.0, delta);

      // Subtle camera parallax response
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerSmooth.x * 0.95, 3.2, delta);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        1.35 + pointerSmooth.y * 0.52 - scrollSmooth * 0.8,
        3.2,
        delta,
      );
      camera.lookAt(pointerSmooth.x * 0.25, -0.15 - scrollSmooth * 0.3, -2.5);

      // Active page mood transitions (smooth, zero remounts)
      const mood = PAGE_MOODS[pageRef.current] ?? PAGE_MOODS.overview;
      _targetRimColor.set(mood.rim);
      _targetCrystalColor.set(mood.crystal);
      const colorAlpha = 1 - Math.exp(-3.2 * delta);
      rimLight.color.lerp(_targetRimColor, colorAlpha);
      cursorEmeraldLight.color.lerp(_targetRimColor, colorAlpha);
      emeraldCrystalMat.emissive.lerp(_targetCrystalColor, colorAlpha);
      emeraldRingMat.emissive.lerp(_targetCrystalColor, colorAlpha);
      emeraldRingMat.color.lerp(_targetRimColor, colorAlpha);

      // Dynamic cursor-responsive lighting
      const goldTargetX = pointerSmooth.x * 7.8;
      const goldTargetY = pointerSmooth.y * 4.4 + 0.8;
      cursorGoldLight.position.x = THREE.MathUtils.damp(cursorGoldLight.position.x, goldTargetX, 5.5, delta);
      cursorGoldLight.position.y = THREE.MathUtils.damp(cursorGoldLight.position.y, goldTargetY, 5.5, delta);

      cursorEmeraldLight.position.x = THREE.MathUtils.damp(cursorEmeraldLight.position.x, -goldTargetX * 0.72, 4.0, delta);
      cursorEmeraldLight.position.y = THREE.MathUtils.damp(cursorEmeraldLight.position.y, -goldTargetY * 0.45 + 0.5, 4.0, delta);

      // Key light gently tracks cursor for dynamic shadows
      keyLight.position.x = 7.5 + pointerSmooth.x * 3.8;
      keyLight.position.y = 11.5 + pointerSmooth.y * 2.2;

      // Animate Hero Chronometer Vault Ring Assembly
      vaultGroup.position.x = THREE.MathUtils.damp(vaultGroup.position.x, mood.vaultX, 2.2, delta);
      vaultGroup.rotation.y = -0.35 + pointerSmooth.x * 0.34 + Math.sin(elapsed * 0.25) * 0.08;
      vaultGroup.rotation.x = pointerSmooth.y * 0.16 + Math.cos(elapsed * 0.22) * 0.05;
      vaultGroup.position.y = THREE.MathUtils.damp(
        vaultGroup.position.y,
        mood.vaultY + Math.sin(elapsed * 0.55) * 0.18 + scrollSmooth * 0.4,
        3.0,
        delta,
      );

      gyroRingGroup.rotation.x = elapsed * 0.44;
      gyroRingGroup.rotation.y = -elapsed * 0.33;

      coreGroup.rotation.y = elapsed * 0.58;
      coreGroup.rotation.z = Math.sin(elapsed * 0.45) * 0.28;
      ticksMesh.rotation.z = -elapsed * 0.075;

      // Subtle glowing pulse for bloom pass
      emeraldCrystalMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 1.4) * 0.32;
      emeraldRingMat.emissiveIntensity = 1.2 + Math.cos(elapsed * 1.1) * 0.2;

      // Animate Left Framing Sculpture (shifts symmetrically when History focuses left)
      const targetLeftX = pageRef.current === 'history' ? 5.9 : -6.1;
      leftArchGroup.position.x = THREE.MathUtils.damp(leftArchGroup.position.x, targetLeftX, 2.2, delta);
      leftArchGroup.rotation.y = 0.42 + pointerSmooth.x * 0.24 + Math.cos(elapsed * 0.22) * 0.09;
      leftArchGroup.rotation.x = -pointerSmooth.y * 0.12 + 0.12;
      leftArchGroup.position.y = -0.4 + Math.cos(elapsed * 0.48) * 0.16;
      leftEmeraldArc.rotation.z = elapsed * 0.28;

      // Animate Sculpted Rupee Coins
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        c.group.position.y = c.basePos.y + Math.sin(elapsed * c.speed + c.phase) * c.bobAmp;
        c.group.position.x = c.basePos.x + pointerSmooth.x * 0.35 * c.depthFactor;
        c.group.rotation.y = c.baseRot.y + elapsed * c.spinRate;
        c.group.rotation.x = c.baseRot.x + Math.sin(elapsed * 0.5 + c.phase) * 0.14;
      }

      // Drift Floating Particles upward with subtle mouse parallax
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        arr[i3 + 1] += pSpeeds[i] * delta * motionScale;
        arr[i3] += Math.sin(elapsed * 0.5 + pPhases[i]) * 0.004 * motionScale;
        if (arr[i3 + 1] > 7.5) {
          arr[i3 + 1] = -7.5;
        }
      }
      posAttr.needsUpdate = true;
      particles.rotation.y = pointerSmooth.x * 0.1 + elapsed * 0.015;
      particles.rotation.x = -pointerSmooth.y * 0.06;

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        isTimeout = false;
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      if (isTimeout) window.clearTimeout(frameId);
      else cancelAnimationFrame(frameId);

      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);

      rupeeTextures.map.dispose();
      rupeeTextures.bumpMap.dispose();
      floorGridTex.dispose();
      particleTex.dispose();
      envTarget.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) {
            mat.forEach((item) => item.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });

      if (composer) {
        composer.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    />
  );
}
