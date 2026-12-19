import { useEffect, useState } from 'react';
import type { MediaSessionState } from '../../types';
import type { WidgetComponentProps } from './types';

const DEMO_MEDIA: MediaSessionState = {
  title: 'Missing U',
  artist: 'Sylvie',
  sourceApp: 'Spotify',
  isPlaying: true,
  positionSec: 80,
  durationSec: 161,
  thumbnail: null,
};

const WAVE_HEIGHTS = [32, 52, 74, 46, 92, 62, 100, 70, 88, 48, 82, 58, 96, 64, 44, 68, 38];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MusicWidget({ size, previewMode }: WidgetComponentProps) {
  const [media, setMedia] = useState<MediaSessionState | null>(previewMode ? DEMO_MEDIA : null);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (previewMode) return;
    const unsub = window.islandAPI?.onSystemState?.((st) => {
      setMedia(st?.media ?? null);
    });
    return () => unsub?.();
  }, [previewMode]);

  const title = media?.title || 'Nothing Playing';
  const artist = media?.artist || 'Play audio to control';
  const isPlaying = Boolean(media?.isPlaying);
  const positionSec = media?.positionSec ?? 0;
  const durationSec = media?.durationSec ?? 0;
  const progressPct =
    durationSec > 0 ? Math.max(0, Math.min(100, (positionSec / durationSec) * 100)) : 0;

  const send = (cmd: string) => {
    if (!previewMode) window.islandAPI?.sendMediaCommand?.(cmd);
  };

  return (
    <div className={`dw-card dw-player dw-size-${size} ${isPlaying ? 'is-playing' : ''}`}>
      {media?.thumbnail ? (
        <img src={media.thumbnail} alt="" className="dw-player-bg" aria-hidden="true" />
      ) : (
        <div className="dw-player-bg-fallback" aria-hidden="true" />
      )}
      <div className="dw-player-scrim" aria-hidden="true" />

      <div className="dw-player-content">
        <div className="dw-player-top">
          <div className={`dw-player-wave ${isPlaying ? 'is-active' : ''}`} aria-hidden="true">
            {WAVE_HEIGHTS.map((h, i) => (
              <span
                key={i}
                className="dw-player-wave-bar"
                style={{
                  height: `${h}%`,
                  animationDelay: `${(i * 0.08).toFixed(2)}s`,
                  animationDuration: `${(0.75 + (i % 4) * 0.16).toFixed(2)}s`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="dw-player-bottom">
          <div className="dw-player-meta-row">
            <div className="dw-player-meta">
              <div className="dw-player-artist">{artist}</div>
              <div className="dw-player-title">{title}</div>
            </div>
            <button
              type="button"
              className={`dw-player-heart ${liked ? 'is-liked' : ''}`}
              onClick={() => setLiked((v) => !v)}
              aria-label={liked ? 'Remove from favorites' : 'Add to favorites'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={liked ? '#ff5e7e' : 'none'} stroke={liked ? '#ff5e7e' : 'currentColor'} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
              </svg>
            </button>
          </div>

          <div className="dw-player-progress">
            <div className="dw-player-track">
              <div className="dw-player-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="dw-player-times">
              <span>{formatTime(positionSec)}</span>
              <span>{formatTime(durationSec)}</span>
            </div>
          </div>

          <div className="dw-player-controls">
            <button
              type="button"
              className="dw-player-skip"
              onClick={() => send('media:prev')}
              aria-label="Previous track"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <rect x="5" y="5" width="2.2" height="14" rx="1" />
                <path d="M18.5 5.8v12.4a.6.6 0 0 1-.95.48L9.2 12.48a.6.6 0 0 1 0-.96l8.35-6.2a.6.6 0 0 1 .95.48Z" />
              </svg>
            </button>

            <button
              type="button"
              className="dw-player-toggle"
              onClick={() => send('media:toggle')}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4.5" width="4.5" height="15" rx="1.4" />
                  <rect x="13.5" y="4.5" width="4.5" height="15" rx="1.4" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 2 }}>
                  <path d="M6.8 4.8v14.4a.8.8 0 0 0 1.24.67l10.6-7.2a.8.8 0 0 0 0-1.34L8.04 4.13a.8.8 0 0 0-1.24.67Z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="dw-player-skip"
              onClick={() => send('media:next')}
              aria-label="Next track"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <rect x="16.8" y="5" width="2.2" height="14" rx="1" />
                <path d="M5.5 5.8v12.4a.6.6 0 0 0 .95.48l8.35-6.2a.6.6 0 0 0 0-.96l-8.35-6.2a.6.6 0 0 0-.95.48Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
