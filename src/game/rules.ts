import type {
  ActivePowerUps,
  BiomeDefinition,
  LaneIndex,
  ObstacleKind,
  PowerUpKind,
} from './types';

export const LANE_WIDTH = 2.65;
export const TRACK_HALF_WIDTH = LANE_WIDTH * 1.5 + 0.6;
export const SEGMENT_LENGTH = 26;
export const VISIBLE_SEGMENTS = 7;

export const BASE_SPEED = 16.5;
export const MAX_SPEED = 36.0;
export const SPEED_BOOST_BONUS = 10.5;
export const JUMP_VELOCITY = 13.8;
export const GRAVITY = 38.0;
export const SLIDE_DURATION = 0.68;
export const JUMP_BUFFER_WINDOW = 0.14;
export const LANE_DAMP_LAMBDA = 16.0;

export const MAX_MONSTER_THREAT = 3; // 0 = safe/stalking, 1 = close, 2 = danger, 3 = caught
export const MONSTER_RECOVER_SECONDS = 16.0; // seconds without mistake to push monster back 1 notch

export const POWERUP_DURATIONS: Record<PowerUpKind, number> = {
  magnet: 9.5,
  speed_boost: 5.5,
  shield: 24.0, // stays until hit or expires
  double_coins: 10.0,
  monster_ward: 9.0,
};

export const BIOMES: readonly BiomeDefinition[] = [
  {
    id: 'jungle',
    name: 'Moonlit Temple Jungle',
    startDistance: 0,
    fogColor: 0x0a1c22,
    skyTopColor: 0x040b12,
    skyBottomColor: 0x12323a,
    moonColor: 0xdff5ff,
    keyLightColor: 0x9ed9ff,
    keyLightIntensity: 1.65,
    hemiSkyColor: 0x2c6678,
    hemiGroundColor: 0x142419,
    hemiIntensity: 1.05,
    fogDensity: 0.0155,
    pathTint: 0xffffff,
    accentGlow: 0x3ef0c0,
  },
  {
    id: 'waterfall',
    name: 'Misty Waterfall Bridges',
    startDistance: 320,
    fogColor: 0x0b222e,
    skyTopColor: 0x050e17,
    skyBottomColor: 0x184352,
    moonColor: 0xcff7ff,
    keyLightColor: 0x90e0ff,
    keyLightIntensity: 1.75,
    hemiSkyColor: 0x3a8ca0,
    hemiGroundColor: 0x122629,
    hemiIntensity: 1.15,
    fogDensity: 0.0145,
    pathTint: 0xe6f6f7,
    accentGlow: 0x36d7f5,
  },
  {
    id: 'cavern',
    name: 'Obsidian Spirit Cavern',
    startDistance: 680,
    fogColor: 0x101324,
    skyTopColor: 0x060711,
    skyBottomColor: 0x222042,
    moonColor: 0xd7c8ff,
    keyLightColor: 0xbba4ff,
    keyLightIntensity: 1.5,
    hemiSkyColor: 0x4b4280,
    hemiGroundColor: 0x1c1721,
    hemiIntensity: 1.0,
    fogDensity: 0.0185,
    pathTint: 0xd9d6e8,
    accentGlow: 0x9b6cff,
  },
  {
    id: 'ruins',
    name: 'Cursed Ancient Ruins',
    startDistance: 1080,
    fogColor: 0x1c1218,
    skyTopColor: 0x0b060a,
    skyBottomColor: 0x3a1d24,
    moonColor: 0xffd2b8,
    keyLightColor: 0xffa67e,
    keyLightIntensity: 1.7,
    hemiSkyColor: 0x6e3a42,
    hemiGroundColor: 0x241714,
    hemiIntensity: 1.05,
    fogDensity: 0.016,
    pathTint: 0xf2dfd5,
    accentGlow: 0xff6b35,
  },
];

export function laneToX(lane: LaneIndex): number {
  return lane * LANE_WIDTH;
}

export function clampLane(lane: number): LaneIndex {
  if (lane <= -1) return -1;
  if (lane >= 1) return 1;
  return 0;
}

export function getBiomeForDistance(distance: number): BiomeDefinition {
  const cycleLength = 1520;
  const wrapped = distance < 1520 ? Math.max(0, distance) : distance % cycleLength;
  let current = BIOMES[0];
  for (let i = 0; i < BIOMES.length; i++) {
    if (wrapped >= BIOMES[i].startDistance) {
      current = BIOMES[i];
    }
  }
  return current;
}

export function getTargetSpeed(distance: number, speedBoostRemaining: number): number {
  const ramp = Math.min(1, Math.max(0, distance) / 1400);
  // Smooth ease-out difficulty curve so opening 10-15s feel very approachable
  const eased = 1 - Math.pow(1 - ramp, 1.45);
  const base = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * eased;
  return speedBoostRemaining > 0 ? base + SPEED_BOOST_BONUS : base;
}

