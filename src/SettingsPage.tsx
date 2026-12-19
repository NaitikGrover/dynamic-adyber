import { useEffect, useState, type ReactNode } from 'react';
import type { EyeMood } from './components/AnimatedEyes';
import { IslandAvatar } from './components/IslandAvatar';
import { WallpapersSection } from './components/WallpapersSection';
import { WidgetsSection } from './components/WidgetsSection';
import type {
  AvatarPreset,
  ClosedPillItemConfig,
  ClosedPillItemId,
  IslandHotkeys,
  IslandSettings,
  MusicBuddyStyle,
  OpenNavTabId,
} from './types';

type SettingsSection =
  | 'general'
  | 'appearance'
  | 'avatars'
  | 'themes'
  | 'widgets'
  | 'wallpapers'
  | 'music-screen'
  | 'popups'
  | 'hotkeys'
  | 'clipboard';

const DEFAULT_CLOSED_PILL_ITEMS: ClosedPillItemConfig[] = [
  { id: 'avatar', enabled: true, slot: 'left' },
  { id: 'clock', enabled: true, slot: 'mid' },
  { id: 'music', enabled: true, slot: 'right' },
  { id: 'weather', enabled: false, slot: 'right' },
];

const DEFAULT_EXTENDED_MENU_ORDER: OpenNavTabId[] = [
  'home',
  'clipboard',
  'shelf',
  'command',
  'calendar',
  'media',
  'notepad',
  'tools',
];

const EXTENDED_TAB_LABELS: Record<OpenNavTabId, string> = {
  home: 'Home',
  clipboard: 'Clipboard',
  shelf: 'File Shelf',
  command: 'Command',
  calendar: 'Calendar',
  media: 'Media',
  notepad: 'Notepad',
  tools: 'Tools',
};

const CLOSED_PILL_META: Record<ClosedPillItemId, { label: string; sub: string }> = {
  avatar: { label: 'Avatar / Eyes', sub: 'Character companion in the folded pill' },
  clock: { label: 'Clock / Timer', sub: 'Current time, timer, or stopwatch' },
  music: { label: 'Music Badge', sub: 'Now-playing artwork & equalizer' },
  weather: { label: 'Weather', sub: 'Live temperature indicator' },
};

const ISLAND_COLORS = [
  { label: 'Theme Default', value: '' },
  { label: 'Midnight', value: '#181822' },
  { label: 'Navy', value: '#13223a' },
  { label: 'Violet', value: '#27193f' },
  { label: 'Forest', value: '#122c23' },
  { label: 'Burgundy', value: '#381523' },
  { label: 'Espresso', value: '#2d2118' },
  { label: 'Cream', value: '#eee8dc' },
  { label: 'Mint', value: '#dcefe8' },
  { label: 'Lavender', value: '#e6e2f5' },
];

const ACCENT_COLORS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'Indigo', value: '#818cf8' },
  { label: 'Green', value: '#22c55e' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Rose', value: '#ec4899' },
  { label: 'Purple', value: '#a855f7' },
];

