import { AnimatedEyes, type EyeMood } from './AnimatedEyes';
import type { CharacterId, CustomAvatarConfig } from '../types';

function SleepyZzz({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="avatar-zzz-group" aria-hidden="true">
      <span className="avatar-z z1">z</span>
      <span className="avatar-z z2">Z</span>
      <span className="avatar-z z3">z</span>
    </span>
  );
}

function GrokEyes({
  mood,
  cx1 = 13.5,
  cx2 = 22.5,
  cy = 18,
  color = '#0b0c10',
  horizontal = false,
}: {
  mood: EyeMood;
  cx1?: number;
  cx2?: number;
  cy?: number;
  color?: string;
  horizontal?: boolean;
}) {
  if (mood === 'happy') {
    return (
      <>
        <path d={`M ${cx1 - 2.4} ${cy + 1} A 2.4 2.4 0 0 1 ${cx1 + 2.4} ${cy + 1} Z`} fill={color} />
        <path d={`M ${cx2 - 2.4} ${cy + 1} A 2.4 2.4 0 0 1 ${cx2 + 2.4} ${cy + 1} Z`} fill={color} />
      </>
    );
  }
  if (mood === 'sad') {
    return (
      <>
        <path d={`M ${cx1 - 2.4} ${cy - 1} A 2.4 2.4 0 0 0 ${cx1 + 2.4} ${cy - 1} Z`} fill={color} />
        <path d={`M ${cx2 - 2.4} ${cy - 1} A 2.4 2.4 0 0 0 ${cx2 + 2.4} ${cy - 1} Z`} fill={color} />
      </>
    );
  }
  if (mood === 'sleepy') {
    return (
      <>
        <rect x={cx1 - 2.3} y={cy - 0.7} width="4.6" height="1.5" rx="0.75" fill={color} />
        <rect x={cx2 - 2.3} y={cy - 0.7} width="4.6" height="1.5" rx="0.75" fill={color} />
      </>
    );
  }
  if (mood === 'angry') {
    return (
      <>
        <line x1={cx1 - 2.2} y1={cy - 1.8} x2={cx1 + 2.2} y2={cy + 0.8} stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        <line x1={cx2 + 2.2} y1={cy - 1.8} x2={cx2 - 2.2} y2={cy + 0.8} stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      </>
    );
  }
  if (horizontal) {
    return (
      <>
        <rect x={cx1 - 2.3} y={cy - 1.3} width="4.6" height="2.6" rx="1.3" fill={color} />
        <rect x={cx2 - 2.3} y={cy - 1.3} width="4.6" height="2.6" rx="1.3" fill={color} />
      </>
    );
  }
  return (
    <>
      <rect x={cx1 - 1.7} y={cy - 3.2} width="3.4" height="6.4" rx="1.7" fill={color} />
      <rect x={cx2 - 1.7} y={cy - 3.2} width="3.4" height="6.4" rx="1.7" fill={color} />
    </>
  );
}

