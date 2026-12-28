import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BlockType,
  BLOCK_TOOLS,
  SKY_THEMES,
  SkyTheme,
  WorldBlock,
} from '../types/game';
import { createBrickTextures, ProceduralTextureSet } from '../engine/brickTextures';
import {
  AvatarRig,
  buildAvatarRig,
  buildBlockGroup,
  buildCloudRing,
} from '../engine/blockMeshes';
import { soundEngine } from '../lib/audio';

export type StudioToolMode = 'select' | 'place' | 'erase';

export interface PlayStats {
  coins: number;
  totalCoins: number;
  checkpoints: number;
  totalCheckpoints: number;
  elapsedSec: number;
  respawns: number;
  won: boolean;
}

export interface MobileInputState {
  moveX: number;
  moveZ: number;
  jump: boolean;
}

interface WorldViewport3DProps {
  mode: 'build' | 'play';
  blocks: WorldBlock[];
  skyTheme: SkyTheme;
  // Build mode props
  toolMode?: StudioToolMode;
  activeBlockType?: BlockType;
  activeColor?: string;
  buildElevation?: number;
  snapGrid?: boolean;
  selectedBlockId?: string | null;
  onSelectBlock?: (id: string | null) => void;
  onPlaceBlock?: (block: Omit<WorldBlock, 'id'>) => void;
  onEraseBlock?: (id: string) => void;
  // Play mode props
  resetSignal?: number;
  mobileInputRef?: React.MutableRefObject<MobileInputState>;
  onStatsChange?: (stats: PlayStats) => void;
  onVictory?: (stats: PlayStats) => void;
  className?: string;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getSpawnPoint(blocks: WorldBlock[]): THREE.Vector3 {
  const spawn = blocks.find((b) => b.type === 'spawn');
  if (spawn) {
    return new THREE.Vector3(spawn.x, spawn.y + spawn.sy + 0.05, spawn.z);
  }
  const firstPlat = blocks.find((b) => b.type === 'platform');
  if (firstPlat) {
    return new THREE.Vector3(
      firstPlat.x,
      firstPlat.y + firstPlat.sy * 0.5 + 0.05,
      firstPlat.z,
    );
  }
  return new THREE.Vector3(0, 3, 0);
}

export function WorldViewport3D({
  mode,
  blocks,
  skyTheme,
  toolMode = 'place',
  activeBlockType = 'platform',
  activeColor = '#3B82F6',
  buildElevation = 0,
  snapGrid = true,
  selectedBlockId = null,
  onSelectBlock,
  onPlaceBlock,
  onEraseBlock,
  resetSignal = 0,
  mobileInputRef,
  onStatsChange,
  onVictory,
  className = '',
}: WorldViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store live props in refs so the Three.js scene initializes strictly once
  const propsRef = useRef({
    mode,
    blocks,
    skyTheme,
    toolMode,
    activeBlockType,
    activeColor,
    buildElevation,
    snapGrid,
    selectedBlockId,
    onSelectBlock,
    onPlaceBlock,
    onEraseBlock,
    onStatsChange,
    onVictory,
  });
  propsRef.current = {
    mode,
    blocks,
    skyTheme,
    toolMode,
    activeBlockType,
    activeColor,
    buildElevation,
    snapGrid,
    selectedBlockId,
    onSelectBlock,
    onPlaceBlock,
    onEraseBlock,
    onStatsChange,
    onVictory,
  };

  // Handles to trigger lightweight scene updates on prop changes
  const apiRef = useRef<{
    rebuildBlocks: () => void;
    updateSky: () => void;
    updateGhost: () => void;
    resetPlayState: () => void;
    switchMode: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.tabIndex = 0;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.2,
      360,
    );
    camera.position.set(18, 16, 22);

    // Mandatory RoomEnvironment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures: ProceduralTextureSet = createBrickTextures(maxAniso);

    // Studio 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0x9ed4ff, 0x7c8a96, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5e0, 2.0);
    sunLight.position.set(32, 58, 28);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 180;
    const sd = 52;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    rimLight.position.set(-28, 24, -40);
    scene.add(rimLight);

    // World container groups
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const cloudGroup = new THREE.Group();
    scene.add(cloudGroup);

    // Build mode ground grid
    const gridHelper = new THREE.GridHelper(100, 50, 0x64748b, 0x94a3b8);
    gridHelper.position.y = -0.02;
    const gridMats = Array.isArray(gridHelper.material)
      ? gridHelper.material
      : [gridHelper.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.32;
    });
    scene.add(gridHelper);

