import { useEffect, useMemo, useRef, useState } from 'react';
import './styles/music-screen.css';
import type { MediaSessionState } from './types';

type MusicScreenMode = 'lyrics' | 'cover' | 'kinetic';

interface LyricLine {
  timeSec: number;
  text: string;
}

interface KineticWord {
  id: string;
  word: string;
  timeSec: number;
  xVw: number; // viewport-width horizontal offset so short words never overlap
  durSec: number; // speed adapts to the song's word tempo
}

// Clean alternating left/right/center stagger matching the exact 8 reference screenshots
const X_PATTERN_VW = [-7, 7, 0, -9, 6, -4, 8];

function capitalizeFirstLetter(raw: string): string {
  return raw.replace(/([a-zA-Z])/, (ch) => ch.toUpperCase());
}

const STAR_STREAKS = Array.from({ length: 18 }, (_, i) => ({
  angle: (i * 20) + ((i % 3) * 6),
  delay: (i * 0.27).toFixed(2),
  duration: (2.2 + (i % 5) * 0.45).toFixed(2),
  len: 18 + (i % 4) * 14,
}));

function parseLrc(lrc: string): LyricLine[] {
  const out: LyricLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;
  for (const rawLine of lrc.split(/\r?\n/)) {
    const match = rawLine.match(regex);
    if (!match) continue;
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const frac = match[3] ? Number(match[3].padEnd(3, '0')) / 1000 : 0;
    const text = (match[4] || '').trim();
    if (!text) continue;
    out.push({ timeSec: min * 60 + sec + frac, text });
  }
  return out.sort((a, b) => a.timeSec - b.timeSec);
}

function buildKineticWords(lines: LyricLine[]): KineticWord[] {
  const result: KineticWord[] = [];
  let globalIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextTime = i + 1 < lines.length ? lines[i + 1].timeSec : line.timeSec + 3.2;
    const lineDur = Math.max(0.6, Math.min(6.5, nextTime - line.timeSec));
    const tokens = line.text.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    // Weight timing slightly by word length so longer words linger naturally
    const weights = tokens.map((w) => Math.max(1.2, Math.min(5, w.length * 0.5 + 0.8)));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let cursor = line.timeSec;
    for (let j = 0; j < tokens.length; j++) {
      const share = (weights[j] / totalW) * (lineDur * 0.92);
      const durSec = Number(Math.max(1.0, Math.min(2.3, share * 3.1)).toFixed(2));
      const prevTime = result.length > 0 ? result[result.length - 1].timeSec : -1;
      const safeTime = Math.max(prevTime + 0.08, cursor);
      result.push({
        id: `${i}-${j}-${tokens[j]}`,
        word: capitalizeFirstLetter(tokens[j]),
        timeSec: safeTime,
        xVw: X_PATTERN_VW[globalIdx % X_PATTERN_VW.length],
        durSec,
      });
      cursor = safeTime + share;
      globalIdx += 1;
    }
  }
  return result;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatDateHeading(date: Date): string {
  const wd = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date);
  const day = date.getDate();
  const mon = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date);
  const year = date.getFullYear();
  return `${wd}, ${day} ${mon} ${year}`;
}