const DARK_THEME_PRESETS: {
  id: string;
  name: string;
  sub: string;
  bgPreview: string;
  dotColor: string;
  patch: Partial<IslandSettings>;
}[] = [
  { id: 'obsidian', name: 'OLED Obsidian', sub: 'Pure contrast black', bgPreview: 'linear-gradient(135deg, #060608 0%, #14151c 100%)', dotColor: '#ffffff', patch: { themeMode: 'dark', islandColor: '', accentColor: '#ffffff', cornerRadius: 20, foldedTransparency: 0, openTransparency: 0 } },
  { id: 'midnight-slate', name: 'Midnight Slate', sub: 'Cool indigo-slate', bgPreview: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', dotColor: '#38bdf8', patch: { themeMode: 'dark', islandColor: '#131d31', accentColor: '#3b82f6', cornerRadius: 22 } },
  { id: 'nordic-plum', name: 'Nordic Plum', sub: 'Deep violet-charcoal', bgPreview: 'linear-gradient(135deg, #1b132b 0%, #2b1d45 100%)', dotColor: '#a855f7', patch: { themeMode: 'dark', islandColor: '#221736', accentColor: '#a855f7', cornerRadius: 22 } },
  { id: 'forest-pine', name: 'Forest Pine', sub: 'Muted emerald dark', bgPreview: 'linear-gradient(135deg, #0b2019 0%, #14362a 100%)', dotColor: '#22c55e', patch: { themeMode: 'dark', islandColor: '#102920', accentColor: '#22c55e', cornerRadius: 20 } },
  { id: 'warm-espresso', name: 'Warm Espresso', sub: 'Roast brown & amber', bgPreview: 'linear-gradient(135deg, #1f1712 0%, #30221a 100%)', dotColor: '#f59e0b', patch: { themeMode: 'dark', islandColor: '#271c15', accentColor: '#f59e0b', cornerRadius: 20 } },
  { id: 'crimson-velvet', name: 'Crimson Velvet', sub: 'Deep burgundy rose', bgPreview: 'linear-gradient(135deg, #271019 0%, #3d1826 100%)', dotColor: '#ec4899', patch: { themeMode: 'dark', islandColor: '#31131f', accentColor: '#ec4899', cornerRadius: 22 } },
  { id: 'cobalt-night', name: 'Cobalt Night', sub: 'Royal sapphire dark', bgPreview: 'linear-gradient(135deg, #0c1b3a 0%, #163266 100%)', dotColor: '#60a5fa', patch: { themeMode: 'dark', islandColor: '#10244a', accentColor: '#3b82f6', cornerRadius: 22 } },
  { id: 'charcoal-teal', name: 'Charcoal Teal', sub: 'Cyan-slate balance', bgPreview: 'linear-gradient(135deg, #0d1f24 0%, #15343d 100%)', dotColor: '#2dd4bf', patch: { themeMode: 'dark', islandColor: '#112930', accentColor: '#22c55e', cornerRadius: 20 } },
  { id: 'cyber-magenta', name: 'Cyber Dusk', sub: 'Neon plum-indigo', bgPreview: 'linear-gradient(135deg, #1d1029 0%, #331947 100%)', dotColor: '#f472b6', patch: { themeMode: 'dark', islandColor: '#261436', accentColor: '#ec4899', cornerRadius: 24 } },
  { id: 'deep-ocean', name: 'Abyssal Navy', sub: 'Mariana trench blue', bgPreview: 'linear-gradient(135deg, #08121f 0%, #11233b 100%)', dotColor: '#818cf8', patch: { themeMode: 'dark', islandColor: '#0c192c', accentColor: '#818cf8', cornerRadius: 20 } },
  { id: 'mocha-bronze', name: 'Mocha Bronze', sub: 'Earthy warm neutral', bgPreview: 'linear-gradient(135deg, #1c1816 0%, #2d2622 100%)', dotColor: '#fbbf24', patch: { themeMode: 'dark', islandColor: '#241f1c', accentColor: '#f59e0b', cornerRadius: 20 } },
  { id: 'graphite-mono', name: 'Graphite Mono', sub: 'Neutral studio grey', bgPreview: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)', dotColor: '#f4f4f5', patch: { themeMode: 'dark', islandColor: '#1f1f24', accentColor: '#ffffff', cornerRadius: 18 } },
];

const LIGHT_THEME_PRESETS: typeof DARK_THEME_PRESETS = [
  { id: 'alabaster', name: 'Pure Alabaster', sub: 'Crisp studio white', bgPreview: 'linear-gradient(135deg, #ffffff 0%, #e8ebf2 100%)', dotColor: '#0b0b0e', patch: { themeMode: 'light', islandColor: '', accentColor: '#3b82f6', cornerRadius: 20, foldedTransparency: 0, openTransparency: 0 } },
  { id: 'warm-paper', name: 'Warm Paper', sub: 'Soft ivory cream', bgPreview: 'linear-gradient(135deg, #f7f3ea 0%, #e8e0cf 100%)', dotColor: '#d97706', patch: { themeMode: 'light', islandColor: '#eee8dc', accentColor: '#f59e0b', cornerRadius: 20 } },
  { id: 'mint-mist', name: 'Mint Mist', sub: 'Calm sage pastel', bgPreview: 'linear-gradient(135deg, #e7f6f0 0%, #cde7dc 100%)', dotColor: '#16a34a', patch: { themeMode: 'light', islandColor: '#dcefe8', accentColor: '#22c55e', cornerRadius: 22 } },
  { id: 'soft-lavender', name: 'Soft Lavender', sub: 'Airy lilac tint', bgPreview: 'linear-gradient(135deg, #efecfa 0%, #dcd6f2 100%)', dotColor: '#7c3aed', patch: { themeMode: 'light', islandColor: '#e6e2f5', accentColor: '#818cf8', cornerRadius: 22 } },
  { id: 'sky-porcelain', name: 'Sky Porcelain', sub: 'Clean ice blue', bgPreview: 'linear-gradient(135deg, #eaf3ff 0%, #d4e6fc 100%)', dotColor: '#2563eb', patch: { themeMode: 'light', islandColor: '#e1edfc', accentColor: '#3b82f6', cornerRadius: 22 } },
  { id: 'peach-cream', name: 'Peach Cream', sub: 'Soft apricot glow', bgPreview: 'linear-gradient(135deg, #fdf0e6 0%, #f7dcc8 100%)', dotColor: '#ea580c', patch: { themeMode: 'light', islandColor: '#f6e6d9', accentColor: '#f59e0b', cornerRadius: 22 } },
  { id: 'rose-silk', name: 'Rose Silk', sub: 'Delicate blush pink', bgPreview: 'linear-gradient(135deg, #fcebf1 0%, #f5d4e0 100%)', dotColor: '#db2777', patch: { themeMode: 'light', islandColor: '#f5e1e8', accentColor: '#ec4899', cornerRadius: 22 } },
  { id: 'sage-stone', name: 'Sage Stone', sub: 'Nordic warm grey', bgPreview: 'linear-gradient(135deg, #eef0ed 0%, #dde1dc 100%)', dotColor: '#1f2937', patch: { themeMode: 'light', islandColor: '#e6e8e4', accentColor: '#22c55e', cornerRadius: 18 } },
  { id: 'cool-cloud', name: 'Cool Cloud', sub: 'Minimal silver white', bgPreview: 'linear-gradient(135deg, #f3f5f8 0%, #dfe5ec 100%)', dotColor: '#4f46e5', patch: { themeMode: 'light', islandColor: '#eaeff5', accentColor: '#818cf8', cornerRadius: 20 } },
];

const GLASS_THEME_PRESETS: typeof DARK_THEME_PRESETS = [
  { id: 'apple-frosted', name: 'Apple Liquid Glass', sub: 'Balanced frosted depth', bgPreview: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(28,36,56,0.75) 100%)', dotColor: '#3b82f6', patch: { themeMode: 'glass', islandColor: '', glassBlur: 28, accentColor: '#3b82f6', cornerRadius: 22 } },
  { id: 'crystal-ice', name: 'Crystal Ice', sub: 'Cool sky refraction', bgPreview: 'linear-gradient(135deg, rgba(125,211,252,0.34) 0%, rgba(15,35,64,0.8) 100%)', dotColor: '#38bdf8', patch: { themeMode: 'glass', islandColor: '#13223a', glassBlur: 32, accentColor: '#3b82f6', cornerRadius: 24 } },
  { id: 'smoked-quartz', name: 'Smoked Quartz', sub: 'Dark obsidian glass', bgPreview: 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(10,11,16,0.88) 100%)', dotColor: '#ffffff', patch: { themeMode: 'glass', islandColor: '#12131a', glassBlur: 24, accentColor: '#ffffff', cornerRadius: 20 } },
  { id: 'aurora-glass', name: 'Aurora Violet', sub: 'Vibrant plum prism', bgPreview: 'linear-gradient(135deg, rgba(168,85,247,0.36) 0%, rgba(39,25,63,0.82) 100%)', dotColor: '#a855f7', patch: { themeMode: 'glass', islandColor: '#27193f', glassBlur: 34, accentColor: '#a855f7', cornerRadius: 24 } },
  { id: 'rose-quartz', name: 'Rose Quartz', sub: 'Soft magenta frost', bgPreview: 'linear-gradient(135deg, rgba(236,72,153,0.32) 0%, rgba(56,21,35,0.8) 100%)', dotColor: '#ec4899', patch: { themeMode: 'glass', islandColor: '#381523', glassBlur: 30, accentColor: '#ec4899', cornerRadius: 24 } },
  { id: 'emerald-glass', name: 'Emerald Prism', sub: 'Translucent forest', bgPreview: 'linear-gradient(135deg, rgba(34,197,94,0.28) 0%, rgba(18,44,35,0.82) 100%)', dotColor: '#22c55e', patch: { themeMode: 'glass', islandColor: '#122c23', glassBlur: 30, accentColor: '#22c55e', cornerRadius: 22 } },
  { id: 'amber-glass', name: 'Amber Glass', sub: 'Warm sunset tint', bgPreview: 'linear-gradient(135deg, rgba(245,158,11,0.3) 0%, rgba(45,33,24,0.84) 100%)', dotColor: '#f59e0b', patch: { themeMode: 'glass', islandColor: '#2d2118', glassBlur: 28, accentColor: '#f59e0b', cornerRadius: 22 } },
  { id: 'cobalt-frost', name: 'Cobalt Frost', sub: 'Deep electric glass', bgPreview: 'linear-gradient(135deg, rgba(59,130,246,0.34) 0%, rgba(16,32,68,0.84) 100%)', dotColor: '#60a5fa', patch: { themeMode: 'glass', islandColor: '#102044', glassBlur: 34, accentColor: '#3b82f6', cornerRadius: 24 } },
  { id: 'champagne-mist', name: 'Champagne Mist', sub: 'Bright pearlescent', bgPreview: 'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(220,216,208,0.65) 100%)', dotColor: '#0b0b0e', patch: { themeMode: 'glass', islandColor: '#eee8dc', glassBlur: 26, accentColor: '#f59e0b', cornerRadius: 22 } },
  { id: 'indigo-haze', name: 'Indigo Haze', sub: 'Soft twilight blur', bgPreview: 'linear-gradient(135deg, rgba(129,140,248,0.34) 0%, rgba(24,24,42,0.84) 100%)', dotColor: '#818cf8', patch: { themeMode: 'glass', islandColor: '#18182a', glassBlur: 32, accentColor: '#818cf8', cornerRadius: 22 } },
];

const BROWSER_EXES = [
  'chrome.exe',
  'msedge.exe',
  'brave.exe',
  'firefox.exe',
  'opera.exe',
  'vivaldi.exe',
  'tor.exe',
];

const DEFAULT_HOTKEYS: IslandHotkeys = {
  toggleIsland: 'Alt+Space',
  openClipboard: 'CommandOrControl+Shift+V',
  screenshot: 'CommandOrControl+Shift+S',
  qrScan: 'CommandOrControl+Shift+Q',
  mediaToggle: 'Alt+P',
  nextTrack: 'Alt+Right',
  prevTrack: 'Alt+Left',
  volumeUp: 'Alt+Up',
  volumeDown: 'Alt+Down',
  volumeMute: 'Alt+M',
  toggleWidgets: 'CommandOrControl+Alt+W',
  openSettings: 'CommandOrControl+Alt+S',
  screenRecord: 'CommandOrControl+Shift+R',
  openCommand: 'CommandOrControl+Shift+Space',
  quickNote: 'CommandOrControl+Shift+N',
  colorPicker: 'CommandOrControl+Shift+C',
  ocrSnip: 'CommandOrControl+Shift+T',
};

const CHARACTER_CARDS: AvatarPreset[] = [
  { id: 'none', name: 'None', desc: 'Minimal clock-only folded pill.', character: 'none' },
  { id: 'eyes', name: 'Eyes', desc: 'Cursor-tracking eyes with happy, sleepy & sad moods.', character: 'eyes' },
  { id: 'legs', name: 'Island on Legs', desc: 'Living eyes inside with swaying legs below.', character: 'legs' },
  { id: 'tail', name: 'Island with Tail', desc: 'Expressive eyes with an animated wagging tail.', character: 'tail' },
];

function formatAccelerator(e: React.KeyboardEvent): string | null {
  const key = e.key;
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(key)) return null;
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('CommandOrControl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (parts.length === 0) return null;
  const normalized =
    key === ' '
      ? 'Space'
      : key.length === 1
        ? key.toUpperCase()
        : key.replace(/^Arrow/, '');
  parts.push(normalized);
  return parts.join('+');
}

function prettyAccel(accel: string): string {
  return accel
    .replace(/CommandOrControl/g, 'Ctrl')
    .replace(/\+/g, ' + ');
}

function formatPreviewTime(tf: IslandSettings['timeFormat']): string {
  const now = new Date();
  if (tf === '24h') {
    return now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return now
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\s*(AM|PM)$/i, '');
}

function isPreviewLight(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

function FoldedIslandPreview({
  settings,
  mood = 'normal',
}: {
  settings: IslandSettings;
  mood?: EyeMood;
}) {
  const isGlass = settings.themeMode === 'glass';
  const light = settings.islandColor
    ? isPreviewLight(settings.islandColor)
    : settings.themeMode === 'light';
  const glassTint = settings.islandColor
    ? `${settings.islandColor}78`
    : 'rgba(24, 28, 38, 0.48)';
  const bg = isGlass
    ? glassTint
    : settings.islandColor || (light ? '#f2f3f7' : '#0b0b0e');
  const fg = light ? '#0b0b0e' : '#f5f5f7';
  const opacity = 1 - (settings.foldedTransparency ?? 0) / 100;
  const stageBg = 'linear-gradient(180deg, #171820 0%, #111218 100%)';

  const pillItems = settings.closedPillItems?.length
    ? settings.closedPillItems
    : DEFAULT_CLOSED_PILL_ITEMS;
  const orderedPreviewItems = pillItems.filter((i) => i.enabled);

  return (
    <div className="preview-stage-card" style={{ background: stageBg }}>
      <div
        className={`preview-folded-pill shape-${settings.islandShape} ${settings.characterSize === 'large' ? 'pill-large' : settings.characterSize === 'small' ? 'pill-small' : ''} size-${settings.islandSize} ${isGlass ? 'is-glass-ui' : ''}`}
        style={{ background: isGlass ? `linear-gradient(165deg, rgba(255,255,255,0.22) 0%, ${bg} 55%)` : bg, color: fg, opacity: Math.max(0.2, opacity) }}
      >
        {settings.islandShape === 'notch' && !isGlass && (
          <>
            <svg className="preview-ear left" viewBox="0 0 9 9" style={{ fill: bg }}>
              <path d="M 9 0 L 0 0 A 9 9 0 0 1 9 9 Z" />
            </svg>
            <svg className="preview-ear right" viewBox="0 0 9 9" style={{ fill: bg }}>
              <path d="M 0 0 L 9 0 A 9 9 0 0 0 0 9 Z" />
            </svg>
          </>
        )}
        {orderedPreviewItems.map((item) => {
          if (item.id === 'avatar') {
            if (settings.character === 'none') return null;
            return (
              <IslandAvatar
                key="avatar"
                character={settings.character}
                mood={mood}
                trackCursor={false}
                size={9}
                customAvatar={settings.customAvatar}
              />
            );
          }
          if (item.id === 'clock') {
            return (
              <span key="clock" className="preview-time">
                {formatPreviewTime(settings.timeFormat)}
              </span>
            );
          }
          if (item.id === 'weather') {
            return (
              <span key="weather" className="preview-weather">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
                </svg>
                <span>24°</span>
              </span>
            );
          }
          if (item.id === 'music') {
            return (
              <span key="music" className={`preview-bars buddy-${settings.musicBuddy}`}>
                <span />
                <span />
                <span />
              </span>
            );
          }
          return null;
        })}
        {settings.character === 'legs' && (
          <svg className="preview-legs-dangler" width="32" height="15" viewBox="0 0 38 18" fill="none">
            <path d="M11 0 L9 9 L12 14" stroke="#0b0b0e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="9" y="12.5" width="7" height="4.2" rx="2.1" fill="#84cc16" transform="rotate(-12 12 14)" />
            <path d="M27 0 L29 9 L26 14" stroke="#0b0b0e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="22" y="12.5" width="7" height="4.2" rx="2.1" fill="#84cc16" transform="rotate(12 25 14)" />
          </svg>
        )}
        {settings.character === 'tail' && (
          <svg className="island-tail-dangler" width="22" height="18" viewBox="0 0 24 20" fill="none">
            <path d="M4 2 C 10 14, 20 16, 21 9 C 22 4, 17 4, 17 8" stroke={bg} strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        )}
      </div>
      <span className="preview-stage-label">Live Folded Preview</span>
    </div>
  );
}

function SettingsDropdown({
  title,
  subtitle,
  defaultOpen = true,
  rightAction,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  rightAction?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`settings-dropdown ${open ? 'is-open' : ''}`}>
      <div className="settings-dropdown-head" onClick={() => setOpen((o) => !o)}>
        <div className="settings-dropdown-titles">
          <span className="settings-dropdown-title">{title}</span>
          {subtitle && <span className="settings-dropdown-sub">{subtitle}</span>}
        </div>
        <div className="settings-dropdown-right">
          {rightAction && (
            <span onClick={(e) => e.stopPropagation()}>{rightAction}</span>
          )}
          <span className={`settings-dropdown-chevron ${open ? 'open' : ''}`} aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </span>
        </div>
      </div>
      {open && <div className="settings-dropdown-body">{children}</div>}
    </div>
  );
}

export default function SettingsPage() {
  const [section, setSection] = useState<SettingsSection>('general');
  const [settings, setSettings] = useState<IslandSettings | null>(null);
  const [openApps, setOpenApps] = useState<string[] | null>(null);
  const [recordingKey, setRecordingKey] = useState<keyof IslandHotkeys | null>(null);
  const [dragClosedIdx, setDragClosedIdx] = useState<number | null>(null);
  const [dragExtIdx, setDragExtIdx] = useState<number | null>(null);
  const [previewMood, setPreviewMood] = useState<EyeMood>('normal');
  const [themeTab, setThemeTab] = useState<'dark' | 'light' | 'glass' | 'custom'>('dark');

  const handleCustomAvatarUpload = (moodKey: EyeMood, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const prevCustom = settings?.customAvatar ?? { sameForAll: true, images: {} };
      void patch({
        character: 'custom',
        customAvatar: {
          ...prevCustom,
          images: { ...prevCustom.images, [moodKey]: dataUrl },
        },
      });
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    window.islandAPI?.getSettings?.().then((s) => setSettings(s));
    const unsub = window.islandAPI?.onSettingsUpdated?.((s) => setSettings(s));
    return () => unsub?.();
  }, []);

  const patch = async (partial: Partial<IslandSettings>) => {
    if (!settings) return;
    const optimistic: IslandSettings = {
      ...settings,
      ...partial,
      hotkeys: partial.hotkeys ? { ...settings.hotkeys, ...partial.hotkeys } : settings.hotkeys,
      popupPrefs: partial.popupPrefs
        ? { ...(settings.popupPrefs ?? {}), ...partial.popupPrefs }
        : settings.popupPrefs,
    };
    setSettings(optimistic);
    const saved = await window.islandAPI?.saveSettings?.(partial);
    if (saved) setSettings(saved);
  };

  if (!settings) {
    return <div className="settings-page-shell loading">Loading settings...</div>;
  }

  const handlePickApps = async () => {
    const apps = await window.islandAPI?.getRunningApps?.();
    setOpenApps(apps ?? []);
  };

  const navItems: { id: SettingsSection; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'avatars', label: 'Avatars' },
    { id: 'themes', label: 'Themes' },
    { id: 'wallpapers', label: 'Wallpapers' },
    { id: 'widgets', label: 'Widgets' },
    { id: 'music-screen', label: 'Music Screen' },
    { id: 'popups', label: 'Popups' },
    { id: 'hotkeys', label: 'Hotkeys' },
    { id: 'clipboard', label: 'Clipboard' },
  ];

  const renderHotkeyRow = (
    hk: { key: keyof IslandHotkeys; label: string; sub: string; def: string }
  ) => {
    const val = settings.hotkeys[hk.key] ?? hk.def;
    const isRec = recordingKey === hk.key;
    return (
      <div key={hk.key} className="settings-row">
        <div>
          <div className="settings-label">{hk.label}</div>
          <div className="settings-sub">{hk.sub}</div>
        </div>
        <div className="settings-hk-actions">
          <button
            type="button"
            className={`settings-hk-btn ${isRec ? 'recording' : ''}`}
            onClick={() => setRecordingKey(isRec ? null : hk.key)}
            onKeyDown={(e) => {
              if (!isRec) return;
              e.preventDefault();
              if (e.key === 'Escape') {
                setRecordingKey(null);
                return;
              }
              const accel = formatAccelerator(e);
              if (accel) {
                setRecordingKey(null);
                void patch({ hotkeys: { ...settings.hotkeys, [hk.key]: accel } });
              }
            }}
          >
            {isRec ? 'Press keys...' : val ? prettyAccel(val) : 'Not set'}
          </button>
          {val && (
            <button
              type="button"
              className="settings-hk-clear"
              title="Clear shortcut"
              onClick={() => void patch({ hotkeys: { ...settings.hotkeys, [hk.key]: '' } })}
            >
              ×
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="settings-page-shell">
      <header className="settings-titlebar">
        <div className="settings-titlebar-left">
          <span className="settings-brand-logo" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 256 256">
              <rect x="6" y="6" width="244" height="244" rx="54" fill="#121218" stroke="rgba(255,255,255,0.2)" strokeWidth="12" />
              <rect x="64" y="84" width="48" height="88" rx="24" fill="#f8f8fa" />
              <rect x="144" y="84" width="48" height="88" rx="24" fill="#f8f8fa" />
            </svg>
          </span>
          <span className="settings-titlebar-title">Dynamic Adyber</span>
        </div>
        <div className="settings-titlebar-controls">
          <button
            type="button"
            className="settings-win-btn"
            aria-label="Minimize"
            onClick={() => window.islandAPI?.windowMinimize?.()}
          >
            <svg width="11" height="11" viewBox="0 0 12 12"><line x1="2" y1="6" x2="10" y2="6" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
          <button
            type="button"
            className="settings-win-btn"
            aria-label="Maximize"
            onClick={() => window.islandAPI?.windowMaximize?.()}
          >
            <svg width="10" height="10" viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
          </button>
          <button
            type="button"
            className="settings-win-btn close"
            aria-label="Close"
            onClick={() => window.islandAPI?.windowClose?.()}
          >
            <svg width="11" height="11" viewBox="0 0 12 12"><path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      <div className="settings-workspace">
        <aside className="settings-sidebar">
          <nav className="settings-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`settings-nav-item ${section === item.id ? 'active' : ''}`}
                onClick={() => setSection(item.id)}
              >
                <span className="settings-nav-icon" aria-hidden="true">
                  {item.id === 'general' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  )}
                  {item.id === 'appearance' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="16" rx="4" />
                      <path d="M8 9h8M8 13h5" />
                    </svg>
                  )}
                  {item.id === 'avatars' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M5 20a7 7 0 0 1 14 0" />
                    </svg>
                  )}
                  {item.id === 'themes' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                    </svg>
                  )}
                  {item.id === 'widgets' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="8" height="8" rx="2" />
                      <rect x="13" y="3" width="8" height="8" rx="2" />
                      <rect x="3" y="13" width="8" height="8" rx="2" />
                      <rect x="13" y="13" width="8" height="8" rx="2" />
                    </svg>
                  )}
                  {item.id === 'wallpapers' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="m21 15-5-5L5 21" />
                    </svg>
                  )}
                  {item.id === 'music-screen' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  )}
                  {item.id === 'popups' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  )}
                  {item.id === 'hotkeys' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10" />
                    </svg>
                  )}
                  {item.id === 'clipboard' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="8" y="2" width="8" height="4" rx="1" />
                      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                    </svg>
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="settings-main">
          {section === 'general' && (
            <div key="general" className="settings-section settings-section-plain">
              <div className="settings-plain-head">
                <h1 className="settings-h1">General</h1>
                <p className="settings-head-sub">Startup, interaction triggers, visibility, and app rules</p>
              </div>

              <SettingsDropdown title="Startup & Visibility" subtitle="Boot behavior, language & capture privacy" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Language</div>
                    <div className="settings-sub">Use English or match your Windows system language</div>
                  </div>
                  <div className="settings-seg">
                    {([{ id: 'en', label: 'English' }, { id: 'system', label: 'System' }] as const).map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        className={(settings.language || 'en') === lang.id ? 'active' : ''}
                        onClick={() => void patch({ language: lang.id })}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Start with Windows</div>
                    <div className="settings-sub">Launch Dynamic Adyber automatically on sign-in</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.startWithWindows ? 'on' : ''}`}
                    onClick={() => void patch({ startWithWindows: !settings.startWithWindows })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Hide in full-screen apps</div>
                    <div className="settings-sub">Slide away when a full-screen window or game is active</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.hideInFullscreen ? 'on' : ''}`}
                    onClick={() => void patch({ hideInFullscreen: !settings.hideInFullscreen })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Hide the island until it is needed</div>
                    <div className="settings-sub">Tuck above the top edge until you hover there</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.autoHide ? 'on' : ''}`}
                    onClick={() => void patch({ autoHide: !settings.autoHide })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Show island in screenshots &amp; recordings</div>
                    <div className="settings-sub">Allow screen capture tools to see the island overlay</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.showInCapture ? 'on' : ''}`}
                    onClick={() => void patch({ showInCapture: !settings.showInCapture })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Stay in sight on desktop</div>
                    <div className="settings-sub">Keep the island visible above the desktop</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.stayOnDesktop ? 'on' : ''}`}
                    onClick={() => void patch({ stayOnDesktop: !settings.stayOnDesktop })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Welcome onboarding</div>
                    <div className="settings-sub">Replay the first-time setup wizard</div>
                  </div>
                  <button type="button" className="settings-reset-btn" onClick={() => window.islandAPI?.openOnboarding?.()}>
                    Open
                  </button>
                </div>
              </SettingsDropdown>

              <SettingsDropdown title="Open & Close Behavior" subtitle="Hover vs Click trigger and timing delays" defaultOpen={false}>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Trigger mode</div>
                    <div className="settings-sub">How to expand the folded island</div>
                  </div>
                  <div className="settings-seg">
                    {([{ id: 'hover', label: 'Hover' }, { id: 'click', label: 'Click' }] as const).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={settings.triggerMode === m.id ? 'active' : ''}
                        onClick={() => void patch({ triggerMode: m.id })}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Open delay</div>
                    <div className="settings-sub">Milliseconds before expanding on hover</div>
                  </div>
                  <div className="settings-range-wrap">
                    <input
                      type="range"
                      min={0}
                      max={600}
                      step={20}
                      value={settings.openDelayMs}
                      onChange={(e) => void patch({ openDelayMs: Number(e.target.value) })}
                    />
                    <span className="settings-range-val">{settings.openDelayMs} ms</span>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Close delay</div>
                    <div className="settings-sub">Milliseconds before folding on mouse leave</div>
                  </div>
                  <div className="settings-range-wrap">
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={25}
                      value={settings.closeDelayMs}
                      onChange={(e) => void patch({ closeDelayMs: Number(e.target.value) })}
                    />
                    <span className="settings-range-val">{settings.closeDelayMs} ms</span>
                  </div>
                </div>
              </SettingsDropdown>

              <SettingsDropdown title="Chosen Apps Rules" subtitle="Auto-hide or keep visible in specific apps" defaultOpen={false}>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Mode for listed apps</div>
                    <div className="settings-sub">One process per line (e.g. photoshop.exe, premiere.exe)</div>
                  </div>
                  <div className="settings-seg">
                    <button
                      type="button"
                      className={settings.chosenAppsMode === 'hide' ? 'active' : ''}
                      onClick={() => void patch({ chosenAppsMode: 'hide' })}
                    >
                      Hide
                    </button>
                    <button
                      type="button"
                      className={settings.chosenAppsMode === 'keep' ? 'active' : ''}
                      onClick={() => void patch({ chosenAppsMode: 'keep' })}
                    >
                      Keep
                    </button>
                  </div>
                </div>

                <textarea
                  className="settings-textarea"
                  rows={4}
                  placeholder={'photoshop.exe\npremiere.exe'}
                  value={settings.chosenApps}
                  onChange={(e) => void patch({ chosenApps: e.target.value })}
                />

                <div className="settings-app-actions">
                  <button type="button" className="settings-pill-btn" onClick={() => void handlePickApps()}>
                    Pick from open apps
                  </button>
                  <button
                    type="button"
                    className="settings-pill-btn"
                    onClick={() => {
                      const existing = new Set(
                        settings.chosenApps.split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean)
                      );
                      for (const exe of BROWSER_EXES) existing.add(exe);
                      void patch({ chosenApps: Array.from(existing).join('\n') });
                    }}
                  >
                    Add Browsers
                  </button>
                </div>

                {openApps && (
                  <div className="settings-open-apps">
                    {openApps.length === 0 ? (
                      <span className="settings-sub">No windowed apps detected right now.</span>
                    ) : (
                      openApps.map((exe) => (
                        <button
                          key={exe}
                          type="button"
                          className="settings-app-chip"
                          onClick={() => {
                            const lines = settings.chosenApps.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
                            if (!lines.some((l) => l.toLowerCase() === exe.toLowerCase())) {
                              void patch({ chosenApps: [...lines, exe].join('\n') });
                            }
                          }}
                        >
                          + {exe}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </SettingsDropdown>
            </div>
          )}

          {section === 'appearance' && (
            <div key="appearance" className="settings-section">
              <div className="settings-sticky-head">
                <div className="settings-head-row">
                  <div>
                    <h1 className="settings-h1">Appearance</h1>
                    <p className="settings-head-sub">Shape, dimensions, glass blur, radius &amp; clock format</p>
                  </div>
                </div>
                <FoldedIslandPreview settings={settings} />
              </div>

              <SettingsDropdown title="Shape & Dimensions" subtitle="Notch vs Pill and folded/open sizing" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Island shape</div>
                    <div className="settings-sub">Top-attached notch or floating pill</div>
                  </div>
                  <div className="settings-seg">
                    <button
                      type="button"
                      className={settings.islandShape === 'notch' ? 'active' : ''}
                      onClick={() => void patch({ islandShape: 'notch' })}
                    >
                      Notch
                    </button>
                    <button
                      type="button"
                      className={settings.islandShape === 'pill' ? 'active' : ''}
                      onClick={() => void patch({ islandShape: 'pill' })}
                    >
                      Pill
                    </button>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Folded island size</div>
                    <div className="settings-sub">Scale of the closed pill</div>
                  </div>
                  <div className="settings-seg">
                    {(['compact', 'default', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={settings.islandSize === sz ? 'active' : ''}
                        onClick={() => void patch({ islandSize: sz })}
                      >
                        {sz[0].toUpperCase() + sz.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Open island size</div>
                    <div className="settings-sub">Size of the extended island menu</div>
                  </div>
                  <div className="settings-seg">
                    {(['compact', 'default', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={(settings.openIslandSize || 'default') === sz ? 'active' : ''}
                        onClick={() => void patch({ openIslandSize: sz })}
                      >
                        {sz[0].toUpperCase() + sz.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Time format</div>
                    <div className="settings-sub">Clock format on the folded island</div>
                  </div>
                  <div className="settings-seg">
                    {([{ id: 'auto', label: 'Auto' }, { id: '24h', label: '24-hour' }, { id: '12h', label: '12-hour' }] as const).map((tf) => (
                      <button
                        key={tf.id}
                        type="button"
                        className={settings.timeFormat === tf.id ? 'active' : ''}
                        onClick={() => void patch({ timeFormat: tf.id })}
                      >
                        {tf.label}
                      </button>
                    ))}
                  </div>
                </div>
              </SettingsDropdown>

              <SettingsDropdown title="Glass, Radius & Transparency" subtitle="Corner curves, backdrop blur & ambient media glow" defaultOpen={false}>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Corner roundness</div>
                    <div className="settings-sub">Adjust curve radius of the island</div>
                  </div>
                  <div className="settings-range-wrap">
                    <input
                      type="range"
                      min={8}
                      max={32}
                      value={settings.cornerRadius ?? 20}
                      onChange={(e) => void patch({ cornerRadius: Number(e.target.value) })}
                    />
                    <span className="settings-range-val">{settings.cornerRadius ?? 20} px</span>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Glass UI blur</div>
                    <div className="settings-sub">Frosted backdrop intensity in Glass UI</div>
                  </div>
                  <div className="settings-range-wrap">
                    <input
                      type="range"
                      min={0}
                      max={44}
                      value={settings.glassBlur ?? 28}
                      onChange={(e) => void patch({ glassBlur: Number(e.target.value) })}
                    />
                    <span className="settings-range-val">{settings.glassBlur ?? 28} px</span>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Folded transparency</div>
                    <div className="settings-sub">Transparency of the closed pill</div>
                  </div>
                  <div className="settings-range-wrap">
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={settings.foldedTransparency}
                      onChange={(e) => void patch({ foldedTransparency: Number(e.target.value) })}
                    />
                    <span className="settings-range-val">{settings.foldedTransparency} %</span>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Open island transparency</div>
                    <div className="settings-sub">Transparency of the extended menu</div>
                  </div>
                  <div className="settings-range-wrap">
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={settings.openTransparency}
                      onChange={(e) => void patch({ openTransparency: Number(e.target.value) })}
                    />
                    <span className="settings-range-val">{settings.openTransparency} %</span>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Ambient album-art glow</div>
                    <div className="settings-sub">Tint Media HUD &amp; closed pill from cover art</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(settings.ambientMediaGlow)}
                    className={`settings-switch ${settings.ambientMediaGlow ? 'on' : ''}`}
                    onClick={() => void patch({ ambientMediaGlow: !settings.ambientMediaGlow })}
                  >
                    <span />
                  </button>
                </div>
              </SettingsDropdown>

              <SettingsDropdown
                title="Closed Pill Slots"
                subtitle="Reorder and toggle items shown on the folded island"
                defaultOpen={false}
                rightAction={
                  <button
                    type="button"
                    className="settings-reset-btn"
                    onClick={() => void patch({ closedPillItems: DEFAULT_CLOSED_PILL_ITEMS })}
                  >
                    Reset
                  </button>
                }
              >
                {(settings.closedPillItems?.length ? settings.closedPillItems : DEFAULT_CLOSED_PILL_ITEMS).map(
                  (item, idx, arr) => {
                    const meta = CLOSED_PILL_META[item.id];
                    return (
                      <div
                        key={item.id}
                        draggable
                        className={`settings-row is-draggable ${dragClosedIdx === idx ? 'is-dragging' : ''}`}
                        onDragStart={(e) => {
                          setDragClosedIdx(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragClosedIdx === null || dragClosedIdx === idx) {
                            setDragClosedIdx(null);
                            return;
                          }
                          const next = [...arr];
                          const [moved] = next.splice(dragClosedIdx, 1);
                          next.splice(idx, 0, moved);
                          setDragClosedIdx(null);
                          void patch({ closedPillItems: next });
                        }}
                        onDragEnd={() => setDragClosedIdx(null)}
                      >
                        <div className="settings-drag-row-left">
                          <span className="settings-drag-handle" aria-hidden="true">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                              <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
                              <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
                              <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
                            </svg>
                          </span>
                          <div>
                            <div className="settings-label">{meta.label}</div>
                            <div className="settings-sub">{meta.sub}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`settings-switch ${item.enabled ? 'on' : ''}`}
                          onClick={() =>
                            void patch({
                              closedPillItems: arr.map((entry) =>
                                entry.id === item.id ? { ...entry, enabled: !entry.enabled } : entry
                              ),
                            })
                          }
                        >
                          <span />
                        </button>
                      </div>
                    );
                  }
                )}
              </SettingsDropdown>

              <SettingsDropdown
                title="Extended Menu Tabs"
                subtitle="Reorder and toggle tabs in the expanded island"
                defaultOpen={false}
                rightAction={
                  <button
                    type="button"
                    className="settings-reset-btn"
                    onClick={() =>
                      void patch({
                        extendedMenuOrder: DEFAULT_EXTENDED_MENU_ORDER,
                        hiddenTabs: [],
                        showClipboard: true,
                      })
                    }
                  >
                    Reset
                  </button>
                }
              >
                {(settings.extendedMenuOrder?.length ? settings.extendedMenuOrder : DEFAULT_EXTENDED_MENU_ORDER).map(
                  (tabId, idx, arr) => {
                    const hiddenSet = new Set(settings.hiddenTabs ?? []);
                    if (settings.showClipboard === false) hiddenSet.add('clipboard');
                    const isVisible = !hiddenSet.has(tabId);
                    return (
                      <div
                        key={tabId}
                        draggable
                        className={`settings-row is-draggable ${dragExtIdx === idx ? 'is-dragging' : ''}`}
                        onDragStart={(e) => {
                          setDragExtIdx(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragExtIdx === null || dragExtIdx === idx) {
                            setDragExtIdx(null);
                            return;
                          }
                          const next = [...arr];
                          const [moved] = next.splice(dragExtIdx, 1);
                          next.splice(idx, 0, moved);
                          setDragExtIdx(null);
                          void patch({ extendedMenuOrder: next });
                        }}
                        onDragEnd={() => setDragExtIdx(null)}
                      >
                        <div className="settings-drag-row-left">
                          <span className="settings-drag-handle" aria-hidden="true">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                              <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
                              <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
                              <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
                            </svg>
                          </span>
                          <div>
                            <div className="settings-label">{EXTENDED_TAB_LABELS[tabId] || tabId}</div>
                            <div className="settings-sub">Position {idx + 1}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`settings-switch ${isVisible ? 'on' : ''}`}
                          onClick={() => {
                            const nextHidden = new Set(hiddenSet);
                            if (isVisible) nextHidden.add(tabId);
                            else nextHidden.delete(tabId);
                            void patch({
                              hiddenTabs: Array.from(nextHidden),
                              showClipboard: !nextHidden.has('clipboard'),
                            });
                          }}
                        >
                          <span />
                        </button>
                      </div>
                    );
                  }
                )}
              </SettingsDropdown>
            </div>
          )}

          {section === 'avatars' && (
            <div key="avatars" className="settings-section">
              <div className="settings-sticky-head">
                <div className="settings-head-row">
                  <div>
                    <h1 className="settings-h1">Avatars</h1>
                    <p className="settings-head-sub">Living companions with expressive moods (sleepy when idle, happy, sad &amp; angry)</p>
                  </div>
                </div>
                <FoldedIslandPreview settings={settings} mood={previewMood} />
              </div>

              <SettingsDropdown title="Choose Avatar" subtitle="Eyes, Legs, Tail & Custom Upload" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Preview mood</div>
                    <div className="settings-sub">Test how your avatar reacts when idle, playing music, or alerted</div>
                  </div>
                  <div className="settings-seg">
                    {(['normal', 'happy', 'sleepy', 'sad', 'angry'] as EyeMood[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={previewMood === m ? 'active' : ''}
                        onClick={() => setPreviewMood(m)}
                      >
                        {m[0].toUpperCase() + m.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-char-cards">
                  {CHARACTER_CARDS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`settings-char-tile ${settings.character === c.character ? 'active' : ''}`}
                      onClick={() => void patch({ character: c.character })}
                    >
                      <div className="settings-char-thumb">
                        <div className="settings-char-mini-pill">
                          <IslandAvatar character={c.character} mood={previewMood} trackCursor={false} size={9} />
                          {c.id === 'legs' && (
                            <svg className="settings-char-mini-legs" width="36" height="17" viewBox="0 0 38 18" fill="none">
                              <path d="M11 0 L9 9 L12 14" stroke="#0b0b0e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                              <rect x="9" y="12.5" width="7" height="4.2" rx="2.1" fill="#84cc16" transform="rotate(-12 12 14)" />
                              <path d="M27 0 L29 9 L26 14" stroke="#0b0b0e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                              <rect x="22" y="12.5" width="7" height="4.2" rx="2.1" fill="#84cc16" transform="rotate(12 25 14)" />
                            </svg>
                          )}
                          {c.id === 'tail' && (
                            <svg className="island-tail-dangler" width="20" height="16" viewBox="0 0 24 20" fill="none">
                              <path d="M4 2 C 10 14, 20 16, 21 9 C 22 4, 17 4, 17 8" stroke="#181920" strokeWidth="3.2" strokeLinecap="round" />
                            </svg>
                          )}
                        </div>
                      </div>
                      <div className="settings-char-title">{c.name}</div>
                      <div className="settings-char-desc">{c.desc}</div>
                    </button>
                  ))}

                  <button
                    type="button"
                    className={`settings-char-tile settings-char-add ${settings.character === 'custom' ? 'active' : ''}`}
                    onClick={() => void patch({ character: 'custom' })}
                  >
                    <div className="settings-char-thumb">
                      {settings.customAvatar?.images?.normal ? (
                        <IslandAvatar
                          character="custom"
                          mood={previewMood}
                          customAvatar={settings.customAvatar}
                          trackCursor={false}
                        />
                      ) : (
                        <span className="settings-char-plus">+</span>
                      )}
                    </div>
                    <div className="settings-char-title">Custom Avatar</div>
                    <div className="settings-char-desc">Upload your own image for each mood or all moods.</div>
                  </button>
                </div>

                {settings.character === 'custom' && (
                  <div className="settings-custom-avatar-box">
                    <div className="settings-row">
                      <div>
                        <div className="settings-label">Same image for every mood</div>
                        <div className="settings-sub">Use one image across all moods, or upload 5 separate emotions</div>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch ${settings.customAvatar?.sameForAll !== false ? 'on' : ''}`}
                        onClick={() => {
                          const prev = settings.customAvatar ?? { sameForAll: true, images: {} };
                          void patch({
                            customAvatar: { ...prev, sameForAll: prev.sameForAll === false },
                          });
                        }}
                      >
                        <span />
                      </button>
                    </div>

                    <div className="settings-custom-avatar-grid">
                      {(settings.customAvatar?.sameForAll !== false
                        ? (['normal'] as EyeMood[])
                        : (['normal', 'happy', 'sleepy', 'sad', 'angry'] as EyeMood[])
                      ).map((mKey) => {
                        const existingUrl = settings.customAvatar?.images?.[mKey];
                        return (
                          <label key={mKey} className="settings-custom-slot">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleCustomAvatarUpload(mKey, e.target.files?.[0])}
                            />
                            {existingUrl ? (
                              <img src={existingUrl} alt="" className="settings-custom-slot-img" />
                            ) : (
                              <span className="settings-custom-slot-plus">+</span>
                            )}
                            <span className="settings-custom-slot-label">
                              {settings.customAvatar?.sameForAll !== false
                                ? 'All Moods'
                                : mKey[0].toUpperCase() + mKey.slice(1)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </SettingsDropdown>

              <SettingsDropdown title="Avatar Behavior & Music" subtitle="Pill height, cursor tracking & playback animation" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Size in the pill</div>
                    <div className="settings-sub">Height and presence of the folded pill</div>
                  </div>
                  <div className="settings-seg">
                    {([{ id: 'small', label: 'Small' }, { id: 'usual', label: 'Usual' }, { id: 'large', label: 'Large' }] as const).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        className={settings.characterSize === sz.id ? 'active' : ''}
                        onClick={() => void patch({ characterSize: sz.id })}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Eyes follow pointer</div>
                    <div className="settings-sub">Track cursor position with the notch eyes</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.eyesFollowCursor !== false ? 'on' : ''}`}
                    onClick={() => void patch({ eyesFollowCursor: settings.eyesFollowCursor === false })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">While playing music</div>
                    <div className="settings-sub">Animation on the pill during playback</div>
                  </div>
                  <div className="settings-seg">
                    {(['bars', 'bounce', 'pulse'] as MusicBuddyStyle[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={settings.musicBuddy === m ? 'active' : ''}
                        onClick={() => void patch({ musicBuddy: m })}
                      >
                        {m[0].toUpperCase() + m.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </SettingsDropdown>
            </div>
          )}

          {section === 'themes' && (
            <div key="themes" className="settings-section">
              <div className="settings-sticky-head">
                <div className="settings-head-row">
                  <div>
                    <h1 className="settings-h1">Themes</h1>
                    <p className="settings-head-sub">Color-theory crafted palettes across Dark, Light, Glass &amp; Custom</p>
                  </div>
                </div>
                <FoldedIslandPreview settings={settings} />
                <div className="settings-seg settings-theme-seg">
                  {(
                    [
                      { id: 'dark', label: 'Dark' },
                      { id: 'light', label: 'Light' },
                      { id: 'glass', label: 'Glass' },
                      { id: 'custom', label: 'Custom' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={themeTab === t.id ? 'active' : ''}
                      onClick={() => setThemeTab(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {themeTab !== 'custom' ? (
                <div className="settings-preset-grid">
                  {(themeTab === 'dark'
                    ? DARK_THEME_PRESETS
                    : themeTab === 'light'
                      ? LIGHT_THEME_PRESETS
                      : GLASS_THEME_PRESETS
                  ).map((preset) => {
                    const isActive =
                      settings.themeMode === preset.patch.themeMode &&
                      (settings.islandColor || '') === (preset.patch.islandColor || '');
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={`settings-preset-card ${isActive ? 'active' : ''}`}
                        onClick={() => void patch(preset.patch)}
                      >
                        <span className="settings-preset-swatch" style={{ background: preset.bgPreview }}>
                          <span className="settings-preset-pill">
                            <span className="settings-preset-dot" style={{ background: preset.dotColor }} />
                          </span>
                        </span>
                        <span className="settings-preset-meta">
                          <span className="settings-preset-name">{preset.name}</span>
                          <span className="settings-preset-sub">{preset.sub}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="settings-card">
                  <div className="settings-row">
                    <div>
                      <div className="settings-label">Base theme</div>
                      <div className="settings-sub">Black, White, System, or Liquid Glass</div>
                    </div>
                    <div className="settings-seg">
                      {(
                        [
                          { id: 'dark', label: 'Black' },
                          { id: 'light', label: 'White' },
                          { id: 'system', label: 'System' },
                          { id: 'glass', label: 'Glass UI' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={settings.themeMode === t.id ? 'active' : ''}
                          onClick={() => void patch({ themeMode: t.id })}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="settings-row-col">
                    <div className="settings-label">Island colour</div>
                    <div className="settings-sub">Custom surface colour (text contrast adapts automatically)</div>
                    <div className="settings-color-row">
                      {ISLAND_COLORS.map((c) => (
                        <button
                          key={c.label}
                          type="button"
                          title={c.label}
                          className={`settings-color-dot ${settings.islandColor === c.value ? 'active' : ''} ${c.value === '' ? 'default-split' : ''}`}
                          style={c.value ? { background: c.value } : undefined}
                          onClick={() => void patch({ islandColor: c.value })}
                        />
                      ))}
                      <label className="settings-color-wheel" title="Custom colour">
                        <input
                          type="color"
                          value={settings.islandColor || '#181822'}
                          onChange={(e) => void patch({ islandColor: e.target.value })}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="settings-row-col">
                    <div className="settings-label">Accent colour</div>
                    <div className="settings-sub">Active tiles, Volume &amp; Brightness sliders, and Music timeline</div>
                    <div className="settings-color-row">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c.label}
                          type="button"
                          title={c.label}
                          className={`settings-color-dot ${(settings.accentColor || '#ffffff') === c.value ? 'active' : ''}`}
                          style={{ background: c.value }}
                          onClick={() => void patch({ accentColor: c.value })}
                        />
                      ))}
                      <label className="settings-color-wheel" title="Custom accent colour">
                        <input
                          type="color"
                          value={settings.accentColor || '#ffffff'}
                          onChange={(e) => void patch({ accentColor: e.target.value })}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'widgets' && (
            <div key="widgets" className="settings-section settings-section-plain">
              <WidgetsSection />
            </div>
          )}

          {section === 'wallpapers' && <WallpapersSection />}

          {section === 'music-screen' && (
            <div key="music-screen" className="settings-section settings-section-plain">
              <div className="settings-plain-head wp-head-bar">
                <div>
                  <h1 className="settings-h1">Music Screen</h1>
                  <p className="settings-head-sub">Full-screen ambient now-playing canvas with synced lyrics &amp; cover focus</p>
                </div>
                <button
                  type="button"
                  className="settings-pill-btn wp-upload-btn"
                  onClick={() => window.islandAPI?.openMusicScreen?.()}
                >
                  Open Music Screen
                </button>
              </div>

              <SettingsDropdown title="Music Screen Options" subtitle="Launch mode & automatic trigger behavior" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Auto-open when music starts</div>
                    <div className="settings-sub">Fade into Music Screen and hide the notch when playback begins</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.musicScreenAutoOpen ? 'on' : ''}`}
                    onClick={() => void patch({ musicScreenAutoOpen: !settings.musicScreenAutoOpen })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Default mode</div>
                    <div className="settings-sub">Switch anytime from the top-left buttons (or keys 1 / 2)</div>
                  </div>
                  <div className="settings-seg">
                    <button
                      type="button"
                      className={(settings.musicScreenMode || 'lyrics') === 'lyrics' ? 'active' : ''}
                      onClick={() => void patch({ musicScreenMode: 'lyrics' })}
                    >
                      Lyrics
                    </button>
                    <button
                      type="button"
                      className={settings.musicScreenMode === 'cover' ? 'active' : ''}
                      onClick={() => void patch({ musicScreenMode: 'cover' })}
                    >
                      Cover
                    </button>
                    <button
                      type="button"
                      className={settings.musicScreenMode === 'kinetic' ? 'active' : ''}
                      onClick={() => void patch({ musicScreenMode: 'kinetic' })}
                    >
                      Kinetic
                    </button>
                  </div>
                </div>
              </SettingsDropdown>
            </div>
          )}

          {section === 'popups' && (
            <div key="popups" className="settings-section settings-section-plain">
              <div className="settings-plain-head">
                <h1 className="settings-h1">Popups</h1>
                <p className="settings-head-sub">Live Dynamic Island alerts, HUD bars &amp; Windows notification routing</p>
              </div>

              <SettingsDropdown title="Popup Categories" subtitle="Toggle individual Dynamic Island popup types" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Enable Dynamic Island popups</div>
                    <div className="settings-sub">Master switch for all live pill/notch popups</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.popupPrefs?.enabled !== false ? 'on' : ''}`}
                    onClick={() =>
                      void patch({
                        popupPrefs: { ...(settings.popupPrefs ?? {}), enabled: settings.popupPrefs?.enabled === false },
                      })
                    }
                  >
                    <span />
                  </button>
                </div>

                {(
                  [
                    { key: 'connections', label: 'Connections (Bluetooth, Wi-Fi & USB)', sub: 'Alert when Bluetooth, Wi-Fi, or USB devices connect' },
                    { key: 'battery', label: 'Battery & Charging', sub: 'Charger plug-in, low laptop & Bluetooth device battery' },
                    { key: 'notifications', label: 'Windows Notifications in Notch', sub: 'Forward app messages & alerts into Dynamic Adyber' },
                    { key: 'downloads', label: 'Download Complete', sub: 'Show Open & Add to Shelf when a download finishes' },
                    { key: 'volume', label: 'Volume HUD', sub: 'Live volume bar and mute status on key press' },
                    { key: 'brightness', label: 'Brightness HUD', sub: 'Live brightness bar when screen brightness changes' },
                    { key: 'lockKeys', label: 'Caps Lock & Num Lock', sub: 'Brief pill flash when Caps Lock or Num Lock toggles' },
                    { key: 'timer', label: 'Timer Finished Alert', sub: 'Show +1m and Dismiss controls when timer ends' },
                    { key: 'privacy', label: 'Mic & Camera Alerts', sub: 'Notify when an app activates your mic or camera' },
                  ] as const
                ).map((row) => {
                  const isOn = settings.popupPrefs?.[row.key] !== false;
                  return (
                    <div key={row.key} className="settings-row">
                      <div>
                        <div className="settings-label">{row.label}</div>
                        <div className="settings-sub">{row.sub}</div>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch ${isOn ? 'on' : ''}`}
                        onClick={() =>
                          void patch({
                            popupPrefs: { ...(settings.popupPrefs ?? {}), [row.key]: !isOn },
                          })
                        }
                      >
                        <span />
                      </button>
                    </div>
                  );
                })}
              </SettingsDropdown>

              <SettingsDropdown title="Windows Suppression & Permissions" subtitle="Hide default Windows popups and grant listener access" defaultOpen={false}>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Hide Windows volume flyout</div>
                    <div className="settings-sub">Intercept keyboard volume keys so only Dynamic Adyber&apos;s Volume HUD appears</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.popupPrefs?.suppressWinVolumeOsd !== false ? 'on' : ''}`}
                    onClick={() =>
                      void patch({
                        popupPrefs: {
                          ...(settings.popupPrefs ?? {}),
                          suppressWinVolumeOsd: settings.popupPrefs?.suppressWinVolumeOsd === false,
                        },
                      })
                    }
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Hide Windows bottom-right banners</div>
                    <div className="settings-sub">Suppress Windows toast popups (turn on Windows Do Not Disturb for 0ms flash)</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.popupPrefs?.suppressWinBanners !== false ? 'on' : ''}`}
                    onClick={() =>
                      void patch({
                        popupPrefs: {
                          ...(settings.popupPrefs ?? {}),
                          suppressWinBanners: settings.popupPrefs?.suppressWinBanners === false,
                        },
                      })
                    }
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row-col">
                  <div className="settings-label">Notification Permissions</div>
                  <div className="settings-app-actions">
                    <button
                      type="button"
                      className="settings-pill-btn"
                      onClick={() => window.islandAPI?.requestNotificationAccess?.()}
                    >
                      Grant Notification Access
                    </button>
                    <button
                      type="button"
                      className="settings-pill-btn"
                      onClick={() => window.islandAPI?.openWindowsNotificationSettings?.()}
                    >
                      Windows Notification Settings
                    </button>
                  </div>
                </div>
              </SettingsDropdown>
            </div>
          )}

          {section === 'hotkeys' && (
            <div key="hotkeys" className="settings-section settings-section-plain">
              <div className="settings-plain-head">
                <h1 className="settings-h1">Hotkeys</h1>
                <p className="settings-head-sub">Global keyboard shortcuts — click any badge and press a combo</p>
              </div>

              <SettingsDropdown
                title="Island & Navigation"
                subtitle="Toggle island, Command panel, Clipboard & Media"
                defaultOpen
                rightAction={
                  <button
                    type="button"
                    className="settings-reset-btn"
                    onClick={() => void patch({ hotkeys: DEFAULT_HOTKEYS })}
                  >
                    Reset
                  </button>
                }
              >
                {(
                  [
                    { key: 'toggleIsland', label: 'Toggle island', sub: 'Open or fold the island from anywhere', def: 'Alt+Space' },
                    { key: 'openSettings', label: 'Open Settings', sub: 'Open the Dynamic Adyber dashboard window', def: 'CommandOrControl+Alt+S' },
                    { key: 'toggleWidgets', label: 'Toggle desktop widgets', sub: 'Show or hide all pinned desktop widgets', def: 'CommandOrControl+Alt+W' },
                    { key: 'openCommand', label: 'Open Command panel', sub: 'Also opens with Alt + Shift tap', def: 'CommandOrControl+Shift+Space' },
                    { key: 'openClipboard', label: 'Open clipboard', sub: 'Jump straight to clipboard history', def: 'CommandOrControl+Shift+V' },
                    { key: 'quickNote', label: 'Write a quick note', sub: 'Open the Notepad tab', def: 'CommandOrControl+Shift+N' },
                  ] as const
                ).map(renderHotkeyRow)}
              </SettingsDropdown>

              <SettingsDropdown title="Media & Volume" subtitle="Playback controls and system audio shortcuts" defaultOpen={false}>
                {(
                  [
                    { key: 'mediaToggle', label: 'Play / Pause media', sub: 'Control Spotify or browser media', def: 'Alt+P' },
                    { key: 'nextTrack', label: 'Next track', sub: 'Skip to the next song or video', def: 'Alt+Right' },
                    { key: 'prevTrack', label: 'Previous track', sub: 'Go back to the previous track', def: 'Alt+Left' },
                    { key: 'volumeUp', label: 'Volume up', sub: 'Increase system volume', def: 'Alt+Up' },
                    { key: 'volumeDown', label: 'Volume down', sub: 'Decrease system volume', def: 'Alt+Down' },
                    { key: 'volumeMute', label: 'Mute / Unmute volume', sub: 'Toggle system audio mute', def: 'Alt+M' },
                  ] as const
                ).map(renderHotkeyRow)}
              </SettingsDropdown>

              <SettingsDropdown title="Tools & Capture" subtitle="Snipping, screen recording, OCR, color picker & QR" defaultOpen={false}>
                {(
                  [
                    { key: 'screenshot', label: 'Take a snip', sub: 'Drag to capture & annotate any screen area', def: 'CommandOrControl+Shift+S' },
                    { key: 'screenRecord', label: 'Start screen recording', sub: 'Open Screen / Window / Area recorder', def: 'CommandOrControl+Shift+R' },
                    { key: 'colorPicker', label: 'Color picker', sub: 'Pick any pixel HEX color on screen', def: 'CommandOrControl+Shift+C' },
                    { key: 'ocrSnip', label: 'Screen text (OCR)', sub: 'Select an area to copy on-screen text', def: 'CommandOrControl+Shift+T' },
                    { key: 'qrScan', label: 'Scan QR code', sub: 'Select a region on screen to decode a QR code', def: 'CommandOrControl+Shift+Q' },
                  ] as const
                ).map(renderHotkeyRow)}
              </SettingsDropdown>
            </div>
          )}

          {section === 'clipboard' && (
            <div key="clipboard" className="settings-section settings-section-plain">
              <div className="settings-plain-head">
                <h1 className="settings-h1">Clipboard</h1>
                <p className="settings-head-sub">History capacity, Windows Win+V sync &amp; cleanup</p>
              </div>

              <SettingsDropdown title="Clipboard History" subtitle="Local storage & Win+V import options" defaultOpen>
                <div className="settings-row">
                  <div>
                    <div className="settings-label">Import Windows (Win+V) history</div>
                    <div className="settings-sub">Load existing PC clipboard items when Dynamic Adyber starts</div>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.importWinClipboard ? 'on' : ''}`}
                    onClick={() => void patch({ importWinClipboard: !settings.importWinClipboard })}
                  >
                    <span />
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-label">Clear unpinned clipboard history</div>
                    <div className="settings-sub">Keeps all pinned items safe</div>
                  </div>
                  <button
                    type="button"
                    className="settings-pill-btn"
                    onClick={() => void window.islandAPI?.clearClipboardHistory?.()}
                  >
                    Clear Unpinned
                  </button>
                </div>
              </SettingsDropdown>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
