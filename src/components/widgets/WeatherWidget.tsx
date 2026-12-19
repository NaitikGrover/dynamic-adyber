import { useCallback, useEffect, useState } from 'react';
import type { WeatherData, WidgetComponentProps } from './types';

export type WeatherTheme = 'cloudy' | 'sunny' | 'snowy' | 'storm' | 'rainy' | 'tranquil';

const THEME_LABELS: Record<WeatherTheme, string> = {
  cloudy: 'Cloudy',
  sunny: 'Sunny',
  snowy: 'Snowy',
  storm: 'Storm',
  rainy: 'Rainy',
  tranquil: 'Clear',
};

const DEMO_WEATHER: WeatherData = {
  city: 'San Francisco',
  tempC: 19,
  highC: 21,
  lowC: 14,
  feelsLikeC: 19,
  humidityPct: 54,
  windKmh: 12,
  code: 0,
  condition: 'Sunny',
  isDay: true,
  updatedAt: 0,
  theme: 'sunny',
  threeDay: [
    { day: 'WED', tempC: 18, code: 2 },
    { day: 'THU', tempC: 19, code: 0, isToday: true },
    { day: 'FRI', tempC: 18, code: 1 },
  ],
};

// Crisp 5x7 pixel-matrix glyphs for authentic offline pixel-art temperature digits
const PIXEL_FONT: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '°': ['01100', '10010', '10010', '01100', '00000', '00000', '00000'],
};

function PixelTemperature({ value }: { value: number }) {
  const str = `${Math.round(value)}°`;
  const cell = 5.4;
  const gap = 0.7;
  const charGap = 1.6;
  const step = cell + gap;

  const rects: React.ReactNode[] = [];
  let cursorX = 0;

  for (let ci = 0; ci < str.length; ci++) {
    const ch = str[ci];
    const glyph = PIXEL_FONT[ch];
    if (!glyph) continue;
    const isDeg = ch === '°';
    const isMinus = ch === '-';
    const cols = isDeg ? 4 : 5;

    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (glyph[r][c] === '1') {
          rects.push(
            <rect
              key={`${ci}-${r}-${c}`}
              x={(cursorX + c * step).toFixed(1)}
              y={(r * step).toFixed(1)}
              width={cell}
              height={cell}
              rx={0.7}
              fill="#ffffff"
            />
          );
        }
      }
    }
    cursorX += (isMinus ? 4.4 : isDeg ? 4 : 5) * step + charGap * cell * 0.35;
  }

  const totalW = Math.max(20, cursorX);
  const totalH = 7 * step;

  return (
    <svg
      className="dw-px-temp"
      viewBox={`0 0 ${totalW.toFixed(1)} ${totalH.toFixed(1)}`}
      height="38"
      aria-label={`${Math.round(value)} degrees`}
      style={{ filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.28))' }}
    >
      {rects}
    </svg>
  );
}

function ThemeIcon({ theme }: { theme: WeatherTheme }) {
  if (theme === 'sunny') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" fill="rgba(255,255,255,0.22)" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
      </svg>
    );
  }
  if (theme === 'tranquil') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(255,255,255,0.9)">
        <path d="M20.2 14.5A8.5 8.5 0 0 1 9.5 3.8a8.5 8.5 0 1 0 10.7 10.7Z" />
      </svg>
    );
  }
  if (theme === 'rainy') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round">
        <path d="M6.8 14h10.4a3.2 3.2 0 0 0 .4-6.37A4.2 4.2 0 0 0 9.5 6.3 3.1 3.1 0 0 0 6.8 14Z" fill="rgba(255,255,255,0.18)" />
        <path d="M9 17.2l-1 2.4M12.5 17.2l-1 2.4M16 17.2l-1 2.4" />
      </svg>
    );
  }
  if (theme === 'snowy') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round">
        <path d="M6.8 14h10.4a3.2 3.2 0 0 0 .4-6.37A4.2 4.2 0 0 0 9.5 6.3 3.1 3.1 0 0 0 6.8 14Z" fill="rgba(255,255,255,0.18)" />
        <circle cx="9" cy="18.2" r="1" fill="#fff" />
        <circle cx="12.5" cy="19.2" r="1" fill="#fff" />
        <circle cx="16" cy="18.2" r="1" fill="#fff" />
      </svg>
    );
  }
  if (theme === 'storm') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.8 13.5h10.4a3.2 3.2 0 0 0 .4-6.37A4.2 4.2 0 0 0 9.5 5.8 3.1 3.1 0 0 0 6.8 13.5Z" fill="rgba(255,255,255,0.18)" />
        <path d="M13 13.5l-2.2 4.2h2.6l-1.8 4" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
      <path d="M6.5 17.5h11a3.6 3.6 0 0 0 .4-7.18A4.6 4.6 0 0 0 9.1 8.8a3.6 3.6 0 0 0-2.6 8.7Z" />
    </svg>
  );
}

