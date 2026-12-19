import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { WallpaperItem } from '../types';
import '../styles/wallpapers.css';

function adyberMediaUrl(localPath: string): string {
  return `adyber-media://local?path=${encodeURIComponent(localPath)}`;
}

function resolveThumbSrc(item: WallpaperItem): string {
  if (item.source === 'custom' && item.localPath) {
    return adyberMediaUrl(item.localPath);
  }
  if (item.thumbUrl.startsWith('http')) {
    return item.thumbUrl;
  }
  if (item.localPath) {
    return adyberMediaUrl(item.localPath);
  }
  return item.thumbUrl;
}

function resolveFullSrc(item: WallpaperItem): string {
  if (item.localPath) {
    return adyberMediaUrl(item.localPath);
  }
  return item.previewUrl;
}

// Cache preloaded/decoded full-res wallpaper URLs so hovering + reopening feels instant
const decodedFullUrls = new Set<string>();
const inFlightPreloads = new Map<string, Promise<void>>();

function preloadFullImage(url: string): Promise<void> {
  if (!url || decodedFullUrls.has(url)) return Promise.resolve();
  const existing = inFlightPreloads.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const finish = (ok: boolean) => {
      inFlightPreloads.delete(url);
      if (ok) decodedFullUrls.add(url);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true), () => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = url;
  });

  inFlightPreloads.set(url, promise);
  return promise;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function WallpaperPreviewImage({ thumbSrc, fullSrc }: { thumbSrc: string; fullSrc: string }) {
  const needsUpgrade = fullSrc !== thumbSrc;
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() =>
    !needsUpgrade || decodedFullUrls.has(fullSrc) ? fullSrc : null
  );

  useEffect(() => {
    if (!needsUpgrade) {
      setLoadedSrc(fullSrc);
      return;
    }
    if (decodedFullUrls.has(fullSrc)) {
      setLoadedSrc(fullSrc);
      return;
    }
    let cancelled = false;
    setLoadedSrc(null);
    void preloadFullImage(fullSrc).then(() => {
      if (!cancelled && decodedFullUrls.has(fullSrc)) {
        setLoadedSrc(fullSrc);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fullSrc, needsUpgrade]);

  const isFullLoaded = loadedSrc === fullSrc;

  return (
    <>
      <img
        src={thumbSrc}
        alt=""
        className={`wp-modal-media wp-modal-media-thumb ${needsUpgrade && !isFullLoaded ? 'is-loading' : ''}`}
      />
      {needsUpgrade && isFullLoaded && (
        <img
          src={fullSrc}
          alt=""
          className="wp-modal-media wp-modal-media-full is-loaded"
        />
      )}
      {needsUpgrade && (
        <span className={`wp-modal-hd-badge ${isFullLoaded ? 'is-hidden' : ''}`} aria-hidden={isFullLoaded}>
          <span className="wp-modal-hd-spinner" />
          <span>Loading HD…</span>
        </span>
      )}
    </>
  );
}

export function WallpapersSection() {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<WallpaperItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeId, setActiveId] = useState<string>('none');
  const [downloadedItems, setDownloadedItems] = useState<WallpaperItem[]>([]);
  const [previewItem, setPreviewItem] = useState<WallpaperItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const refreshLocalState = useCallback(async () => {
    const state = await window.islandAPI?.getWallpaperState?.();
    if (state) {
      setActiveId(state.activeId || 'none');
      setDownloadedItems(state.items || []);
    }
  }, []);

  useEffect(() => {
    void refreshLocalState();
  }, [refreshLocalState]);

  // Debounced auto-search when user stops typing (no Search button)
  const isDebouncing = query.trim() !== submittedQuery;
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === submittedQuery) return;
    const timer = window.setTimeout(() => {
      setPage(1);
      setSubmittedQuery(trimmed);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [query, submittedQuery]);

  const fetchCatalog = useCallback(async (opts: { q: string; p: number; append: boolean }) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await window.islandAPI?.searchWallpapers?.({
        query: opts.q,
        category: 'all',
        page: opts.p,
      });
      if (reqId !== requestIdRef.current) return;
      if (!res) {
        setError('Wallpaper service unavailable');
        return;
      }
      if (res.error) setError(res.error);
      setItems((prev) => (opts.append ? [...prev, ...res.items] : res.items));
      setHasMore(res.hasMore);
    } catch {
      if (reqId !== requestIdRef.current) return;
      setError('Could not load wallpapers');
    } finally {
      if (reqId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog({ q: submittedQuery, p: page, append: page > 1 });
  }, [submittedQuery, page, fetchCatalog]);

  // Close preview modal with Escape key
  useEffect(() => {
    if (!previewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewItem]);

  const downloadedIds = new Set(downloadedItems.map((it) => it.id));
  const localItemById = new Map(downloadedItems.map((it) => [it.id, it]));

  const handleApplyNone = async () => {
    setBusyId('none');
    try {
      const state = await window.islandAPI?.applyWallpaper?.('none');
      if (state) {
        setActiveId(state.activeId);
        setDownloadedItems(state.items);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDownload = async (item: WallpaperItem, alsoApply: boolean) => {
    setBusyId(item.id);
    setError(null);
    try {
      const saved = await window.islandAPI?.downloadWallpaper?.(item);
      if (!saved) return;
      await refreshLocalState();
      setItems((prev) => prev.map((it) => (it.id === saved.id ? saved : it)));
      if (previewItem?.id === saved.id) setPreviewItem(saved);
      if (alsoApply) {
        const state = await window.islandAPI?.applyWallpaper?.(saved.id);
        if (state) {
          setActiveId(state.activeId);
          setDownloadedItems(state.items);
        }
      }
    } catch {
      setError('Download failed. Please check your internet connection.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApplyExisting = async (item: WallpaperItem) => {
    setBusyId(item.id);
    try {
      const state = await window.islandAPI?.applyWallpaper?.(item.id);
      if (state) {
        setActiveId(state.activeId);
        setDownloadedItems(state.items);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: WallpaperItem) => {
    setBusyId(item.id);
    try {
      const state = await window.islandAPI?.deleteWallpaper?.(item.id);
      if (state) {
        setActiveId(state.activeId);
        setDownloadedItems(state.items);
      }
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, localPath: undefined } : it))
      );
      if (previewItem?.id === item.id) {
        setPreviewItem({ ...item, localPath: undefined });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadCustom = async () => {
    const picked = await window.islandAPI?.pickCustomWallpaper?.();
    if (!picked) return;
    await refreshLocalState();
    const state = await window.islandAPI?.applyWallpaper?.(picked.id);
    if (state) {
      setActiveId(state.activeId);
      setDownloadedItems(state.items);
    }
  };

  const isSearching = loading || isDebouncing;

  return (
    <div key="wallpapers" className="settings-section settings-section-plain">
      <div className="settings-plain-head wp-head-bar">
        <div>
          <h1 className="settings-h1">Wallpapers</h1>
          <p className="settings-head-sub">
            Preview 4K &amp; live video wallpapers, then download only what you want to apply
          </p>
        </div>
        <div className="wp-head-actions">
          {activeId !== 'none' && (
            <button
              type="button"
              className="wp-default-btn"
              disabled={busyId === 'none'}
              onClick={() => void handleApplyNone()}
            >
              {busyId === 'none' ? 'Restoring…' : 'Reset to Default'}
            </button>
          )}
          <button
            type="button"
            className="settings-pill-btn wp-upload-btn"
            onClick={() => void handleUploadCustom()}
          >
            + Upload
          </button>
        </div>
      </div>

      <div className={`wp-search-wrap ${isSearching ? 'is-searching' : ''}`}>
        <svg
          className="wp-search-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="text"
          className="wp-search-input"
          placeholder="Search wallpapers — cyberpunk, mountains, minimal, amoled..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="wp-search-controls">
          {isSearching && <span className="wp-search-spinner" aria-label="Searching" />}
          {query && (
            <button
              type="button"
              className="wp-search-clear-icon"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                setSubmittedQuery('');
                setPage(1);
              }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {error && <div className="wp-error-box">{error}</div>}

      {items.length === 0 && !loading ? (
        <div className="settings-coming-soon-card">
          <div className="settings-coming-soon-title">No Wallpapers Found</div>
          <div className="settings-coming-soon-sub">
            Try a different keyword to discover more wallpapers.
          </div>
        </div>
      ) : (
        <div className="wp-grid">
          {items.map((raw) => {
            const item = localItemById.get(raw.id) ?? raw;
            const isDownloaded = downloadedIds.has(item.id);
            const isActive = activeId === item.id;
            const isBusy = busyId === item.id;
            const sizeLabel = formatBytes(item.fileSizeBytes);
            const thumbSrc = resolveThumbSrc(item);
            const preload = () => {
              if (item.type === 'image') {
                void preloadFullImage(resolveFullSrc(item));
              }
            };
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`wp-card ${isActive ? 'active' : ''}`}
                onMouseEnter={preload}
                onFocus={preload}
                onClick={() => setPreviewItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreviewItem(item);
                  }
                }}
              >
                <div className="wp-thumb-wrap">
                  {item.type === 'video' ? (
                    <video
                      src={item.localPath ? adyberMediaUrl(item.localPath) : item.thumbUrl}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="wp-thumb-media"
                      onMouseEnter={(e) => void e.currentTarget.play().catch(() => {})}
                      onMouseLeave={(e) => {
                        e.currentTarget.pause();
                        e.currentTarget.currentTime = 0;
                      }}
                    />
                  ) : (
                    <img
                      src={thumbSrc}
                      alt=""
                      loading="lazy"
                      className="wp-thumb-media"
                    />
                  )}
                  <span className="wp-res-badge">
                    {item.type === 'video' ? 'LIVE' : item.resolution}
                  </span>

                  {isDownloaded ? (
                    <button
                      type="button"
                      className={`wp-action-link ${isActive ? 'is-applied' : ''}`}
                      disabled={isBusy || isActive}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleApplyExisting(item);
                      }}
                    >
                      {isBusy ? 'Applying...' : isActive ? 'Applied' : 'Apply'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="wp-action-link"
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDownload(item, false);
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>{isBusy ? 'Installing...' : sizeLabel || 'Install'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hasMore && (
        <div className="wp-load-more-wrap">
          <button
            type="button"
            className="settings-pill-btn"
            disabled={loading}
            onClick={() => setPage((p) => p + 1)}
          >
            {loading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}

      {previewItem &&
        createPortal(
          (() => {
            const current = localItemById.get(previewItem.id) ?? previewItem;
            const isDownloaded = downloadedIds.has(current.id);
            const isActive = activeId === current.id;
            const isBusy = busyId === current.id;
            const thumbSrc = resolveThumbSrc(current);
            const fullSrc = resolveFullSrc(current);
            return (
              <div className="wp-modal-backdrop" onClick={() => setPreviewItem(null)}>
                <div className="wp-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="wp-modal-media-wrap">
                    {current.type === 'video' ? (
                      <video
                        src={fullSrc}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="wp-modal-media"
                      />
                    ) : (
                      <WallpaperPreviewImage
                        key={current.id}
                        thumbSrc={thumbSrc}
                        fullSrc={fullSrc}
                      />
                    )}
                  </div>
                  <div className="wp-modal-footer">
                    <div className="wp-modal-sub">
                      {current.type === 'video' ? 'Looping Video Wallpaper' : current.resolution}
                      {current.fileSizeBytes ? ` · ${formatBytes(current.fileSizeBytes)}` : ''}
                      {isDownloaded ? ' · Installed' : ''}
                    </div>
                    <div className="wp-modal-actions">
                      {isDownloaded ? (
                        <>
                          <button
                            type="button"
                            className="settings-reset-btn"
                            disabled={isBusy}
                            onClick={() => void handleDelete(current)}
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            className="settings-pill-btn wp-upload-btn"
                            disabled={isBusy || isActive}
                            onClick={() => void handleApplyExisting(current)}
                          >
                            {isActive ? 'Applied' : isBusy ? 'Applying...' : 'Apply'}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="settings-pill-btn wp-upload-btn"
                          disabled={isBusy}
                          onClick={() => void handleDownload(current, true)}
                        >
                          {isBusy ? 'Installing...' : 'Install & Apply'}
                        </button>
                      )}
                      <button type="button" className="settings-reset-btn" onClick={() => setPreviewItem(null)}>
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div>
  );
}