export function createEmptyPowerUps(): ActivePowerUps {
  return {
    magnet: 0,
    speed_boost: 0,
    shield: 0,
    double_coins: 0,
    monster_ward: 0,
  };
}

export function tickPowerUps(powerUps: ActivePowerUps, dt: number): ActivePowerUps {
  return {
    magnet: Math.max(0, powerUps.magnet - dt),
    speed_boost: Math.max(0, powerUps.speed_boost - dt),
    shield: powerUps.shield > 0 ? Math.max(0, powerUps.shield - dt) : 0,
    double_coins: Math.max(0, powerUps.double_coins - dt),
    monster_ward: Math.max(0, powerUps.monster_ward - dt),
  };
}

export function activatePowerUp(
  powerUps: ActivePowerUps,
  kind: PowerUpKind,
): ActivePowerUps {
  return {
    ...powerUps,
    [kind]: POWERUP_DURATIONS[kind],
  };
}

export function computeCoinValue(powerUps: ActivePowerUps, combo: number): number {
  const multiplier = powerUps.double_coins > 0 ? 2 : 1;
  const comboBonus = combo >= 20 ? 15 : combo >= 10 ? 10 : combo >= 5 ? 5 : 0;
  return (10 + comboBonus) * multiplier;
}

export interface ObstacleActionSpec {
  width: number;
  height: number;
  depth: number;
  clearance: 'jump' | 'slide' | 'dodge' | 'patrol';
  label: string;
}

export const OBSTACLE_SPECS: Record<ObstacleKind, ObstacleActionSpec> = {
  fallen_tree: {
    width: 2.3,
    height: 1.05,
    depth: 1.05,
    clearance: 'jump',
    label: 'Fallen Tree',
  },
  sharp_rocks: {
    width: 1.85,
    height: 2.25,
    depth: 1.4,
    clearance: 'dodge',
    label: 'Sharp Rocks',
  },
  deep_hole: {
    width: 2.25,
    height: 0.45,
    depth: 3.1,
    clearance: 'jump',
    label: 'Deep Chasm',
  },
  ancient_trap: {
    width: 2.4,
    height: 1.9,
    depth: 0.9,
    clearance: 'slide',
    label: 'Ancient Blade Trap',
  },
  broken_bridge: {
    width: 2.35,
    height: 0.55,
    depth: 2.8,
    clearance: 'jump',
    label: 'Broken Bridge',
  },
  jungle_plant: {
    width: 1.95,
    height: 2.1,
    depth: 1.4,
    clearance: 'dodge',
    label: 'Snapping Jungle Plant',
  },
  spirit_totem: {
    width: 1.2,
    height: 2.15,
    depth: 1.1,
    clearance: 'patrol',
    label: 'Spirit Totem',
  },
};

export interface PlayerCollider {
  x: number;
  y: number; // feet height above ground
  z: number;
  isSliding: boolean;
}

export interface ObstacleCollider {
  kind: ObstacleKind;
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
}

/**
 * Checks whether the player physically collides with an obstacle.
 * Generous coyote-like forgiveness trims keep dodging feeling crisp and fair.
 */
export function checkObstacleCollision(
  player: PlayerCollider,
  obs: ObstacleCollider,
): boolean {
  const playerHalfW = 0.36;
  const playerHalfD = 0.38;
  const obsHalfW = obs.width * 0.44;
  const obsHalfD = obs.depth * 0.44;

  const overlapX = Math.abs(player.x - obs.x) < playerHalfW + obsHalfW;
  if (!overlapX) return false;

  const overlapZ = Math.abs(player.z - obs.z) < playerHalfD + obsHalfD;
  if (!overlapZ) return false;

  const spec = OBSTACLE_SPECS[obs.kind];
  if (spec.clearance === 'jump') {
    // Jumpable low logs, pits, and broken bridge planks
    const requiredHeight = obs.kind === 'fallen_tree' ? 0.85 : 0.32;
    return player.y < requiredHeight;
  }

  if (spec.clearance === 'slide') {
    // Overhead trap beam: player clears it when sliding
    return !player.isSliding;
  }

  // Tall solid rock / plant / spirit totem
  return player.y < obs.height - 0.18;
}

export interface CollisionOutcome {
  threat: number;
  caught: boolean;
  shieldBroken: boolean;
  wardBlocked: boolean;
  smashed: boolean;
  recoverTimer: number;
}

