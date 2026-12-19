import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { WidgetComponentProps } from './types';

type Mood = 'curious' | 'happy' | 'surprised' | 'sleepy';

const MOOD_GLOW: Record<Mood, string> = {
  curious: 'rgba(124, 176, 255, 0.2)',
  happy: 'rgba(50, 213, 131, 0.2)',
  surprised: 'rgba(253, 176, 34, 0.2)',
  sleepy: 'rgba(167, 139, 250, 0.18)',
};

export function PetWidget({ size, previewMode }: WidgetComponentProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [mood, setMood] = useState<Mood>('curious');
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [bounce, setBounce] = useState(false);

  useEffect(() => {
    let timeoutId: number;
    const scheduleBlink = () => {
      const delay = 2500 + Math.random() * 3200;
      timeoutId = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (previewMode) return;
    const onMove = (e: MouseEvent) => {
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 180));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 180));
      setOffset({ x: dx * 7, y: dy * 5 });
    };
    window.addEventListener('mousemove', onMove);
    const unsub = window.islandAPI?.onCursorMove?.(({ dx, dy }) => {
      setOffset({ x: Math.max(-7, Math.min(7, dx * 7)), y: Math.max(-5, Math.min(5, dy * 5)) });
    });
    return () => {
      window.removeEventListener('mousemove', onMove);
      unsub?.();
    };
  }, [previewMode]);

  const handleTap = () => {
    const order: Mood[] = ['curious', 'happy', 'surprised', 'sleepy'];
    setMood((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    setBounce(true);
    window.setTimeout(() => setBounce(false), 260);
  };

  const style = { '--pet-glow': MOOD_GLOW[mood] } as CSSProperties;

  const renderEye = (cx: number) => {
    const cy = 44;
    if (blink) {
      return <line key={cx} x1={cx - 16} y1={cy} x2={cx + 16} y2={cy} stroke="#f4f7ff" strokeWidth="6" strokeLinecap="round" />;
    }
    if (mood === 'happy') {
      return <path key={cx} d={`M ${cx - 16} ${cy + 8} Q ${cx} ${cy - 18} ${cx + 16} ${cy + 8}`} fill="none" stroke="#f4f7ff" strokeWidth="7" strokeLinecap="round" />;
    }
    if (mood === 'sleepy') {
      return <path key={cx} d={`M ${cx - 16} ${cy - 2} Q ${cx} ${cy + 14} ${cx + 16} ${cy - 2}`} fill="none" stroke="rgba(225, 232, 255, 0.85)" strokeWidth="6.5" strokeLinecap="round" />;
    }
    const rx = mood === 'surprised' ? 16 : 14;
    const ry = mood === 'surprised' ? 21 : 18;
    const px = cx + offset.x * 0.65;
    const py = cy + offset.y * 0.6;
    return (
      <g key={cx}>
        <ellipse cx={cx + offset.x * 0.3} cy={cy + offset.y * 0.25} rx={rx} ry={ry} fill="#f4f7ff" />
        <circle cx={px} cy={py} r={mood === 'surprised' ? 5.5 : 6.5} fill="#12141c" />
        <circle cx={px - 2.4} cy={py - 2.6} r="2.2" fill="rgba(255,255,255,0.9)" />
      </g>
    );
  };

  return (
    <div
      ref={cardRef}
      style={style}
      className={`dw-card dw-pet dw-size-${size}`}
      onClick={handleTap}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleTap();
      }}
      aria-label="Companion"
    >
      <div className="dw-pet-stage">
        <div className={`dw-pet-svg-wrap ${bounce ? 'bounce' : ''}`}>
          <svg width="132" height="82" viewBox="0 0 140 86" aria-hidden="true">
            {renderEye(44)}
            {renderEye(96)}
          </svg>
        </div>
      </div>
    </div>
  );
}
