import { useEffect, useState } from 'react';
import type { WidgetComponentProps } from './types';

function RadialGauge({ pct, label, color }: { pct: number; label: string; color: string }) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (v / 100) * c;

  return (
    <div className="dw-sys-ring-item">
      <svg width="62" height="62" viewBox="0 0 62 62">
        <circle cx="31" cy="31" r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="6" />
        <circle
          cx="31"
          cy="31"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 31 31)"
          style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="31"
          y="35"
          textAnchor="middle"
          fill="#f6f7fb"
          fontSize="13"
          fontWeight="700"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {v}
        </text>
      </svg>
      <span className="dw-sys-ring-label">{label}</span>
    </div>
  );
}

export function SystemMonitorWidget({ size, refreshToken, previewMode }: WidgetComponentProps) {
  const [cpu, setCpu] = useState(28);
  const [ram, setRam] = useState(54);
  const [disk, setDisk] = useState(62);

  useEffect(() => {
    if (previewMode) return;
    const unsub = window.islandAPI?.onSystemState?.((st) => {
      if (typeof st?.cpuPct === 'number') setCpu(Math.round(st.cpuPct));
      if (typeof st?.ramPct === 'number') setRam(Math.round(st.ramPct));
    });
    return () => unsub?.();
  }, [previewMode]);

  useEffect(() => {
    if (previewMode) return;
    let active = true;
    const load = async () => {
      try {
        const res = await window.islandAPI?.getStorageStats?.();
        if (active && res && typeof res.usedPct === 'number') {
          setDisk(Math.round(res.usedPct));
        }
      } catch {
        // keep default
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [previewMode, refreshToken]);

  return (
    <div className={`dw-card dw-system dw-size-${size}`}>
      <div className="dw-sys-rings">
        <RadialGauge pct={cpu} label="CPU" color={cpu > 85 ? '#f97066' : '#38bdf8'} />
        <RadialGauge pct={ram} label="RAM" color={ram > 85 ? '#fdb022' : '#8b7bff'} />
        <RadialGauge pct={disk} label="DISK" color={disk > 90 ? '#f97066' : '#32d583'} />
      </div>
    </div>
  );
}
