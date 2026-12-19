import { app, BrowserWindow, dialog, screen } from 'electron';
import { execFile } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export interface WallpaperItem {
  id: string;
  title: string;
  type: 'image' | 'video';
  resolution: string;
  fileSizeBytes?: number;
  thumbUrl: string;
  previewUrl: string;
  remoteUrl: string;
  localPath?: string;
  source: 'wallhaven' | 'curated-video' | 'custom';
  category?: string;
  downloadedAt?: number;
}

interface WallpaperStore {
  activeId: string; // 'none' or wallpaper id
  originalWindowsWallpaper?: string;
  items: WallpaperItem[];
}

export interface WallpaperStateResponse {
  activeId: string;
  items: WallpaperItem[];
}

const CURATED_FREE_VIDEOS: WallpaperItem[] = [
  {
    id: 'vid-aurora-waves',
    title: 'Aurora Night Sky',
    type: 'video',
    resolution: '1920x1080',
    thumbUrl: 'https://assets.mixkit.co/videos/preview/mixkit-stars-in-space-background-1610-large.mp4',
    previewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-stars-in-space-background-1610-large.mp4',
    remoteUrl: 'https://assets.mixkit.co/videos/preview/mixkit-stars-in-space-background-1610-large.mp4',
    source: 'curated-video',
    category: 'space',
  },
  {
    id: 'vid-abstract-fluid',
    title: 'Dark Liquid Waves',
    type: 'video',
    resolution: '1920x1080',
    thumbUrl: 'https://assets.mixkit.co/videos/preview/mixkit-ink-swirling-in-water-196-large.mp4',
    previewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-ink-swirling-in-water-196-large.mp4',
    remoteUrl: 'https://assets.mixkit.co/videos/preview/mixkit-ink-swirling-in-water-196-large.mp4',
    source: 'curated-video',
    category: 'abstract',
  },
  {
    id: 'vid-forest-mist',
    title: 'Misty Pine Forest',
    type: 'video',
    resolution: '1920x1080',
    thumbUrl: 'https://assets.mixkit.co/videos/preview/mixkit-forest-stream-in-the-sunlight-529-large.mp4',
    previewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-forest-stream-in-the-sunlight-529-large.mp4',
    remoteUrl: 'https://assets.mixkit.co/videos/preview/mixkit-forest-stream-in-the-sunlight-529-large.mp4',
    source: 'curated-video',
    category: 'nature',
  },
  {
    id: 'vid-neon-grid',
    title: 'Neon Synth Horizon',
    type: 'video',
    resolution: '1920x1080',
    thumbUrl: 'https://assets.mixkit.co/videos/preview/mixkit-futuristic-tunnel-with-neon-lights-31924-large.mp4',
    previewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-futuristic-tunnel-with-neon-lights-31924-large.mp4',
    remoteUrl: 'https://assets.mixkit.co/videos/preview/mixkit-futuristic-tunnel-with-neon-lights-31924-large.mp4',
    source: 'curated-video',
    category: 'dark',
  },
  {
    id: 'vid-ocean-sunset',
    title: 'Calm Ocean Sunset',
    type: 'video',
    resolution: '1920x1080',
    thumbUrl: 'https://assets.mixkit.co/videos/preview/mixkit-waves-in-the-water-1164-large.mp4',
    previewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-waves-in-the-water-1164-large.mp4',
    remoteUrl: 'https://assets.mixkit.co/videos/preview/mixkit-waves-in-the-water-1164-large.mp4',
    source: 'curated-video',
    category: 'nature',
  },
  {
    id: 'vid-rain-window',
    title: 'Rainy City Night',
    type: 'video',
    resolution: '1920x1080',
    thumbUrl: 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-water-surface-18312-large.mp4',
    previewUrl: 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-water-surface-18312-large.mp4',
    remoteUrl: 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-water-surface-18312-large.mp4',
    source: 'curated-video',
    category: 'dark',
  },
];

let videoWallpaperWindow: BrowserWindow | null = null;

