import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import {
  type AdventurerRig,
  type MaterialLibrary,
  type MonsterRig,
  createAdventurerRig,
  createAncientTree,
  createCoinMesh,
  createFernCluster,
  createMaterialLibrary,
  createMonsterRig,
  createMossyBoulder,
  createObstacleMesh,
  createPowerUpMesh,
  createTempleArch,
  createWaterfallFeature,
} from './models';
import { pokiSDK } from './poki';
import {
  BASE_SPEED,
  BIOMES,
  GRAVITY,
  JUMP_BUFFER_WINDOW,
  JUMP_VELOCITY,
  LANE_DAMP_LAMBDA,
  MAX_SPEED,
  MONSTER_RECOVER_SECONDS,
  OBSTACLE_SPECS,
  SEGMENT_LENGTH,
  SLIDE_DURATION,
  TRACK_HALF_WIDTH,
  VISIBLE_SEGMENTS,
  activatePowerUp,
  checkObstacleCollision,
  clampLane,
  computeCoinValue,
  createEmptyPowerUps,
  getBiomeForDistance,
  getMonsterTargetZ,
  getTargetSpeed,
  laneToX,
  pickFairObstacleLayout,
  resolveObstacleHit,
  shouldAttractCoin,
  tickPowerUps,
} from './rules';
import { type ProceduralTextureSet, createProceduralTextures } from './textures';
import type {
  ActivePowerUps,
  BiomeId,
  GameHudSnapshot,
  GamePhase,
  LaneIndex,
  ObstacleInstance,
  PowerUpKind,
  RunnerEngineCallbacks,
} from './types';

const HIGH_SCORE_KEY = 'haunted_chase_best_score';

interface TrackSegment {
  group: THREE.Group;
  z: number; // center Z in world space (player runs toward -Z)
  biome: BiomeId;
  obstacles: Array<ObstacleInstance & { mesh: THREE.Group }>;
  coins: Array<{ mesh: THREE.Group; x: number; y: number; z: number; collected: boolean; phase: number }>;
  powerUps: Array<{ mesh: THREE.Group; kind: PowerUpKind; x: number; y: number; z: number; collected: boolean }>;
  beamMeshes: THREE.Mesh[];
}

interface BurstParticle {
  alive: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

const _color = new THREE.Color();
const _targetFogColor = new THREE.Color();
const _targetKeyColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HauntedRunnerEngine {
  private container: HTMLElement;
  private callbacks: RunnerEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextureSet;
  private mats: MaterialLibrary;
  private audio: GameAudio;

  // Lights & sky
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private heroLanternLight: THREE.PointLight;
  private monsterLight: THREE.PointLight;
  private fog: THREE.FogExp2;
  private moonMesh: THREE.Mesh;
  private titleMoonMesh: THREE.Mesh;

  // Actors
  private hero: AdventurerRig;
  private monster: MonsterRig;

  // World
  private segments: TrackSegment[] = [];
  private segmentCounter = 0;

  // Ambient spores / fireflies
  private fireflies: THREE.Points;
  private fireflyPositions: Float32Array;
  private fireflyPhases: Float32Array;

  // Pooled burst particles (zero GC)
  private readonly MAX_PARTICLES = 180;
  private particlePool: BurstParticle[] = [];
  private burstPositions: Float32Array;
  private burstColors: Float32Array;
  private burstPoints: THREE.Points;
  private burstCursor = 0;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver;

  // Game state
  private phase: GamePhase = 'title';
  private score = 0;
  private bestScore = 0;
  private coins = 0;
  private distance = 0;
  private speed = BASE_SPEED;
  private combo = 0;
  private comboTimer = 0;
  private currentBiomeId: BiomeId = 'jungle';
  private isNewBest = false;
  private deathCause = '';

  // Player kinematics
  private targetLane: LaneIndex = 0;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private isGrounded = true;
  private isSliding = false;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private runCycle = 0;
  private lastStepHalf = 0;
  private hitFlashTimer = 0;
  private invulnTimer = 0;

  // Monster chase state
  private monsterThreat = 0; // 0..3
  private monsterRecoverTimer = 0;
  private monsterZ = 7.6;
  private monsterX = 0;
  private monsterRoarTimer = 0;

  // Active power-ups
  private powerUps: ActivePowerUps = createEmptyPowerUps();

  // Juice
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private gameOverDelay = 0;
  private deathPending = false;
  private obstacleIdSeq = 1;

  // Input swipe state
  private swipeStartX = 0;
  private swipeStartY = 0;
  private swipeActive = false;

  // Bound event listeners
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onWindowBlurBound: () => void;
  private onContextLostBound: (e: Event) => void;

  constructor(container: HTMLElement, callbacks: RunnerEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = new GameAudio();
    this.bestScore = this.loadBestScore();
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene + Fog
    this.scene = new THREE.Scene();
    const startBiome = BIOMES[0];
    this.fog = new THREE.FogExp2(startBiome.fogColor, startBiome.fogDensity);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(startBiome.fogColor);

    // Studio IBL environment map so metallic gold coins & crystals gleam properly
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera (starts directly on dramatic front-3/4 title chase composition)
    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.2, 220);
    this.camera.position.set(2.6, 2.85, -11.6);
    this.camera.lookAt(-0.15, 3.05, 3.8);

    // Textures & Materials
    this.textures = createProceduralTextures(this.renderer);
    this.mats = createMaterialLibrary(this.textures);

    // Sky backdrop dome + giant glowing full moon
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(175, 20, 14),
      new THREE.MeshBasicMaterial({
        map: this.textures.skyGradientMap,
        side: THREE.BackSide,
        fog: false,
      }),
    );
    this.scene.add(skyDome);

    this.moonMesh = new THREE.Mesh(
      new THREE.CircleGeometry(12, 32),
      new THREE.MeshBasicMaterial({
        map: this.textures.moonMap,
        color: 0xeaf8ff,
        fog: false,
      }),
    );
    this.moonMesh.position.set(28, 36, -142);
    this.scene.add(this.moonMesh);

