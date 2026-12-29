import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { ObstacleKind, PowerUpKind } from './types';

export interface MaterialLibrary {
  path: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  darkStone: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  vine: THREE.MeshStandardMaterial;
  waterfall: THREE.MeshStandardMaterial;
  coin: THREE.MeshPhysicalMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  runeTeal: THREE.MeshStandardMaterial;
  runeAmber: THREE.MeshStandardMaterial;
  runeCrimson: THREE.MeshStandardMaterial;
  runeViolet: THREE.MeshStandardMaterial;
  moonBeam: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  chasmVoid: THREE.MeshBasicMaterial;
  chasmMist: THREE.MeshBasicMaterial;
  crystalCavern: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  monsterHide: THREE.MeshStandardMaterial;
  monsterEye: THREE.MeshBasicMaterial;
  jungleGround: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(textures: ProceduralTextureSet): MaterialLibrary {
  const path = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.pathMap,
    bumpMap: textures.pathBump,
    bumpScale: 0.14,
    roughness: 0.86,
    metalness: 0.04,
  });

  const stone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.18,
    roughness: 0.82,
    metalness: 0.06,
  });

  const darkStone = new THREE.MeshStandardMaterial({
    color: 0x3b4447,
    bumpMap: textures.stoneBump,
    bumpScale: 0.22,
    roughness: 0.78,
    metalness: 0.14,
  });

  const bark = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.2,
    roughness: 0.9,
    metalness: 0.02,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodMap,
    bumpMap: textures.woodBump,
    bumpScale: 0.16,
    roughness: 0.8,
    metalness: 0.04,
  });

  const foliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.foliageMap,
    roughness: 0.84,
    metalness: 0.02,
  });

  const foliageLight = new THREE.MeshStandardMaterial({
    color: 0x2c6e49,
    roughness: 0.78,
    metalness: 0.04,
  });

  const vine = new THREE.MeshStandardMaterial({
    color: 0x285934,
    roughness: 0.86,
    metalness: 0.02,
  });

  const waterfall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.waterfallMap,
    emissive: 0x1c7996,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });

  const coin = new THREE.MeshPhysicalMaterial({
    color: 0xffc83b,
    emissive: 0xb86d00,
    emissiveIntensity: 0.38,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
  });

  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xff922b,
    emissiveIntensity: 1.9,
    roughness: 0.25,
    metalness: 0.1,
  });

  const runeTeal = new THREE.MeshStandardMaterial({
    color: 0x66ffe0,
    emissive: 0x19d9b4,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.2,
  });

  const runeAmber = new THREE.MeshStandardMaterial({
    color: 0xffba52,
    emissive: 0xff7b00,
    emissiveIntensity: 1.7,
    roughness: 0.25,
    metalness: 0.25,
  });

  const runeCrimson = new THREE.MeshStandardMaterial({
    color: 0xff6b5a,
    emissive: 0xe62b1e,
    emissiveIntensity: 1.85,
    roughness: 0.22,
    metalness: 0.2,
  });

  const runeViolet = new THREE.MeshStandardMaterial({
    color: 0xd7a8ff,
    emissive: 0x9b4dff,
    emissiveIntensity: 1.8,
    roughness: 0.22,
    metalness: 0.25,
  });

  const moonBeam = new THREE.MeshBasicMaterial({
    map: textures.moonBeamMap,
    color: 0x9ee7ff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const chasmVoid = new THREE.MeshBasicMaterial({
    color: 0x03070b,
  });

  const chasmMist = new THREE.MeshBasicMaterial({
    color: 0x1c5969,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const crystalCavern = new THREE.MeshStandardMaterial({
    color: 0x80e8ff,
    emissive: 0x1b7fa3,
    emissiveIntensity: 0.9,
    roughness: 0.16,
    metalness: 0.35,
  });

  const bone = new THREE.MeshStandardMaterial({
    color: 0xd4cbb8,
    roughness: 0.62,
    metalness: 0.05,
  });

  const monsterHide = new THREE.MeshStandardMaterial({
    color: 0x1d1a22,
    bumpMap: textures.barkBump,
    bumpScale: 0.25,
    roughness: 0.88,
    metalness: 0.12,
  });

  const monsterEye = new THREE.MeshBasicMaterial({
    color: 0xff4c29,
  });

  const jungleGround = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.jungleGroundMap,
    bumpMap: textures.pathBump,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.02,
  });

  const all = [
    path,
    stone,
    darkStone,
    bark,
    wood,
    foliage,
    foliageLight,
    vine,
    waterfall,
    coin,
    lanternGlow,
    runeTeal,
    runeAmber,
    runeCrimson,
    runeViolet,
    moonBeam,
    contactShadow,
    chasmVoid,
    chasmMist,
    crystalCavern,
    bone,
    monsterHide,
    monsterEye,
    jungleGround,
  ];

  return {
    path,
    stone,
    darkStone,
    bark,
    wood,
    foliage,
    foliageLight,
    vine,
    waterfall,
    coin,
    lanternGlow,
    runeTeal,
    runeAmber,
    runeCrimson,
    runeViolet,
    moonBeam,
    contactShadow,
    chasmVoid,
    chasmMist,
    crystalCavern,
    bone,
    monsterHide,
    monsterEye,
    jungleGround,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}

export interface AdventurerRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarf1: THREE.Mesh;
  scarf2: THREE.Mesh;
  shieldAura: THREE.Mesh;
  magnetAura: THREE.Mesh;
  speedAura: THREE.Mesh;
  wardAura: THREE.Mesh;
  shadow: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
  baseColors: number[];
}

export function createAdventurerRig(mats: MaterialLibrary): AdventurerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0xd97330, // Warm explorer amber-ochre — pops sharply against dark moonlit jungle!
    roughness: 0.68,
    metalness: 0.06,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc8,
    roughness: 0.82,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x263844,
    roughness: 0.85,
    metalness: 0.05,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.56,
    metalness: 0.14,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a278,
    roughness: 0.64,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x241811,
    roughness: 0.78,
    metalness: 0.04,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xc93535,
    roughness: 0.75,
    metalness: 0.02,
    emissive: 0x330808,
    emissiveIntensity: 0.4,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3820,
    roughness: 0.58,
    metalness: 0.18,
  });

  // Torso group pivoted at waist (y = 0.86)
  const torso = new THREE.Group();
  torso.position.y = 0.86;
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.34), jacketMat);
  chest.position.y = 0.31;
  chest.castShadow = true;
  torso.add(chest);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.36), shirtMat);
  vest.position.set(0, 0.32, 0.01);
  torso.add(vest);

  // Leather belt + buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.36), leatherMat);
  belt.position.y = 0.04;
  torso.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.38), mats.coin);
  buckle.position.y = 0.04;
  torso.add(buckle);

  // Backpack satchel (signature silhouette read from behind!)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.24), leatherMat);
  pack.position.set(0, 0.34, 0.27);
  pack.castShadow = true;
  torso.add(pack);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.5, 10), shirtMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.61, 0.25);
  torso.add(bedroll);

  // Glowing explorer hip lantern (grounds warm light on character from behind!)
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 8), mats.lanternGlow);
  lanternBody.position.set(0.32, 0.04, 0.16);
  torso.add(lanternBody);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.07, 8), mats.darkStone);
  lanternCap.position.set(0.32, 0.14, 0.16);
  torso.add(lanternCap);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.38), skinMat);
  cranium.position.y = 0.19;
  cranium.castShadow = true;
  head.add(cranium);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.22, 0.42), hairMat);
  hair.position.set(0, 0.33, 0.02);
  head.add(hair);

  const bandana = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.43), scarfMat);
  bandana.position.set(0, 0.25, 0);
  head.add(bandana);

  // Expressive determined eyes facing forward (-Z)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161210 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
    eye.position.set(side * 0.095, 0.16, -0.19);
    head.add(eye);
  }

  // Trailing scarf tails (animated in engine)
  const scarf1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.05), scarfMat);
  scarf1.position.set(-0.08, 0.14, 0.27);
  scarf1.rotation.x = 0.65;
  head.add(scarf1);

  const scarf2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.05), scarfMat);
  scarf2.position.set(0.08, 0.16, 0.26);
  scarf2.rotation.x = 0.55;
  head.add(scarf2);

  // Arms
  const makeArm = (side: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.38, 0.54, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), jacketMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    arm.add(upper);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), skinMat);
    hand.position.y = -0.39;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Legs
  const makeLeg = (side: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.46, 0.22), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.28), bootMat);
    boot.position.set(0, -0.62, -0.04);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // Diegetic Power-Up Auras
  const shieldAura = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.12, 1),
    new THREE.MeshBasicMaterial({
      color: 0x38d9ff,
      transparent: true,
      opacity: 0.26,
      wireframe: true,
      depthWrite: false,
    }),
  );
  shieldAura.position.y = 1.05;
  shieldAura.visible = false;
  root.add(shieldAura);

  const magnetAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.055, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd447,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  magnetAura.rotation.x = Math.PI / 2;
  magnetAura.position.y = 0.85;
  magnetAura.visible = false;
  root.add(magnetAura);

  const speedAura = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 2.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x3df5a8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  speedAura.rotation.x = Math.PI / 2;
  speedAura.position.set(0, 1.0, 0.6);
  speedAura.visible = false;
  root.add(speedAura);

  const wardAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xc07dff,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  wardAura.rotation.x = Math.PI / 2;
  wardAura.position.y = 0.22;
  wardAura.visible = false;
  root.add(wardAura);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const hitMaterials = [jacketMat, shirtMat, pantsMat, bootMat, skinMat, leatherMat];
  const baseColors = hitMaterials.map((m) => m.color.getHex());

  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarf1,
    scarf2,
    shieldAura,
    magnetAura,
    speedAura,
    wardAura,
    shadow,
    hitMaterials,
    baseColors,
  };
}

