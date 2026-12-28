import * as THREE from 'three';
import { WorldBlock } from '../types/game';
import { ProceduralTextureSet } from './brickTextures';

export interface AvatarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadowMesh: THREE.Mesh;
}

export function buildAvatarRig(textures: ProceduralTextureSet, castShadow: boolean): AvatarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfcd9b6,
    roughness: 0.55,
    metalness: 0.02,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.42,
    metalness: 0.04,
  });
  const shirtTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.65,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.72,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.05,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.38,
    metalness: 0.08,
  });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.68,
    metalness: 0.05,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.1,
  });

  // Legs (pivoted at hip y = 0.72, bottom rests cleanly at y = 0)
  const makeLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.72, 0);

    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.34), pantsMat);
    legMesh.position.y = -0.28;
    legMesh.castShadow = castShadow;
    legMesh.receiveShadow = true;
    legPivot.add(legMesh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.42), shoeMat);
    shoe.position.set(0, -0.64, 0.04);
    shoe.castShadow = castShadow;
    legPivot.add(shoe);

    return legPivot;
  };
  const leftLeg = makeLeg(-0.2);
  const rightLeg = makeLeg(0.2);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (primary silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.88, 0.44), jacketMat);
  torso.position.y = 1.16;
  torso.castShadow = castShadow;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Center zipper stripe accent
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.86, 0.46), shirtTrimMat);
  stripe.position.y = 1.16;
  bodyGroup.add(stripe);

  // Backpack on -Z side (avatar faces +Z? Wait: avatar faces -Z forward!)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.6, 0.24), packMat);
  backpack.position.set(0, 1.18, -0.32);
  backpack.castShadow = castShadow;
  bodyGroup.add(backpack);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.27), darkMat);
  packFlap.position.set(0, 1.4, -0.32);
  bodyGroup.add(packFlap);

  // Arms (pivoted at shoulder)
  const makeArm = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.52, 0);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.54, 0.3), jacketMat);
    sleeve.position.y = -0.27;
    sleeve.castShadow = castShadow;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), skinMat);
    hand.position.y = -0.64;
    hand.castShadow = castShadow;
    pivot.add(hand);

    return pivot;
  };
  const leftArm = makeArm(-0.56);
  const rightArm = makeArm(0.56);
  bodyGroup.add(leftArm, rightArm);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.62;
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.62), skinMat);
  head.position.y = 0.34;
  head.castShadow = castShadow;
  head.receiveShadow = true;
  headGroup.add(head);

  // Eyes facing +Z (forward matches movement direction when rotated properly)
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.05), darkMat);
  leftEye.position.set(-0.15, 0.38, 0.31);
  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.05), darkMat);
  rightEye.position.set(0.15, 0.38, 0.31);
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.04), darkMat);
  smile.position.set(0, 0.2, 0.31);
  headGroup.add(leftEye, rightEye, smile);

  // Baseball cap
  const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.66), capMat);
  capCrown.position.y = 0.68;
  capCrown.castShadow = castShadow;
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.32), capMat);
  capBrim.position.set(0, 0.6, 0.42);
  capBrim.castShadow = castShadow;
  headGroup.add(capCrown, capBrim);

  // Soft contact shadow grounded right beneath feet
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.03;
  root.add(shadowMesh);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shadowMesh,
  };
}