    // Soft halo behind the gameplay moon
    const moonHalo = new THREE.Mesh(
      new THREE.CircleGeometry(28, 28),
      new THREE.MeshBasicMaterial({
        map: this.textures.particleGlowMap,
        color: 0x7fd8f0,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    moonHalo.position.set(28, 36, -144);
    this.scene.add(moonHalo);

    // Secondary moon visible behind the monster in the dramatic title shot
    this.titleMoonMesh = new THREE.Mesh(
      new THREE.CircleGeometry(11, 32),
      new THREE.MeshBasicMaterial({
        map: this.textures.moonMap,
        color: 0xd9f2ff,
        fog: false,
      }),
    );
    this.titleMoonMesh.position.set(-22, 22, 78);
    this.titleMoonMesh.rotation.y = Math.PI;
    this.scene.add(this.titleMoonMesh);

    // Balanced moonlight + warm lantern contrast lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      startBiome.hemiSkyColor,
      startBiome.hemiGroundColor,
      startBiome.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(startBiome.keyLightColor, startBiome.keyLightIntensity);
    this.keyLight.position.set(14, 28, -10);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 90;
      const d = 18;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.keyLight);

    // Warm rim backlight for crisp silhouette separation
    this.rimLight = new THREE.DirectionalLight(0xffb56b, 0.72);
    this.rimLight.position.set(-12, 10, 20);
    this.scene.add(this.rimLight);

    // Adventurer hip lantern light
    this.heroLanternLight = new THREE.PointLight(0xffa447, 5.2, 13, 1.5);
    this.heroLanternLight.position.set(0, 2.0, 0.4);
    this.scene.add(this.heroLanternLight);

    // Monster menacing crimson aura light
    this.monsterLight = new THREE.PointLight(0xff4224, 5.8, 15, 1.5);
    this.monsterLight.position.set(0, 2.8, 7.6);
    this.scene.add(this.monsterLight);

    // Hero & Monster rigs
    this.hero = createAdventurerRig(this.mats);
    this.scene.add(this.hero.root);

    this.monster = createMonsterRig(this.mats);
    this.monster.root.scale.setScalar(0.76);
    this.monster.root.position.set(0, 0, 5.2);
    this.scene.add(this.monster.root);

    // Ambient floating fireflies / spores
    const fireflyCount = 110;
    this.fireflyPositions = new Float32Array(fireflyCount * 3);
    this.fireflyPhases = new Float32Array(fireflyCount);
    for (let i = 0; i < fireflyCount; i++) {
      this.fireflyPositions[i * 3] = (Math.random() - 0.5) * 28;
      this.fireflyPositions[i * 3 + 1] = 0.6 + Math.random() * 8.5;
      this.fireflyPositions[i * 3 + 2] = 14 - Math.random() * 98;
      this.fireflyPhases[i] = Math.random() * Math.PI * 2;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(this.fireflyPositions, 3));
    const ffMat = new THREE.PointsMaterial({
      map: this.textures.particleGlowMap,
      color: 0xb8ffe2,
      size: 0.42,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflies = new THREE.Points(ffGeo, ffMat);
    this.scene.add(this.fireflies);

    // Pooled burst particles
    this.burstPositions = new Float32Array(this.MAX_PARTICLES * 3);
    this.burstColors = new Float32Array(this.MAX_PARTICLES * 3);
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particlePool.push({
        alive: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        r: 1,
        g: 1,
        b: 1,
      });
      this.burstPositions[i * 3 + 1] = -999;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(this.burstColors, 3));
    const burstMat = new THREE.PointsMaterial({
      map: this.textures.particleGlowMap,
      size: 0.56,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.burstPoints = new THREE.Points(burstGeo, burstMat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);

    // Build initial endless track
    this.buildInitialTrack();

    // Warm up shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input listeners
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onWindowBlurBound = this.handleWindowBlur.bind(this);
    this.onContextLostBound = (e: Event) => e.preventDefault();

    window.addEventListener('keydown', this.onKeyDownBound, { passive: false });
    window.addEventListener('blur', this.onWindowBlurBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('pointercancel', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Initialize Poki SDK cleanly
    void pokiSDK.init().then(() => {
      pokiSDK.gameLoadingFinished();
    });

    // Check ?autostart=1 for direct testing / deep links
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startRun();
    } else {
      this.syncBodyState();
      this.emitHud();
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private loadBestScore(): number {
    try {
      const raw = localStorage.getItem(HIGH_SCORE_KEY);
      const num = raw ? Number(raw) : 0;
      return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(value)));
    } catch {
      // ignore storage errors
    }
  }

  private syncBodyState(): void {
    document.body.dataset.state = this.phase;
    this.callbacks.onPhaseChange(this.phase);
  }

  // ---- Public API called by React UI shell ----

  startRun(): void {
    this.audio.unlock();
    this.resetWorld();
    this.phase = 'playing';
    this.camera.position.set(0, 6.35, 11.4);
    this.camera.lookAt(0, 1.35, -12.0);
    this.syncBodyState();
    this.emitHud();
    this.audio.playMonsterRoar(0.82);
    this.monsterRoarTimer = 0.65;
    pokiSDK.gameplayStart();
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.syncBodyState();
    this.emitHud();
    pokiSDK.gameplayStop();
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.syncBodyState();
    this.emitHud();
    pokiSDK.gameplayStart();
  }

  togglePause(): void {
    if (this.phase === 'playing') this.pause();
    else if (this.phase === 'paused') this.resume();
  }

  returnToTitle(): void {
    this.resetWorld();
    this.phase = 'title';
    this.camera.position.set(2.6, 2.85, -11.6);
    this.camera.lookAt(-0.15, 3.05, 3.8);
    this.syncBodyState();
    this.emitHud();
    pokiSDK.gameplayStop();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.emitHud();
    return muted;
  }

  // Touch / button directional helpers
  inputLeft(): void {
    this.changeLane(-1);
  }

  inputRight(): void {
    this.changeLane(1);
  }

  inputJump(): void {
    if (this.phase !== 'playing' || this.deathPending) return;
    this.audio.unlock();
    this.jumpBufferTimer = JUMP_BUFFER_WINDOW;
  }

  inputSlide(): void {
    if (this.phase !== 'playing' || this.deathPending) return;
    this.audio.unlock();
    if (!this.isGrounded) {
      // Fast-fall slam into slide!
      this.playerVy = Math.min(this.playerVy, -21);
    }
    this.isSliding = true;
    this.slideTimer = SLIDE_DURATION;
    this.squashX = 1.24;
    this.squashY = 0.62;
    this.audio.playSlide();
  }

  private changeLane(dir: -1 | 1): void {
    if (this.phase !== 'playing' || this.deathPending) return;
    this.audio.unlock();
    const next = clampLane(this.targetLane + dir);
    if (next !== this.targetLane) {
      this.targetLane = next;
      this.audio.playLaneSwitch();
    }
  }

  // ---- Input Handling ----

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startRun();
      }
      return;
    }

    if (this.phase === 'gameover') {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
        this.startRun();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      this.togglePause();
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'ArrowLeft' || code === 'KeyA') {
      this.changeLane(-1);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      this.changeLane(1);
    } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
      this.inputJump();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      this.inputSlide();
    } else if (code === 'KeyR') {
      this.startRun();
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.swipeActive = true;
    this.swipeStartX = e.clientX;
    this.swipeStartY = e.clientY;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.swipeActive || this.phase !== 'playing') return;
    const dx = e.clientX - this.swipeStartX;
    const dy = e.clientY - this.swipeStartY;
    const threshold = 26;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    this.swipeActive = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.changeLane(dx < 0 ? -1 : 1);
    } else if (dy < 0) {
      this.inputJump();
    } else {
      this.inputSlide();
    }
  }

