import { useEffect, useState } from 'react';
import type { WidgetComponentProps } from './types';

function VolumeSpeakerIcon({ level, muted }: { level: number; muted: boolean }) {
  if (muted || level <= 0) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M22 9l-6 6M16 9l6 6" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.16" />
      {level > 1 && <path d="M15.5 8.5a5 5 0 0 1 0 7" />}
      {level >= 55 && <path d="M18.8 5.5a9.5 9.5 0 0 1 0 13" />}
    </svg>
  );
}

export function VolumeWidget({ size, previewMode }: WidgetComponentProps) {
  const [volume, setVolume] = useState(62);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (previewMode) return;
    const unsub = window.islandAPI?.onSystemState?.((st) => {
      if (typeof st?.volumePct === 'number') setVolume(Math.max(0, Math.min(100, Math.round(st.volumePct))));
      if (typeof st?.volumeMuted === 'boolean') setMuted(st.volumeMuted);
    });
    return () => unsub?.();
  }, [previewMode]);

  const effective = muted ? 0 : volume;

  const applyVolume = (next: number) => {
    const v = Math.max(0, Math.min(100, Math.round(next)));
    setVolume(v);
    if (v > 0 && muted) setMuted(false);
    if (!previewMode) window.islandAPI?.setSystemVolume?.(v);
  };

  const handleToggleMute = () => {
    setMuted((m) => !m);
    if (!previewMode) window.islandAPI?.toggleSystemMute?.();
  };

  return (
    <div className={`dw-card dw-vol2 dw-size-${size} ${muted ? 'is-muted' : ''}`}>
      <div className="dw-vol2-top">
        <button
          type="button"
          className={`dw-vol2-icon-btn ${muted ? 'is-muted' : ''}`}
          onClick={handleToggleMute}
          aria-label={muted ? 'Unmute' : 'Mute'}
          title={muted ? 'Unmute' : 'Mute'}
        >
          <VolumeSpeakerIcon level={effective} muted={muted} />
        </button>
        <div className="dw-vol2-readout">
          <span className="dw-vol2-num">{effective}</span>
          <span className="dw-vol2-unit">%</span>
        </div>
      </div>

      <div className="dw-vol2-slider-wrap">
        <div className="dw-vol2-pill-track">
          <div className="dw-vol2-pill-fill" style={{ width: `${effective}%` }} />
          <div className="dw-vol2-ticks" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={effective}
            onChange={(e) => applyVolume(Number(e.target.value))}
            className="dw-vol2-range"
            aria-label="System volume"
          />
        </div>
        <div className="dw-vol2-foot">
          <span>{muted ? 'Muted' : effective === 0 ? 'Silent' : effective >= 75 ? 'Loud' : 'Output'}</span>
          <div className="dw-vol2-steps">
            <button type="button" className="dw-vol2-step" onClick={() => applyVolume(effective - 10)} aria-label="Volume down">−</button>
            <button type="button" className="dw-vol2-step" onClick={() => applyVolume(effective + 10)} aria-label="Volume up">+</button>
          </div>
        </div>
      </div>
    </div>
  );
}
