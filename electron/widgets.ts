import { app, BrowserWindow, Menu, net, screen } from 'electron';
import * as fs from 'fs';
import * as http from 'http';
import * as https from 'https';
import * as path from 'path';

export type DesktopWidgetId =
  | 'weather'
  | 'screentime'
  | 'stocks'
  | 'battery'
  | 'clock'
  | 'time'
  | 'pet'
  | 'music'
  | 'calendar'
  | 'volume'
  | 'system';

export type DesktopWidgetSize = 'small' | 'medium' | 'wide';

export interface DesktopWidgetConfig {
  id: DesktopWidgetId;
  enabled: boolean;
  pinned: boolean;
  size: DesktopWidgetSize;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  city?: string;
  symbols?: string[];
  clockStyle?: 'digital' | 'analog';
  opacity?: number;
}

export interface WidgetsState {
  configs: DesktopWidgetConfig[];
  widgetsVisible: boolean;
}

export type WeatherTheme = 'cloudy' | 'sunny' | 'snowy' | 'storm' | 'rainy' | 'tranquil';

export interface WeatherDayItem {
  day: string;
  tempC: number;
  code: number;
  isToday?: boolean;
}

export interface WeatherData {
  city: string;
  tempC: number;
  highC: number;
  lowC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  code: number;
  condition: string;
  theme?: WeatherTheme;
  isDay: boolean;
  updatedAt: number;
  threeDay?: WeatherDayItem[];
  hourly?: { time: string; tempC: number; code: number }[];
  error?: string;
}

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  currency: string;
  sparkline: number[];
  updatedAt: number;
  error?: string;
}

export interface ScreenTimeAppStat {
  name: string;
  processName: string;
  seconds: number;
  pct: number;
}

export interface ScreenTimeStats {
  date: string;
  totalSeconds: number;
  apps: ScreenTimeAppStat[];
}

export const WIDGET_SIZE_DIMENSIONS: Record<DesktopWidgetSize, { width: number; height: number }> = {
  small: { width: 176, height: 176 },
  medium: { width: 300, height: 176 },
  wide: { width: 360, height: 200 },
};

const DEFAULT_WIDGET_CONFIGS: DesktopWidgetConfig[] = [
  { id: 'weather', enabled: false, pinned: false, size: 'small', width: 210, height: 210, city: '' },
  { id: 'screentime', enabled: false, pinned: false, size: 'medium' },
  {
    id: 'stocks',
    enabled: false,
    pinned: false,
    size: 'wide',
    symbols: ['AAPL', 'NVDA', 'TSLA', 'BTC-USD'],
  },
  { id: 'battery', enabled: false, pinned: false, size: 'medium' },
  { id: 'clock', enabled: false, pinned: false, size: 'small', clockStyle: 'analog' },
  { id: 'time', enabled: false, pinned: false, size: 'medium', width: 240, height: 92 },
  { id: 'pet', enabled: false, pinned: false, size: 'small' },
  { id: 'music', enabled: false, pinned: false, size: 'medium' },
  { id: 'calendar', enabled: false, pinned: false, size: 'small' },
  { id: 'volume', enabled: false, pinned: false, size: 'small' },
  { id: 'system', enabled: false, pinned: false, size: 'medium' },
];

const widgetWindows = new Map<DesktopWidgetId, BrowserWindow>();
const adjustingBoundsIds = new Set<DesktopWidgetId>();
const selectedWidgetIds = new Set<DesktopWidgetId>();