function resolveTheme(code: number, isDay = true): WeatherTheme {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if (code === 0 || code === 1) return isDay ? 'sunny' : 'tranquil';
  return 'cloudy';
}

function isBadWeatherResponse(res: WeatherData | null | undefined): boolean {
  if (!res || res.error || typeof res.tempC !== 'number' || Number.isNaN(res.tempC)) return true;
  return res.condition === 'Unavailable';
}

function buildFallbackThreeDay(tempC: number, code: number): { day: string; tempC: number; code: number; isToday?: boolean }[] {
  const now = new Date();
  const fmt = (offset: number) => {
    const d = new Date(now);
    d.setDate(now.getDate() + offset);
    return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  };
  return [
    { day: fmt(-1), tempC: Math.round(tempC - 1), code },
    { day: fmt(0), tempC: Math.round(tempC), code, isToday: true },
    { day: fmt(1), tempC: Math.round(tempC + 1), code },
  ];
}

const WEATHER_STORAGE_PREFIX = 'adyber-weather-cache-v1:';

function readCachedWeather(cityKey: string): WeatherData | null {
  try {
    const raw = window.localStorage.getItem(`${WEATHER_STORAGE_PREFIX}${cityKey.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherData;
    if (isBadWeatherResponse(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedWeather(cityKey: string, data: WeatherData): void {
  try {
    window.localStorage.setItem(`${WEATHER_STORAGE_PREFIX}${cityKey.toLowerCase()}`, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function WeatherWidget({
  size,
  config,
  onConfigChange,
  refreshToken,
  previewMode,
  configuring,
  onCloseConfigure,
}: WidgetComponentProps) {
  const cityOverride = (config.city || '').trim();
  const cacheKey = cityOverride || '__auto__';
  const [data, setData] = useState<WeatherData | null>(() =>
    previewMode ? DEMO_WEATHER : readCachedWeather(cacheKey)
  );
  const [loading, setLoading] = useState(!previewMode);
  const [failed, setFailed] = useState(false);
  const [cityDraft, setCityDraft] = useState(cityOverride);

  useEffect(() => {
    setCityDraft(cityOverride);
  }, [cityOverride]);

  const load = useCallback(async () => {
    if (previewMode) {
      setData(DEMO_WEATHER);
      setLoading(false);
      setFailed(false);
      return;
    }
    setLoading(true);
    setFailed(false);
    try {
      const api = window.islandAPI;
      if (api?.fetchWeather) {
        const res = await api.fetchWeather(cityOverride || undefined);
        if (!isBadWeatherResponse(res) && res) {
          const next = { ...res, city: res.city || cityOverride || 'Local Weather' };
          setData(next);
          writeCachedWeather(cacheKey, next);
          setLoading(false);
          return;
        }
      }
      let lat: number | null = null;
      let lon: number | null = null;
      let resolvedCity = cityOverride || 'Local Weather';

      if (cityOverride) {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityOverride)}&count=1&format=json`
        );
        const geo = await geoRes.json();
        const loc = geo?.results?.[0];
        if (loc) {
          lat = loc.latitude;
          lon = loc.longitude;
          resolvedCity = loc.name || cityOverride;
        }
      } else {
        try {
          const r = await fetch('https://get.geojs.io/v1/ip/geo.json');
          const g = await r.json();
          const pLat = Number(g?.latitude);
          const pLon = Number(g?.longitude);
          if (Number.isFinite(pLat) && Number.isFinite(pLon)) {
            lat = pLat;
            lon = pLon;
            resolvedCity = g?.city || resolvedCity;
          }
        } catch {
          // fallback below
        }
      }
      if (lat === null || lon === null) throw new Error('Location unavailable');

      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&past_days=1&forecast_days=2`
      );
      const wx = await wxRes.json();
      if (!wx?.current || typeof wx.current.temperature_2m !== 'number') throw new Error('Forecast unavailable');

      const code = Number(wx.current.weather_code ?? 0);
      const isDay = Boolean(wx.current.is_day ?? 1);
      const theme = resolveTheme(code, isDay);
      const tempC = Math.round(wx.current.temperature_2m);

      let threeDay = buildFallbackThreeDay(tempC, code);
      if (Array.isArray(wx.daily?.time) && wx.daily.time.length >= 3) {
        threeDay = wx.daily.time.slice(0, 3).map((dateStr: string, idx: number) => {
          const dt = new Date(`${dateStr}T12:00:00`);
          const day = dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
          const hi = wx.daily.temperature_2m_max?.[idx];
          const lo = wx.daily.temperature_2m_min?.[idx];
          const avg = typeof hi === 'number' && typeof lo === 'number' ? Math.round((hi + lo) / 2) : tempC;
          return {
            day,
            tempC: idx === 1 ? tempC : avg,
            code: Number(wx.daily.weather_code?.[idx] ?? code),
            isToday: idx === 1,
          };
        });
      }

      const nextData: WeatherData = {
        city: resolvedCity,
        tempC,
        highC: Math.round(wx.daily?.temperature_2m_max?.[1] ?? wx.daily?.temperature_2m_max?.[0] ?? tempC),
        lowC: Math.round(wx.daily?.temperature_2m_min?.[1] ?? wx.daily?.temperature_2m_min?.[0] ?? tempC),
        feelsLikeC: Math.round(wx.current.apparent_temperature ?? tempC),
        humidityPct: Math.round(wx.current.relative_humidity_2m ?? 0),
        windKmh: Math.round(wx.current.wind_speed_10m ?? 0),
        code,
        condition: THEME_LABELS[theme],
        isDay,
        updatedAt: Date.now(),
        theme,
        threeDay,
      };
      setData(nextData);
      writeCachedWeather(cacheKey, nextData);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [cityOverride, cacheKey, previewMode]);

  useEffect(() => {
    if (previewMode) return;
    void load();
    const timer = window.setInterval(() => void load(), 10 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [load, previewMode, refreshToken]);

  const rawTheme = (data as (WeatherData & { theme?: WeatherTheme }) | null)?.theme;
  const theme: WeatherTheme = rawTheme || resolveTheme(data?.code ?? 0, data?.isDay ?? true);
  const label = data?.condition && data.condition !== 'Tranquil' ? data.condition : THEME_LABELS[theme] || 'Clear';
  const rawThree = (data as (WeatherData & { threeDay?: { day: string; tempC: number; code: number; isToday?: boolean }[] }) | null)?.threeDay;
  const threeDay = Array.isArray(rawThree) && rawThree.length >= 3
    ? rawThree.slice(0, 3)
    : buildFallbackThreeDay(data?.tempC ?? 19, data?.code ?? 0);

  const handleSaveCity = () => {
    onConfigChange?.({ city: cityDraft.trim() || undefined });
    onCloseConfigure?.();
  };

  const showBgImage = Boolean(data);

  return (
    <div
      className={`dw-card dw-weather-px ${showBgImage ? `dw-weather-theme-${theme}` : 'dw-weather-loading-bg'} dw-size-${size}`}
      style={
        showBgImage
          ? {
              backgroundImage: `url('./weather/${theme}.png')`,
            }
          : undefined
      }
    >
      <div className="dw-weather-px-scrim" aria-hidden="true" />

      {configuring && (
        <div className="dw-cfg-overlay">
          <div className="dw-cfg-title">
            <span>City</span>
            <button type="button" className="dw-pill-btn" onClick={() => onCloseConfigure?.()}>
              Done
            </button>
          </div>
          <div className="dw-cfg-row">
            <input
              className="dw-cfg-input"
              value={cityDraft}
              onChange={(e) => setCityDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveCity();
              }}
              placeholder="Auto-detect"
            />
            <button type="button" className="dw-pill-btn" onClick={handleSaveCity}>
              Save
            </button>
          </div>
        </div>
      )}

      {!data && loading ? (
        <div className="dw-weather-state" style={{ position: 'relative', zIndex: 2 }}>
          <div className="dw-weather-spinner" />
          <span>Loading weather…</span>
        </div>
      ) : !data && failed ? (
        <div className="dw-weather-state" style={{ position: 'relative', zIndex: 2 }}>
          <span>Weather unavailable</span>
          <button type="button" className="dw-pill-btn" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : (
        <div className="dw-weather-px-content">
          <div className="dw-weather-px-top">
            <div className="dw-weather-px-head">
              <PixelTemperature value={data?.tempC ?? 19} />
              <div className="dw-weather-px-loc" title={data?.city || 'Local'}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
                </svg>
                <span>{data?.city || 'Local'}</span>
              </div>
            </div>
            <div className="dw-weather-px-cond">
              <ThemeIcon theme={theme} />
              <span>{label}</span>
            </div>
          </div>

          <div className="dw-weather-px-days">
            {threeDay.map((item) => (
              <div className={`dw-weather-px-day ${item.isToday ? 'today' : ''}`} key={item.day}>
                <span className="dw-weather-px-weekday">{item.day}</span>
                <span className="dw-weather-px-daytemp">{Math.round(item.tempC)}°</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
