import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, Home } from 'lucide-react';
import { ClawPip, CoinIcon, HauntedTitleLockup, PowerUpIcon } from './components/GameIcons';
import { HauntedRunnerEngine } from './game/engine';
import {
  POWERUP_DURATIONS,
  createEmptyPowerUps,
  formatInteger,
} from './game/rules';
import type { GameHudSnapshot, PowerUpKind, RunSummary } from './game/types';

const POWERUP_META: Record<PowerUpKind, { label: string; color: string }> = {
  magnet: { label: 'Magnet', color: '#ffbe3b' },
  speed_boost: { label: 'Speed', color: '#3ef5a7' },
  shield: { label: 'Shield', color: '#45d7ff' },
  double_coins: { label: '2x Coins', color: '#ffd84d' },
  monster_ward: { label: 'Ward', color: '#c07dff' },
};

const INITIAL_HUD: GameHudSnapshot = {
  phase: 'title',
  score: 0,
  bestScore: 0,
  coins: 0,
  distance: 0,
  speed: 59,
  biome: 'jungle',
  biomeName: 'Moonlit Temple Jungle',
  monsterThreat: 0,
  monsterDistanceMeters: 8,
  combo: 0,
  powerUps: createEmptyPowerUps(),
  muted: false,
  isNewBest: false,
  deathCause: '',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HauntedRunnerEngine | null>(null);

  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new HauntedRunnerEngine(container, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onPhaseChange: () => {
        // state is mirrored via onHudUpdate and body[data-state]
      },
      onGameOver: (runSummary) => setSummary(runSummary),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    setSummary(null);
    engineRef.current?.startRun();
  };

  const handlePauseToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engineRef.current?.togglePause();
  };

  const handleMuteToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engineRef.current?.toggleMute();
  };

  const handleReturnTitle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    setSummary(null);
    engineRef.current?.returnToTitle();
  };

  const activePowerUpEntries = (Object.keys(hud.powerUps) as PowerUpKind[]).filter(
    (k) => hud.powerUps[k] > 0,
  );

  const isDanger = hud.phase === 'playing' && hud.monsterThreat >= 2;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#071117]">
      {/* Isolated WebGL canvas mount — never re-renders with React HUD state */}
      <div
        ref={mountRef}
        data-testid="game-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      {/* Peripheral crimson vignette when monster is breathing down player's neck */}
      {isDanger && (
        <div
          className="fixed inset-0 pointer-events-none z-10 animate-danger-vignette"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(204, 34, 18, 0.58)',
          }}
        />
      )}

      {/* ---------------- TITLE SCREEN ---------------- */}
      {hud.phase === 'title' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-8">
          {/* Calm upper gradient scrim for razor-sharp SVG title contrast */}
          <div
            className="absolute inset-x-0 top-0 h-[44%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(4, 11, 16, 0.78) 0%, rgba(4, 11, 16, 0.36) 58%, rgba(4, 11, 16, 0) 100%)',
            }}
          />

          {/* Top-right Sound button */}
          <div className="relative z-10 flex items-center justify-end">
            <button
              type="button"
              onClick={handleMuteToggle}
              aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
              tabIndex={-1}
              className="pointer-events-auto flex items-center justify-center w-11 h-11 rounded-md border border-[#d9c6a3]/30 bg-[#0b1820]/82 text-[#f0e8d5] hover:bg-[#142834] hover:border-[#ffbe5c]/60 transition-colors cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Upper-center title lockup & primary Start CTA — leaves central chase vista open */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-start pt-1 sm:pt-3">
            <HauntedTitleLockup />

            <div className="mt-6 sm:mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="pointer-events-auto flex items-center gap-2.5 px-10 py-3.5 rounded-md bg-[#e08b28] hover:bg-[#f09a33] active:scale-[0.98] text-[#140c04] font-display font-bold text-lg tracking-[0.16em] uppercase border border-[#ffd88a]/80 shadow-[0_8px_28px_rgba(0,0,0,0.65)] transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Play</span>
              </button>

              {hud.bestScore > 0 && (
                <div className="text-xs font-semibold tracking-[0.2em] uppercase text-[#e6dcc8]/90 hud-text-shadow tabular-nums">
                  Best · {formatInteger(hud.bestScore)}
                </div>
              )}
            </div>
          </div>

          {/* Single flat inline control hint in bottom safe margin */}
          <div
            className="relative z-10 flex items-center justify-center pb-1"
            style={{
              background:
                'linear-gradient(to top, rgba(4, 11, 16, 0.72) 0%, rgba(4, 11, 16, 0) 100%)',
            }}
          >
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.14em] text-[#e4decb]/85 hud-text-shadow text-center">
              Arrow Keys / WASD / Swipe Move · Up / Space Jump · Down Slide · Esc Pause
            </p>
          </div>
        </div>
      )}

      {/* ---------------- ACTIVE PLAYING HUD ---------------- */}
      {hud.phase === 'playing' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
          {/* Top row: 2 compact perimeter corner clusters */}
          <div className="flex items-start justify-between gap-4">
            {/* Top-left: Score, Coins, Distance, Biome & Monster Threat */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline gap-3.5">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold tracking-[0.24em] uppercase text-[#c7d6d4]/80 hud-text-shadow">
                    Score
                  </span>
                  <span
                    data-testid="hud-score"
                    className="font-display font-bold text-3xl sm:text-4xl leading-none text-[#f7f1e3] hud-stroke-title tabular-nums"
                  >
                    {formatInteger(hud.score)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 pb-0.5">
                  <CoinIcon className="w-5 h-5" />
                  <span
                    data-testid="hud-coins"
                    className="font-bold text-xl leading-none text-[#ffd966] hud-text-shadow tabular-nums"
                  >
                    {formatInteger(hud.coins)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#d7e3e0]/90 hud-text-shadow tabular-nums">
                <span>{formatInteger(hud.distance)} m</span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[180px] sm:max-w-none">{hud.biomeName}</span>
                {hud.combo >= 5 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#ffd24c]">{hud.combo}x</span>
                  </>
                )}
              </div>

              {/* Monster proximity claw pips */}
              <div className="flex items-center gap-1 pt-0.5" aria-label={`Monster threat ${hud.monsterThreat} of 3`}>
                {[0, 1, 2].map((idx) => (
                  <ClawPip
                    key={idx}
                    filled={idx < hud.monsterThreat}
                    danger={hud.monsterThreat >= 2}
                  />
                ))}
                <span className="ml-1 text-[10px] font-bold tracking-[0.18em] uppercase hud-text-shadow text-[#f2c4b3] tabular-nums">
                  {hud.monsterThreat === 0
                    ? `${hud.monsterDistanceMeters}m Behind`
                    : hud.monsterThreat === 1
                      ? 'Closing In'
                      : 'Monster Near!'}
                </span>
              </div>
            </div>

            {/* Top-right: Utility icon buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMuteToggle}
                aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                tabIndex={-1}
                className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-md border border-[#d9c6a3]/30 bg-[#0b1820]/80 text-[#f0e8d5] hover:bg-[#142834] transition-colors cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handlePauseToggle}
                aria-label="Pause game"
                tabIndex={-1}
                className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-md border border-[#d9c6a3]/30 bg-[#0b1820]/80 text-[#f0e8d5] hover:bg-[#142834] transition-colors cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom-left: Active Power-Ups strip (only rendered when active) */}
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              {activePowerUpEntries.map((kind) => {
                const rem = hud.powerUps[kind];
                const pct = Math.min(100, (rem / POWERUP_DURATIONS[kind]) * 100);
                const meta = POWERUP_META[kind];
                return (
                  <div
                    key={kind}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#0a1820]/85 border border-[#d9c6a3]/25"
                  >
                    <PowerUpIcon kind={kind} className="w-4 h-4 shrink-0" />
                    <div className="w-24">
                      <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-[#f0ede3]">
                        <span>{meta.label}</span>
                        <span className="tabular-nums">{rem.toFixed(1)}s</span>
                      </div>
                      <div className="mt-0.5 h-1.5 w-full bg-[#1a2f38] rounded-sm overflow-hidden">
                        <div
                          className="h-full rounded-sm transition-[width] duration-100"
                          style={{ width: `${pct}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#c7d6d4]/75 hud-text-shadow tabular-nums">
              {hud.speed} km/h
            </div>
          </div>
        </div>
      )}

      {/* ---------------- PAUSE MODAL ---------------- */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#040a0e]/75 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game paused"
            className="animate-modal-enter w-full max-w-sm rounded-lg border border-[#d9c6a3]/35 bg-[#0d1c24] p-7 shadow-[0_24px_60px_rgba(0,0,0,0.75)] flex flex-col items-center gap-5"
          >
            <h2 className="font-display font-bold text-3xl tracking-[0.14em] text-[#f5efe0]">
              PAUSED
            </h2>

            <div className="w-full grid grid-cols-3 gap-3 text-center py-3 border-y border-[#d9c6a3]/18">
              <div>
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Score</div>
                <div className="font-bold text-lg text-[#f5efe0] tabular-nums">{formatInteger(hud.score)}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Coins</div>
                <div className="font-bold text-lg text-[#ffd966] tabular-nums">{formatInteger(hud.coins)}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Dist</div>
                <div className="font-bold text-lg text-[#f5efe0] tabular-nums">{formatInteger(hud.distance)}m</div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handlePauseToggle}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-md bg-[#e08b28] hover:bg-[#f09a33] text-[#140c04] font-display font-bold text-base tracking-[0.14em] uppercase cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStart}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-md border border-[#d9c6a3]/30 bg-[#142a35] hover:bg-[#1b3644] text-[#f0ede3] text-sm font-semibold cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-md border border-[#d9c6a3]/30 bg-[#142a35] hover:bg-[#1b3644] text-[#f0ede3] text-sm font-semibold cursor-pointer transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span>Menu</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleMuteToggle}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold tracking-wider uppercase text-[#c7d6d4] hover:text-[#f5efe0] cursor-pointer transition-colors"
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>Sound: {hud.muted ? 'Off' : 'On'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- GAME OVER MODAL ---------------- */}
      {hud.phase === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#040a0e]/78 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game over"
            className="animate-modal-enter w-full max-w-sm rounded-lg border border-[#ff734a]/45 bg-[#10181f] p-7 shadow-[0_24px_64px_rgba(0,0,0,0.82)] flex flex-col items-center gap-5"
          >
            <div className="text-center">
              <h2 className="font-display font-extrabold text-3xl tracking-[0.14em] text-[#ff6f4a]">
                CAUGHT!
              </h2>
              <p className="mt-1 text-xs font-medium tracking-wide text-[#c7d6d4]">
                Stopped by {summary?.deathCause || hud.deathCause || 'The Gloom Stalker'}
                {(summary?.isNewBest || hud.isNewBest) ? ' · New Best!' : ''}
              </p>
            </div>

            <div className="w-full grid grid-cols-2 gap-3 py-3 border-y border-[#d9c6a3]/18">
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Score</div>
                <div className="font-display font-bold text-2xl text-[#f5efe0] tabular-nums">
                  {formatInteger(summary?.score ?? hud.score)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Best</div>
                <div className="font-display font-bold text-2xl text-[#ffbe5c] tabular-nums">
                  {formatInteger(summary?.bestScore ?? hud.bestScore)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Coins</div>
                <div className="font-bold text-lg text-[#ffd966] tabular-nums inline-flex items-center gap-1 justify-center">
                  <CoinIcon className="w-4 h-4" />
                  <span>{formatInteger(summary?.coins ?? hud.coins)}</span>
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#9eb6b5]">Distance</div>
                <div className="font-bold text-lg text-[#f5efe0] tabular-nums">
                  {formatInteger(summary?.distance ?? hud.distance)} m
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-md bg-[#e08b28] hover:bg-[#f09a33] text-[#140c04] font-display font-bold text-base tracking-[0.14em] uppercase cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-md border border-[#d9c6a3]/30 bg-[#142a35] hover:bg-[#1b3644] text-[#f0ede3] text-sm font-semibold cursor-pointer transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
