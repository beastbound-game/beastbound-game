export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type LaneIndex = -1 | 0 | 1;

export type BiomeId = 'jungle' | 'waterfall' | 'cavern' | 'ruins';

export type ObstacleKind =
  | 'fallen_tree'     // jump over
  | 'sharp_rocks'     // dodge laterally
  | 'deep_hole'       // jump over
  | 'ancient_trap'    // slide under
  | 'broken_bridge'   // jump over
  | 'jungle_plant'    // dodge laterally
  | 'spirit_totem';   // moving obstacle across lanes (dodge or time it)

export type PowerUpKind =
  | 'magnet'          // pulls nearby coins into player
  | 'speed_boost'     // temporary surge + invulnerable smash through obstacles
  | 'shield'          // absorbs 1 obstacle hit
  | 'double_coins'    // 2x coin value
  | 'monster_ward';   // drives monster far back & blocks catch

export interface ActivePowerUps {
  magnet: number;       // seconds remaining
  speed_boost: number;
  shield: number;       // 1 when active, 0 otherwise
  double_coins: number;
  monster_ward: number;
}

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  startDistance: number;
  fogColor: number;
  skyTopColor: number;
  skyBottomColor: number;
  moonColor: number;
  keyLightColor: number;
  keyLightIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  fogDensity: number;
  pathTint: number;
  accentGlow: number;
}

export interface GameHudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  coins: number;
  distance: number;
  speed: number;
  biome: BiomeId;
  biomeName: string;
  monsterThreat: number; // 0 (far) to 3 (caught)
  monsterDistanceMeters: number;
  combo: number;
  powerUps: ActivePowerUps;
  muted: boolean;
  isNewBest: boolean;
  deathCause: string;
}

export interface ObstacleInstance {
  id: number;
  kind: ObstacleKind;
  lane: LaneIndex;
  z: number;
  width: number;
  height: number;
  depth: number;
  resolved: boolean;
  /** For moving spirit_totem */
  patrolBaseX: number;
  patrolAmp: number;
  patrolSpeed: number;
  patrolPhase: number;
  currentX: number;
  warned: boolean;
}

export interface RunSummary {
  score: number;
  bestScore: number;
  coins: number;
  distance: number;
  biomeName: string;
  isNewBest: boolean;
  deathCause: string;
}

export interface RunnerEngineCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onGameOver: (summary: RunSummary) => void;
}