export function IslandAvatar({
  character,
  mood = 'normal',
  trackCursor = true,
  size = 10,
  customAvatar,
}: {
  character: CharacterId;
  mood?: EyeMood;
  trackCursor?: boolean;
  size?: number;
  customAvatar?: CustomAvatarConfig;
}) {
  if (character === 'none') return null;

  if (character === 'eyes' || character === 'legs' || character === 'tail') {
    return (
      <span className={`avatar-eyes-wrap mood-${mood}`}>
        <AnimatedEyes mood={mood} size={size} trackCursor={trackCursor} />
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // Claude Code pixel-art mascot
  if (character === 'claude') {
    return (
      <span className={`avatar-claude mood-${mood}`} aria-hidden="true">
        <svg width="21" height="17" viewBox="0 0 24 20" className="avatar-claude-svg" shapeRendering="crispEdges">
          {/* Body */}
          <rect x="4" y="2" width="16" height="11" fill="#D97757" />
          <rect x="2" y="5" width="2" height="5" fill="#D97757" />
          <rect x="20" y="5" width="2" height="5" fill="#D97757" />
          {/* 4 pixel legs */}
          <rect x="5" y="13" width="2" height="4" fill="#D97757" />
          <rect x="9" y="13" width="2" height="4" fill="#D97757" />
          <rect x="13" y="13" width="2" height="4" fill="#D97757" />
          <rect x="17" y="13" width="2" height="4" fill="#D97757" />
          {/* Pixel eyes */}
          {mood === 'sleepy' ? (
            <>
              <rect x="7" y="7" width="3" height="1" fill="#18120e" />
              <rect x="14" y="7" width="3" height="1" fill="#18120e" />
            </>
          ) : mood === 'happy' ? (
            <>
              <rect x="7" y="6" width="3" height="1.5" fill="#18120e" />
              <rect x="14" y="6" width="3" height="1.5" fill="#18120e" />
            </>
          ) : mood === 'sad' ? (
            <>
              <rect x="7" y="8" width="3" height="1.5" fill="#18120e" />
              <rect x="14" y="8" width="3" height="1.5" fill="#18120e" />
            </>
          ) : (
            <>
              <rect x="7" y="5" width="2.2" height="3.5" fill="#18120e" />
              <rect x="14.8" y="5" width="2.2" height="3.5" fill="#18120e" />
            </>
          )}
        </svg>
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // 1. Grok Orange Cloud
  if (character === 'grok-cloud') {
    return (
      <span className={`avatar-grokbot mood-${mood}`} aria-hidden="true">
        <svg width="24" height="18" viewBox="0 0 40 30" className="avatar-grokbot-svg">
          <path
            d="M11 25h18a7 7 0 0 0 1.4-13.85A8.5 8.5 0 0 0 14.1 8.4 6.8 6.8 0 0 0 4.5 14.6a6.2 6.2 0 0 0 6.5 10.4Z"
            fill="#FF6B00"
          />
          <GrokEyes mood={mood} cx1={15.5} cx2={23.5} cy={17} color="#160c04" horizontal />
        </svg>
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // 2. Grok Purple Blob
  if (character === 'grok-blob') {
    return (
      <span className={`avatar-grokbot mood-${mood}`} aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 36 36" className="avatar-grokbot-svg">
          <path
            d="M17 4C23 4 31 11 31 20c0 7.5-5.8 12-13.2 12C10.2 32 6 26.8 6 20.4 6 13.4 11.4 4 17 4Z"
            fill="#9B6BFF"
          />
          <GrokEyes mood={mood} cx1={20.5} cx2={26.5} cy={17.5} color="#150d26" />
        </svg>
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // 3. Grok Dark Shadow Orb
  if (character === 'grok-shadow' || character === 'grokbot') {
    return (
      <span className={`avatar-grokbot mood-${mood}`} aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 36 36" className="avatar-grokbot-svg">
          <circle cx="18" cy="18" r="14.5" fill="#07080c" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <GrokEyes mood={mood} cx1={14} cx2={21} cy={17} color="#6b7280" />
        </svg>
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // 4. Grok Emerald Hexagon
  if (character === 'grok-hex') {
    return (
      <span className={`avatar-grokbot mood-${mood}`} aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 36 36" className="avatar-grokbot-svg">
          <path
            d="M16.2 4.5a4 4 0 0 1 3.8-.1l8.5 4.7a4 4 0 0 1 2 3.4l.2 9.7a4 4 0 0 1-1.9 3.5l-8.4 5a4 4 0 0 1-3.9.1l-8.5-4.7a4 4 0 0 1-2-3.4l-.2-9.7a4 4 0 0 1 1.9-3.5Z"
            fill="#00C472"
            transform="rotate(-10 18 18)"
          />
          <GrokEyes mood={mood} cx1={14.5} cx2={21.5} cy={18} color="#042416" />
        </svg>
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // 5. Grok Blue Squircle
  if (character === 'grok-pill') {
    return (
      <span className={`avatar-grokbot mood-${mood}`} aria-hidden="true">
        <svg width="21" height="19" viewBox="0 0 38 34" className="avatar-grokbot-svg">
          <rect x="3" y="3" width="32" height="28" rx="12" fill="#1A8CFF" />
          <GrokEyes mood={mood} cx1={15} cx2={23} cy={17} color="#061930" />
        </svg>
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  // Custom Uploaded Avatar
  if (character === 'custom') {
    const imgUrl = customAvatar?.sameForAll
      ? customAvatar?.images?.normal
      : customAvatar?.images?.[mood] || customAvatar?.images?.normal;
    if (!imgUrl) {
      return <AnimatedEyes mood={mood} size={size} trackCursor={trackCursor} />;
    }
    return (
      <span className={`avatar-custom mood-${mood}`}>
        <img className="avatar-custom-img" src={imgUrl} alt="" />
        <SleepyZzz show={mood === 'sleepy'} />
      </span>
    );
  }

  return (
    <span className={`avatar-eyes-wrap mood-${mood}`}>
      <AnimatedEyes mood={mood} size={size} trackCursor={trackCursor} />
      <SleepyZzz show={mood === 'sleepy'} />
    </span>
  );
}