const ACTIVE_WIDGET_IDS = new Set<DesktopWidgetId>([
  'weather',
  'music',
  'calendar',
  'screentime',
  'time',
  'clock',
]);
let widgetConfigs: DesktopWidgetConfig[] | null = null;
let widgetsVisible = true;
let onWidgetsStateChanged: ((state: WidgetsState) => void) | null = null;

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function nodeHttpGetJson<T>(urlStr: string, timeoutMs: number, redirectsLeft = 3): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const parsed = new URL(urlStr);
    const mod = parsed.protocol === 'http:' ? http : https;
    const req = mod.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'http:' ? 80 : 443),
        path: parsed.pathname + parsed.search,
        method: 'GET',
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'application/json',
        },
        timeout: timeoutMs,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(res.headers.location, urlStr).toString();
          resolve(nodeHttpGetJson<T>(nextUrl, timeoutMs, redirectsLeft - 1));
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`HTTP ${status} for ${urlStr}`));
          return;
        }
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(raw) as T);
          } catch (err) {
            reject(err instanceof Error ? err : new Error('Invalid JSON'));
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error(`Timeout after ${timeoutMs}ms for ${urlStr}`));
    });
    req.on('error', reject);
    req.end();
  });
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T> {
  // Prefer Node https/http directly (avoids Electron net.fetch AbortSignal/TLS quirks),
  // with Electron net.fetch (no AbortSignal, Promise.race timeout) as fallback.
  try {
    return await nodeHttpGetJson<T>(url, timeoutMs);
  } catch (nodeErr) {
    try {
      const fetchPromise = net
        .fetch(url, {
          method: 'GET',
          headers: {
            'User-Agent': BROWSER_UA,
            Accept: 'application/json',
          },
        })
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
          return (await res.json()) as T;
        });
      let timer: NodeJS.Timeout | undefined;
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms for ${url}`)), timeoutMs);
      });
      try {
        return await Promise.race([fetchPromise, timeoutPromise]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    } catch {
      throw nodeErr;
    }
  }
}

const WIDGET_OUTER_MARGIN = 20;
const WIDGET_GRID_GAP = 14;

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function getWorkArea(): Rect {
  return screen.getPrimaryDisplay().workArea;
}

function clampToWorkArea(rect: Rect, workArea = getWorkArea()): Rect {
  const width = Math.min(rect.width, Math.max(140, workArea.width - WIDGET_OUTER_MARGIN * 2));
  const height = Math.min(rect.height, Math.max(120, workArea.height - WIDGET_OUTER_MARGIN * 2));
  const minX = workArea.x + WIDGET_OUTER_MARGIN;
  const minY = workArea.y + WIDGET_OUTER_MARGIN;
  const maxX = Math.max(minX, workArea.x + workArea.width - WIDGET_OUTER_MARGIN - width);
  const maxY = Math.max(minY, workArea.y + workArea.height - WIDGET_OUTER_MARGIN - height);
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, rect.x))),
    y: Math.round(Math.max(minY, Math.min(maxY, rect.y))),
    width: Math.round(width),
    height: Math.round(height),
  };
}

function rectsOverlap(a: Rect, b: Rect, gap = WIDGET_GRID_GAP - 2): boolean {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  );
}

function getSiblingRects(excludeId: DesktopWidgetId): Rect[] {
  const rects: Rect[] = [];
  for (const [id, win] of widgetWindows.entries()) {
    if (id === excludeId || win.isDestroyed()) continue;
    const b = win.getBounds();
    rects.push({ x: b.x, y: b.y, width: b.width, height: b.height });
  }
  return rects;
}

function findNonOverlappingPosition(
  width: number,
  height: number,
  excludeId: DesktopWidgetId,
  preferred?: { x: number; y: number }
): { x: number; y: number } {
  const workArea = getWorkArea();
  const siblings = getSiblingRects(excludeId);

  if (preferred) {
    const candidate = clampToWorkArea({ x: preferred.x, y: preferred.y, width, height }, workArea);
    if (!siblings.some((s) => rectsOverlap(candidate, s, 6))) {
      return { x: candidate.x, y: candidate.y };
    }
  }

  // Primary grid scan: right-to-left columns, top-to-bottom within each column
  const maxX = workArea.x + workArea.width - WIDGET_OUTER_MARGIN - width;
  const minX = workArea.x + WIDGET_OUTER_MARGIN;
  const minY = workArea.y + WIDGET_OUTER_MARGIN + 28; // leave top clearance for island pill
  const maxY = workArea.y + workArea.height - WIDGET_OUTER_MARGIN - height;

  const colStep = width + WIDGET_GRID_GAP;
  const rowStep = Math.max(48, Math.round(height / 3));

  for (let x = maxX; x >= minX; x -= colStep) {
    for (let y = minY; y <= maxY; y += rowStep) {
      const candidate = clampToWorkArea({ x, y, width, height }, workArea);
      if (!siblings.some((s) => rectsOverlap(candidate, s, 6))) {
        return { x: candidate.x, y: candidate.y };
      }
    }
  }

  // Fine fallback scan across the full workArea
  const fineStepX = 48;
  const fineStepY = 48;
  for (let x = maxX; x >= minX; x -= fineStepX) {
    for (let y = minY; y <= maxY; y += fineStepY) {
      const candidate = clampToWorkArea({ x, y, width, height }, workArea);
      if (!siblings.some((s) => rectsOverlap(candidate, s, 4))) {
        return { x: candidate.x, y: candidate.y };
      }
    }
  }

  const clampedFallback = clampToWorkArea(
    { x: maxX, y: minY, width, height },
    workArea
  );
  return { x: clampedFallback.x, y: clampedFallback.y };
}

function setWindowBoundsSafely(id: DesktopWidgetId, win: BrowserWindow, rect: Rect): void {
  if (win.isDestroyed()) return;
  adjustingBoundsIds.add(id);
  try {
    win.setBounds({
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    });
  } finally {
    setTimeout(() => adjustingBoundsIds.delete(id), 80);
  }
}

function getWidgetConfigsPath(): string {
  return path.join(app.getPath('userData'), 'desktop-widgets.json');
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getScreenTimePath(dateKey = getTodayKey()): string {
  return path.join(app.getPath('userData'), `screentime-${dateKey}.json`);
}

let currentScreenTimeDate = '';
let screenTimeMap = new Map<string, number>();
let screenTimeDirty = false;
let lastScreenTimeFlush = 0;
let lastScreenTimeTickMs = 0;

function ensureScreenTimeLoaded(): void {
  const today = getTodayKey();
  if (currentScreenTimeDate === today) return;
  if (screenTimeDirty && currentScreenTimeDate) {
    flushScreenTime(true);
  }
  currentScreenTimeDate = today;
  screenTimeMap = new Map<string, number>();
  try {
    const file = getScreenTimePath(today);
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf-8')) as {
        apps?: Record<string, number>;
      };
      if (parsed?.apps && typeof parsed.apps === 'object') {
        for (const [k, v] of Object.entries(parsed.apps)) {
          if (typeof v === 'number' && v > 0) {
            screenTimeMap.set(k, v);
          }
        }
      }
    }
  } catch {
    // Ignore corrupted screentime file
  }
}

export function flushScreenTime(force = false): void {
  if (!screenTimeDirty && !force) return;
  const now = Date.now();
  if (!force && now - lastScreenTimeFlush < 15000) return;
  try {
    const file = getScreenTimePath(currentScreenTimeDate || getTodayKey());
    const dir = path.dirname(file);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const appsObj: Record<string, number> = {};
    let totalSeconds = 0;
    for (const [k, v] of screenTimeMap.entries()) {
      const rounded = Math.round(v * 10) / 10;
      if (rounded > 0) {
        appsObj[k] = rounded;
        totalSeconds += rounded;
      }
    }
    fs.writeFileSync(
      file,
      JSON.stringify(
        {
          date: currentScreenTimeDate || getTodayKey(),
          totalSeconds: Math.round(totalSeconds),
          apps: appsObj,
        },
        null,
        2
      ),
      'utf-8'
    );
    screenTimeDirty = false;
    lastScreenTimeFlush = now;
  } catch {
    // Ignore write errors
  }
}

export function recordActiveAppTick(processName: string, _elapsedSec?: number): void {
  ensureScreenTimeLoaded();
  const now = Date.now();
  const rawDelta = lastScreenTimeTickMs > 0 ? (now - lastScreenTimeTickMs) / 1000 : 0.85;
  lastScreenTimeTickMs = now;
  const elapsedSec = Math.min(Math.max(0.1, rawDelta), 30);

  const raw = (processName || '').trim().toLowerCase();
  if (!raw) return;
  const ignored = new Set([
    'idle',
    'lockapp.exe',
    'searchhost.exe',
    'shellexperiencehost.exe',
    'startmenuexperiencehost.exe',
    'applicationframehost.exe',
    'dwm.exe',
    'csrss.exe',
  ]);
  if (ignored.has(raw)) return;
  const clean = raw.replace(/\.exe$/i, '');
  if (!clean) return;
  screenTimeMap.set(clean, (screenTimeMap.get(clean) ?? 0) + elapsedSec);
  screenTimeDirty = true;
  flushScreenTime(false);
}

function prettifyAppName(proc: string): string {
  const known: Record<string, string> = {
    chrome: 'Chrome',
    msedge: 'Edge',
    firefox: 'Firefox',
    code: 'VS Code',
    discord: 'Discord',
    spotify: 'Spotify',
    explorer: 'Explorer',
    windowsterminal: 'Terminal',
    wt: 'Terminal',
    powershell: 'PowerShell',
    slack: 'Slack',
    notion: 'Notion',
    figma: 'Figma',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    steam: 'Steam',
    electron: 'Dynamic Adyber',
    adyber: 'Dynamic Adyber',
    antigravity: 'Antigravity',
  };
  if (known[proc]) return known[proc];
  return proc
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getScreenTimeStats(): ScreenTimeStats {
  ensureScreenTimeLoaded();
  let totalSeconds = 0;
  for (const v of screenTimeMap.values()) totalSeconds += v;
  const totalRounded = Math.round(totalSeconds);
  const apps: ScreenTimeAppStat[] = Array.from(screenTimeMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([proc, sec]) => ({
      name: prettifyAppName(proc),
      processName: `${proc}.exe`,
      seconds: Math.round(sec),
      pct: totalSeconds > 0 ? Math.max(1, Math.round((sec / totalSeconds) * 100)) : 0,
    }));
  return {
    date: currentScreenTimeDate || getTodayKey(),
    totalSeconds: totalRounded,
    apps,
  };
}

function loadWidgetConfigs(): DesktopWidgetConfig[] {
  if (widgetConfigs) return widgetConfigs;
  try {
    const file = getWidgetConfigsPath();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
      if (Array.isArray(parsed)) {
        const byId = new Map<string, Partial<DesktopWidgetConfig>>();
        for (const item of parsed) {
          if (item && typeof item.id === 'string') {
            byId.set(item.id, item as Partial<DesktopWidgetConfig>);
          }
        }
        let pruned = false;
        widgetConfigs = DEFAULT_WIDGET_CONFIGS.map((def) => {
          const saved = byId.get(def.id);
          if (!saved) return { ...def };
          const size: DesktopWidgetSize =
            saved.size === 'small' || saved.size === 'medium' || saved.size === 'wide'
              ? saved.size
              : def.size;
          const allowed = ACTIVE_WIDGET_IDS.has(def.id);
          if (!allowed && (saved.enabled || saved.pinned)) {
            pruned = true;
          }
          return {
            ...def,
            ...saved,
            id: def.id,
            size,
            enabled: allowed ? Boolean(saved.enabled) : false,
            pinned: allowed ? Boolean(saved.pinned) : false,
          };
        });
        if (pruned) {
          persistWidgetConfigs();
        }
        return widgetConfigs;
      }
    }
  } catch {
    // fallback to defaults
  }
  widgetConfigs = DEFAULT_WIDGET_CONFIGS.map((c) => ({ ...c }));
  return widgetConfigs;
}

function persistWidgetConfigs(): void {
  try {
    const file = getWidgetConfigsPath();
    const dir = path.dirname(file);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(loadWidgetConfigs(), null, 2), 'utf-8');
  } catch {
    // Ignore write error
  }
}

export function getWidgetConfigs(): DesktopWidgetConfig[] {
  return loadWidgetConfigs();
}

export function getWidgetsState(): WidgetsState {
  return {
    configs: loadWidgetConfigs(),
    widgetsVisible,
  };
}

export function setWidgetsChangeListener(cb: (state: WidgetsState) => void): void {
  onWidgetsStateChanged = cb;
}

function notifyWidgetsChanged(): void {
  const state = getWidgetsState();
  if (onWidgetsStateChanged) onWidgetsStateChanged(state);
  broadcastToWidgets('island:widgets-updated', state);
}

export function broadcastToWidgets(channel: string, payload: unknown): void {
  for (const win of widgetWindows.values()) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  }
}

function spawnWidgetWindow(cfg: DesktopWidgetConfig): BrowserWindow {
  const existing = widgetWindows.get(cfg.id);
  if (existing && !existing.isDestroyed()) {
    existing.setAlwaysOnTop(Boolean(cfg.pinned));
    if (widgetsVisible) existing.showInactive();
    return existing;
  }

  const dims = WIDGET_SIZE_DIMENSIONS[cfg.size] ?? WIDGET_SIZE_DIMENSIONS.medium;
  const minW = cfg.id === 'music' ? 170 : cfg.id === 'time' ? 120 : cfg.id === 'clock' ? 96 : 130;
  const minH = cfg.id === 'music' ? 140 : cfg.id === 'time' ? 64 : cfg.id === 'clock' ? 96 : 110;
  const maxW = 580;
  const maxH = 420;
  const width = Math.min(
    maxW,
    typeof cfg.width === 'number' && cfg.width >= minW ? Math.round(cfg.width) : dims.width
  );
  const height = Math.min(
    maxH,
    typeof cfg.height === 'number' && cfg.height >= minH ? Math.round(cfg.height) : dims.height
  );
  const preferred =
    typeof cfg.x === 'number' && typeof cfg.y === 'number'
      ? { x: Math.round(cfg.x), y: Math.round(cfg.y) }
      : undefined;
  const pos = findNonOverlappingPosition(width, height, cfg.id, preferred);

  const win = new BrowserWindow({
    x: pos.x,
    y: pos.y,
    width,
    height,
    minWidth: minW,
    minHeight: minH,
    maxWidth: maxW,
    maxHeight: maxH,
    frame: false,
    thickFrame: false,
    transparent: true,
    backgroundColor: '#00000000',
    skipTaskbar: true,
    hasShadow: false,
    roundedCorners: false,
    resizable: true,
    movable: true,
    focusable: true,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: Boolean(cfg.pinned),
    title: `Dynamic Adyber — ${cfg.id} Widget`,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });

  // Intercept native Windows system menu (Restore/Move/Size/Minimize/Maximize/Close)
  // triggered by right-clicking on `-webkit-app-region: drag` surfaces.
  if (process.platform === 'win32') {
    const WM_INITMENU = 0x0116;
    const WM_NCRBUTTONUP = 0x00a5;
    let lastMenuAt = 0;
    const triggerCustomMenu = () => {
      const now = Date.now();
      if (now - lastMenuAt < 180) return;
      lastMenuAt = now;
      if (win.isDestroyed()) return;
      win.setEnabled(false);
      setTimeout(() => {
        if (!win.isDestroyed()) {
          win.setEnabled(true);
          showWidgetContextMenu(cfg.id);
        }
      }, 20);
    };
    win.hookWindowMessage(WM_INITMENU, () => {
      triggerCustomMenu();
    });
    win.hookWindowMessage(WM_NCRBUTTONUP, () => {
      triggerCustomMenu();
    });
  }

  // Persist resolved non-overlapping initial bounds immediately
  cfg.x = pos.x;
  cfg.y = pos.y;
  cfg.width = width;
  cfg.height = height;
  persistWidgetConfigs();

  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    (process.argv.includes('--dev') ? 'http://127.0.0.1:5173' : undefined);
  if (devUrl) {
    const sep = devUrl.includes('?') ? '&' : '?';
    void win.loadURL(`${devUrl}${sep}view=widget&id=${encodeURIComponent(cfg.id)}`);
  } else {
    void win.loadFile(path.resolve(__dirname, '..', 'dist', 'index.html'), {
      query: { view: 'widget', id: cfg.id },
    });
  }

  let boundsTimer: NodeJS.Timeout | null = null;
  const saveBoundsSoon = () => {
    if (adjustingBoundsIds.has(cfg.id)) return;
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => {
      if (win.isDestroyed() || adjustingBoundsIds.has(cfg.id)) return;
      const raw = win.getBounds();
      const clamped = clampToWorkArea(raw);
      const finalRect: Rect = {
        x: clamped.x,
        y: clamped.y,
        width: clamped.width,
        height: clamped.height,
      };
      if (
        finalRect.x !== raw.x ||
        finalRect.y !== raw.y ||
        finalRect.width !== raw.width ||
        finalRect.height !== raw.height
      ) {
        setWindowBoundsSafely(cfg.id, win, finalRect);
      }
      const list = loadWidgetConfigs();
      const target = list.find((c) => c.id === cfg.id);
      if (target) {
        target.x = finalRect.x;
        target.y = finalRect.y;
        target.width = finalRect.width;
        target.height = finalRect.height;
        persistWidgetConfigs();
      }
    }, 240);
  };

  win.on('moved', saveBoundsSoon);
  win.on('resized', saveBoundsSoon);
  win.on('closed', () => {
    if (boundsTimer) clearTimeout(boundsTimer);
    widgetWindows.delete(cfg.id);
  });

  widgetWindows.set(cfg.id, win);
  if (widgetsVisible) win.showInactive();
  else win.hide();
  return win;
}

export function closeWidgetWindow(id: DesktopWidgetId): void {
  const win = widgetWindows.get(id);
  if (win && !win.isDestroyed()) {
    win.close();
  }
  widgetWindows.delete(id);
}

export function saveWidgetConfig(
  partial: Partial<DesktopWidgetConfig> & { id: DesktopWidgetId }
): DesktopWidgetConfig[] {
  const list = loadWidgetConfigs();
  const idx = list.findIndex((c) => c.id === partial.id);
  if (idx === -1) return list;

  const prev = list[idx];
  const nextSize: DesktopWidgetSize =
    partial.size === 'small' || partial.size === 'medium' || partial.size === 'wide'
      ? partial.size
      : prev.size;

  const nextEnabled =
    partial.enabled !== undefined
      ? Boolean(partial.enabled)
      : partial.pinned === true
        ? true
        : prev.enabled;
  const nextPinned =
    partial.pinned !== undefined
      ? Boolean(partial.pinned)
      : nextEnabled
        ? prev.pinned
        : false;

  const sizeChanged = nextSize !== prev.size;
  const dims = WIDGET_SIZE_DIMENSIONS[nextSize];
  const updated: DesktopWidgetConfig = {
    ...prev,
    ...partial,
    id: prev.id,
    enabled: nextEnabled,
    pinned: nextPinned,
    size: nextSize,
    width: sizeChanged ? dims.width : partial.width ?? prev.width,
    height: sizeChanged ? dims.height : partial.height ?? prev.height,
  };
  list[idx] = updated;
  persistWidgetConfigs();

  const win = widgetWindows.get(updated.id);
  if (updated.enabled) {
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(Boolean(updated.pinned));
      if (sizeChanged) {
        const cur = win.getBounds();
        const nextPos = findNonOverlappingPosition(dims.width, dims.height, updated.id, cur);
        const finalRect: Rect = {
          x: nextPos.x,
          y: nextPos.y,
          width: dims.width,
          height: dims.height,
        };
        setWindowBoundsSafely(updated.id, win, finalRect);
        updated.x = finalRect.x;
        updated.y = finalRect.y;
        updated.width = finalRect.width;
        updated.height = finalRect.height;
        persistWidgetConfigs();
      }
      if (widgetsVisible) win.showInactive();
    } else {
      spawnWidgetWindow(updated);
    }
  } else if (win && !win.isDestroyed()) {
    closeWidgetWindow(updated.id);
  }

  notifyWidgetsChanged();
  return list;
}

export function setWidgetSize(
  id: DesktopWidgetId,
  size: DesktopWidgetSize
): DesktopWidgetConfig[] {
  return saveWidgetConfig({ id, size });
}

export function autoArrangeAllWidgets(): DesktopWidgetConfig[] {
  const list = loadWidgetConfigs();
  const openItems = list.filter((c) => c.enabled || widgetWindows.has(c.id));
  const workArea = getWorkArea();
  const topY = workArea.y + WIDGET_OUTER_MARGIN + 28;
  const maxY = workArea.y + workArea.height - WIDGET_OUTER_MARGIN;
  let colRightX = workArea.x + workArea.width - WIDGET_OUTER_MARGIN;
  let curY = topY;
  let colMaxWidth = 0;

  for (const cfg of openItems) {
    const win = widgetWindows.get(cfg.id);
    const dims = WIDGET_SIZE_DIMENSIONS[cfg.size] ?? WIDGET_SIZE_DIMENSIONS.medium;
    const width =
      win && !win.isDestroyed()
        ? win.getBounds().width
        : typeof cfg.width === 'number' && cfg.width >= 140
          ? cfg.width
          : dims.width;
    const height =
      win && !win.isDestroyed()
        ? win.getBounds().height
        : typeof cfg.height === 'number' && cfg.height >= 120
          ? cfg.height
          : dims.height;

    if (curY + height > maxY && curY > topY) {
      colRightX -= colMaxWidth + WIDGET_GRID_GAP;
      curY = topY;
      colMaxWidth = 0;
    }

    const rect = clampToWorkArea(
      {
        x: colRightX - width,
        y: curY,
        width,
        height,
      },
      workArea
    );

    cfg.x = rect.x;
    cfg.y = rect.y;
    cfg.width = rect.width;
    cfg.height = rect.height;

    if (win && !win.isDestroyed()) {
      setWindowBoundsSafely(cfg.id, win, rect);
    }

    curY = rect.y + rect.height + WIDGET_GRID_GAP;
    colMaxWidth = Math.max(colMaxWidth, rect.width);
  }

  persistWidgetConfigs();
  notifyWidgetsChanged();
  return list;
}

export function setWidgetSelectMode(id: DesktopWidgetId, selected: boolean): void {
  const win = widgetWindows.get(id);
  if (selected) selectedWidgetIds.add(id);
  else selectedWidgetIds.delete(id);
  if (win && !win.isDestroyed()) {
    win.setMovable(true);
    win.setResizable(true);
    win.webContents.send('island:widget-select-mode', { id, selected });
  }
}

export function showWidgetContextMenu(id: DesktopWidgetId): void {
  const list = loadWidgetConfigs();
  const cfg = list.find((c) => c.id === id);
  const win = widgetWindows.get(id);
  if (!cfg || !win || win.isDestroyed()) return;

  const isSelected = selectedWidgetIds.has(id);
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: isSelected ? 'Done Resizing' : 'Resize',
      click: () => {
        setWidgetSelectMode(id, !isSelected);
      },
    },
    {
      label: 'Remove',
      click: () => {
        selectedWidgetIds.delete(id);
        saveWidgetConfig({ id, enabled: false, pinned: false });
      },
    },
    {
      label: 'Uninstall',
      click: () => {
        selectedWidgetIds.delete(id);
        const def = DEFAULT_WIDGET_CONFIGS.find((c) => c.id === id);
        if (def) {
          saveWidgetConfig({
            ...def,
            id,
            enabled: false,
            pinned: false,
            x: undefined,
            y: undefined,
            width: def.width,
            height: def.height,
          });
        } else {
          saveWidgetConfig({ id, enabled: false, pinned: false });
        }
      },
    },
  ];
  if (id === 'weather') {
    template.push(
      { type: 'separator' },
      {
        label: 'Change City…',
        click: () => {
          if (!win.isDestroyed()) {
            win.webContents.send('island:widget-configure', id);
          }
        },
      }
    );
  }

  const menu = Menu.buildFromTemplate(template);

  menu.popup({ window: win });
}

export function toggleDesktopWidget(id: DesktopWidgetId, enabled: boolean): DesktopWidgetConfig[] {
  const next = Boolean(enabled) && ACTIVE_WIDGET_IDS.has(id);
  if (next) widgetsVisible = true;
  return saveWidgetConfig({ id, enabled: next, pinned: next ? undefined : false });
}

export function toggleAllDesktopWidgets(): WidgetsState {
  widgetsVisible = !widgetsVisible;
  for (const win of widgetWindows.values()) {
    if (win.isDestroyed()) continue;
    if (widgetsVisible) win.showInactive();
    else win.hide();
  }
  notifyWidgetsChanged();
  return getWidgetsState();
}

export function restoreWidgetsOnBoot(): void {
  const list = loadWidgetConfigs();
  for (const cfg of list) {
    if (ACTIVE_WIDGET_IDS.has(cfg.id) && cfg.enabled) {
      spawnWidgetWindow(cfg);
    }
  }
}

export function closeAllWidgetWindows(): void {
  flushScreenTime(true);
  for (const win of widgetWindows.values()) {
    if (!win.isDestroyed()) win.close();
  }
  widgetWindows.clear();
}

function mapWeatherTheme(code: number, isDay: boolean): WeatherTheme {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if (code === 2 || code === 3 || code === 45 || code === 48) return 'cloudy';
  return isDay ? 'sunny' : 'tranquil';
}

function wmoCodeToCondition(code: number, isDay = true): string {
  if (code >= 95) return 'Storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snowy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'Rainy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code === 3) return 'Overcast';
  if (code === 2) return 'Cloudy';
  if (code === 1) return isDay ? 'Sunny' : 'Mostly Clear';
  return isDay ? 'Sunny' : 'Clear';
}

function shortDayNameFromOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
}

function shortDayNameFromIso(isoDate: string | undefined, fallbackOffset: number): string {
  if (!isoDate) return shortDayNameFromOffset(fallbackOffset);
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return shortDayNameFromOffset(fallbackOffset);
  return parsed.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
}

function wttrCodeToWmo(raw: string | undefined): number {
  const c = parseInt(raw || '0', 10);
  if (c === 113) return 0;
  if (c === 116) return 2;
  if (c === 119 || c === 122) return 3;
  if (c === 143 || c === 248 || c === 260) return 45;
  if ([200, 386, 389, 392, 395].includes(c)) return 95;
  if ([179, 182, 185, 227, 230, 323, 326, 329, 332, 335, 338, 368, 371, 374, 377].includes(c)) {
    return 71;
  }
  if ([176, 263, 266, 281, 284, 293, 296, 299, 302, 305, 308, 311, 314, 317, 320, 353, 356, 359, 362, 365].includes(c)) {
    return 61;
  }
  return 2;
}

async function fetchWeatherViaWttr(city: string): Promise<WeatherData | null> {
  try {
    const pathPart = city ? encodeURIComponent(city) : '';
    const json = await fetchJsonWithTimeout<{
      current_condition?: {
        temp_C?: string;
        FeelsLikeC?: string;
        humidity?: string;
        windspeedKmph?: string;
        weatherCode?: string;
      }[];
      nearest_area?: { areaName?: { value?: string }[] }[];
      weather?: {
        date?: string;
        maxtempC?: string;
        mintempC?: string;
        avgtempC?: string;
        hourly?: { weatherCode?: string }[];
      }[];
    }>(`https://wttr.in/${pathPart}?format=j1`, 6500);

    const cur = json.current_condition?.[0];
    if (!cur) return null;
    const tempC = Math.round(parseFloat(cur.temp_C ?? '0'));
    if (!Number.isFinite(tempC)) return null;
    const code = wttrCodeToWmo(cur.weatherCode);
    const hour = new Date().getHours();
    const isDay = hour >= 6 && hour < 19;
    const theme = mapWeatherTheme(code, isDay);
    const todayW = json.weather?.[0];
    const tomorrowW = json.weather?.[1];
    const resolvedCity =
      json.nearest_area?.[0]?.areaName?.[0]?.value?.trim() || city || 'Local';
    const highC = Math.round(parseFloat(todayW?.maxtempC ?? String(tempC)));
    const lowC = Math.round(parseFloat(todayW?.mintempC ?? String(tempC)));
    const tmrTemp = Math.round(
      parseFloat(tomorrowW?.avgtempC ?? tomorrowW?.maxtempC ?? String(tempC))
    );
    const tmrCode = wttrCodeToWmo(tomorrowW?.hourly?.[4]?.weatherCode ?? cur.weatherCode);

    return {
      city: resolvedCity,
      tempC,
      highC: Number.isFinite(highC) ? highC : tempC,
      lowC: Number.isFinite(lowC) ? lowC : tempC,
      feelsLikeC: Math.round(parseFloat(cur.FeelsLikeC ?? String(tempC))),
      humidityPct: Math.round(parseFloat(cur.humidity ?? '0')),
      windKmh: Math.round(parseFloat(cur.windspeedKmph ?? '0')),
      code,
      condition: wmoCodeToCondition(code, isDay),
      theme,
      isDay,
      updatedAt: Date.now(),
      threeDay: [
        { day: shortDayNameFromOffset(-1), tempC: lowC, code },
        { day: shortDayNameFromOffset(0), tempC, code, isToday: true },
        {
          day: shortDayNameFromIso(tomorrowW?.date, 1),
          tempC: Number.isFinite(tmrTemp) ? tmrTemp : tempC,
          code: tmrCode,
        },
      ],
    };
  } catch (err) {
    console.warn('[Widgets] wttr.in fallback failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

const weatherCache = new Map<string, WeatherData>();
const stockCache = new Map<string, StockQuote>();

export async function fetchWeather(city?: string): Promise<WeatherData> {
  const cleanCity = (city || '').trim();
  const cacheKey = cleanCity.toLowerCase() || '__auto__';
  const cached = weatherCache.get(cacheKey);
  if (cached && !cached.error && Date.now() - cached.updatedAt < 10 * 60 * 1000) {
    return cached;
  }

  const fallback: WeatherData = {
    city: cleanCity || 'Local',
    tempC: 0,
    highC: 0,
    lowC: 0,
    feelsLikeC: 0,
    humidityPct: 0,
    windKmh: 0,
    code: 0,
    condition: 'Unavailable',
    isDay: true,
    updatedAt: Date.now(),
    error: 'Unable to fetch weather data',
  };

  try {
    let lat: number | undefined;
    let lon: number | undefined;
    let resolvedCity = cleanCity;

    if (cleanCity) {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=en&format=json`;
      const geoJson = await fetchJsonWithTimeout<{
        results?: { latitude?: number; longitude?: number; name?: string }[];
      }>(geoUrl, 6000);
      const hit = geoJson.results?.[0];
      if (hit && typeof hit.latitude === 'number' && typeof hit.longitude === 'number') {
        lat = hit.latitude;
        lon = hit.longitude;
        resolvedCity = hit.name || cleanCity;
      } else {
        console.warn('[Widgets] Weather error: city not found:', cleanCity);
        return cached ?? { ...fallback, error: `City "${cleanCity}" not found` };
      }
    } else {
      // 1. Primary IP geolocation via ipwho.is (more accurate city/region than geojs PoP)
      try {
        const ipJson = await fetchJsonWithTimeout<{
          success?: boolean;
          latitude?: number;
          longitude?: number;
          city?: string;
          region?: string;
        }>('https://ipwho.is/', 5000);
        if (
          ipJson.success !== false &&
          typeof ipJson.latitude === 'number' &&
          typeof ipJson.longitude === 'number'
        ) {
          lat = ipJson.latitude;
          lon = ipJson.longitude;
          if (ipJson.city || ipJson.region) resolvedCity = ipJson.city || ipJson.region || '';
        }
      } catch (err) {
        console.warn('[Widgets] ipwho.is lookup failed:', err instanceof Error ? err.message : err);
      }

      // 2. Fallback IP geolocation via ip-api.com
      if (typeof lat !== 'number' || typeof lon !== 'number') {
        try {
          const fbJson = await fetchJsonWithTimeout<{
            status?: string;
            lat?: number;
            lon?: number;
            city?: string;
          }>('http://ip-api.com/json/?fields=status,city,lat,lon', 5000);
          if (
            (fbJson.status === 'success' || fbJson.status === undefined) &&
            typeof fbJson.lat === 'number' &&
            typeof fbJson.lon === 'number'
          ) {
            lat = fbJson.lat;
            lon = fbJson.lon;
            if (fbJson.city) resolvedCity = fbJson.city;
          }
        } catch (err) {
          console.warn('[Widgets] ip-api.com lookup failed:', err instanceof Error ? err.message : err);
        }
      }

      // 3. Fallback IP geolocation via get.geojs.io
      if (typeof lat !== 'number' || typeof lon !== 'number') {
        try {
          const geo = await fetchJsonWithTimeout<{
            city?: string;
            latitude?: string | number;
            longitude?: string | number;
          }>('https://get.geojs.io/v1/ip/geo.json', 5000);
          const pLat = typeof geo.latitude === 'string' ? parseFloat(geo.latitude) : geo.latitude;
          const pLon = typeof geo.longitude === 'string' ? parseFloat(geo.longitude) : geo.longitude;
          if (typeof pLat === 'number' && Number.isFinite(pLat) && typeof pLon === 'number' && Number.isFinite(pLon)) {
            lat = pLat;
            lon = pLon;
            if (geo.city) resolvedCity = geo.city;
          }
        } catch (err) {
          console.warn('[Widgets] geojs.io lookup failed:', err instanceof Error ? err.message : err);
        }
      }

      // 4. Fallback: derive city from Windows system timezone and geocode via Open-Meteo
      if (typeof lat !== 'number' || typeof lon !== 'number') {
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
          const tzParts = tz.split('/');
          const rawTzCity = tzParts[tzParts.length - 1]?.replace(/_/g, ' ').trim();
          const tzAliases: Record<string, string> = {
            Calcutta: 'Kolkata',
            Saigon: 'Ho Chi Minh City',
            Kiev: 'Kyiv',
          };
          const tzCity = rawTzCity ? tzAliases[rawTzCity] || rawTzCity : '';
          if (tzCity) {
            const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(tzCity)}&count=1&language=en&format=json`;
            const geoJson = await fetchJsonWithTimeout<{
              results?: { latitude?: number; longitude?: number; name?: string }[];
            }>(geoUrl, 5000);
            const hit = geoJson.results?.[0];
            if (hit && typeof hit.latitude === 'number' && typeof hit.longitude === 'number') {
              lat = hit.latitude;
              lon = hit.longitude;
              resolvedCity = hit.name || tzCity;
            }
          }
        } catch (err) {
          console.warn('[Widgets] timezone geocode fallback failed:', err instanceof Error ? err.message : err);
        }
      }
    }

    if (typeof lat !== 'number' || typeof lon !== 'number') {
      const wttr = await fetchWeatherViaWttr(cleanCity);
      if (wttr) {
        weatherCache.set(cacheKey, wttr);
        return wttr;
      }
      console.warn('[Widgets] Weather error: could not determine location');
      return cached ?? { ...fallback, error: 'Could not determine location' };
    }

    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&hourly=temperature_2m,weather_code&past_days=1&forecast_days=2&timezone=auto`;

    const wJson = await fetchJsonWithTimeout<{
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        apparent_temperature?: number;
        is_day?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        weather_code?: number[];
      };
    }>(forecastUrl, 7000);

    const cur = wJson.current;
    if (!cur || typeof cur.temperature_2m !== 'number') {
      const wttr = await fetchWeatherViaWttr(resolvedCity || cleanCity);
      if (wttr) {
        weatherCache.set(cacheKey, wttr);
        return wttr;
      }
      console.warn('[Widgets] Weather error: missing current.temperature_2m from Open-Meteo');
      return cached ?? { ...fallback, city: resolvedCity || 'Local', error: 'Incomplete weather data' };
    }

    const tempC = Math.round(cur.temperature_2m);
    const code = cur.weather_code ?? 0;
    const isDay = (cur.is_day ?? 1) === 1;
    const theme = mapWeatherTheme(code, isDay);
    const dailyTimes = wJson.daily?.time ?? [];
    const dailyCodes = wJson.daily?.weather_code ?? [];
    const dailyMax = wJson.daily?.temperature_2m_max ?? [];
    const dailyMin = wJson.daily?.temperature_2m_min ?? [];

    // With past_days=1&forecast_days=2: index 0 = Yesterday, index 1 = Today, index 2 = Tomorrow
    const hasPastIndex = dailyTimes.length >= 3;
    const yIdx = hasPastIndex ? 0 : -1;
    const tIdx = hasPastIndex ? 1 : 0;
    const nIdx = hasPastIndex ? 2 : 1;

    const avgDaily = (idx: number, fb: number) => {
      if (idx < 0) return fb;
      const mx = dailyMax[idx];
      const mn = dailyMin[idx];
      if (typeof mx === 'number' && typeof mn === 'number') return Math.round((mx + mn) / 2);
      if (typeof mx === 'number') return Math.round(mx);
      if (typeof mn === 'number') return Math.round(mn);
      return fb;
    };

    const threeDay: WeatherDayItem[] = [
      {
        day: shortDayNameFromIso(yIdx >= 0 ? dailyTimes[yIdx] : undefined, -1),
        tempC: avgDaily(yIdx, tempC),
        code: yIdx >= 0 ? (dailyCodes[yIdx] ?? code) : code,
      },
      {
        day: shortDayNameFromIso(dailyTimes[tIdx], 0),
        tempC,
        code,
        isToday: true,
      },
      {
        day: shortDayNameFromIso(dailyTimes[nIdx], 1),
        tempC: avgDaily(nIdx, tempC),
        code: dailyCodes[nIdx] ?? code,
      },
    ];

    const hourlyTimes = wJson.hourly?.time ?? [];
    const hourlyTemps = wJson.hourly?.temperature_2m ?? [];
    const hourlyCodes = wJson.hourly?.weather_code ?? [];
    const curHour = new Date().getHours();
    const hourly = hourlyTimes
      .map((t, i) => ({
        time: t.slice(11, 16),
        tempC: Math.round(hourlyTemps[i] ?? tempC),
        code: hourlyCodes[i] ?? code,
        hourNum: parseInt(t.slice(11, 13), 10),
      }))
      .filter((h) => Number.isFinite(h.hourNum) && h.hourNum >= curHour)
      .slice(0, 6)
      .map(({ time, tempC: tc, code: c }) => ({ time, tempC: tc, code: c }));

    const result: WeatherData = {
      city: resolvedCity || 'Local',
      tempC,
      highC: Math.round(dailyMax[tIdx] ?? tempC),
      lowC: Math.round(dailyMin[tIdx] ?? tempC),
      feelsLikeC: Math.round(cur.apparent_temperature ?? tempC),
      humidityPct: Math.round(cur.relative_humidity_2m ?? 0),
      windKmh: Math.round(cur.wind_speed_10m ?? 0),
      code,
      condition: wmoCodeToCondition(code, isDay),
      theme,
      isDay,
      updatedAt: Date.now(),
      threeDay,
      hourly,
    };
    weatherCache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('[Widgets] Weather error:', err instanceof Error ? err.message : err);
    const wttr = await fetchWeatherViaWttr(cleanCity);
    if (wttr) {
      weatherCache.set(cacheKey, wttr);
      return wttr;
    }
    return (
      cached ?? {
        ...fallback,
        error: err instanceof Error ? err.message : 'Network error',
      }
    );
  }
}

export async function fetchStockQuotes(symbols: string[]): Promise<StockQuote[]> {
  const cleanSymbols = Array.from(
    new Set(
      (Array.isArray(symbols) ? symbols : [])
        .map((s) => String(s || '').trim().toUpperCase())
        .filter((s) => /^[A-Z0-9.\-^=]{1,15}$/.test(s))
    )
  ).slice(0, 12);

  if (cleanSymbols.length === 0) return [];

  const results = await Promise.all(
    cleanSymbols.map(async (symbol): Promise<StockQuote> => {
      const cached = stockCache.get(symbol);
      if (cached && !cached.error && Date.now() - cached.updatedAt < 60 * 1000) {
        return cached;
      }

      const enc = encodeURIComponent(symbol);
      const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
      let lastErr = 'Failed to load';

      for (const host of hosts) {
        try {
          const url = `https://${host}/v8/finance/chart/${enc}?interval=1d&range=5d`;
          const json = await fetchJsonWithTimeout<{
            chart?: {
              result?: {
                meta?: {
                  symbol?: string;
                  shortName?: string;
                  longName?: string;
                  currency?: string;
                  regularMarketPrice?: number;
                  chartPreviousClose?: number;
                  previousClose?: number;
                };
                indicators?: {
                  quote?: { close?: (number | null)[] }[];
                };
              }[];
            };
          }>(url, 6000);

          const r = json.chart?.result?.[0];
          const meta = r?.meta;
          if (!meta || typeof meta.regularMarketPrice !== 'number') {
            lastErr = 'No quote data';
            continue;
          }
          const price = meta.regularMarketPrice;
          const prevClose = meta.previousClose ?? meta.chartPreviousClose ?? price;
          const change = price - prevClose;
          const changePct = prevClose > 0 ? (change / prevClose) * 100 : 0;
          const rawCloses = r?.indicators?.quote?.[0]?.close ?? [];
          const sparkline = rawCloses
            .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
            .slice(-24);

          const quote: StockQuote = {
            symbol: meta.symbol || symbol,
            name: meta.shortName || meta.longName || symbol,
            price,
            change,
            changePct,
            currency: meta.currency || 'USD',
            sparkline: sparkline.length > 1 ? sparkline : [prevClose, price],
            updatedAt: Date.now(),
          };
          stockCache.set(symbol, quote);
          return quote;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : 'Failed to load';
        }
      }

      console.warn(`[Widgets] Stock error (${symbol}):`, lastErr);
      return (
        cached ?? {
          symbol,
          name: symbol,
          price: 0,
          change: 0,
          changePct: 0,
          currency: 'USD',
          sparkline: [],
          updatedAt: Date.now(),
          error: lastErr,
        }
      );
    })
  );

  return results;
}