export interface MonsterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  eyes: THREE.Mesh[];
  spines: THREE.Mesh[];
  shadow: THREE.Mesh;
}

/**
 * Giant Supernatural Jungle Creature ("The Gloom Stalker").
 * Multi-part original monster with bone antler mask, blazing recessed eyes,
 * glowing spine crystals, clawed long arms, and hulking silhouette.
 */
export function createMonsterRig(mats: MaterialLibrary): MonsterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.5;
  root.add(body);

  // Smooth organic hulking chest core
  const chest = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), mats.monsterHide);
  chest.scale.set(1.18, 1.15, 0.88);
  chest.position.y = 0.62;
  chest.castShadow = true;
  body.add(chest);

  // Glowing cursed heart fissure visible from front & sides
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.runeCrimson);
  core.position.set(0, 0.62, -0.84);
  core.scale.set(0.95, 1.35, 0.52);
  body.add(core);

  // Broad hunched shoulder armor plates
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), mats.monsterHide);
    shoulder.position.set(side * 1.12, 1.2, -0.06);
    shoulder.scale.set(1.05, 0.82, 0.96);
    shoulder.castShadow = true;
    body.add(shoulder);

    // Bone shoulder spikes
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.88, 7), mats.bone);
    spike.position.set(side * 1.32, 1.78, 0.04);
    spike.rotation.z = side * -0.58;
    spike.rotation.x = 0.2;
    body.add(spike);
  }

  // Spine crystals along back (visible when monster looms behind hero!)
  const spines: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const spine = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.72 - i * 0.06, 6),
      mats.runeCrimson,
    );
    spine.position.set(0, 1.56 - i * 0.34, 0.68 + i * 0.08);
    spine.rotation.x = 0.98;
    body.add(spine);
    spines.push(spine);
  }

  // Pelvic mass
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 0.82, 10), mats.monsterHide);
  pelvis.position.set(0, -0.34, 0.08);
  body.add(pelvis);

  // Skull mask head + roaring jaw + twisted antlers
  const head = new THREE.Group();
  head.position.set(0, 1.62, -0.78);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.86, 0.94), mats.bone);
  skull.position.y = 0.14;
  skull.castShadow = true;
  head.add(skull);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), mats.monsterHide);
  hood.position.set(0, 0.24, 0.24);
  hood.scale.set(1.06, 1.02, 0.92);
  head.add(hood);

  // Snarling hinged lower jaw + jagged teeth
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.72), mats.bone);
  jaw.position.set(0, -0.36, -0.14);
  head.add(jaw);

  for (let t = -2; t <= 2; t++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 4), mats.bone);
    tooth.position.set(t * 0.12, -0.22, -0.45);
    tooth.rotation.x = Math.PI;
    head.add(tooth);
  }

  // Glowing blazing eyes
  const eyes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.monsterEye);
    eye.position.set(side * 0.26, 0.18, -0.49);
    eye.scale.set(1.2, 0.7, 0.6);
    head.add(eye);
    eyes.push(eye);

    // Sweeping twisted antlers
    const antlerMain = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.65, 6), mats.bone);
    antlerMain.position.set(side * 0.58, 0.95, 0.12);
    antlerMain.rotation.z = side * -0.52;
    antlerMain.rotation.x = 0.18;
    head.add(antlerMain);

    const antlerTine = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.85, 5), mats.bone);
    antlerTine.position.set(side * 0.98, 1.32, -0.16);
    antlerTine.rotation.z = side * -0.95;
    antlerTine.rotation.x = -0.32;
    head.add(antlerTine);
  }

  // Long clawed arms
  const makeMonsterArm = (side: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.48, 1.15, -0.12);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 1.25, 7), mats.monsterHide);
    upper.position.y = -0.55;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.2, 7), mats.monsterHide);
    forearm.position.set(0, -1.45, -0.25);
    forearm.rotation.x = -0.42;
    forearm.castShadow = true;
    arm.add(forearm);

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.62, 5), mats.bone);
      claw.position.set(c * 0.14, -2.14, -0.62);
      claw.rotation.x = -0.9;
      arm.add(claw);
    }
    return arm;
  };
  const leftArm = makeMonsterArm(-1);
  const rightArm = makeMonsterArm(1);
  body.add(leftArm, rightArm);

  // Heavy bent hind legs
  const makeMonsterLeg = (side: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.66, 1.25, 0.1);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.0, 7), mats.monsterHide);
    thigh.position.y = -0.42;
    thigh.castShadow = true;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.85, 7), mats.monsterHide);
    shin.position.set(0, -1.05, 0.05);
    shin.castShadow = true;
    leg.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.72), mats.bone);
    foot.position.set(0, -1.42, -0.14);
    leg.add(foot);
    return leg;
  };
  const leftLeg = makeMonsterLeg(-1);
  const rightLeg = makeMonsterLeg(1);
  root.add(leftLeg, rightLeg);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return {
    root,
    body,
    head,
    jaw,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    eyes,
    spines,
    shadow,
  };
}