function getWallpapersDir(): string {
  const dir = path.join(app.getPath('userData'), 'wallpapers');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getStorePath(): string {
  return path.join(getWallpapersDir(), 'index.json');
}

function loadStore(): WallpaperStore {
  try {
    const raw = fs.readFileSync(getStorePath(), 'utf-8');
    const parsed = JSON.parse(raw) as WallpaperStore;
    const validItems = (Array.isArray(parsed.items) ? parsed.items : []).filter(
      (it) => it.localPath && fs.existsSync(it.localPath)
    );
    return {
      activeId: parsed.activeId || 'none',
      originalWindowsWallpaper: parsed.originalWindowsWallpaper,
      items: validItems,
    };
  } catch {
    return { activeId: 'none', items: [] };
  }
}

function saveStore(store: WallpaperStore): void {
  try {
    fs.writeFileSync(getStorePath(), JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // ignore write failures
  }
}

function runPowerShell(script: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { windowsHide: true, timeout: 12000 },
      (err, stdout) => {
        if (err) reject(err);
        else resolve((stdout || '').trim());
      }
    );
  });
}

async function getCurrentWindowsWallpaperPath(): Promise<string> {
  try {
    const out = await runPowerShell(
      `(Get-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name WallPaper -ErrorAction SilentlyContinue).WallPaper`
    );
    return out || '';
  } catch {
    return '';
  }
}

