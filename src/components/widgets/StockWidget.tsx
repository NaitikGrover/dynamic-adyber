import { useEffect, useMemo, useState } from 'react';
import type { StockQuote, WidgetComponentProps } from './types';

const DEFAULT_SYMBOLS = ['BTC-USD', 'NVDA', 'AAPL'];

const DEMO_QUOTES: Record<string, StockQuote> = {
  'BTC-USD': { symbol: 'BTC-USD', name: 'Bitcoin', price: 96420, change: 6120, changePct: 6.78, currency: 'USD', sparkline: [90200, 91400, 91000, 92800, 93900, 94800, 95600, 96420], updatedAt: 0 },
  NVDA: { symbol: 'NVDA', name: 'NVIDIA', price: 138.64, change: 4.12, changePct: 3.06, currency: 'USD', sparkline: [131, 132.4, 133, 132.1, 134.8, 136.2, 137.4, 138.6], updatedAt: 0 },
  AAPL: { symbol: 'AAPL', name: 'Apple', price: 229.42, change: 2.18, changePct: 0.96, currency: 'USD', sparkline: [224, 225, 224.5, 226.2, 227.8, 227.1, 228.5, 229.4], updatedAt: 0 },
  TSLA: { symbol: 'TSLA', name: 'Tesla', price: 342.18, change: -5.34, changePct: -1.54, currency: 'USD', sparkline: [350, 349, 346, 347.5, 345, 344, 343.2, 342.2], updatedAt: 0 },
};

function Sparkline({ data, up }: { data: number[]; up: boolean }) {
  const pts = data.length >= 2 ? data : [1, 1.02, 0.99, 1.03];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = Math.max(0.0001, max - min);
  const w = 96;
  const h = 32;
  const coords = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * w;
    const y = h - 3 - ((v - min) / range) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${coords.join(' L ')}`;
  const area = `${line} L ${w},${h} L 0,${h} Z`;
  const stroke = up ? '#32d583' : '#f97066';
  const fill = up ? 'rgba(50, 213, 131, 0.2)' : 'rgba(249, 112, 102, 0.2)';

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={area} fill={fill} />
      <path d={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function fmtPrice(price: number): string {
  if (!Number.isFinite(price)) return '--';
  if (price >= 1000) return `$${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  return `$${price.toFixed(2)}`;
}

export function StockWidget({
  size,
  config,
  onConfigChange,
  refreshToken,
  previewMode,
  configuring,
  onCloseConfigure,
}: WidgetComponentProps) {
  const symbols = useMemo(() => {
    const list = Array.isArray(config.symbols) && config.symbols.length > 0 ? config.symbols : DEFAULT_SYMBOLS;
    return list.map((s) => s.toUpperCase().trim()).filter(Boolean);
  }, [config.symbols]);

  const [quotes, setQuotes] = useState<StockQuote[]>(() =>
    symbols.map(
      (s) =>
        DEMO_QUOTES[s] || {
          symbol: s,
          name: s,
          price: 124.5,
          change: 1.8,
          changePct: 1.47,
          currency: 'USD',
          sparkline: [121, 122.4, 121.9, 123.5, 124.5],
          updatedAt: 0,
        }
    )
  );
  const [tickerDraft, setTickerDraft] = useState('');

  useEffect(() => {
    if (previewMode) return;
    let active = true;
    const load = async () => {
      try {
        if (window.islandAPI?.fetchStockQuotes) {
          const res = await window.islandAPI.fetchStockQuotes(symbols);
          if (active && Array.isArray(res) && res.length > 0) {
            setQuotes(res);
          }
        }
      } catch {
        // Keep last valid quote
      }
    };
    void load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [symbols, previewMode, refreshToken]);

  const hero = quotes[0] || DEMO_QUOTES['BTC-USD'];
  const rest = quotes.slice(1, 3);
  const heroUp = (hero.changePct ?? 0) >= 0;
  const heroShort = hero.symbol.replace('-USD', '');

  const handleAdd = () => {
    const sym = tickerDraft.trim().toUpperCase();
    if (!sym || symbols.includes(sym)) {
      setTickerDraft('');
      return;
    }
    onConfigChange?.({ symbols: [...symbols, sym].slice(0, 6) });
    setTickerDraft('');
  };

  const handleRemove = (sym: string) => {
    const next = symbols.filter((s) => s !== sym);
    if (next.length > 0) onConfigChange?.({ symbols: next });
  };

  return (
    <div className={`dw-card dw-stocks dw-size-${size}`}>
      {configuring && (
        <div className="dw-cfg-overlay">
          <div className="dw-cfg-title">
            <span>Tickers</span>
            <button type="button" className="dw-pill-btn" onClick={() => onCloseConfigure?.()}>
              Done
            </button>
          </div>
          <div className="dw-cfg-chips">
            {symbols.map((s) => (
              <span className="dw-cfg-chip" key={s}>
                {s}
                {symbols.length > 1 && (
                  <button type="button" onClick={() => handleRemove(s)}>
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="dw-cfg-row">
            <input
              className="dw-cfg-input"
              value={tickerDraft}
              onChange={(e) => setTickerDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd();
              }}
              placeholder="Add ticker (MSFT)"
            />
            <button type="button" className="dw-pill-btn" onClick={handleAdd}>
              Add
            </button>
          </div>
        </div>
      )}

      <div className="dw-body">
        <div className="dw-stock-hero">
          <div className="dw-stock-coin">
            <span className="dw-stock-icon">{heroShort.slice(0, 1)}</span>
            <div>
              <div className="dw-stock-hero-sym">{heroShort}</div>
              <div className="dw-stock-hero-sub">{hero.name || hero.symbol}</div>
            </div>
          </div>
          <span className={`dw-stock-delta-pill ${heroUp ? 'up' : 'down'}`}>
            {heroUp ? '+' : ''}
            {(hero.changePct ?? 0).toFixed(2)}%
          </span>
        </div>

        <div className="dw-stock-hero" style={{ alignItems: 'flex-end' }}>
          <div className="dw-stock-hero-price">{fmtPrice(hero.price)}</div>
          <Sparkline data={hero.sparkline || []} up={heroUp} />
        </div>

        {rest.length > 0 && (
          <div className="dw-stock-mini-strip">
            {rest.map((q) => {
              const up = (q.changePct ?? 0) >= 0;
              return (
                <div className="dw-stock-mini-pill" key={q.symbol}>
                  <span>{q.symbol.replace('-USD', '')}</span>
                  <span className={up ? 'up' : 'down'}>
                    {up ? '+' : ''}
                    {(q.changePct ?? 0).toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