export function createCoinMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 14), mats.coin);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.055, 6, 14), mats.coin);
  g.add(rim);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.lanternGlow);
  gem.scale.set(1, 1, 0.55);
  g.add(gem);
  return g;
}

export function createPowerUpMesh(kind: PowerUpKind, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  let mat = mats.runeTeal;
  let core: THREE.Object3D;

  if (kind === 'magnet') {
    mat = mats.runeAmber;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 18, Math.PI * 1.25), mat);
    arc.rotation.z = Math.PI * 0.87;
    core = arc;
  } else if (kind === 'speed_boost') {
    mat = new THREE.MeshStandardMaterial({
      color: 0x55ffb8,
      emissive: 0x10cf7f,
      emissiveIntensity: 1.75,
      roughness: 0.18,
      metalness: 0.25,
    });
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), mat);
    core.scale.set(0.75, 1.35, 0.75);
  } else if (kind === 'shield') {
    mat = new THREE.MeshStandardMaterial({
      color: 0x6ce3ff,
      emissive: 0x1da8e0,
      emissiveIntensity: 1.7,
      roughness: 0.18,
      metalness: 0.4,
    });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.16, 6), mat);
    plate.rotation.x = Math.PI / 2;
    core = plate;
  } else if (kind === 'double_coins') {
    mat = mats.coin;
    const group = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 12), mats.coin);
    c1.rotation.x = Math.PI / 2;
    c1.position.set(-0.2, 0.12, 0);
    const c2 = c1.clone();
    c2.position.set(0.2, -0.12, 0.1);
    group.add(c1, c2);
    core = group;
  } else {
    // monster_ward
    mat = mats.runeViolet;
    const cage = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), mat);
    core = cage;
  }

  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.04, 6, 24),
    new THREE.MeshBasicMaterial({
      color: kind === 'magnet' ? 0xffc83b : kind === 'speed_boost' ? 0x3ef5a7 : kind === 'shield' ? 0x45d7ff : kind === 'double_coins' ? 0xffe066 : 0xc07dff,
      transparent: true,
      opacity: 0.8,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  return g;
}

export function createObstacleMesh(kind: ObstacleKind, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'fallen_tree') {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 2.38, 10), mats.bark);
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.46;
    log.castShadow = true;
    log.receiveShadow = true;
    g.add(log);

    // Moss cap + glowing warning fungi so jumpable log pops immediately
    const moss = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.56), mats.foliageLight);
    moss.position.set(0, 0.89, -0.05);
    g.add(moss);
    for (const side of [-0.7, 0.25, 0.72]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), mats.runeAmber);
      cap.scale.set(1.2, 0.55, 1.2);
      cap.position.set(side, 0.92, 0.22);
      g.add(cap);
    }
    // Root forks
    const rootStub = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75, 6), mats.bark);
    rootStub.position.set(-1.05, 0.72, 0.24);
    rootStub.rotation.z = 0.72;
    g.add(rootStub);
    return g;
  }

  if (kind === 'sharp_rocks') {
    const coords = [
      { x: 0, h: 2.35, r: 0.58, rx: 0.08, rz: -0.04 },
      { x: -0.58, h: 1.65, r: 0.45, rx: -0.1, rz: 0.28 },
      { x: 0.58, h: 1.8, r: 0.48, rx: 0.14, rz: -0.25 },
    ];
    for (const c of coords) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(c.r, c.h, 6), mats.darkStone);
      spire.position.set(c.x, c.h * 0.46, 0);
      spire.rotation.set(c.rx, 0.3, c.rz);
      spire.castShadow = true;
      g.add(spire);
    }
    // Crystal vein glow
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mats.crystalCavern);
    crystal.position.set(0.12, 1.15, 0.35);
    crystal.scale.set(0.7, 1.7, 0.7);
    g.add(crystal);
    return g;
  }

  if (kind === 'deep_hole') {
    const voidPit = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 3.15), mats.chasmVoid);
    voidPit.rotation.x = -Math.PI / 2;
    voidPit.position.y = 0.035;
    g.add(voidPit);

    const mist = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.7), mats.chasmMist);
    mist.rotation.x = -Math.PI / 2;
    mist.position.y = 0.05;
    g.add(mist);

    // Jagged glowing warning rim
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 3.15), mats.stone);
      rim.position.set(side * 1.16, 0.06, 0);
      g.add(rim);
    }
    const frontEdge = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.22, 0.22), mats.runeAmber);
    frontEdge.position.set(0, 0.04, 1.56);
    g.add(frontEdge);
    return g;
  }

  if (kind === 'ancient_trap') {
    // High carved gate beam with spikes hanging down — unmistakable SLIDE cue!
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.75, 0.38), mats.stone);
      pillar.position.set(side * 1.12, 1.375, 0);
      pillar.castShadow = true;
      g.add(pillar);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.78, 0.42), mats.darkStone);
    beam.position.set(0, 1.82, 0);
    beam.castShadow = true;
    g.add(beam);

    const warningStrip = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.46), mats.runeCrimson);
    warningStrip.position.set(0, 1.48, 0);
    g.add(warningStrip);

    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 5), mats.bone);
      spike.rotation.x = Math.PI;
      spike.position.set(i * 0.42, 1.18, 0);
      g.add(spike);
    }
    return g;
  }

  if (kind === 'broken_bridge') {
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.9), mats.chasmVoid);
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = 0.04;
    g.add(pit);

    // Snapped angled wood planks
    for (let i = 0; i < 2; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 1.2), mats.wood);
      plank.position.set(i === 0 ? -0.62 : 0.62, 0.24, 1.05);
      plank.rotation.x = 0.32;
      plank.rotation.z = i === 0 ? -0.14 : 0.18;
      g.add(plank);
    }
    const warn = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 0.16), mats.runeAmber);
    warn.position.set(0, 0.08, 1.46);
    g.add(warn);
    return g;
  }

  if (kind === 'jungle_plant') {
    // Snapping carnivorous supernatural plant
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.05, 8), mats.vine);
    stem.position.y = 0.5;
    g.add(stem);

    const bulb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 1), mats.foliageLight);
    bulb.position.y = 1.32;
    bulb.scale.set(1.05, 0.92, 1.12);
    bulb.castShadow = true;
    g.add(bulb);

    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), mats.runeCrimson);
    mouth.position.set(0, 1.32, 0.44);
    mouth.scale.set(1.15, 0.62, 0.45);
    g.add(mouth);

    for (let i = -2; i <= 2; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), mats.bone);
      tooth.position.set(i * 0.17, 1.54, 0.58);
      tooth.rotation.x = Math.PI + 0.35;
      g.add(tooth);
    }
    return g;
  }

  // spirit_totem (moving supernatural obstacle)
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 6, 18), mats.runeViolet);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.09;
  g.add(baseRing);

  const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.54, 1.65, 6), mats.darkStone);
  totem.position.y = 1.1;
  totem.castShadow = true;
  g.add(totem);

  const eyeBand = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.96), mats.runeViolet);
  eyeBand.position.y = 1.5;
  g.add(eyeBand);

  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.runeTeal);
  crown.position.y = 2.18;
  g.add(crown);

  return g;
}