async function setWindowsStaticWallpaper(imagePath: string): Promise<boolean> {
  const escaped = imagePath.replace(/'/g, "''");
  const script = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class AdyberWallpaper {
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  public static extern bool SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
"@
[AdyberWallpaper]::SystemParametersInfo(0x0014, 0, '${escaped}', 3) | Out-Null
`;
  try {
    await runPowerShell(script);
    return true;
  } catch {
    return false;
  }
}

async function attachWindowToDesktopWorkerW(win: BrowserWindow): Promise<void> {
  try {
    const buf = win.getNativeWindowHandle();
    const hwndNum =
      process.arch === 'x64' || process.arch === 'arm64'
        ? buf.readBigUInt64LE(0).toString()
        : buf.readUInt32LE(0).toString();
    const script = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class AdyberDesktopHost {
  public delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern IntPtr FindWindowEx(IntPtr hwndParent, IntPtr hwndChildAfter, string lpszClass, string lpszWindow);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult);
  [DllImport("user32.dll")]
  public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern IntPtr SetParent(IntPtr hWndChild, IntPtr hWndNewParent);
  public static void Attach(long targetHwnd) {
    IntPtr progman = FindWindow("Progman", null);
    IntPtr result = IntPtr.Zero;
    SendMessageTimeout(progman, 0x052C, IntPtr.Zero, IntPtr.Zero, 0, 1000, out result);
    IntPtr workerw = IntPtr.Zero;
    EnumWindows((tophandle, topparamhandle) => {
      IntPtr p = FindWindowEx(tophandle, IntPtr.Zero, "SHELLDLL_DefView", null);
      if (p != IntPtr.Zero) {
        workerw = FindWindowEx(IntPtr.Zero, tophandle, "WorkerW", null);
      }
      return true;
    }, IntPtr.Zero);
    if (workerw != IntPtr.Zero) {
      SetParent(new IntPtr(targetHwnd), workerw);
    }
  }
}
"@
[AdyberDesktopHost]::Attach(${hwndNum})
`;
    await runPowerShell(script);
  } catch {
    // ignore if desktop worker attach is unavailable
  }
}

export function closeVideoWallpaperWindow(): void {
  if (videoWallpaperWindow && !videoWallpaperWindow.isDestroyed()) {
    videoWallpaperWindow.close();
  }
  videoWallpaperWindow = null;
}

async function launchVideoWallpaperWindow(videoPath: string): Promise<void> {
  closeVideoWallpaperWindow();
  const primary = screen.getPrimaryDisplay();
  const { x, y, width, height } = primary.bounds;
  const win = new BrowserWindow({
    x,
    y,
    width,
    height,
    frame: false,
    transparent: false,
    skipTaskbar: true,
    focusable: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    backgroundColor: '#000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setIgnoreMouseEvents(true, { forward: true });
  const fileUrl = `file:///${videoPath.replace(/\\/g, '/')}`;
  const html = `<!doctype html><html><body style="margin:0;overflow:hidden;background:#000;"><video src="${fileUrl}" autoplay loop muted playsinline style="width:100vw;height:100vh;object-fit:cover;display:block;"></video></body></html>`;
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  await attachWindowToDesktopWorkerW(win);
  videoWallpaperWindow = win;
  win.on('closed', () => {
    if (videoWallpaperWindow === win) videoWallpaperWindow = null;
  });
}

export async function searchWallpapers(opts: {
  query?: string;
  category?: string;
  page?: number;
}): Promise<{ items: WallpaperItem[]; hasMore: boolean; error?: string }> {
  const query = (opts.query || '').trim();
  const category = (opts.category || 'all').toLowerCase();
  const page = Math.max(1, opts.page || 1);

  if (category === 'video') {
    const filtered = query
      ? CURATED_FREE_VIDEOS.filter(
          (v) =>
            v.title.toLowerCase().includes(query.toLowerCase()) ||
            (v.category || '').toLowerCase().includes(query.toLowerCase())
        )
      : CURATED_FREE_VIDEOS;
    const store = loadStore();
    const localMap = new Map(store.items.map((it) => [it.id, it.localPath]));
    return {
      items: filtered.map((it) => ({ ...it, localPath: localMap.get(it.id) })),
      hasMore: false,
    };
  }

  const params = new URLSearchParams();
  params.set('purity', '100');
  params.set('page', String(page));

  let categoriesFlag = '111';
  let sorting = 'toplist';
  let qParts: string[] = [];

  if (category === 'anime') {
    categoriesFlag = '010';
  } else if (category === 'dark') {
    qParts.push('dark', 'amoled');
    sorting = 'favorites';
  } else if (category === 'minimal') {
    qParts.push('minimalist');
  } else if (category === 'abstract') {
    qParts.push('abstract', '3d');
  } else if (category === 'nature') {
    qParts.push('nature', 'landscape');
  } else if (category === 'space') {
    qParts.push('space', 'nebula');
  } else if (category === '4k') {
    params.set('atleast', '3840x2160');
  }

  if (query) {
    qParts = [query];
  }

  if (qParts.length > 0) {
    params.set('q', qParts.join(' '));
  }
  params.set('categories', categoriesFlag);
  params.set('sorting', sorting);

  const url = `https://wallhaven.cc/api/v1/search?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AdyberIsland/2.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { items: [], hasMore: false, error: `Search unavailable (${res.status})` };
    }
    const json = (await res.json()) as {
      data?: Array<{
        id: string;
        resolution: string;
        file_size: number;
        path: string;
        category: string;
        thumbs: { large: string; original: string; small: string };
      }>;
      meta?: { current_page: number; last_page: number };
    };
    const store = loadStore();
    const localMap = new Map(store.items.map((it) => [it.id, it.localPath]));

    const items: WallpaperItem[] = (json.data || []).map((w) => ({
      id: `wh-${w.id}`,
      title: `Wallpaper ${w.id.toUpperCase()}`,
      type: 'image',
      resolution: w.resolution || '1920x1080',
      fileSizeBytes: w.file_size,
      thumbUrl: w.thumbs?.large || w.thumbs?.small || w.path,
      previewUrl: w.path,
      remoteUrl: w.path,
      localPath: localMap.get(`wh-${w.id}`),
      source: 'wallhaven',
      category: w.category || category,
    }));

    const hasMore = Boolean(
      json.meta && json.meta.current_page < json.meta.last_page
    );
    return { items, hasMore };
  } catch (err) {
    clearTimeout(timer);
    return {
      items: [],
      hasMore: false,
      error: err instanceof Error ? err.message : 'Network request failed',
    };
  }
}

export function getWallpaperState(): WallpaperStateResponse {
  const store = loadStore();
  return { activeId: store.activeId, items: store.items };
}

export async function downloadWallpaper(item: WallpaperItem): Promise<WallpaperItem> {
  const store = loadStore();
  const existing = store.items.find((it) => it.id === item.id);
  if (existing?.localPath && fs.existsSync(existing.localPath)) {
    return existing;
  }

  const extMatch = item.remoteUrl.match(/\.(png|jpe?g|webp|bmp|mp4|webm|mov)(?:$|\?)/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : item.type === 'video' ? 'mp4' : 'jpg';
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const destPath = path.join(getWallpapersDir(), `${safeId}.${ext}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  const res = await fetch(item.remoteUrl, {
    headers: { 'User-Agent': 'AdyberIsland/2.0' },
    signal: controller.signal,
  });
  clearTimeout(timer);
  if (!res.ok) {
    throw new Error(`Download failed (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);

  const saved: WallpaperItem = {
    ...item,
    localPath: destPath,
    fileSizeBytes: buf.byteLength,
    downloadedAt: Date.now(),
  };
  const nextItems = [saved, ...store.items.filter((it) => it.id !== saved.id)];
  saveStore({ ...store, items: nextItems });
  return saved;
}

export async function applyWallpaper(id: string): Promise<WallpaperStateResponse> {
  const store = loadStore();
  if (id === 'none') {
    closeVideoWallpaperWindow();
    if (store.originalWindowsWallpaper && fs.existsSync(store.originalWindowsWallpaper)) {
      await setWindowsStaticWallpaper(store.originalWindowsWallpaper);
    }
    const nextStore: WallpaperStore = { ...store, activeId: 'none' };
    saveStore(nextStore);
    return { activeId: nextStore.activeId, items: nextStore.items };
  }

  const target = store.items.find((it) => it.id === id);
  if (!target?.localPath || !fs.existsSync(target.localPath)) {
    throw new Error('Wallpaper is not downloaded yet');
  }

  if (!store.originalWindowsWallpaper) {
    const orig = await getCurrentWindowsWallpaperPath();
    if (orig) store.originalWindowsWallpaper = orig;
  }

  if (target.type === 'video') {
    await launchVideoWallpaperWindow(target.localPath);
  } else {
    closeVideoWallpaperWindow();
    await setWindowsStaticWallpaper(target.localPath);
  }

  const nextStore: WallpaperStore = { ...store, activeId: target.id };
  saveStore(nextStore);
  return { activeId: nextStore.activeId, items: nextStore.items };
}

export async function pickCustomWallpaper(parentWindow?: BrowserWindow | null): Promise<WallpaperItem | null> {
  const dialogOptions: Electron.OpenDialogOptions = {
    title: 'Choose Image or Video Wallpaper',
    properties: ['openFile'],
    filters: [
      {
        name: 'Wallpapers (Images & Videos)',
        extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'mp4', 'webm', 'mov'],
      },
    ],
  };
  const result =
    parentWindow && !parentWindow.isDestroyed()
      ? await dialog.showOpenDialog(parentWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);
  if (result.canceled || result.filePaths.length === 0) return null;

  const srcPath = result.filePaths[0];
  const ext = path.extname(srcPath).toLowerCase().replace('.', '');
  const isVideo = ['mp4', 'webm', 'mov'].includes(ext);
  const stat = fs.statSync(srcPath);
  const id = `custom-${Date.now()}`;
  const destPath = path.join(getWallpapersDir(), `${id}.${ext || (isVideo ? 'mp4' : 'png')}`);
  fs.copyFileSync(srcPath, destPath);

  const fileUrl = `file:///${destPath.replace(/\\/g, '/')}`;
  const item: WallpaperItem = {
    id,
    title: path.basename(srcPath, path.extname(srcPath)),
    type: isVideo ? 'video' : 'image',
    resolution: 'Custom',
    fileSizeBytes: stat.size,
    thumbUrl: fileUrl,
    previewUrl: fileUrl,
    remoteUrl: fileUrl,
    localPath: destPath,
    source: 'custom',
    downloadedAt: Date.now(),
  };

  const store = loadStore();
  saveStore({ ...store, items: [item, ...store.items] });
  return item;
}

export async function deleteWallpaper(id: string): Promise<WallpaperStateResponse> {
  const store = loadStore();
  const target = store.items.find((it) => it.id === id);
  if (target?.localPath) {
    const dir = path.resolve(getWallpapersDir());
    const resolved = path.resolve(target.localPath);
    if (resolved.startsWith(dir) && fs.existsSync(resolved)) {
      try {
        fs.unlinkSync(resolved);
      } catch {
        // ignore unlink errors
      }
    }
  }
  const nextItems = store.items.filter((it) => it.id !== id);
  let nextActive = store.activeId;
  if (nextActive === id) {
    nextActive = 'none';
    closeVideoWallpaperWindow();
    if (store.originalWindowsWallpaper && fs.existsSync(store.originalWindowsWallpaper)) {
      await setWindowsStaticWallpaper(store.originalWindowsWallpaper);
    }
  }
  const nextStore: WallpaperStore = { ...store, activeId: nextActive, items: nextItems };
  saveStore(nextStore);
  return { activeId: nextStore.activeId, items: nextStore.items };
}

export async function restoreActiveWallpaperOnBoot(): Promise<void> {
  const store = loadStore();
  if (store.activeId && store.activeId !== 'none') {
    const target = store.items.find((it) => it.id === store.activeId);
    if (target?.type === 'video' && target.localPath && fs.existsSync(target.localPath)) {
      await launchVideoWallpaperWindow(target.localPath);
    }
  }
}