export function resolveObstacleHit(
  currentThreat: number,
  powerUps: ActivePowerUps,
): CollisionOutcome {
  if (powerUps.speed_boost > 0) {
    return {
      threat: currentThreat,
      caught: false,
      shieldBroken: false,
      wardBlocked: false,
      smashed: true,
      recoverTimer: 0,
    };
  }
  if (powerUps.shield > 0) {
    return {
      threat: currentThreat,
      caught: false,
      shieldBroken: true,
      wardBlocked: false,
      smashed: false,
      recoverTimer: 0,
    };
  }
  if (powerUps.monster_ward > 0) {
    return {
      threat: Math.max(0, currentThreat),
      caught: false,
      shieldBroken: false,
      wardBlocked: true,
      smashed: false,
      recoverTimer: 0,
    };
  }

  const nextThreat = currentThreat + 1;
  return {
    threat: nextThreat,
    caught: nextThreat >= MAX_MONSTER_THREAT,
    shieldBroken: false,
    wardBlocked: false,
    smashed: false,
    recoverTimer: 0,
  };
}

/**
 * Computes the monster's target trailing Z offset behind the player (player is at z=0, running toward -Z).
 * Larger positive Z means farther behind the player.
 */
export function getMonsterTargetZ(threat: number, wardRemaining: number): number {
  if (wardRemaining > 0) return 11.4;
  if (threat <= 0) return 7.6;
  if (threat === 1) return 4.6;
  if (threat === 2) return 2.45;
  return 1.25;
}

/**
 * Generates a guaranteed-solvable lane pattern for a track segment.
 * Always leaves at least 1 lane completely open OR solvable with a single jump/slide.
 */
export function pickFairObstacleLayout(
  biomeId: BiomeDefinition['id'],
  difficulty: number, // 0..1
  rng: () => number = Math.random,
): Array<{ lane: LaneIndex; kind: ObstacleKind }> {
  const lanes: LaneIndex[] = [-1, 0, 1];

  const poolForBiome: ObstacleKind[] =
    biomeId === 'waterfall'
      ? ['broken_bridge', 'fallen_tree', 'sharp_rocks', 'ancient_trap', 'jungle_plant', 'spirit_totem']
      : biomeId === 'cavern'
        ? ['deep_hole', 'sharp_rocks', 'ancient_trap', 'spirit_totem', 'fallen_tree']
        : biomeId === 'ruins'
          ? ['ancient_trap', 'deep_hole', 'spirit_totem', 'sharp_rocks', 'fallen_tree', 'jungle_plant']
          : ['fallen_tree', 'sharp_rocks', 'ancient_trap', 'deep_hole', 'jungle_plant', 'spirit_totem'];

  const choose = (): ObstacleKind => {
    const idx = Math.floor(rng() * poolForBiome.length);
    return poolForBiome[Math.min(idx, poolForBiome.length - 1)];
  };

  // Early game: keep to 1 obstacle per row so the opening 10-15s feel inviting
  const roll = rng();
  if (difficulty < 0.16 && roll > 0.35) {
    const lane = lanes[Math.floor(rng() * 3)];
    const kind = rng() < 0.55 ? 'fallen_tree' : rng() < 0.78 ? 'ancient_trap' : 'sharp_rocks';
    return [{ lane, kind }];
  }

  // Moving supernatural obstacle spawns alone for clean visual readability
  if (difficulty > 0.08 && roll < 0.14 + difficulty * 0.08) {
    return [{ lane: 0, kind: 'spirit_totem' }];
  }

  // Triple-wide jump/slide gate occasionally at higher difficulty
  if (difficulty > 0.25 && roll < 0.28) {
    const kind: ObstacleKind = rng() < 0.5 ? 'fallen_tree' : 'ancient_trap';
    return lanes.map((lane) => ({ lane, kind }));
  }

  // 2-lane hazard leaves 1 guaranteed open lane
  const count = difficulty > 0.18 && roll > 0.42 ? 2 : 1;
  const shuffled = [...lanes].sort(() => rng() - 0.5);
  const result: Array<{ lane: LaneIndex; kind: ObstacleKind }> = [];
  for (let i = 0; i < count; i++) {
    let kind = choose();
    if (kind === 'spirit_totem') kind = 'sharp_rocks';
    result.push({ lane: shuffled[i], kind });
  }
  return result;
}

export function shouldAttractCoin(
  coinX: number,
  coinY: number,
  coinZ: number,
  playerX: number,
  playerY: number,
  playerZ: number,
  magnetActive: boolean,
): boolean {
  if (!magnetActive) return false;
  const dx = coinX - playerX;
  const dy = coinY - playerY;
  const dz = coinZ - playerZ;
  const distSq = dx * dx + dy * dy + dz * dz;
  return distSq <= 11.5 * 11.5;
}

export function formatInteger(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