export function createAncientTree(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.92, 9.8, 7), mats.bark);
  trunk.position.y = 4.9;
  trunk.castShadow = true;
  g.add(trunk);

  // Buttress roots grounded into soil
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 5), mats.bark);
    root.position.set(Math.cos(angle) * 0.72, 0.85, Math.sin(angle) * 0.72);
    root.rotation.z = -Math.cos(angle) * 0.65;
    root.rotation.x = Math.sin(angle) * 0.65;
    g.add(root);
  }

  // Layered canopy crowns
  const crownCoords = [
    { x: 0, y: 10.2, z: 0, r: 3.1, mat: mats.foliage },
    { x: -1.6, y: 9.0, z: 0.9, r: 2.15, mat: mats.foliageLight },
    { x: 1.5, y: 9.3, z: -0.7, r: 2.25, mat: mats.foliage },
  ];
  for (const c of crownCoords) {
    const dome = new THREE.Mesh(new THREE.DodecahedronGeometry(c.r, 0), c.mat);
    dome.position.set(c.x, c.y, c.z);
    dome.scale.set(1.25, 0.72, 1.15);
    g.add(dome);
  }

  // Hanging vines
  for (let i = 0; i < 2; i++) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 3.8 + i * 0.8, 5), mats.vine);
    v.position.set(i === 0 ? 1.85 : -1.55, 7.2, 0.4);
    g.add(v);
  }

  g.scale.setScalar(scale);
  return g;
}

