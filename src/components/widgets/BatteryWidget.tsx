import { useEffect, useState } from 'react';
import type { WidgetBatteryInfo, WidgetComponentProps } from './types';

const DEMO_BATTERY: WidgetBatteryInfo = {
  hasBattery: true,
  batteryPct: 66,
  charging: false,
  btDevices: [{ name: 'AirPods Pro', batteryPct: 84 }],
};

export function BatteryWidget({ size, refreshToken, previewMode }: WidgetComponentProps) {
  const [info, setInfo] = useState<WidgetBatteryInfo | null>(previewMode ? DEMO_BATTERY : null);

  useEffect(() => {
    if (previewMode) return;
    let active = true;
    const load = async () => {
      try {
        if (window.islandAPI?.getWidgetBatteryInfo) {
          const res = await window.islandAPI.getWidgetBatteryInfo();
          if (active && res) {
            setInfo({
              hasBattery: Boolean(res.hasBattery),
              batteryPct: res.hasBattery && typeof res.batteryPct === 'number' ? res.batteryPct : null,
              charging: Boolean(res.charging),
              btDevices: Array.isArray(res.btDevices) ? res.btDevices : [],
            });
            return;
          }
        }
      } catch {
        // handled below
      }
      if (active) setInfo({ hasBattery: false, batteryPct: null, charging: false, btDevices: [] });
    };
    void load();
    const unsub = window.islandAPI?.onSystemState?.((st) => {
      if (!active || !st?.battery) return;
      setInfo((prev) => ({
        hasBattery: Boolean(st.battery.hasBattery),
        batteryPct: st.battery.hasBattery ? st.battery.pct : null,
        charging: Boolean(st.battery.charging),
        btDevices: Array.isArray(st.btDevices) ? st.btDevices : prev?.btDevices ?? [],
      }));
    });
    const timer = window.setInterval(load, 30_000);
    return () => {
      active = false;
      unsub?.();
      window.clearInterval(timer);
    };
  }, [previewMode, refreshToken]);

  const devices: Array<{ key: string; name: string; pct: number; charging?: boolean }> = [];
  if (info?.hasBattery && typeof info.batteryPct === 'number') {
    devices.push({ key: 'pc', name: previewMode ? 'Laptop' : 'This PC', pct: info.batteryPct, charging: info.charging });
  }
  for (const d of info?.btDevices ?? []) {
    if (typeof d.batteryPct === 'number') {
      devices.push({ key: d.name, name: d.name, pct: d.batteryPct });
    }
  }

  const primary = devices[0];

  return (
    <div className={`dw-card dw-battery dw-size-${size}`}>
      {!primary ? (
        <div className="dw-bat-empty">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="1.9">
            <rect x="3" y="7" width="15" height="10" rx="2.5" />
            <path d="M21 10.5v3M8 12h5" strokeLinecap="round" />
          </svg>
          <div>No battery devices</div>
          <div className="dw-bat-empty-sub">AC power active</div>
        </div>
      ) : (
        <div className="dw-body">
          <div className="dw-head" style={{ marginBottom: 0 }}>
            <span className="dw-label" style={{ color: 'rgba(255,255,255,0.86)' }}>
              {primary.name}
            </span>
            {primary.charging && <span className="dw-badge">Charging</span>}
          </div>

          <div>
            <div className="dw-bat-hero">{Math.round(primary.pct)}%</div>
            <div className="dw-bat-pill-track">
              <div className="dw-bat-pill-fill" style={{ width: `${Math.max(4, Math.min(100, primary.pct))}%` }} />
            </div>
          </div>

          {devices.length > 1 && (
            <div className="dw-bat-dev-list">
              {devices.slice(1, 3).map((d) => (
                <div className="dw-bat-dev-row" key={d.key}>
                  <span>{d.name}</span>
                  <span>{Math.round(d.pct)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