export function buildBlockGroup(
  block: WorldBlock,
  textures: ProceduralTextureSet,
  castShadow: boolean,
  isSelected = false,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(block.x, block.y, block.z);
  group.rotation.y = THREE.MathUtils.degToRad(block.rotY || 0);
  group.userData = { blockId: block.id, blockType: block.type };

  const baseColor = new THREE.Color(block.color || '#3B82F6');
  const markClickable = (obj: THREE.Object3D) => {
    obj.userData.blockId = block.id;
    obj.userData.blockType = block.type;
  };

  if (block.type === 'platform') {
    const texRepeatX = Math.max(1, Math.round(block.sx / 2));
    const texRepeatZ = Math.max(1, Math.round(block.sz / 2));
    const topMap = textures.studMap.clone();
    topMap.needsUpdate = true;
    topMap.repeat.set(texRepeatX, texRepeatZ);

    const topBump = textures.studBump.clone();
    topBump.needsUpdate = true;
    topBump.repeat.set(texRepeatX, texRepeatZ);

    const sideMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.48,
      metalness: 0.05,
    });
    const topMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      map: topMap,
      bumpMap: topBump,
      bumpScale: 0.08,
      roughness: 0.36,
      metalness: 0.08,
    });

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(block.sx, block.sy, block.sz),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat],
    );
    slab.castShadow = castShadow;
    slab.receiveShadow = true;
    markClickable(slab);
    group.add(slab);

    // Subtle darker bottom trim rim for crisp silhouette
    const trimColor = baseColor.clone().multiplyScalar(0.72);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(block.sx + 0.06, Math.min(0.22, block.sy * 0.25), block.sz + 0.06),
      new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.65, metalness: 0.05 }),
    );
    trim.position.y = -block.sy * 0.5 + Math.min(0.11, block.sy * 0.125);
    trim.receiveShadow = true;
    markClickable(trim);
    group.add(trim);
  } else if (block.type === 'ramp') {
    // Wedge profile climbing toward -Z
    const shape = new THREE.Shape();
    shape.moveTo(-block.sz / 2, -block.sy / 2);
    shape.lineTo(block.sz / 2, -block.sy / 2);
    shape.lineTo(-block.sz / 2, block.sy / 2);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: block.sx,
      bevelEnabled: false,
    });
    // Rotate so width is X, climb rises from +Z (low) to -Z (high)
    extrude.translate(0, 0, -block.sx / 2);
    extrude.rotateY(-Math.PI / 2);

    const wedgeMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.62,
      metalness: 0.04,
    });
    const wedge = new THREE.Mesh(extrude, wedgeMat);
    wedge.position.y = block.sy / 2;
    wedge.castShadow = castShadow;
    wedge.receiveShadow = true;
    markClickable(wedge);
    group.add(wedge);

    // Side rail trims
    const railMat = new THREE.MeshStandardMaterial({
      color: baseColor.clone().multiplyScalar(0.68),
      roughness: 0.42,
      metalness: 0.15,
    });
    const slopeLen = Math.hypot(block.sz, block.sy);
    const slopeAngle = Math.atan2(block.sy, block.sz);
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, slopeLen), railMat);
      rail.position.set(side * (block.sx / 2 - 0.1), block.sy / 2 + 0.12, 0);
      rail.rotation.x = slopeAngle;
      rail.castShadow = castShadow;
      markClickable(rail);
      group.add(rail);
    });
  } else if (block.type === 'bounce') {
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.45,
    });
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(block.sx, block.sy * 0.5, block.sz),
      baseMat,
    );
    base.position.y = block.sy * 0.25;
    base.castShadow = castShadow;
    base.receiveShadow = true;
    markClickable(base);
    group.add(base);

    const padMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.1,
    });
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(block.sx * 0.84, block.sy * 0.4, block.sz * 0.84),
      padMat,
    );
    pad.position.y = block.sy * 0.85;
    pad.name = 'bouncePadTop';
    pad.castShadow = castShadow;
    pad.receiveShadow = true;
    markClickable(pad);
    group.add(pad);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(Math.min(block.sx, block.sz) * 0.26, 0.08, 8, 18),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: baseColor,
        emissiveIntensity: 0.6,
        roughness: 0.2,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = block.sy * 1.08;
    markClickable(ring);
    group.add(ring);
  } else if (block.type === 'lava') {
    const lavaTex = textures.lavaMap.clone();
    lavaTex.needsUpdate = true;
    lavaTex.repeat.set(Math.max(1, block.sx / 5), Math.max(1, block.sz / 5));

    const mat = new THREE.MeshStandardMaterial({
      color: baseColor,
      map: lavaTex,
      emissive: baseColor,
      emissiveMap: lavaTex,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.02,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(block.sx, block.sy, block.sz), mat);
    mesh.receiveShadow = true;
    mesh.name = 'lavaSurface';
    markClickable(mesh);
    group.add(mesh);

    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(block.sx + 0.3, block.sy * 0.5, block.sz + 0.3),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.08 }),
    );
    rim.position.y = -block.sy * 0.26;
    markClickable(rim);
    group.add(rim);
  } else if (block.type === 'checkpoint') {
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.35, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6, metalness: 0.05 }),
    );
    plinth.position.y = 0.175;
    plinth.castShadow = castShadow;
    plinth.receiveShadow = true;
    markClickable(plinth);
    group.add(plinth);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 3.0, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.75 }),
    );
    pole.position.y = 1.65;
    pole.castShadow = castShadow;
    markClickable(pole);
    group.add(pole);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.85, 0.12),
      new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.2,
        roughness: 0.45,
      }),
    );
    flag.position.set(0.7, 2.65, 0);
    flag.name = 'checkpointFlag';
    flag.castShadow = castShadow;
    markClickable(flag);
    group.add(flag);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 }),
    );
    finial.position.y = 3.2;
    markClickable(finial);
    group.add(finial);
  } else if (block.type === 'coin') {
    const spinner = new THREE.Group();
    spinner.name = 'coinSpinner';
    spinner.position.y = 0;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.2, 16),
      new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: 0xd97706,
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.82,
      }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = castShadow;
    markClickable(rim);
    spinner.add(rim);

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.2,
        roughness: 0.2,
        metalness: 0.9,
      }),
    );
    markClickable(core);
    spinner.add(core);

    group.add(spinner);
  } else if (block.type === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.8, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88, metalness: 0.02 }),
    );
    trunk.position.y = 0.9;
    trunk.castShadow = castShadow;
    trunk.receiveShadow = true;
    markClickable(trunk);
    group.add(trunk);

    const tier1 = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.15, 2.5),
      new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.68, metalness: 0.02 }),
    );
    tier1.position.y = 2.15;
    tier1.castShadow = castShadow;
    tier1.receiveShadow = true;
    markClickable(tier1);
    group.add(tier1);

    const tier2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.05, 1.9),
      new THREE.MeshStandardMaterial({
        color: baseColor.clone().offsetHSL(0.01, 0.05, 0.07),
        roughness: 0.62,
        metalness: 0.02,
      }),
    );
    tier2.position.y = 3.15;
    tier2.castShadow = castShadow;
    tier2.receiveShadow = true;
    markClickable(tier2);
    group.add(tier2);

    const tier3 = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 1.15),
      new THREE.MeshStandardMaterial({
        color: baseColor.clone().offsetHSL(0.02, 0.06, 0.14),
        roughness: 0.56,
        metalness: 0.02,
      }),
    );
    tier3.position.y = 4.0;
    tier3.castShadow = castShadow;
    markClickable(tier3);
    group.add(tier3);
  } else if (block.type === 'arch') {
    const pillarMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.42,
      metalness: 0.08,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.06,
    });
    const span = block.sx;
    const h = block.sy;
    const d = Math.max(1.1, block.sz);

    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.0, h, d), pillarMat);
      p.position.set(side * (span / 2 - 0.5), h / 2, 0);
      p.castShadow = castShadow;
      p.receiveShadow = true;
      markClickable(p);
      group.add(p);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, d + 0.2), capMat);
      foot.position.set(side * (span / 2 - 0.5), 0.225, 0);
      markClickable(foot);
      group.add(foot);
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 0.4, 1.0, d + 0.12), pillarMat);
    beam.position.y = h - 0.2;
    beam.castShadow = castShadow;
    markClickable(beam);
    group.add(beam);

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.25, d + 0.28), capMat);
    keystone.position.y = h - 0.15;
    markClickable(keystone);
    group.add(keystone);
  } else if (block.type === 'spawn') {
    const padTopMat = new THREE.MeshStandardMaterial({
      map: textures.spawnMap,
      roughness: 0.35,
      metalness: 0.08,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.48,
      metalness: 0.08,
    });
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(block.sx, block.sy, block.sz),
      [sideMat, sideMat, padTopMat, sideMat, sideMat, sideMat],
    );
    pad.position.y = block.sy / 2;
    pad.receiveShadow = true;
    markClickable(pad);
    group.add(pad);
  } else if (block.type === 'goal') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.28,
      metalness: 0.68,
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.48,
      metalness: 0.06,
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(block.sx + 0.8, 0.5, 2.2), baseMat);
    base.position.y = 0.25;
    base.receiveShadow = true;
    markClickable(base);
    group.add(base);

    [-1, 1].forEach((side) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, block.sy, 1.0), frameMat);
      col.position.set(side * (block.sx / 2 - 0.35), block.sy / 2, 0);
      col.castShadow = castShadow;
      markClickable(col);
      group.add(col);
    });

    const top = new THREE.Mesh(new THREE.BoxGeometry(block.sx + 0.6, 0.9, 1.2), frameMat);
    top.position.y = block.sy + 0.1;
    top.castShadow = castShadow;
    markClickable(top);
    group.add(top);

    const portalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      side: THREE.DoubleSide,
    });
    const portal = new THREE.Mesh(
      new THREE.PlaneGeometry(block.sx - 1.2, block.sy - 0.6),
      portalMat,
    );
    portal.position.y = block.sy / 2 + 0.1;
    portal.name = 'goalPortal';
    markClickable(portal);
    group.add(portal);

    const crown = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.5,
        roughness: 0.2,
        metalness: 0.85,
      }),
    );
    crown.position.y = block.sy + 1.1;
    crown.name = 'goalCrown';
    markClickable(crown);
    group.add(crown);
  }

  // Selection outline wireframe box in studio mode
  if (isSelected) {
    const box = new THREE.Box3().setFromObject(group);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    group.worldToLocal(center);
    const edges = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(size.x + 0.3, size.y + 0.3, size.z + 0.3),
    );
    const wire = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x1d4ed8 }),
    );
    wire.position.copy(center);
    wire.name = 'selectionWire';
    group.add(wire);
  }

  return group;
}

export function buildCloudRing(cloudColor: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: cloudColor,
    roughness: 0.92,
    metalness: 0.0,
  });

  const positions: [number, number, number, number][] = [
    [-46, -12, -25, 1.3],
    [48, -14, -40, 1.5],
    [-38, -8, -78, 1.4],
    [42, -10, -88, 1.2],
    [0, -18, -108, 1.7],
    [-58, -16, 20, 1.3],
    [56, -15, 22, 1.2],
    [-12, -19, -46, 1.1],
    [18, -22, 14, 1.2],
  ];

  for (const [x, y, z, scale] of positions) {
    const cloud = new THREE.Group();
    cloud.position.set(x, y, z);
    cloud.scale.setScalar(scale);

    const p1 = new THREE.Mesh(new THREE.BoxGeometry(9, 2.6, 5), mat);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 4.2), mat);
    p2.position.set(-1.6, 1.6, 0.3);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 3.6), mat);
    p3.position.set(2.2, 1.3, -0.4);
    cloud.add(p1, p2, p3);
    group.add(cloud);
  }
  return group;
}