export function createTempleArch(mats: MaterialLibrary, glowMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 2.2), mats.stone);
    plinth.position.set(side * 5.4, 0.6, 0);
    g.add(plinth);

    const col = new THREE.Mesh(new THREE.BoxGeometry(1.45, 7.4, 1.55), mats.stone);
    col.position.set(side * 5.4, 4.9, 0);
    col.castShadow = true;
    g.add(col);

    // Torch brazier on inner face
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.25, 0.42, 7), mats.darkStone);
    bowl.position.set(side * 4.25, 3.15, 0.65);
    g.add(bowl);

    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
    flame.position.set(side * 4.25, 3.55, 0.65);
    g.add(flame);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.75, 2.1), mats.stone);
  lintel.position.set(0, 9.1, 0);
  g.add(lintel);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.15, 1.45), mats.darkStone);
  crest.position.set(0, 10.45, 0);
  g.add(crest);

  const runeEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), glowMat);
  runeEye.position.set(0, 9.1, 1.12);
  g.add(runeEye);

  return g;
}

export function createWaterfallFeature(mats: MaterialLibrary, side: number): THREE.Group {
  const g = new THREE.Group();
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(6.5, 18, 12), mats.darkStone);
  cliff.position.set(side * 12.8, 7.5, 0);
  g.add(cliff);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 17.5), mats.waterfall);
  water.position.set(side * 9.5, 7.2, 0);
  water.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  g.add(water);

  // Foaming mist pool below bridge
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 13.5),
    new THREE.MeshBasicMaterial({
      color: 0x7ce8ff,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(side * 9.2, -1.6, 0);
  g.add(foam);

  return g;
}

export function createFernCluster(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const fronds = 5;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.25;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.65, 4), mats.foliageLight);
    leaf.scale.set(1, 1, 0.25);
    leaf.position.set(Math.cos(a) * 0.45, 0.45, Math.sin(a) * 0.45);
    leaf.rotation.z = -Math.cos(a) * 0.85;
    leaf.rotation.x = Math.sin(a) * 0.85;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createMossyBoulder(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mats.darkStone);
  rock.scale.set(1.25, 0.72, 1.0);
  rock.position.y = 0.45;
  g.add(rock);
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 6), mats.foliage);
  moss.scale.set(1.18, 0.36, 0.92);
  moss.position.y = 0.84;
  g.add(moss);
  g.scale.setScalar(scale);
  return g;
}
