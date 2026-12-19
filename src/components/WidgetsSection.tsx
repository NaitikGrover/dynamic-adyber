import { useEffect, useMemo, useState } from 'react';
import '../styles/widgets.css';
import {
  WIDGET_COMPONENT_MAP,
  WIDGET_DEFINITIONS,
  mergeWithDefaults,
  type WidgetConfig,
  type WidgetId,
  type WidgetSize,
} from './widgets';

const SHAPE_OPTIONS: { id: WidgetSize; title: string; w: number; h: number }[] = [
  { id: 'small', title: 'Square', w: 9, h: 9 },
  { id: 'medium', title: 'Medium', w: 13, h: 9 },
  { id: 'wide', title: 'Wide', w: 17, h: 9 },
];

export function WidgetsSection() {
  const [configs, setConfigs] = useState<Record<WidgetId, WidgetConfig>>(() => mergeWithDefaults(undefined));
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await window.islandAPI?.getWidgetConfigs?.();
        if (active && Array.isArray(res)) {
          setConfigs(mergeWithDefaults(res));
        }
      } catch {
        // Keep clean defaults
      }
    };
    void load();

    const unsub = window.islandAPI?.onWidgetsUpdated?.((state) => {
      if (!active || !Array.isArray(state?.configs)) return;
      setConfigs(mergeWithDefaults(state.configs));
    });

    return () => {
      active = false;
      unsub?.();
    };
  }, []);

  const updateConfig = async (id: WidgetId, patch: Partial<WidgetConfig>) => {
    const nextCfg: WidgetConfig = { ...configs[id], ...patch, id };
    setConfigs((prev) => ({ ...prev, [id]: nextCfg }));
    try {
      const updated = await window.islandAPI?.saveWidgetConfig?.({ id, ...patch });
      if (Array.isArray(updated)) setConfigs(mergeWithDefaults(updated));
    } catch {
      // Optimistic state kept
    }
  };

  const toggleInstall = async (id: WidgetId) => {
    const nextEnabled = !configs[id].enabled;
    setConfigs((prev) => ({
      ...prev,
      [id]: { ...prev[id], enabled: nextEnabled, pinned: nextEnabled },
    }));
    try {
      const updated = await window.islandAPI?.toggleDesktopWidget?.(id, nextEnabled);
      if (Array.isArray(updated)) setConfigs(mergeWithDefaults(updated));
    } catch {
      // Optimistic state kept
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WIDGET_DEFINITIONS;
    return WIDGET_DEFINITIONS.filter(
      (def) =>
        def.title.toLowerCase().includes(q) ||
        def.description.toLowerCase().includes(q) ||
        def.keywords.some((k) => k.includes(q))
    );
  }, [query]);

  const installedCount = WIDGET_DEFINITIONS.filter((d) => configs[d.id]?.enabled).length;

  return (
    <div className="ws-root">
      <div className="ws-topbar">
        <div className="ws-title-row">
          <h2 className="ws-title">Widgets</h2>
          {installedCount > 0 && <span className="ws-count-pill">{installedCount} active</span>}
        </div>

        <div className="ws-search-wrap">
          <svg className="ws-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            className="ws-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search widgets..."
            aria-label="Search widgets"
          />
          {query && (
            <button
              type="button"
              className="ws-search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ws-empty">No widgets match “{query}”</div>
      ) : (
        <div className="ws-bento">
          {filtered.map((def) => {
            const cfg = configs[def.id] || def.defaultConfig;
            const WidgetComp = WIDGET_COMPONENT_MAP[def.id];
            const isInstalled = Boolean(cfg.enabled);
            const previewSize: WidgetSize =
              def.bentoSpan === 'wide' || def.bentoSpan === 'med' ? 'wide' : 'small';

            return (
              <div
                key={def.id}
                className={`ws-tile span-${def.bentoSpan} ${def.id === 'weather' ? 'ws-tile-weather' : ''} ${isInstalled ? 'is-installed' : ''}`}
                aria-label={def.title}
              >
                <WidgetComp size={previewSize} config={cfg} previewMode />

                <div className="ws-shape-seg-vert" role="group" aria-label={`${def.title} shape`}>
                  {SHAPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ws-shape-btn ${cfg.size === opt.id ? 'active' : ''}`}
                      onClick={() => void updateConfig(def.id, { size: opt.id })}
                      title={opt.title}
                      aria-label={opt.title}
                    >
                      <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
                        <rect
                          x={(20 - opt.w) / 2}
                          y={(14 - opt.h) / 2}
                          width={opt.w}
                          height={opt.h}
                          rx="2.4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                      </svg>
                    </button>
                  ))}
                </div>

                <div className="ws-install-corner">
                  <button
                    type="button"
                    className={`ws-install-btn ${isInstalled ? 'installed' : ''}`}
                    onClick={() => void toggleInstall(def.id)}
                  >
                    {isInstalled ? 'Installed' : 'Install'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