function formatClock(date: Date): string {
  const parts = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);
  const h = parts.find((p) => p.type === 'hour')?.value ?? String(date.getHours()).padStart(2, '0');
  const m = parts.find((p) => p.type === 'minute')?.value ?? String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function MusicScreenWindow() {
  const [mode, setMode] = useState<MusicScreenMode>('lyrics');
  const [media, setMedia] = useState<MediaSessionState | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [closing, setClosing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsStatus, setLyricsStatus] = useState<'idle' | 'loading' | 'none'>('idle');
  const [hdArtwork, setHdArtwork] = useState<string | null>(null);
  const [optimisticPlaying, setOptimisticPlaying] = useState<boolean | null>(null);
  const [lyricsRefreshTick, setLyricsRefreshTick] = useState(0);
  const [seekPreviewSec, setSeekPreviewSec] = useState<number | null>(null);
  const [lyricOffsetSec, setLyricOffsetSec] = useState(0);
  const [livePosSec, setLivePosSec] = useState(0);
  const syncAnchorRef = useRef<{ basePos: number; syncedAt: number; playing: boolean; trackKey: string }>({
    basePos: 0,
    syncedAt: performance.now(),
    playing: false,
    trackKey: '',
  });
  const lastTrackKeyRef = useRef('');
  const lastArtKeyRef = useRef('');
  const prevModeRef = useRef<MusicScreenMode>(mode);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const maxLineIdxRef = useRef(-1);
  const maxWordIdxRef = useRef(-1);

  useEffect(() => {
    let active = true;
    void window.islandAPI?.getSettings?.().then((s) => {
      if (!active || !s) return;
      if (s.musicScreenMode === 'cover' || s.musicScreenMode === 'lyrics' || s.musicScreenMode === 'kinetic') {
        setMode(s.musicScreenMode);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const unsub = window.islandAPI?.onSystemState?.((st) => {
      const nextMedia = st?.media ?? null;
      setMedia(nextMedia);
      if (nextMedia) {
        const nextTrackKey = `${(nextMedia.title || '').toLowerCase()}__${(nextMedia.artist || '').toLowerCase()}`;
        const nowMs = performance.now();
        const prev = syncAnchorRef.current;
        const estimated =
          prev.playing && prev.trackKey === nextTrackKey
            ? prev.basePos + Math.max(0, (nowMs - prev.syncedAt) / 1000)
            : prev.basePos;
        const incoming = nextMedia.positionSec ?? 0;
        const isTrackChange = prev.trackKey !== nextTrackKey;
        const isSeekOrLargeJump = Math.abs(incoming - estimated) >= 3.5 && incoming !== prev.basePos;

        // Prevent stale 850ms bridge snapshots from pulling lyrics backward
        if (isTrackChange || isSeekOrLargeJump) {
          maxLineIdxRef.current = -1;
          maxWordIdxRef.current = -1;
          syncAnchorRef.current = {
            basePos: incoming,
            syncedAt: nowMs,
            playing: Boolean(nextMedia.isPlaying),
            trackKey: nextTrackKey,
          };
          setLivePosSec(incoming);
        } else if (!prev.playing || incoming > estimated) {
          syncAnchorRef.current = {
            basePos: incoming,
            syncedAt: nowMs,
            playing: Boolean(nextMedia.isPlaying),
            trackKey: nextTrackKey,
          };
          setLivePosSec(incoming);
        } else {
          // Keep smooth monotonic clock forward while still updating play/pause state
          syncAnchorRef.current = {
            basePos: estimated,
            syncedAt: nowMs,
            playing: Boolean(nextMedia.isPlaying),
            trackKey: nextTrackKey,
          };
        }
      }
      setOptimisticPlaying((prev) => {
        if (prev === null) return null;
        return Boolean(nextMedia?.isPlaying) === prev ? null : prev;
      });
    });
    return () => unsub?.();
  }, []);

  // Smooth clock interpolation (50ms in Kinetic mode, 100ms in Lyrics/Cover)
  useEffect(() => {
    const intervalMs = mode === 'kinetic' ? 50 : 100;
    const id = window.setInterval(() => {
      const anchor = syncAnchorRef.current;
      const isPlayingNow = optimisticPlaying !== null ? optimisticPlaying : anchor.playing;
      if (!isPlayingNow) return;
      const elapsed = (performance.now() - anchor.syncedAt) / 1000;
      const maxDur = media?.durationSec ?? Infinity;
      setLivePosSec(Math.min(maxDur, anchor.basePos + Math.max(0, elapsed)));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [optimisticPlaying, media?.durationSec, mode]);

  // Fetch crisp 1200x1200 album art via free iTunes Search API
  useEffect(() => {
    const title = (media?.title || '').trim();
    const artist = (media?.artist || '').trim();
    const key = `${title.toLowerCase()}__${artist.toLowerCase()}`;
    if (!title) {
      setHdArtwork(null);
      lastArtKeyRef.current = '';
      return;
    }
    if (key === lastArtKeyRef.current) return;
    lastArtKeyRef.current = key;
    setHdArtwork(null);

    let cancelled = false;
    const fetchHdArt = async () => {
      try {
        const term = encodeURIComponent(`${artist} ${title}`.trim());
        const res = await fetch(`https://itunes.apple.com/search?term=${term}&entity=song&limit=1`);
        if (!res.ok) return;
        const json = (await res.json()) as { results?: Array<{ artworkUrl100?: string }> };
        const rawUrl = json.results?.[0]?.artworkUrl100;
        if (!cancelled && rawUrl) {
          setHdArtwork(rawUrl.replace(/100x100bb/i, '1200x1200bb'));
        }
      } catch {
        // Fallback to Windows thumbnail
      }
    };
    void fetchHdArt();
    return () => {
      cancelled = true;
    };
  }, [media?.title, media?.artist]);

  // Fetch synced lyrics from free LRCLIB
  useEffect(() => {
    const title = (media?.title || '').trim();
    const artist = (media?.artist || '').trim();
    const key = `${title.toLowerCase()}__${artist.toLowerCase()}`;
    if (!title || (key === lastTrackKeyRef.current && lyricsRefreshTick === 0)) return;
    if (key !== lastTrackKeyRef.current) setLyricOffsetSec(0);
    lastTrackKeyRef.current = key;
    setLyrics([]);
    setLyricsStatus('loading');

    let cancelled = false;
    const fetchLyrics = async () => {
      try {
        const q = new URLSearchParams({ track_name: title });
        if (artist) q.set('artist_name', artist);
        const res = await fetch(`https://lrclib.net/api/search?${q.toString()}`);
        if (!res.ok) throw new Error('lyrics failed');
        const list = (await res.json()) as Array<{ syncedLyrics?: string; plainLyrics?: string }>;
        if (cancelled) return;
        const hit = list.find((it) => it.syncedLyrics) || list.find((it) => it.plainLyrics);
        if (hit?.syncedLyrics) {
          const parsed = parseLrc(hit.syncedLyrics);
          setLyrics(parsed);
          setLyricsStatus(parsed.length > 0 ? 'idle' : 'none');
        } else if (hit?.plainLyrics) {
          const plain = hit.plainLyrics
            .split(/\r?\n/)
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 60)
            .map((text, idx) => ({ timeSec: idx * 4, text }));
          setLyrics(plain);
          setLyricsStatus(plain.length > 0 ? 'idle' : 'none');
        } else {
          setLyricsStatus('none');
        }
      } catch {
        if (!cancelled) setLyricsStatus('none');
      }
    };
    void fetchLyrics();
    return () => {
      cancelled = true;
    };
  }, [media?.title, media?.artist, lyricsRefreshTick]);

  const activeIdx = useMemo(() => {
    if (lyrics.length === 0) return -1;
    const pos = (seekPreviewSec !== null ? seekPreviewSec : livePosSec) + lyricOffsetSec;
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (lyrics[i].timeSec <= pos + 0.12) idx = i;
      else break;
    }
    if (seekPreviewSec === null && idx < maxLineIdxRef.current) {
      return maxLineIdxRef.current;
    }
    maxLineIdxRef.current = idx;
    return idx;
  }, [lyrics, livePosSec, seekPreviewSec, lyricOffsetSec]);

  const kineticWords = useMemo(() => buildKineticWords(lyrics), [lyrics]);

  const activeWordIdx = useMemo(() => {
    if (kineticWords.length === 0) return -1;
    const pos = (seekPreviewSec !== null ? seekPreviewSec : livePosSec) + lyricOffsetSec;
    let idx = 0;
    for (let i = 0; i < kineticWords.length; i++) {
      if (kineticWords[i].timeSec <= pos + 0.08) idx = i;
      else break;
    }
    if (seekPreviewSec === null && idx < maxWordIdxRef.current) {
      return maxWordIdxRef.current;
    }
    maxWordIdxRef.current = idx;
    return idx;
  }, [kineticWords, livePosSec, seekPreviewSec, lyricOffsetSec]);

  useEffect(() => {
    const justEnteredLyrics = mode === 'lyrics' && prevModeRef.current !== 'lyrics';
    prevModeRef.current = mode;
    if (mode !== 'lyrics' || !activeLineRef.current) return;
    if (justEnteredLyrics) {
      window.requestAnimationFrame(() => {
        activeLineRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
      });
    } else {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIdx, mode, lyrics.length]);

  const handleTogglePlay = () => {
    const current = optimisticPlaying !== null ? optimisticPlaying : Boolean(media?.isPlaying);
    setOptimisticPlaying(!current);
    window.islandAPI?.sendMediaCommand?.('media:toggle');
  };

  const handleSyncLyrics = () => {
    if (mode === 'lyrics' && lyrics.length > 0 && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setLyricsRefreshTick((t) => t + 1);
  };

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      window.islandAPI?.closeMusicScreen?.();
    }, 260);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      else if (e.key === '1') setMode('lyrics');
      else if (e.key === '2') setMode('cover');
      else if (e.key === '3') setMode('kinetic');
      else if (e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const switchMode = (next: MusicScreenMode) => {
    setMode(next);
    setMenuOpen(false);
    void window.islandAPI?.saveSettings?.({ musicScreenMode: next });
  };

  const title = media?.title || 'Nothing Playing';
  const artist = media?.artist || 'Start playing music';
  const coverSrc = hdArtwork || media?.thumbnail || null;
  const isPlaying = optimisticPlaying !== null ? optimisticPlaying : Boolean(media?.isPlaying);
  const pos = seekPreviewSec !== null ? seekPreviewSec : livePosSec;
  const dur = media?.durationSec ?? 0;
  const pct = dur > 0 ? Math.max(0, Math.min(100, (pos / dur) * 100)) : 0;

  // 3-word conveyor centered on the voiceover word:
  //   next (above, small below time) -> current (center, 100% sharp) -> prev (below, 50% blur) -> exit (fades out)
  const visibleKineticWords = useMemo(() => {
    if (activeWordIdx < 0) return [];
    const start = Math.max(0, activeWordIdx - 2);
    const end = Math.min(kineticWords.length - 1, activeWordIdx + 1);
    const out: Array<KineticWord & { role: 'next' | 'current' | 'prev' | 'exit' }> = [];
    for (let i = start; i <= end; i++) {
      const diff = i - activeWordIdx;
      const role = diff === 1 ? 'next' : diff === 0 ? 'current' : diff === -1 ? 'prev' : 'exit';
      out.push({ ...kineticWords[i], role });
    }
    return out;
  }, [kineticWords, activeWordIdx]);

  return (
    <div className={`ms-root mode-${mode} ${closing ? 'is-closing' : ''}`}>
      {/* Fullscreen ambient artwork backdrop */}
      {coverSrc ? (
        <img
          src={coverSrc}
          alt=""
          className={`ms-bg-img ${mode === 'kinetic' ? 'is-kinetic-bg' : mode === 'lyrics' ? 'is-blurred' : 'is-vivid'}`}
          aria-hidden="true"
        />
      ) : (
        <div className="ms-bg-fallback" aria-hidden="true" />
      )}
      <div className={`ms-bg-scrim ${mode === 'cover' ? 'is-light' : 'is-heavy'}`} aria-hidden="true" />

      {/* Kinetic mode atmospheric layers: traveling flame border + outward warp streaks */}
      {mode === 'kinetic' && (
        <>
          <svg className="ms-kinetic-flame-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <rect className="ms-flame-aura" x="0" y="0" width="100" height="100" fill="none" pathLength="100" />
            <rect className="ms-flame-glow" x="0" y="0" width="100" height="100" fill="none" pathLength="100" />
            <rect className="ms-flame-core" x="0" y="0" width="100" height="100" fill="none" pathLength="100" />
          </svg>
          <div className="ms-kinetic-stars" aria-hidden="true">
            {STAR_STREAKS.map((st, i) => (
              <span
                key={i}
                className="ms-kinetic-star"
                style={{
                  transform: `rotate(${st.angle}deg)`,
                  animationDelay: `${st.delay}s`,
                  animationDuration: `${st.duration}s`,
                }}
              >
                <i style={{ width: `${st.len}px` }} />
              </span>
            ))}
          </div>
        </>
      )}

      {/* Top-left collapsible menu (hidden icons until expanded) */}
      <div className={`ms-left-controls ${menuOpen ? 'is-open' : ''}`}>
        <button
          type="button"
          className={`ms-ctrl-btn ms-menu-toggle ${menuOpen ? 'active' : ''}`}
          onClick={() => setMenuOpen((o) => !o)}
          title={menuOpen ? 'Hide menu' : 'Menu'}
          aria-label={menuOpen ? 'Hide menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>

        <div className="ms-left-drawer" aria-hidden={!menuOpen}>
          <button
            type="button"
            className="ms-ctrl-btn"
            onClick={handleClose}
            title="Exit Music Screen (Esc)"
            aria-label="Exit Music Screen"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>

          <button
            type="button"
            className={`ms-ctrl-btn ${mode === 'lyrics' ? 'active' : ''}`}
            onClick={() => switchMode('lyrics')}
            title="Lyrics mode (1)"
            aria-label="Lyrics mode"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h12M4 18h8" />
            </svg>
          </button>

          <button
            type="button"
            className={`ms-ctrl-btn ${mode === 'cover' ? 'active' : ''}`}
            onClick={() => switchMode('cover')}
            title="Cover mode (2)"
            aria-label="Cover mode"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="3.5" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>

          <button
            type="button"
            className={`ms-ctrl-btn ${mode === 'kinetic' ? 'active' : ''}`}
            onClick={() => switchMode('kinetic')}
            title="Kinetic word mode (3)"
            aria-label="Kinetic word mode"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19 9.5 5h1L16 19" />
              <path d="M6.2 14h7.6" />
              <path d="M18 11.5c1 0 2 .6 2 2s-.9 2-2 2-2-.6-2-2 .9-2 2-2Z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Top-center clock with full weekday/date/year underneath */}
      <header className="ms-clock-head">
        <div className="ms-clock">{formatClock(now)}</div>
        <div className="ms-date">{formatDateHeading(now)}</div>
      </header>

      {/* Mode 3: Fullscreen 3D Kinetic Word-by-Word Stage (NO cover card) */}
      {mode === 'kinetic' ? (
        <main className="ms-kinetic-stage">
          {lyricsStatus === 'loading' ? (
            <div className="ms-kinetic-empty">Loading lyrics…</div>
          ) : visibleKineticWords.length === 0 ? (
            <div className="ms-kinetic-empty">
              {media?.title ? 'Waiting for lyrics…' : 'Start playing music'}
            </div>
          ) : (
            <div className="ms-kinetic-field">
              {visibleKineticWords.map((item) => (
                <div
                  key={item.id}
                  className={`ms-kword role-${item.role}`}
                  style={
                    {
                      '--kx': `${item.xVw}vw`,
                    } as React.CSSProperties
                  }
                >
                  {item.word}
                </div>
              ))}
            </div>
          )}

          {/* Tiny floating corner art toggle just like the reference reel */}
          <button
            type="button"
            className="ms-kinetic-mini-art"
            onClick={handleTogglePlay}
            title={isPlaying ? 'Pause' : 'Play'}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {coverSrc ? (
              <img src={coverSrc} alt={title} />
            ) : (
              <span className="ms-kinetic-mini-dot" />
            )}
          </button>
        </main>
      ) : (
        /* Modes 1 & 2: Lyrics Split & Cover Focus */
        <main className={`ms-stage ${mode === 'lyrics' ? 'is-lyrics' : 'is-cover'}`}>
          <section className="ms-cover-col">
            <div className="ms-cover-frame">
              {coverSrc ? (
                <img src={coverSrc} alt={title} className="ms-cover-img" />
              ) : (
                <div className="ms-cover-fallback">
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18V6l11-2v12" />
                    <circle cx="6.5" cy="18" r="2.5" fill="rgba(255,255,255,0.2)" />
                    <circle cx="17.5" cy="16" r="2.5" fill="rgba(255,255,255,0.2)" />
                  </svg>
                </div>
              )}

              <div className="ms-cover-top-meta">
                <div className="ms-cover-title">{title}</div>
                <div className="ms-cover-artist">{artist}</div>
              </div>
            </div>

            <div className="ms-bare-controls">
              <div className="ms-player-progress">
                <div className="ms-player-track-wrap">
                  <div className="ms-player-track">
                    <div className="ms-player-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="ms-player-thumb" style={{ left: `${pct}%` }} aria-hidden="true" />
                  <input
                    type="range"
                    className="ms-player-seek"
                    min={0}
                    max={Math.max(1, Math.floor(dur))}
                    step={1}
                    value={Math.min(Math.floor(pos), Math.max(1, Math.floor(dur)))}
                    disabled={dur <= 0}
                    onInput={(e) => {
                      const nextSec = Number((e.target as HTMLInputElement).value);
                      setSeekPreviewSec(nextSec);
                    }}
                    onChange={(e) => {
                      const nextSec = Number(e.target.value);
                      maxLineIdxRef.current = -1;
                      maxWordIdxRef.current = -1;
                      syncAnchorRef.current = {
                        basePos: nextSec,
                        syncedAt: performance.now(),
                        playing: isPlaying,
                        trackKey: syncAnchorRef.current.trackKey,
                      };
                      setLivePosSec(nextSec);
                      setSeekPreviewSec(null);
                      window.islandAPI?.sendMediaCommand?.(`media:seek:${nextSec}`);
                    }}
                    aria-label="Seek position"
                  />
                </div>
                <div className="ms-player-times">
                  <span>{formatTime(pos)}</span>
                  <span>{formatTime(dur)}</span>
                </div>
              </div>

              <div className="ms-player-buttons">
                <button
                  type="button"
                  className="ms-pb-btn"
                  onClick={() => window.islandAPI?.sendMediaCommand?.('media:prev')}
                  aria-label="Previous"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 6h2.2v12H6zm3.5 6 8.5 6V6z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="ms-pb-btn ms-pb-play"
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4.5" width="4.4" height="15" rx="1.3" />
                      <rect x="13.6" y="4.5" width="4.4" height="15" rx="1.3" />
                    </svg>
                  ) : (
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 3 }}>
                      <path d="M7 4.5v15l12-7.5z" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  className="ms-pb-btn"
                  onClick={() => window.islandAPI?.sendMediaCommand?.('media:next')}
                  aria-label="Next"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M15.8 6H18v12h-2.2zM6 18l8.5-6L6 6z" />
                  </svg>
                </button>
              </div>
            </div>
          </section>

          <section className={`ms-lyrics-col ${mode === 'lyrics' ? 'is-open' : ''}`} aria-hidden={mode !== 'lyrics'}>
            <div className="ms-lyrics-toolbar">
              <button
                type="button"
                className="ms-offset-btn"
                onClick={() => setLyricOffsetSec((v) => Number((v - 0.2).toFixed(1)))}
                title="Lyrics 0.2s earlier"
                aria-label="Lyrics earlier"
              >
                −
              </button>
              <button
                type="button"
                className="ms-lyrics-sync-btn"
                onClick={handleSyncLyrics}
                title="Re-sync lyrics"
                aria-label="Re-sync lyrics"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
                <span>{lyricOffsetSec === 0 ? 'Sync' : `${lyricOffsetSec > 0 ? '+' : ''}${lyricOffsetSec.toFixed(1)}s`}</span>
              </button>
              <button
                type="button"
                className="ms-offset-btn"
                onClick={() => setLyricOffsetSec((v) => Number((v + 0.2).toFixed(1)))}
                title="Lyrics 0.2s later"
                aria-label="Lyrics later"
              >
                +
              </button>
            </div>

            {lyricsStatus === 'loading' ? (
              <div className="ms-lyrics-empty">Loading lyrics…</div>
            ) : lyrics.length === 0 ? (
              <div className="ms-lyrics-empty">No synced lyrics found for this track</div>
            ) : (
              <div className="ms-lyrics-scroll">
                {lyrics.map((line, idx) => {
                  const isActive = idx === activeIdx;
                  const dist = Math.abs(idx - activeIdx);
                  return (
                    <div
                      key={`${idx}-${line.timeSec}`}
                      ref={isActive ? activeLineRef : undefined}
                      className={`ms-lyric-line ${isActive ? 'active' : ''} ${dist === 1 ? 'near' : ''}`}
                    >
                      {line.text}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}