  private handlePointerUp(): void {
    this.swipeActive = false;
  }

  private handleWindowBlur(): void {
    this.swipeActive = false;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // ---- World Generation ----

  private clearSegments(): void {
    for (const seg of this.segments) {
      this.scene.remove(seg.group);
    }
    this.segments = [];
    this.segmentCounter = 0;
  }

  private buildInitialTrack(): void {
    this.clearSegments();
    // Player sits at z = 0 running toward -Z. Start segments cleanly from z = +SEGMENT_LENGTH*0.5 onward.
    for (let i = 0; i < VISIBLE_SEGMENTS; i++) {
      const z = 12 - i * SEGMENT_LENGTH;
      const safe = i < 2; // First 2 segments completely open & inviting!
      const seg = this.createSegment(z, safe);
      this.segments.push(seg);
      this.scene.add(seg.group);
    }
  }

  private createSegment(centerZ: number, isSafeIntro: boolean): TrackSegment {
    const idx = this.segmentCounter++;
    const approxDistance = this.distance + Math.max(0, -centerZ);
    const biome = getBiomeForDistance(isSafeIntro ? 0 : approxDistance);
    const difficulty = Math.min(1, approxDistance / 1350);

    const group = new THREE.Group();
    group.position.z = centerZ;

    // Ground path deck
    const isBridge = biome.id === 'waterfall';
    const deckMat = isBridge ? this.mats.wood : this.mats.path;
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 2, SEGMENT_LENGTH + 0.15),
      deckMat,
    );
    deck.rotation.x = -Math.PI / 2;
    deck.receiveShadow = true;
    group.add(deck);

    // Side jungle earth extensions so world never floats in an empty void
    if (!isBridge) {
      for (const side of [-1, 1]) {
        const bank = new THREE.Mesh(new THREE.PlaneGeometry(34, SEGMENT_LENGTH + 0.25), this.mats.jungleGround);
        bank.rotation.x = -Math.PI / 2;
        bank.position.set(side * (TRACK_HALF_WIDTH + 17), -0.04, 0);
        bank.receiveShadow = true;
        group.add(bank);

        // Raised stone curb edging
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, SEGMENT_LENGTH + 0.1), this.mats.stone);
        curb.position.set(side * (TRACK_HALF_WIDTH + 0.18), 0.15, 0);
        curb.receiveShadow = true;
        group.add(curb);

