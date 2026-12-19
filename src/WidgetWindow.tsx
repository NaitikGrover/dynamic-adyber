import { useEffect, useState, type MouseEvent } from 'react';
import './styles/widgets.css';
import {
  WIDGET_COMPONENT_MAP,
  getWidgetDefinition,
  mergeWithDefaults,
  type WidgetConfig,
  type WidgetId,
} from './components/widgets';

function resolveWidgetId(propId?: string): WidgetId {
  if (propId && propId in WIDGET_COMPONENT_MAP) return propId as WidgetId;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('id') || 'clock';
  return raw in WIDGET_COMPONENT_MAP ? (raw as WidgetId) : 'clock';
}

export interface WidgetWindowProps {
  widgetId?: string;
}

export function WidgetWindow({ widgetId }: WidgetWindowProps = {}) {
  const id = resolveWidgetId(widgetId);
  const def = getWidgetDefinition(id);
  const [config, setConfig] = useState<WidgetConfig>(() => ({ ...def.defaultConfig, enabled: true, pinned: true }));
  const [refreshToken, setRefreshToken] = useState(0);
  const [selected, setSelected] = useState(false);
  const [configuring, setConfiguring] = useState(false);

  useEffect(() => {
    const rootEl = document.getElementById('root');
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevBodyMargin = document.body.style.margin;
    const prevBodyPadding = document.body.style.padding;
    const prevRootBg = rootEl?.style.background ?? '';
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';
    if (rootEl) rootEl.style.background = 'transparent';

    let active = true;
    const load = async () => {
      try {
        const res = await window.islandAPI?.getWidgetConfigs?.();
        if (active && Array.isArray(res)) {
          const merged = mergeWithDefaults(res);
          if (merged[id]) setConfig(merged[id]);
        }
      } catch {
        // Use default widget config
      }
    };
    void load();

    const unsub = window.islandAPI?.onWidgetsUpdated?.((state) => {
      if (!active || !Array.isArray(state?.configs)) return;
      const merged = mergeWithDefaults(state.configs);
      if (merged[id]) setConfig(merged[id]);
    });

    const unsubRefresh = window.islandAPI?.onWidgetRefresh?.((targetId) => {
      if (active && targetId === id) setRefreshToken((n) => n + 1);
    });

    const unsubSelect = window.islandAPI?.onWidgetSelectMode?.((payload) => {
      if (active && payload?.id === id) setSelected(Boolean(payload.selected));
    });

    const unsubConfigure = window.islandAPI?.onWidgetConfigure?.((targetId) => {
      if (active && targetId === id) setConfiguring(true);
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelected(false);
        setConfiguring(false);
        window.islandAPI?.clearWidgetSelectMode?.(id);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      active = false;
      unsub?.();
      unsubRefresh?.();
      unsubSelect?.();
      unsubConfigure?.();
      window.removeEventListener('keydown', onKeyDown);
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.margin = prevBodyMargin;
      document.body.style.padding = prevBodyPadding;
      if (rootEl) rootEl.style.background = prevRootBg;
    };
  }, [id]);

  const handleConfigChange = async (patch: Partial<WidgetConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
    try {
      await window.islandAPI?.saveWidgetConfig?.({ id, ...patch });
    } catch {
      // Ignore transient IPC error
    }
  };

  const handleContextMenu = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    window.islandAPI?.showWidgetContextMenu?.(id);
  };

  const WidgetComp = WIDGET_COMPONENT_MAP[id];

  return (
    <div className={`wfw-root ${selected ? 'wfw-selected' : ''}`} onContextMenu={handleContextMenu}>
      <div className="wfw-edge top" aria-hidden="true" />
      <div className="wfw-edge bottom" aria-hidden="true" />
      <div className="wfw-edge left" aria-hidden="true" />
      <div className="wfw-edge right" aria-hidden="true" />
      <div className="wfw-corner tl" aria-hidden="true" />
      <div className="wfw-corner tr" aria-hidden="true" />
      <div className="wfw-corner bl" aria-hidden="true" />
      <div className="wfw-corner br" aria-hidden="true" />
      <div className="wfw-content">
        <WidgetComp
          size={config.size}
          config={config}
          onConfigChange={(patch) => void handleConfigChange(patch)}
          refreshToken={refreshToken}
          previewMode={false}
          configuring={configuring}
          onCloseConfigure={() => setConfiguring(false)}
        />
        {selected && (
          <>
            <span className="wfw-resize-dot tl" aria-hidden="true" />
            <span className="wfw-resize-dot tr" aria-hidden="true" />
            <span className="wfw-resize-dot bl" aria-hidden="true" />
            <span className="wfw-resize-dot br" aria-hidden="true" />
          </>
        )}
      </div>
    </div>
  );
}

export default WidgetWindow;
