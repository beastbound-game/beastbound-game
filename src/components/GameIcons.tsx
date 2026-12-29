import type { PowerUpKind } from '../game/types';

export function HauntedTitleLockup() {
  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      {/* Original antler-skull crest emblem */}
      <svg
        viewBox="0 0 180 62"
        className="w-28 sm:w-36 h-auto mb-1 drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
        aria-hidden="true"
      >
        <path
          d="M90 54 C80 54 72 47 71 38 C70 30 74 24 79 20 C82 17 86 16 90 16 C94 16 98 17 101 20 C106 24 110 30 109 38 C108 47 100 54 90 54 Z"
          fill="#141f24"
          stroke="#d9c6a3"
          strokeWidth="2.4"
        />
        {/* Sweeping twisted antlers */}
        <path
          d="M77 21 C64 18 52 13 38 4 M63 16 C59 10 58 6 59 3 M52 12 C48 8 44 10 41 14 M103 21 C116 18 128 13 142 4 M117 16 C121 10 122 6 121 3 M128 12 C132 8 136 10 139 14"
          fill="none"
          stroke="#e3d2b0"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Glowing amber-crimson eyes */}
        <path d="M77 32 L86 35 L78 39 Z" fill="#ff5a36" />
        <path d="M103 32 L94 35 L102 39 Z" fill="#ff5a36" />
        {/* Runic nose & teeth hint */}
        <path d="M90 38 L87 44 L93 44 Z" fill="#e3d2b0" />
        <path d="M82 48 L98 48" stroke="#d9c6a3" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Main stylized SVG lockup */}
      <h1
        className="font-display font-extrabold text-[clamp(2.4rem,6vw,4.35rem)] leading-none tracking-[0.14em] text-[#f5efe0] hud-stroke-title text-center"
      >
        HAUNTED
      </h1>
      <div className="mt-1.5 flex items-center gap-3 text-[11px] sm:text-xs font-semibold tracking-[0.34em] text-[#ffbe5c] hud-text-shadow uppercase">
        <span className="h-px w-8 bg-[#ffbe5c]/65" aria-hidden="true" />
        <span>Monster Chase</span>
        <span className="h-px w-8 bg-[#ffbe5c]/65" aria-hidden="true" />
      </div>
    </div>
  );
}

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#b86b00" stroke="#241300" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="7.5" fill="#ffd24c" />
      <circle cx="12" cy="12" r="5" fill="none" stroke="#c97a00" strokeWidth="1.4" />
      <polygon points="12,8.5 13.8,12 12,15.5 10.2,12" fill="#fff3b0" />
    </svg>
  );
}

export function PowerUpIcon({
  kind,
  className = 'w-5 h-5',
}: {
  kind: PowerUpKind;
  className?: string;
}) {
  if (kind === 'magnet') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M6 5v7a6 6 0 0 0 12 0V5"
          fill="none"
          stroke="#ffbe3b"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="4" y="4" width="4" height="4" rx="0.8" fill="#ffe69e" />
        <rect x="16" y="4" width="4" height="4" rx="0.8" fill="#ffe69e" />
      </svg>
    );
  }
  if (kind === 'speed_boost') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <polygon points="13,2 4,14 11,14 10,22 20,10 13,10" fill="#3ef5a7" stroke="#0b241a" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === 'shield') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 2.5L4.5 5.5v6c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10v-6L12 2.5z"
          fill="#45d7ff"
          stroke="#07222e"
          strokeWidth="1.6"
        />
        <path d="M12 6.5v10.5M8.5 10.5h7" stroke="#e8fbff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'double_coins') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="9.5" cy="13.5" r="6" fill="#e69f00" stroke="#241300" strokeWidth="1.4" />
        <circle cx="15" cy="10" r="6" fill="#ffd84d" stroke="#241300" strokeWidth="1.4" />
        <text x="15" y="13" textAnchor="middle" fontSize="8" fontWeight="800" fill="#2e1800">
          2x
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon points="12,2.5 19,9 16,20.5 8,20.5 5,9" fill="#b770ff" stroke="#1b092e" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.6" fill="#f3e8ff" />
    </svg>
  );
}

export function ClawPip({ filled, danger }: { filled: boolean; danger: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M5 19 L9 5 L11.5 11 L15 3.5 L16 12 L20 7 L17 19 Z"
        fill={filled ? (danger ? '#ff4d33' : '#ff9838') : 'rgba(15, 28, 34, 0.55)'}
        stroke={filled ? '#1a0a06' : 'rgba(220, 210, 190, 0.35)'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