    // Ghost preview mesh for build placement
    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;
    scene.add(ghostGroup);

    // Playable avatar
    const avatar: AvatarRig = buildAvatarRig(textures, !isSoftwareGl);
    scene.add(avatar.root);

    // Orbit controls for Build Mode
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 120;
    controls.minDistance = 6;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 2, -14);
    controls.update();

    // Runtime state for block meshes and play simulation
    const blockMeshes = new Map<string, THREE.Group>();
    const coinCollected = new Set<string>();
    const checkpointActivated = new Set<string>();

    const playState = {
      pos: new THREE.Vector3(0, 2, 0),
      vel: new THREE.Vector3(0, 0, 0),
      respawnPoint: new THREE.Vector3(0, 2, 0),
      facingYaw: Math.PI, // Facing -Z initially
      camYaw: 0,
      camPitch: 0.36,
      camDist: 12.5,
      grounded: false,
      coyoteTimer: 0,
      jumpBuffer: 0,
      walkPhase: 0,
      elapsedSec: 0,
      respawns: 0,
      won: false,
      lastStatsPush: 0,
      isDraggingCam: false,
      lastPointerX: 0,
      lastPointerY: 0,
    };

    const keys = new Set<string>();

    const pushStats = (force = false) => {
      const now = performance.now();
      if (!force && now - playState.lastStatsPush < 160) return;
      playState.lastStatsPush = now;
      const allBlocks = propsRef.current.blocks;
      const stats: PlayStats = {
        coins: coinCollected.size,
        totalCoins: allBlocks.filter((b) => b.type === 'coin').length,
        checkpoints: checkpointActivated.size,
        totalCheckpoints: allBlocks.filter((b) => b.type === 'checkpoint').length,
        elapsedSec: playState.elapsedSec,
        respawns: playState.respawns,
        won: playState.won,
      };
      propsRef.current.onStatsChange?.(stats);
    };

    const updateSky = () => {
      const cfg = SKY_THEMES[propsRef.current.skyTheme] || SKY_THEMES.daylight;
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.Fog(cfg.fog, cfg.fogNear, cfg.fogFar);
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      sunLight.color.setHex(cfg.sunColor);
      sunLight.intensity = cfg.sunIntensity;
      rimLight.color.setHex(cfg.rimColor);

      while (cloudGroup.children.length > 0) {
        const ch = cloudGroup.children[0];
        cloudGroup.remove(ch);
      }
      cloudGroup.add(buildCloudRing(cfg.cloudColor));
    };

    const disposeGroup = (grp: THREE.Object3D) => {
      grp.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    };

    const rebuildBlocks = () => {
      blockMeshes.forEach((grp) => {
        worldGroup.remove(grp);
        disposeGroup(grp);
      });
      blockMeshes.clear();

      const { blocks: curBlocks, selectedBlockId: selId, mode: curMode } = propsRef.current;
      for (const b of curBlocks) {
        const isSel = curMode === 'build' && selId === b.id;
        const grp = buildBlockGroup(b, textures, !isSoftwareGl, isSel);
        if (coinCollected.has(b.id) && curMode === 'play') {
          grp.visible = false;
        }
        if (checkpointActivated.has(b.id) && curMode === 'play') {
          const flag = grp.getObjectByName('checkpointFlag') as THREE.Mesh | undefined;
          if (flag) {
            (flag.material as THREE.MeshStandardMaterial).color.setHex(0x10b981);
            (flag.material as THREE.MeshStandardMaterial).emissive.setHex(0x059669);
          }
        }
        worldGroup.add(grp);
        blockMeshes.set(b.id, grp);
      }
    };

    const updateGhost = () => {
      while (ghostGroup.children.length > 0) {
        const ch = ghostGroup.children[0];
        ghostGroup.remove(ch);
        disposeGroup(ch);
      }
      const { activeBlockType: t, activeColor: c } = propsRef.current;
      const meta = BLOCK_TOOLS.find((m) => m.type === t) || BLOCK_TOOLS[0];
      const preview = buildBlockGroup(
        {
          id: 'ghost',
          type: t,
          x: 0,
          y: 0,
          z: 0,
          sx: meta.defaultSize[0],
          sy: meta.defaultSize[1],
          sz: meta.defaultSize[2],
          rotY: 0,
          color: c,
        },
        textures,
        false,
      );
      preview.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            m.transparent = true;
            m.opacity = 0.52;
            m.depthWrite = false;
          });
        }
      });
      ghostGroup.add(preview);
    };

    const resetPlayState = () => {
      const sp = getSpawnPoint(propsRef.current.blocks);
      playState.pos.copy(sp);
      playState.respawnPoint.copy(sp);
      playState.vel.set(0, 0, 0);
      playState.grounded = false;
      playState.facingYaw = Math.PI;
      playState.camYaw = 0;
      playState.camPitch = 0.36;
      playState.elapsedSec = 0;
      playState.respawns = 0;
      playState.won = false;
      coinCollected.clear();
      checkpointActivated.clear();
      blockMeshes.forEach((grp, id) => {
        grp.visible = true;
        const flag = grp.getObjectByName('checkpointFlag') as THREE.Mesh | undefined;
        if (flag) {
          const b = propsRef.current.blocks.find((item) => item.id === id);
          if (b) {
            (flag.material as THREE.MeshStandardMaterial).color.set(b.color);
            (flag.material as THREE.MeshStandardMaterial).emissive.set(b.color);
          }
        }
      });
      avatar.root.position.copy(playState.pos);
      pushStats(true);
    };

    const switchMode = () => {
      const isBuild = propsRef.current.mode === 'build';
      controls.enabled = isBuild;
      gridHelper.visible = isBuild;
      avatar.root.visible = !isBuild;
      if (isBuild) {
        ghostGroup.visible = false;
        blockMeshes.forEach((grp) => (grp.visible = true));
      } else {
        ghostGroup.visible = false;
        resetPlayState();
      }
      rebuildBlocks();
    };

    apiRef.current = {
      rebuildBlocks,
      updateSky,
      updateGhost,
      resetPlayState,
      switchMode,
    };

    updateSky();
    updateGhost();
    switchMode();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input handling
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (propsRef.current.mode === 'play') {
          e.preventDefault();
        }
      }
      keys.add(e.code);
      if (e.code === 'Space' && propsRef.current.mode === 'play') {
        playState.jumpBuffer = 0.16;
      }
      if (e.code === 'KeyR' && propsRef.current.mode === 'play') {
        resetPlayState();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Pointer handling for both Studio Build and Play Orbit Camera
    let downX = 0;
    let downY = 0;
    let isPointerDown = false;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const computePlacementPos = (clientX: number, clientY: number): THREE.Vector3 | null => {
      updatePointerNdc(clientX, clientY);
      _raycaster.setFromCamera(_pointer, camera);

      const { activeBlockType: t, buildElevation: elev, snapGrid: snap } = propsRef.current;
      const meta = BLOCK_TOOLS.find((m) => m.type === t) || BLOCK_TOOLS[0];
      const worldChildren: THREE.Object3D[] = [];
      blockMeshes.forEach((grp) => worldChildren.push(grp));

      const hits = _raycaster.intersectObjects(worldChildren, true);
      let rawPos: THREE.Vector3 | null = null;
      if (hits.length > 0) {
        const hit = hits[0];
        const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        rawPos = hit.point.clone();
        if (t === 'platform' || t === 'lava') {
          rawPos.y += meta.defaultSize[1] * 0.5;
          if (Math.abs(normal.x) > 0.7) rawPos.x += Math.sign(normal.x) * meta.defaultSize[0] * 0.5;
          if (Math.abs(normal.z) > 0.7) rawPos.z += Math.sign(normal.z) * meta.defaultSize[2] * 0.5;
        } else if (t === 'coin') {
          rawPos.y += 1.5;
        }
      } else {
        _groundPlane.constant = -elev;
        const hitPt = new THREE.Vector3();
        if (_raycaster.ray.intersectPlane(_groundPlane, hitPt)) {
          rawPos = hitPt;
          if (t === 'platform' || t === 'lava') {
            rawPos.y += meta.defaultSize[1] * 0.5;
          } else if (t === 'coin') {
            rawPos.y += 1.5;
          }
        }
      }

      if (!rawPos) return null;
      if (Math.abs(rawPos.x) > 85 || Math.abs(rawPos.z) > 85) return null;

      if (snap) {
        rawPos.x = Math.round(rawPos.x / 2) * 2;
        rawPos.z = Math.round(rawPos.z / 2) * 2;
        rawPos.y = Math.round(rawPos.y * 2) / 2;
      }
      return rawPos;
    };

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      downX = e.clientX;
      downY = e.clientY;
      if (propsRef.current.mode === 'play') {
        playState.isDraggingCam = true;
        playState.lastPointerX = e.clientX;
        playState.lastPointerY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.mode === 'play') {
        if (playState.isDraggingCam) {
          const dx = e.clientX - playState.lastPointerX;
          const dy = e.clientY - playState.lastPointerY;
          playState.lastPointerX = e.clientX;
          playState.lastPointerY = e.clientY;
          playState.camYaw -= dx * 0.0065;
          playState.camPitch = THREE.MathUtils.clamp(playState.camPitch + dy * 0.0055, 0.14, 1.12);
        }
        return;
      }

      // Build mode hover ghost
      if (propsRef.current.toolMode === 'place') {
        const pt = computePlacementPos(e.clientX, e.clientY);
        if (pt) {
          ghostGroup.position.copy(pt);
          ghostGroup.visible = true;
        } else {
          ghostGroup.visible = false;
        }
      } else {
        ghostGroup.visible = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      isPointerDown = false;
      playState.isDraggingCam = false;

      if (propsRef.current.mode !== 'build' || moved > 6 || e.button !== 0) {
        return;
      }

      const { toolMode: tm, activeBlockType: t, activeColor: c } = propsRef.current;

      if (tm === 'place') {
        const pt = computePlacementPos(e.clientX, e.clientY);
        if (pt && propsRef.current.onPlaceBlock) {
          const meta = BLOCK_TOOLS.find((m) => m.type === t) || BLOCK_TOOLS[0];
          soundEngine.playPlace();
          propsRef.current.onPlaceBlock({
            type: t,
            x: Number(pt.x.toFixed(1)),
            y: Number(pt.y.toFixed(1)),
            z: Number(pt.z.toFixed(1)),
            sx: meta.defaultSize[0],
            sy: meta.defaultSize[1],
            sz: meta.defaultSize[2],
            rotY: 0,
            color: c,
          });
        }
      } else {
        updatePointerNdc(e.clientX, e.clientY);
        _raycaster.setFromCamera(_pointer, camera);
        const worldChildren: THREE.Object3D[] = [];
        blockMeshes.forEach((grp) => worldChildren.push(grp));
        const hits = _raycaster.intersectObjects(worldChildren, true);
        if (hits.length > 0) {
          const hitBlockId = hits[0].object.userData?.blockId as string | undefined;
          if (hitBlockId) {
            if (tm === 'erase') {
              soundEngine.playErase();
              propsRef.current.onEraseBlock?.(hitBlockId);
            } else {
              propsRef.current.onSelectBlock?.(hitBlockId);
            }
          }
        } else if (tm === 'select') {
          propsRef.current.onSelectBlock?.(null);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.mode === 'play') {
        playState.camDist = THREE.MathUtils.clamp(playState.camDist + e.deltaY * 0.012, 6, 28);
      }
    };

    const onPointerLeave = () => {
      if (!isPointerDown) ghostGroup.visible = false;
      playState.isDraggingCam = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // ---- Physics Step ----
    const GRAVITY = -32;
    const MOVE_SPEED = 11.2;
    const JUMP_VEL = 13.8;
    const BOUNCE_VEL = 22.8;
    const AVATAR_RADIUS = 0.48;

    const stepPlayPhysics = (dt: number, elapsed: number) => {
      if (!playState.won) {
        playState.elapsedSec += dt;
      }

      // Compute camera-relative horizontal input
      let inX = 0;
      let inZ = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) inZ -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inZ += 1;

      if (mobileInputRef?.current) {
        inX += mobileInputRef.current.moveX;
        inZ += mobileInputRef.current.moveZ;
        if (mobileInputRef.current.jump) {
          playState.jumpBuffer = 0.16;
          mobileInputRef.current.jump = false;
        }
      }

      const len = Math.hypot(inX, inZ);
      if (len > 1) {
        inX /= len;
        inZ /= len;
      }

      const sinY = Math.sin(playState.camYaw);
      const cosY = Math.cos(playState.camYaw);
      const moveX = inX * cosY + inZ * sinY;
      const moveZ = -inX * sinY + inZ * cosY;

      const targetVx = moveX * MOVE_SPEED;
      const targetVz = moveZ * MOVE_SPEED;
      const accel = playState.grounded ? 14 : 6.5;
      playState.vel.x = THREE.MathUtils.damp(playState.vel.x, targetVx, accel, dt);
      playState.vel.z = THREE.MathUtils.damp(playState.vel.z, targetVz, accel, dt);

      if (playState.coyoteTimer > 0) playState.coyoteTimer -= dt;
      if (playState.jumpBuffer > 0) playState.jumpBuffer -= dt;

      if (playState.jumpBuffer > 0 && (playState.grounded || playState.coyoteTimer > 0)) {
        playState.vel.y = JUMP_VEL;
        playState.grounded = false;
        playState.coyoteTimer = 0;
        playState.jumpBuffer = 0;
        soundEngine.playJump();
      }

      playState.vel.y += GRAVITY * dt;
      const prevY = playState.pos.y;
      playState.pos.x += playState.vel.x * dt;
      playState.pos.z += playState.vel.z * dt;
      playState.pos.y += playState.vel.y * dt;

      // Grounding & collisions against all world blocks
      playState.grounded = false;
      let hitHazard = false;

      const allBlocks = propsRef.current.blocks;
      for (const b of allBlocks) {
        const dx = playState.pos.x - b.x;
        const dz = playState.pos.z - b.z;
        const rad = THREE.MathUtils.degToRad(-(b.rotY || 0));
        const lx = dx * Math.cos(rad) - dz * Math.sin(rad);
        const lz = dx * Math.sin(rad) + dz * Math.cos(rad);
        const hx = b.sx * 0.5 + AVATAR_RADIUS;
        const hz = b.sz * 0.5 + AVATAR_RADIUS;

        if (b.type === 'platform' || b.type === 'spawn') {
          const topY = b.type === 'spawn' ? b.y + b.sy : b.y + b.sy * 0.5;
          const botY = b.type === 'spawn' ? b.y : b.y - b.sy * 0.5;
          if (Math.abs(lx) <= hx && Math.abs(lz) <= hz) {
            if (playState.vel.y <= 0 && prevY >= topY - 0.55 && playState.pos.y <= topY + 0.08) {
              playState.pos.y = topY;
              playState.vel.y = 0;
              playState.grounded = true;
              playState.coyoteTimer = 0.12;
            } else if (playState.pos.y + 1.8 > botY && playState.pos.y < topY - 0.4) {
              // Gentle horizontal push-out
              const penX = hx - Math.abs(lx);
              const penZ = hz - Math.abs(lz);
              if (penX < penZ) {
                playState.pos.x += (lx >= 0 ? 1 : -1) * penX * Math.cos(-rad);
                playState.pos.z += (lx >= 0 ? 1 : -1) * penX * Math.sin(-rad);
              } else {
                playState.pos.x -= (lz >= 0 ? 1 : -1) * penZ * Math.sin(-rad);
                playState.pos.z += (lz >= 0 ? 1 : -1) * penZ * Math.cos(-rad);
              }
            }
          }
        } else if (b.type === 'ramp') {
          if (Math.abs(lx) <= hx && Math.abs(lz) <= hz) {
            const t = THREE.MathUtils.clamp((b.sz * 0.5 - lz) / b.sz, 0, 1);
            const surfY = b.y + t * b.sy;
            if (playState.vel.y <= 2 && playState.pos.y >= surfY - 0.85 && playState.pos.y <= surfY + 0.6) {
              playState.pos.y = surfY;
              playState.vel.y = Math.max(0, playState.vel.y);
              playState.grounded = true;
              playState.coyoteTimer = 0.12;
            }
          }
        } else if (b.type === 'bounce') {
          const topY = b.y + b.sy * 1.05;
          if (Math.abs(lx) <= hx && Math.abs(lz) <= hz && playState.pos.y >= b.y - 0.5 && playState.pos.y <= topY + 0.45 && playState.vel.y <= 1.5) {
            playState.pos.y = topY;
            playState.vel.y = BOUNCE_VEL;
            playState.grounded = false;
            soundEngine.playBounce();
          }
        } else if (b.type === 'lava') {
          const topY = b.y + b.sy * 0.5;
          if (
            Math.abs(lx) <= b.sx * 0.5 + 0.25 &&
            Math.abs(lz) <= b.sz * 0.5 + 0.25 &&
            playState.pos.y <= topY + 0.35 &&
            playState.pos.y >= b.y - 1.5
          ) {
            hitHazard = true;
          }
        } else if (b.type === 'checkpoint') {
          if (!checkpointActivated.has(b.id) && Math.hypot(dx, dz) < 1.9 && Math.abs(playState.pos.y - b.y) < 3.2) {
            checkpointActivated.add(b.id);
            playState.respawnPoint.set(b.x, b.y + 0.8, b.z);
            const grp = blockMeshes.get(b.id);
            const flag = grp?.getObjectByName('checkpointFlag') as THREE.Mesh | undefined;
            if (flag) {
              (flag.material as THREE.MeshStandardMaterial).color.setHex(0x10b981);
              (flag.material as THREE.MeshStandardMaterial).emissive.setHex(0x059669);
            }
            soundEngine.playCheckpoint();
            pushStats(true);
          }
        } else if (b.type === 'coin') {
          if (!coinCollected.has(b.id)) {
            const dist = Math.hypot(dx, playState.pos.y + 1.0 - b.y, dz);
            if (dist < 1.95) {
              coinCollected.add(b.id);
              const grp = blockMeshes.get(b.id);
              if (grp) grp.visible = false;
              soundEngine.playCoin();
              pushStats(true);
            }
          }
        } else if (b.type === 'goal') {
          if (!playState.won && Math.abs(lx) <= b.sx * 0.5 + 0.4 && Math.abs(lz) <= 1.6 && Math.abs(playState.pos.y - b.y) < b.sy + 0.5) {
            playState.won = true;
            soundEngine.playVictory();
            const winStats: PlayStats = {
              coins: coinCollected.size,
              totalCoins: allBlocks.filter((item) => item.type === 'coin').length,
              checkpoints: checkpointActivated.size,
              totalCheckpoints: allBlocks.filter((item) => item.type === 'checkpoint').length,
              elapsedSec: playState.elapsedSec,
              respawns: playState.respawns,
              won: true,
            };
            propsRef.current.onVictory?.(winStats);
            pushStats(true);
          }
        }
      }

      // Fall off world or lava hazard respawn
      if (hitHazard || playState.pos.y < -18) {
        playState.pos.copy(playState.respawnPoint);
        playState.vel.set(0, 0, 0);
        playState.respawns += 1;
        soundEngine.playRespawn();
        pushStats(true);
      }

      // Animate avatar rig
      avatar.root.position.copy(playState.pos);
      const speedH = Math.hypot(playState.vel.x, playState.vel.z);
      if (speedH > 0.35) {
        const targetYaw = Math.atan2(playState.vel.x, playState.vel.z);
        let diff = targetYaw - playState.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playState.facingYaw += diff * Math.min(1, dt * 12);
        playState.walkPhase += dt * speedH * 1.45;
      } else {
        playState.walkPhase = 0;
      }

      avatar.bodyGroup.rotation.y = playState.facingYaw;
      if (playState.grounded && speedH > 0.35) {
        const swing = Math.sin(playState.walkPhase) * 0.65;
        avatar.leftLeg.rotation.x = swing;
        avatar.rightLeg.rotation.x = -swing;
        avatar.leftArm.rotation.x = -swing * 0.85;
        avatar.rightArm.rotation.x = swing * 0.85;
        avatar.bodyGroup.position.y = Math.abs(Math.cos(playState.walkPhase)) * 0.08;
      } else if (!playState.grounded) {
        avatar.leftLeg.rotation.x = THREE.MathUtils.damp(avatar.leftLeg.rotation.x, 0.35, 10, dt);
        avatar.rightLeg.rotation.x = THREE.MathUtils.damp(avatar.rightLeg.rotation.x, -0.3, 10, dt);
        avatar.leftArm.rotation.x = THREE.MathUtils.damp(avatar.leftArm.rotation.x, -1.1, 10, dt);
        avatar.rightArm.rotation.x = THREE.MathUtils.damp(avatar.rightArm.rotation.x, -1.1, 10, dt);
        avatar.bodyGroup.position.y = 0;
      } else {
        avatar.leftLeg.rotation.x = THREE.MathUtils.damp(avatar.leftLeg.rotation.x, 0, 12, dt);
        avatar.rightLeg.rotation.x = THREE.MathUtils.damp(avatar.rightLeg.rotation.x, 0, 12, dt);
        avatar.leftArm.rotation.x = THREE.MathUtils.damp(avatar.leftArm.rotation.x, 0, 12, dt);
        avatar.rightArm.rotation.x = THREE.MathUtils.damp(avatar.rightArm.rotation.x, 0, 12, dt);
        avatar.bodyGroup.position.y = Math.sin(elapsed * 2.5) * 0.025;
      }

      // Soft third-person chase camera
      _v3A.set(playState.pos.x, playState.pos.y + 1.9, playState.pos.z);
      const horizDist = Math.cos(playState.camPitch) * playState.camDist;
      const vertDist = Math.sin(playState.camPitch) * playState.camDist;
      _v3B.set(
        _v3A.x + Math.sin(playState.camYaw) * horizDist,
        _v3A.y + vertDist,
        _v3A.z + Math.cos(playState.camYaw) * horizDist,
      );
      camera.position.lerp(_v3B, isSoftwareGl ? 0.5 : Math.min(1, dt * 8));
      camera.lookAt(_v3A);

      pushStats(false);
    };

    // Main animation loop with software-WebGL pacing
    let frameId = 0;
    let lastTime = performance.now();
    let elapsedTotal = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function animate() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedTotal += dt;

      // Ambient animated props (coins, lava scroll, goal crown, clouds)
      textures.lavaMap.offset.x = (elapsedTotal * 0.08) % 1;
      textures.lavaMap.offset.y = Math.sin(elapsedTotal * 0.4) * 0.05;
      cloudGroup.position.x = Math.sin(elapsedTotal * 0.05) * 4;

      blockMeshes.forEach((grp) => {
        const coin = grp.getObjectByName('coinSpinner');
        if (coin) {
          coin.rotation.y = elapsedTotal * 2.2;
          coin.position.y = Math.sin(elapsedTotal * 3.0 + grp.position.x) * 0.22;
        }
        const crown = grp.getObjectByName('goalCrown');
        if (crown) {
          crown.rotation.y = elapsedTotal * 1.4;
          crown.position.y = grp.children[0].position.y + 5.9 + Math.sin(elapsedTotal * 2.4) * 0.18;
        }
      });

      if (propsRef.current.mode === 'play') {
        stepPlayPhysics(dt, elapsedTotal);
      } else {
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    }

    if (isSoftwareGl) {
      afterDraw(animate);
    } else {
      frameId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      controls.dispose();
      textures.dispose();
      envTex.dispose();
      disposeGroup(worldGroup);
      disposeGroup(cloudGroup);
      disposeGroup(ghostGroup);
      disposeGroup(avatar.root);
      renderer.dispose();
    };
  }, []);

  // Reactive updates routed cleanly through apiRef without tearing down WebGL canvas
  useEffect(() => {
    apiRef.current?.rebuildBlocks();
  }, [blocks, selectedBlockId]);

  useEffect(() => {
    apiRef.current?.updateSky();
  }, [skyTheme]);

  useEffect(() => {
    apiRef.current?.updateGhost();
  }, [activeBlockType, activeColor]);

  useEffect(() => {
    apiRef.current?.switchMode();
  }, [mode]);

  useEffect(() => {
    if (resetSignal > 0 && mode === 'play') {
      apiRef.current?.resetPlayState();
    }
  }, [resetSignal, mode]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#CBE6FF] ${className}`}>
      <div ref={mountRef} className="w-full h-full select-none touch-none" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/80 text-white p-6 text-center z-20">
          <div>
            <p className="font-display text-xl font-semibold">3D viewport paused</p>
            <p className="text-sm text-slate-300 mt-1">
              WebGL context was interrupted. Refresh or resize the window to restore.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