        // Dense tropical undergrowth: ferns & mossy boulders along the path border
        for (let f = -10; f <= 10; f += 6.5) {
          const fern = createFernCluster(this.mats, 0.85 + Math.random() * 0.65);
          fern.position.set(side * (TRACK_HALF_WIDTH + 1.4 + Math.random() * 1.8), -0.05, f + (Math.random() - 0.5) * 2.2);
          fern.rotation.y = Math.random() * Math.PI * 2;
          group.add(fern);
        }
        const boulder = createMossyBoulder(this.mats, 0.8 + Math.random() * 0.6);
        boulder.position.set(side * (TRACK_HALF_WIDTH + 2.6 + Math.random() * 1.6), -0.05, (Math.random() - 0.5) * 14);
        boulder.rotation.y = Math.random() * Math.PI * 2;
        group.add(boulder);
      }
    } else {
      // Suspended wooden bridge rails & rope stanchions
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, SEGMENT_LENGTH), this.mats.wood);
        rail.position.set(side * (TRACK_HALF_WIDTH + 0.1), 1.15, 0);
        group.add(rail);
        for (let p = -1; p <= 1; p++) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.55, 0.32), this.mats.wood);
          post.position.set(side * (TRACK_HALF_WIDTH + 0.1), 0.68, p * 8.5);
          group.add(post);
        }
      }
      // Deep glowing ravine water beneath bridge
      const gorge = new THREE.Mesh(new THREE.PlaneGeometry(38, SEGMENT_LENGTH + 0.3), this.mats.chasmMist);
      gorge.rotation.x = -Math.PI / 2;
      gorge.position.y = -2.2;
      group.add(gorge);
    }

    // Biome-specific architecture & lush framing props
    const beamMeshes: THREE.Mesh[] = [];
    const glowMat =
      biome.id === 'cavern'
        ? this.mats.runeViolet
        : biome.id === 'waterfall'
          ? this.mats.runeTeal
          : biome.id === 'ruins'
            ? this.mats.runeCrimson
            : this.mats.lanternGlow;

    if (idx % 2 === 0) {
      const arch = createTempleArch(this.mats, glowMat);
      arch.position.z = -4;
      group.add(arch);

      // Slanted volumetric moonlight ray through archway
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 18), this.mats.moonBeam);
      beam.position.set(-1.4, 8.2, -3.6);
      beam.rotation.z = -0.22;
      beam.rotation.x = 0.08;
      group.add(beam);
      beamMeshes.push(beam);
    }

    if (isBridge) {
      if (idx % 2 === 0) {
        group.add(createWaterfallFeature(this.mats, 1));
      } else {
        group.add(createWaterfallFeature(this.mats, -1));
      }
    } else if (biome.id === 'cavern') {
      // Crystal clusters & cavern ribs
      for (const side of [-1, 1]) {
        for (let zOff = -8; zOff <= 8; zOff += 8) {
          const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2 + Math.random() * 2.2, 5), this.mats.crystalCavern);
          crystal.position.set(side * (TRACK_HALF_WIDTH + 2.6 + Math.random() * 1.4), 1.4, zOff);
          crystal.rotation.z = side * (0.28 + Math.random() * 0.25);
          group.add(crystal);
        }
      }
    } else {
      // Dense towering jungle trees (two depth rows for rich enclosed canopy)
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const depthRow = k === 2 ? 7.8 : 2.8 + Math.random() * 2.8;
          const tree = createAncientTree(this.mats, 0.95 + Math.random() * 0.5);
          tree.position.set(
            side * (TRACK_HALF_WIDTH + depthRow),
            -0.1,
            -9 + k * 9.5 + (Math.random() - 0.5) * 2.4,
          );
          tree.rotation.y = Math.random() * Math.PI * 2;
          group.add(tree);
        }
        if (biome.id === 'ruins') {
          const obelisk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.1), this.mats.darkStone);
          obelisk.position.set(side * (TRACK_HALF_WIDTH + 2.0), 2.5, 0);
          group.add(obelisk);
          const rune = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.35, 1.18), this.mats.runeCrimson);
          rune.position.set(side * (TRACK_HALF_WIDTH + 2.0), 4.0, 0);
          group.add(rune);
        }
      }
    }

    // Obstacles, coins, and power-ups
    const obstacles: Array<ObstacleInstance & { mesh: THREE.Group }> = [];
    const coins: TrackSegment['coins'] = [];
    const powerUps: TrackSegment['powerUps'] = [];

    if (!isSafeIntro) {
      const rowOffsets = difficulty > 0.32 ? [-6.5, 5.5] : [0];
      for (const zLocal of rowOffsets) {
        const layout = pickFairObstacleLayout(biome.id, difficulty);
        for (const item of layout) {
          const spec = OBSTACLE_SPECS[item.kind];
          const mesh = createObstacleMesh(item.kind, this.mats);
          const x = laneToX(item.lane);
          mesh.position.set(x, 0, zLocal);
          group.add(mesh);

          obstacles.push({
            id: this.obstacleIdSeq++,
            kind: item.kind,
            lane: item.lane,
            z: zLocal,
            width: spec.width,
            height: spec.height,
            depth: spec.depth,
            resolved: false,
            patrolBaseX: 0,
            patrolAmp: item.kind === 'spirit_totem' ? laneToX(1) : 0,
            patrolSpeed: 1.8 + difficulty * 1.4,
            patrolPhase: Math.random() * Math.PI * 2,
            currentX: x,
            warned: false,
            mesh,
          });
        }
      }

      // Coin arc placed on an inviting lane (always clear above fallen trees or open)
      const coinLane: LaneIndex = (Math.floor(Math.random() * 3) - 1) as LaneIndex;
      const coinX = laneToX(coinLane);
      const makeArc = Math.random() < 0.4;
      const count = makeArc ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const zLocal = -8 + i * 2.7;
        const arcH = makeArc ? Math.sin((i / (count - 1)) * Math.PI) * 1.75 : 0;
        const y = 1.15 + arcH;
        const mesh = createCoinMesh(this.mats);
        mesh.position.set(coinX, y, zLocal);
        group.add(mesh);
        coins.push({
          mesh,
          x: coinX,
          y,
          z: zLocal,
          collected: false,
          phase: i * 0.5,
        });
      }

      // Spawn a glowing power-up every ~2-3 segments
      if (idx % 3 === 1 || (idx > 2 && Math.random() < 0.28)) {
        const kinds: PowerUpKind[] = ['magnet', 'speed_boost', 'shield', 'double_coins', 'monster_ward'];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const pLane = (Math.floor(Math.random() * 3) - 1) as LaneIndex;
        const px = laneToX(pLane);
        const pz = 8.5;
        const mesh = createPowerUpMesh(kind, this.mats);
        mesh.position.set(px, 1.35, pz);
        group.add(mesh);
        powerUps.push({ mesh, kind, x: px, y: 1.35, z: pz, collected: false });
      }
    } else {
      // Intro welcome line of golden coins straight ahead on the center lane
      for (let i = 0; i < 4; i++) {
        const zLocal = -6 + i * 3.0;
        const mesh = createCoinMesh(this.mats);
        mesh.position.set(0, 1.15, zLocal);
        group.add(mesh);
        coins.push({
          mesh,
          x: 0,
          y: 1.15,
          z: zLocal,
          collected: false,
          phase: i * 0.45,
        });
      }
    }

    return {
      group,
      z: centerZ,
      biome: biome.id,
      obstacles,
      coins,
      powerUps,
      beamMeshes,
    };
  }

  private resetWorld(): void {
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.speed = BASE_SPEED;
    this.combo = 0;
    this.comboTimer = 0;
    this.currentBiomeId = 'jungle';
    this.isNewBest = false;
    this.deathCause = '';

    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.hitFlashTimer = 0;
    this.invulnTimer = 0;

    this.monsterThreat = 0;
    this.monsterRecoverTimer = 0;
    this.monsterZ = getMonsterTargetZ(0, 0);
    this.monsterX = 0;
    this.monsterRoarTimer = 0;

    this.powerUps = createEmptyPowerUps();
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.gameOverDelay = 0;
    this.deathPending = false;

    this.buildInitialTrack();
    this.applyBiomeAtmosphere(0, 1);
    this.hero.root.position.set(0, 0, 0);
    this.monster.root.position.set(0, 0, this.monsterZ);
    this.updateHeroAuras(0);
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speedScale = 1): void {
    _color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const p = this.particlePool[this.burstCursor];
      this.burstCursor = (this.burstCursor + 1) % this.MAX_PARTICLES;
      p.alive = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const angle = Math.random() * Math.PI * 2;
      const spread = (1.6 + Math.random() * 4.2) * speedScale;
      p.vx = Math.cos(angle) * spread;
      p.vy = (2.2 + Math.random() * 5.2) * speedScale;
      p.vz = Math.sin(angle) * spread;
      p.life = 0;
      p.maxLife = 0.36 + Math.random() * 0.32;
      p.r = _color.r;
      p.g = _color.g;
      p.b = _color.b;
    }
  }

  private applyBiomeAtmosphere(distance: number, blendFactor: number): void {
    const biome = getBiomeForDistance(distance);
    this.currentBiomeId = biome.id;

    _targetFogColor.setHex(biome.fogColor);
    this.fog.color.lerp(_targetFogColor, blendFactor);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, biome.fogDensity, blendFactor);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetFogColor, blendFactor);
    }

    _targetKeyColor.setHex(biome.keyLightColor);
    this.keyLight.color.lerp(_targetKeyColor, blendFactor);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, biome.keyLightIntensity, blendFactor);

    _targetHemiSky.setHex(biome.hemiSkyColor);
    _targetHemiGround.setHex(biome.hemiGroundColor);
    this.hemiLight.color.lerp(_targetHemiSky, blendFactor);
    this.hemiLight.groundColor.lerp(_targetHemiGround, blendFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, biome.hemiIntensity, blendFactor);

    (this.moonMesh.material as THREE.MeshBasicMaterial).color.lerp(
      _color.setHex(biome.moonColor),
      blendFactor,
    );
  }

  private updateHeroAuras(dt: number): void {
    this.hero.shieldAura.visible = this.powerUps.shield > 0;
    this.hero.magnetAura.visible = this.powerUps.magnet > 0;
    this.hero.speedAura.visible = this.powerUps.speed_boost > 0;
    this.hero.wardAura.visible = this.powerUps.monster_ward > 0;

    if (this.hero.shieldAura.visible) {
      this.hero.shieldAura.rotation.y += dt * 1.4;
      this.hero.shieldAura.rotation.x += dt * 0.7;
    }
    if (this.hero.magnetAura.visible) {
      this.hero.magnetAura.rotation.z += dt * 3.8;
      const pulse = 1 + Math.sin(this.elapsed * 8) * 0.08;
      this.hero.magnetAura.scale.setScalar(pulse);
    }
    if (this.hero.wardAura.visible) {
      this.hero.wardAura.rotation.z -= dt * 2.5;
    }
  }

  private animateCharacters(dt: number, runSpeed: number, isTitle: boolean): void {
    const stride = isTitle ? 7.5 : runSpeed;
    this.runCycle += dt * stride * 0.78;

    // Distance-synced footsteps
    const stepHalf = Math.floor(this.runCycle / Math.PI);
    if (!isTitle && this.phase === 'playing' && this.isGrounded && !this.isSliding && stepHalf !== this.lastStepHalf) {
      this.lastStepHalf = stepHalf;
      this.audio.playFootstep(this.currentBiomeId === 'waterfall');
    }

    // Adventurer pose
    const swing = this.isGrounded && !this.isSliding ? Math.sin(this.runCycle) : 0;
    const bob = this.isGrounded && !this.isSliding ? Math.abs(Math.cos(this.runCycle)) * 0.14 : 0;

    if (this.isSliding) {
      this.hero.body.position.y = -0.34;
      this.hero.torso.rotation.x = -0.92;
      this.hero.leftLeg.rotation.x = 1.2;
      this.hero.rightLeg.rotation.x = 0.85;
      this.hero.leftArm.rotation.x = -0.8;
      this.hero.rightArm.rotation.x = -0.8;
    } else if (!this.isGrounded) {
      this.hero.body.position.y = 0;
      this.hero.torso.rotation.x = 0.22;
      this.hero.leftLeg.rotation.x = 0.65;
      this.hero.rightLeg.rotation.x = -0.55;
      this.hero.leftArm.rotation.x = -0.95;
      this.hero.rightArm.rotation.x = -0.55;
    } else {
      this.hero.body.position.y = bob;
      this.hero.torso.rotation.x = 0.18;
      this.hero.leftLeg.rotation.x = swing * 0.92;
      this.hero.rightLeg.rotation.x = -swing * 0.92;
      this.hero.leftArm.rotation.x = -swing * 0.86;
      this.hero.rightArm.rotation.x = swing * 0.86;
    }

    // Scarf trails dynamically
    this.hero.scarf1.rotation.x = 0.72 + Math.sin(this.elapsed * 14) * 0.22;
    this.hero.scarf2.rotation.x = 0.62 + Math.cos(this.elapsed * 12) * 0.2;

    // Squash & stretch recovery
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);
    this.hero.body.scale.set(this.squashX, this.squashY, this.squashX);

    // Banking lean toward lane target
    const laneErr = laneToX(this.targetLane) - this.playerX;
    this.hero.root.rotation.z = THREE.MathUtils.damp(this.hero.root.rotation.z, -laneErr * 0.11, 12, dt);
    this.hero.root.position.set(this.playerX, this.playerY, 0);
    this.hero.shadow.position.y = 0.025 - this.playerY;
    const shadowScale = Math.max(0.45, 1 - this.playerY * 0.18);
    this.hero.shadow.scale.setScalar(shadowScale);

    // Hit flash tint
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      const flash = this.hitFlashTimer > 0;
      for (let i = 0; i < this.hero.hitMaterials.length; i++) {
        this.hero.hitMaterials[i].emissive.setHex(flash ? 0xff4c29 : 0x000000);
        this.hero.hitMaterials[i].emissiveIntensity = flash ? 0.9 : 0;
      }
    }

    // Monster menacing stride + roar lunge animation
    // Framed clearly right behind the hero inside the chase camera without ever blocking the track!
    const visualMonsterZ = isTitle
      ? 4.6
      : this.deathPending
        ? 1.15
        : this.powerUps.monster_ward > 0
          ? 7.2
          : this.monsterThreat === 0
            ? 5.0
            : this.monsterThreat === 1
              ? 3.7
              : 2.35;
    this.monsterZ = THREE.MathUtils.damp(this.monsterZ, visualMonsterZ, 4.4, dt);
    const titleOffset = isTitle ? -0.9 : 0;
    this.monsterX = THREE.MathUtils.damp(this.monsterX, this.playerX * 0.72 + titleOffset, 5.2, dt);
    this.monster.root.position.set(this.monsterX, 0, this.monsterZ);
    const targetScale = isTitle ? 0.92 : 0.74;
    const nextScale = THREE.MathUtils.damp(this.monster.root.scale.x, targetScale, 4.5, dt);
    this.monster.root.scale.setScalar(nextScale);

    const mSwing = Math.sin(this.runCycle * 0.72);
    this.monster.body.position.y = 1.65 + Math.abs(Math.cos(this.runCycle * 0.72)) * 0.24;
    this.monster.leftLeg.rotation.x = mSwing * 0.78;
    this.monster.rightLeg.rotation.x = -mSwing * 0.78;

    if (this.monsterRoarTimer > 0) {
      this.monsterRoarTimer = Math.max(0, this.monsterRoarTimer - dt);
      this.monster.jaw.rotation.x = 0.55;
      this.monster.head.rotation.x = -0.25;
      this.monster.leftArm.rotation.x = -1.65;
      this.monster.rightArm.rotation.x = -1.65;
    } else {
      this.monster.jaw.rotation.x = 0.1 + Math.sin(this.elapsed * 5) * 0.08;
      this.monster.head.rotation.x = 0.12;
      this.monster.leftArm.rotation.x = -0.5 - mSwing * 0.68;
      this.monster.rightArm.rotation.x = -0.5 + mSwing * 0.68;
    }

    // Keep hero & monster lights tracking
    this.heroLanternLight.position.set(this.playerX + 0.4, this.playerY + 1.4, 0.3);
    this.monsterLight.position.set(this.monsterX, 2.9, this.monsterZ - 0.6);
    this.monsterLight.intensity = 4.6 + this.monsterThreat * 1.4 + (this.monsterRoarTimer > 0 ? 4.0 : 0);

    this.updateHeroAuras(dt);
  }

  private updateParticles(dt: number): void {
    // Ambient fireflies gently drift toward viewer
    const ffAttr = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    const scroll = this.phase === 'playing' ? this.speed * dt * 0.55 : 2.2 * dt;
    for (let i = 0; i < this.fireflyPhases.length; i++) {
      this.fireflyPositions[i * 3 + 1] += Math.sin(this.elapsed * 1.8 + this.fireflyPhases[i]) * dt * 0.35;
      this.fireflyPositions[i * 3 + 2] += scroll;
      if (this.fireflyPositions[i * 3 + 2] > 18) {
        this.fireflyPositions[i * 3 + 2] -= 98;
        this.fireflyPositions[i * 3] = (Math.random() - 0.5) * 28;
        this.fireflyPositions[i * 3 + 1] = 0.6 + Math.random() * 8.5;
      }
    }
    ffAttr.needsUpdate = true;

    // Pooled burst particles
    const posAttr = this.burstPoints.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = this.burstPoints.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particlePool[i];
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.alive = false;
        this.burstPositions[i * 3 + 1] = -999;
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const fade = 1 - p.life / p.maxLife;
      this.burstPositions[i * 3] = p.x;
      this.burstPositions[i * 3 + 1] = p.y;
      this.burstPositions[i * 3 + 2] = p.z;
      this.burstColors[i * 3] = p.r * fade;
      this.burstColors[i * 3 + 1] = p.g * fade;
      this.burstColors[i * 3 + 2] = p.b * fade;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  private updateWorldPlaying(dt: number): void {
    // Advance speed smoothly
    const targetSpeed = getTargetSpeed(this.distance, this.powerUps.speed_boost);
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 3.2, dt);

    const stepZ = this.speed * dt;
    this.distance += stepZ;
    this.score += stepZ * (this.powerUps.speed_boost > 0 ? 3.2 : 2.1);

    // Tick power-ups and combo
    this.powerUps = tickPowerUps(this.powerUps, dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Gradual monster retreat when running cleanly
    if (this.monsterThreat > 0 && !this.deathPending) {
      this.monsterRecoverTimer += dt;
      if (this.monsterRecoverTimer >= MONSTER_RECOVER_SECONDS) {
        this.monsterRecoverTimer = 0;
        this.monsterThreat = Math.max(0, this.monsterThreat - 1);
      }
    }

    // Player lateral damping
    this.playerX = THREE.MathUtils.damp(this.playerX, laneToX(this.targetLane), LANE_DAMP_LAMBDA, dt);

    // Jump buffering & vertical kinematics
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.isGrounded) {
        this.playerVy = JUMP_VELOCITY;
        this.isGrounded = false;
        this.isSliding = false;
        this.slideTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.22;
        this.audio.playJump();
        this.spawnBurst(this.playerX, 0.15, 0, 0x8be8cb, 6, 0.55);
      }
    }

    if (!this.isGrounded) {
      this.playerVy -= GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.isGrounded = true;
        this.squashX = 1.22;
        this.squashY = 0.78;
        this.spawnBurst(this.playerX, 0.1, 0, 0xa8d9be, 5, 0.45);
      }
    }

    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    // Scroll waterfall texture smoothly
    this.textures.waterfallMap.offset.y -= dt * 1.4;

    // Move segments toward player (+Z), recycle behind camera
    let minZ = Infinity;
    for (const seg of this.segments) {
      seg.z += stepZ;
      seg.group.position.z = seg.z;
      if (seg.z < minZ) minZ = seg.z;

      // Animate & test coins
      for (const coin of seg.coins) {
        if (coin.collected) continue;
        coin.mesh.rotation.y += dt * 3.4;
        const worldZ = seg.z + coin.z;

        if (
          shouldAttractCoin(
            coin.x,
            coin.y,
            worldZ,
            this.playerX,
            this.playerY + 1.0,
            0,
            this.powerUps.magnet > 0,
          )
        ) {
          coin.x = THREE.MathUtils.damp(coin.x, this.playerX, 15, dt);
          coin.y = THREE.MathUtils.damp(coin.y, this.playerY + 1.1, 15, dt);
          coin.z = THREE.MathUtils.damp(coin.z, -seg.z, 15, dt);
          coin.mesh.position.set(coin.x, coin.y, coin.z);
        } else {
          coin.mesh.position.y = coin.y + Math.sin(this.elapsed * 4 + coin.phase) * 0.16;
        }

        const dx = coin.x - this.playerX;
        const dy = coin.y - (this.playerY + 1.0);
        const dz = seg.z + coin.z;
        if (dx * dx + dy * dy + dz * dz < 1.55 * 1.55) {
          coin.collected = true;
          coin.mesh.visible = false;
          this.coins += 1;
          this.combo += 1;
          this.comboTimer = 2.6;
          this.score += computeCoinValue(this.powerUps, this.combo);
          this.audio.playCoin(this.combo);
          this.spawnBurst(coin.x, coin.y, dz, 0xffd645, 7, 0.72);
        }
      }

      // Animate & test power-ups
      for (const p of seg.powerUps) {
        if (p.collected) continue;
        p.mesh.rotation.y += dt * 2.2;
        p.mesh.position.y = p.y + Math.sin(this.elapsed * 3.5) * 0.22;
        const dz = seg.z + p.z;
        const dx = p.x - this.playerX;
        if (Math.abs(dz) < 1.35 && Math.abs(dx) < 1.25 && this.playerY < 2.8) {
          p.collected = true;
          p.mesh.visible = false;
          this.powerUps = activatePowerUp(this.powerUps, p.kind);
          if (p.kind === 'monster_ward') {
            this.monsterThreat = Math.max(0, this.monsterThreat - 1);
          }
          this.score += 120;
          this.audio.playPowerUp();
          const col =
            p.kind === 'magnet'
              ? 0xffc83b
              : p.kind === 'speed_boost'
                ? 0x3ef5a7
                : p.kind === 'shield'
                  ? 0x45d7ff
                  : p.kind === 'double_coins'
                    ? 0xffe066
                    : 0xc07dff;
          this.spawnBurst(p.x, p.y, dz, col, 16, 1.15);
          pokiSDK.happyTime(0.35);
          this.emitHud();
        }
      }

      // Animate & check obstacles
      for (const obs of seg.obstacles) {
        if (obs.kind === 'spirit_totem') {
          obs.currentX = Math.sin(this.elapsed * obs.patrolSpeed + obs.patrolPhase) * obs.patrolAmp;
          obs.mesh.position.x = obs.currentX;
          obs.mesh.rotation.y += dt * 2.0;
        } else if (obs.kind === 'jungle_plant') {
          obs.mesh.scale.y = 1 + Math.sin(this.elapsed * 5.2 + obs.id) * 0.08;
        }

        if (obs.resolved || this.deathPending) continue;
        const worldZ = seg.z + obs.z;
        if (worldZ > 2.2 || worldZ < -2.6) continue;

        const hit = checkObstacleCollision(
          { x: this.playerX, y: this.playerY, z: 0, isSliding: this.isSliding },
          {
            kind: obs.kind,
            x: obs.currentX,
            z: worldZ,
            width: obs.width,
            height: obs.height,
            depth: obs.depth,
          },
        );
        if (!hit) continue;

        obs.resolved = true;
        if (this.invulnTimer > 0 && this.powerUps.speed_boost <= 0) continue;

        const outcome = resolveObstacleHit(this.monsterThreat, this.powerUps);
        if (outcome.smashed) {
          obs.mesh.visible = false;
          this.score += 75;
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35);
          this.audio.playImpact();
          this.spawnBurst(obs.currentX, 1.0, worldZ, 0x3df5a8, 16, 1.25);
          continue;
        }

        if (outcome.shieldBroken) {
          this.powerUps.shield = 0;
          this.invulnTimer = 1.1;
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);
          this.hitstopTimer = 0.05;
          this.audio.playShieldBreak();
          this.spawnBurst(this.playerX, 1.2, 0, 0x45d7ff, 22, 1.3);
          this.emitHud();
          continue;
        }

        if (outcome.wardBlocked) {
          this.invulnTimer = 0.9;
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.25);
          this.audio.playShieldBreak();
          this.spawnBurst(this.playerX, 1.2, 0, 0xc07dff, 14, 1.0);
          continue;
        }

        // Real stumble! Monster roars and closes in!
        this.monsterThreat = outcome.threat;
        this.monsterRecoverTimer = 0;
        this.monsterRoarTimer = 0.95;
        this.hitFlashTimer = 0.24;
        this.invulnTimer = 1.15;
        this.hitstopTimer = 0.055;
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.78);
        this.combo = 0;
        this.audio.playImpact();
        this.audio.playMonsterRoar(0.85 + outcome.threat * 0.14);
        this.spawnBurst(this.playerX, 1.0, 0, 0xff5a36, 18, 1.2);

        if (outcome.caught) {
          this.deathPending = true;
          this.gameOverDelay = 0.55;
          this.deathCause = OBSTACLE_SPECS[obs.kind].label;
        }
        this.emitHud();
      }
    }

    // Recycle passed segments far behind camera
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (seg.z > 28) {
        this.scene.remove(seg.group);
        const newZ = minZ - SEGMENT_LENGTH;
        const fresh = this.createSegment(newZ, false);
        this.segments[i] = fresh;
        this.scene.add(fresh.group);
        minZ = newZ;
      }
    }

    // Transition atmosphere smoothly across biomes
    this.applyBiomeAtmosphere(this.distance, Math.min(1, dt * 1.4));

    // Music beat
    const speedRatio = Math.min(1, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED));
    this.audio.tickMusic(dt, true, this.monsterThreat, speedRatio);
  }

  private finishGameOver(): void {
    this.phase = 'gameover';
    this.deathPending = false;
    const finalScore = Math.floor(this.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      this.isNewBest = true;
      this.saveBestScore(this.bestScore);
      pokiSDK.happyTime(0.9);
    }
    this.audio.playGameOver();
    pokiSDK.gameplayStop();
    this.syncBodyState();
    this.emitHud();
    this.callbacks.onGameOver({
      score: finalScore,
      bestScore: this.bestScore,
      coins: this.coins,
      distance: Math.floor(this.distance),
      biomeName: getBiomeForDistance(this.distance).name,
      isNewBest: this.isNewBest,
      deathCause: this.deathCause || 'The Gloom Stalker',
    });
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'title') {
      // Dramatic front-3/4 chase view: pull back so BOTH adventurer & full monster frame cleanly below the title lockup
      const sway = Math.sin(this.elapsed * 0.45) * 0.7;
      const desiredX = 2.6 + sway;
      const desiredY = 2.85 + Math.sin(this.elapsed * 0.65) * 0.16;
      const desiredZ = -11.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 3.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 3.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 3.0, dt);
      this.camera.lookAt(-0.15, 3.05, 3.8);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 3.0, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    const boostFov = this.powerUps.speed_boost > 0 ? 70 : 58 + Math.min(7, (this.speed - BASE_SPEED) * 0.38);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, boostFov, 5.0, dt);
    this.camera.updateProjectionMatrix();

    // Elevated chase camera: adventurer centered & unobstructed, monster looming cleanly behind at bottom edge!
    const baseX = this.playerX * 0.68;
    const baseY = 6.35 + this.playerY * 0.32;
    const baseZ = 11.4;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, baseX, 7.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, baseY, 7.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, baseZ, 5.0, dt);

    // Trauma-squared screen shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTrauma > 0) {
      const mag = this.shakeTrauma * this.shakeTrauma * 0.62;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    }

    this.camera.lookAt(this.playerX * 0.45 + shakeX, 1.35 + this.playerY * 0.2 + shakeY, -12.0);
  }

  private emitHud(): void {
    const biome = getBiomeForDistance(this.distance);
    this.callbacks.onHudUpdate({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: Math.max(this.bestScore, Math.floor(this.score)),
      coins: this.coins,
      distance: Math.floor(this.distance),
      speed: Math.round(this.speed * 3.6),
      biome: biome.id,
      biomeName: biome.name,
      monsterThreat: this.monsterThreat,
      monsterDistanceMeters: Math.max(1, Math.round(this.monsterZ)),
      combo: this.combo,
      powerUps: { ...this.powerUps },
      muted: this.audio.isMuted(),
      isNewBest: this.isNewBest,
      deathCause: this.deathCause,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.phase === 'title') {
      // Gently scroll background track on title screen for living world motion!
      const scroll = dt * 6.5;
      let minZ = Infinity;
      for (const seg of this.segments) {
        seg.z += scroll;
        seg.group.position.z = seg.z;
        if (seg.z < minZ) minZ = seg.z;
        for (const coin of seg.coins) {
          coin.mesh.rotation.y += dt * 2.8;
        }
      }
      for (let i = 0; i < this.segments.length; i++) {
        if (this.segments[i].z > 28) {
          this.scene.remove(this.segments[i].group);
          const fresh = this.createSegment(minZ - SEGMENT_LENGTH, true);
          this.segments[i] = fresh;
          this.scene.add(fresh.group);
          minZ -= SEGMENT_LENGTH;
        }
      }
      this.animateCharacters(dt, 9.0, true);
      this.updateParticles(dt);
      this.updateCamera(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateCamera(dt);
      } else if (this.deathPending) {
        this.gameOverDelay -= dt;
        this.animateCharacters(dt, 0, false);
        this.updateParticles(dt);
        this.updateCamera(dt);
        if (this.gameOverDelay <= 0) {
          this.finishGameOver();
        }
      } else {
        this.updateWorldPlaying(dt);
        this.animateCharacters(dt, this.speed, false);
        this.updateParticles(dt);
        this.updateCamera(dt);

        this.hudEmitAccum += dt;
        if (this.hudEmitAccum >= 0.1) {
          this.hudEmitAccum = 0;
          this.emitHud();
        }
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('pointercancel', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.clearSegments();
    this.mats.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
