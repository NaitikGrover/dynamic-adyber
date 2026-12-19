import { useEffect, useState } from 'react';
import type { ScreenTimeStats, WidgetComponentProps } from './types';

const SEGMENT_COLORS = ['#9b7eff', '#0d84ff', '#22c55e', '#f472b6'];
const COLS = 14;
const ROWS = 4;
const TOTAL_DOTS = COLS * ROWS;

interface LegendRow {
  name: string;
  seconds: number;
  color: string;
}

const DEMO_STATS: ScreenTimeStats = {
  date: 'today',
  totalSeconds: 18360,
  apps: [
    { name: 'Instagram', processName: 'instagram', seconds: 5040, pct: 27 },
    { name: 'Telegram', processName: 'telegram', seconds: 8400, pct: 46 },
    { name: 'Google', processName: 'chrome', seconds: 1320, pct: 7 },
    { name: 'Other', processName: 'other', seconds: 3600, pct: 20 },
  ],
};

function fmtDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds));
  if (secs > 0 && secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60);
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
}

function buildRows(stats: ScreenTimeStats): LegendRow[] {
  const sorted = [...stats.apps]
    .filter((a) => a.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds);

  if (sorted.length === 0) return [];

  const top3 = sorted.slice(0, 3);
  const restSec = sorted.slice(3).reduce((acc, a) => acc + a.seconds, 0);

  const rows: LegendRow[] = top3.map((app, i) => ({
    name: app.name,
    seconds: app.seconds,
    color: SEGMENT_COLORS[i],
  }));

  if (restSec > 0) {
    rows.push({
      name: 'Other',
      seconds: restSec,
      color: SEGMENT_COLORS[3],
    });
  }
  return rows;
}

function buildDotColors(rows: LegendRow[]): string[] {
  if (rows.length === 0) return Array(TOTAL_DOTS).fill('rgba(255,255,255,0.12)');
  const total = rows.reduce((sum, r) => sum + r.seconds, 0) || 1;

  // Largest-remainder rounding so dot counts always sum cleanly to TOTAL_DOTS
  const exact = rows.map((r) => (r.seconds / total) * TOTAL_DOTS);
  const counts = exact.map((val) => Math.max(1, Math.floor(val)));
  let diff = TOTAL_DOTS - counts.reduce((a, b) => a + b, 0);

  if (diff > 0) {
    const order = exact
      .map((val, idx) => ({ idx, frac: val - Math.floor(val) }))
      .sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < diff; i++) {
      counts[order[i % order.length].idx] += 1;
    }
  } else if (diff < 0) {
    const order = counts
      .map((cnt, idx) => ({ idx, cnt }))
      .sort((a, b) => b.cnt - a.cnt);
    let p = 0;
    while (diff < 0 && p < 100) {
      const target = order[p % order.length].idx;
      if (counts[target] > 1) {
        counts[target] -= 1;
        diff += 1;
      }
      p += 1;
    }
  }

  // Fill column-by-column left-to-right just like the reference card
  const grid: string[] = Array(TOTAL_DOTS).fill('rgba(255,255,255,0.12)');
  let cursor = 0;
  rows.forEach((row, rIdx) => {
    for (let k = 0; k < counts[rIdx] && cursor < TOTAL_DOTS; k++) {
      const col = Math.floor(cursor / ROWS);
      const rowPos = cursor % ROWS;
      grid[rowPos * COLS + col] = row.color;
      cursor += 1;
    }
  });
  return grid;
}

export function ScreenTimeWidget({ size, refreshToken, previewMode }: WidgetComponentProps) {
  const [stats, setStats] = useState<ScreenTimeStats | null>(previewMode ? DEMO_STATS : null);

  useEffect(() => {
    if (previewMode) {
      setStats(DEMO_STATS);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const res = await window.islandAPI?.getScreenTimeStats?.();
        if (active && res && Array.isArray(res.apps)) {
          setStats(res);
        }
      } catch {
        // keep current stats
      }
    };
    void load();
    const timer = window.setInterval(load, 10_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [previewMode, refreshToken]);

  const rows = stats ? buildRows(stats) : [];
  const dots = buildDotColors(rows);

  return (
    <div className={`dw-card dw-st2 dw-size-${size}`}>
      <div className="dw-st2-dots" aria-hidden="true">
        {dots.map((color, idx) => (
          <span key={idx} className="dw-st2-dot" style={{ background: color }} />
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="dw-st2-empty">Tracking today’s app usage…</div>
      ) : (
        <div className="dw-st2-list">
          {rows.map((row) => (
            <div className="dw-st2-row" key={row.name}>
              <span className="dw-st2-app">
                <i className="dw-st2-bullet" style={{ background: row.color }} />
                <span className="dw-st2-name">{row.name}</span>
              </span>
              <span className="dw-st2-time">{fmtDuration(row.seconds)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
