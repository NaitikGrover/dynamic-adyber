import { contextBridge, ipcRenderer, webUtils } from 'electron';

contextBridge.exposeInMainWorld('islandAPI', {
  setIgnoreMouseEvents: (ignore: boolean) => {
    ipcRenderer.send('island:set-ignore-mouse', ignore);
  },
  setOpenState: (open: boolean) => {
    ipcRenderer.send('island:set-open-state', open);
  },
  setShellRect: (rect: { left: number; top: number; right: number; bottom: number }) => {
    ipcRenderer.send('island:set-shell-rect', rect);
  },
  getThemes: () => ipcRenderer.invoke('island:get-themes'),
  getSettings: () => ipcRenderer.invoke('island:get-settings'),
  saveSettings: (settings: Record<string, unknown>) =>
    ipcRenderer.invoke('island:save-settings', settings),
  openSettings: () => ipcRenderer.send('island:open-settings'),
  openMusicScreen: () => ipcRenderer.send('island:open-music-screen'),
  closeMusicScreen: () => ipcRenderer.send('island:close-music-screen'),
  openOnboarding: () => ipcRenderer.send('island:open-onboarding'),
  closeOnboarding: () => ipcRenderer.send('island:close-onboarding'),
  onSettingsUpdated: (cb: (settings: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, settings: unknown) => cb(settings);
    ipcRenderer.on('island:settings-updated', handler);
    return () => ipcRenderer.removeListener('island:settings-updated', handler);
  },
  getRunningApps: () => ipcRenderer.invoke('island:get-running-apps'),
  onOpenTab: (cb: (tab: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, tab: string) => cb(tab);
    ipcRenderer.on('island:open-tab', handler);
    return () => ipcRenderer.removeListener('island:open-tab', handler);
  },
  quit: () => ipcRenderer.send('island:quit'),
  sendMediaCommand: (cmd: string) => ipcRenderer.send('island:media-command', cmd),
  startScreenshot: () => ipcRenderer.send('island:start-screenshot'),
  startQrScan: () => ipcRenderer.send('island:start-qr-scan'),
  startOcrSnip: () => ipcRenderer.send('island:start-ocr-snip'),
  startColorPicker: () => ipcRenderer.send('island:start-color-picker'),
  captureFullscreen: () => ipcRenderer.send('island:capture-fullscreen'),
  startRecordRegion: () => ipcRenderer.send('island:start-record-region'),
  getRecordSources: () => ipcRenderer.invoke('island:get-record-sources'),
  saveRecording: (buf: ArrayBuffer) => ipcRenderer.invoke('island:save-recording', buf),
  getStorageStats: () => ipcRenderer.invoke('island:get-storage-stats'),
  boostPc: () => ipcRenderer.invoke('island:boost-pc'),
  onRecordRegionSelected: (
    cb: (payload: {
      sourceId: string;
      x: number;
      y: number;
      width: number;
      height: number;
      screenWidth: number;
      screenHeight: number;
      scale: number;
    }) => void
  ) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: {
        sourceId: string;
        x: number;
        y: number;
        width: number;
        height: number;
        screenWidth: number;
        screenHeight: number;
        scale: number;
      }
    ) => cb(payload);
    ipcRenderer.on('island:record-region-selected', handler);
    return () => ipcRenderer.removeListener('island:record-region-selected', handler);
  },
  onRecordRegionCancelled: (cb: () => void) => {
    const handler = () => cb();
    ipcRenderer.on('island:record-region-cancelled', handler);
    return () => ipcRenderer.removeListener('island:record-region-cancelled', handler);
  },
  sendColorPicked: (hex: string) => ipcRenderer.send('island:color-picked', hex),
  onToolToast: (cb: (payload: { title: string; subtitle?: string; swatch?: string }) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { title: string; subtitle?: string; swatch?: string }
    ) => cb(payload);
    ipcRenderer.on('island:tool-toast', handler);
    return () => ipcRenderer.removeListener('island:tool-toast', handler);
  },
  getInstalledApps: () => ipcRenderer.invoke('island:get-installed-apps'),
  getAppIcon: (target: string) => ipcRenderer.invoke('island:get-app-icon', target),
  getQuickFolders: () => ipcRenderer.invoke('island:get-quick-folders'),
  getRecentFiles: () => ipcRenderer.invoke('island:get-recent-files'),
  openTarget: (target: string) => ipcRenderer.invoke('island:open-target', target),
  sendSnipComplete: (rect: { x: number; y: number; width: number; height: number }) =>
    ipcRenderer.send('island:snip-complete', rect),
  sendSnipCancel: () => ipcRenderer.send('island:snip-cancel'),
  onScreenshotSaved: (cb: (payload: { filePath: string; dataUrl: string }) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { filePath: string; dataUrl: string }
    ) => cb(payload);
    ipcRenderer.on('island:screenshot-saved', handler);
    return () => ipcRenderer.removeListener('island:screenshot-saved', handler);
  },
  openCaptureFolder: (filePath: string) =>
    ipcRenderer.send('island:open-capture-folder', filePath),
  openImageEditor: (payload: { filePath: string; dataUrl: string }) =>
    ipcRenderer.send('island:open-image-editor', payload),
  getEditorImage: () => ipcRenderer.invoke('island:get-editor-image'),
  onEditorLoad: (cb: (payload: { filePath: string; dataUrl: string }) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { filePath: string; dataUrl: string }
    ) => cb(payload);
    ipcRenderer.on('island:editor-load', handler);
    return () => ipcRenderer.removeListener('island:editor-load', handler);
  },
  editorCopyImage: (dataUrl: string) => ipcRenderer.invoke('island:editor-copy-image', dataUrl),
  editorSaveImage: (dataUrl: string, filePath: string) =>
    ipcRenderer.invoke('island:editor-save-image', dataUrl, filePath),
  setSoftwareBrightness: (pct: number) =>
    ipcRenderer.send('island:set-software-brightness', pct),
  onCursorMove: (cb: (pos: { dx: number; dy: number }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, pos: { dx: number; dy: number }) =>
      cb(pos);
    ipcRenderer.on('island:cursor-move', handler);
    return () => ipcRenderer.removeListener('island:cursor-move', handler);
  },
  onSystemState: (cb: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) => cb(state);
    ipcRenderer.on('island:system-state', handler);
    return () => ipcRenderer.removeListener('island:system-state', handler);
  },
  getClipboardHistory: () => ipcRenderer.invoke('island:get-clipboard'),
  copyClipboardItem: (id: string) => ipcRenderer.invoke('island:copy-clipboard-item', id),
  startDragClipboardItem: (id: string) => ipcRenderer.send('island:drag-clipboard-item', id),
  togglePinClipboardItem: (id: string) => ipcRenderer.invoke('island:toggle-pin-clipboard', id),
  deleteClipboardItem: (id: string) => ipcRenderer.invoke('island:delete-clipboard-item', id),
  clearClipboardHistory: () => ipcRenderer.invoke('island:clear-clipboard'),
  onClipboardCopied: (cb: (entry: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, entry: unknown) => cb(entry);
    ipcRenderer.on('island:clipboard-copied', handler);
    return () => ipcRenderer.removeListener('island:clipboard-copied', handler);
  },
  onClipboardUpdated: (cb: (items: unknown[]) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, items: unknown[]) => cb(items);
    ipcRenderer.on('island:clipboard-updated', handler);
    return () => ipcRenderer.removeListener('island:clipboard-updated', handler);
  },
  getPathForDroppedFile: (file: File) => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return (file as File & { path?: string }).path || '';
    }
  },
  getShelfFiles: () => ipcRenderer.invoke('island:get-shelf-files'),
  addShelfFiles: (paths: string[]) => ipcRenderer.invoke('island:add-shelf-files', paths),
  saveDroppedBrowserImage: (payload: { url?: string; dataUrl?: string; name?: string }) =>
    ipcRenderer.invoke('island:save-dropped-browser-image', payload),
  pickShelfFiles: () => ipcRenderer.invoke('island:pick-shelf-files'),
  removeShelfFile: (filePath: string) => ipcRenderer.invoke('island:remove-shelf-file', filePath),
  clearShelfFiles: () => ipcRenderer.invoke('island:clear-shelf-files'),
  revealInFolder: (filePath: string) => ipcRenderer.send('island:reveal-in-folder', filePath),
  startDragShelfFiles: (paths: string[]) => ipcRenderer.send('island:drag-shelf-files', paths),
  onPopup: (cb: (popup: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, popup: unknown) => cb(popup);
    ipcRenderer.on('island:popup', handler);
    return () => ipcRenderer.removeListener('island:popup', handler);
  },
  requestNotificationAccess: () => ipcRenderer.send('island:request-notif-access'),
  openWindowsNotificationSettings: () => ipcRenderer.send('island:open-win-notif-settings'),
  searchWallpapers: (opts: { query?: string; category?: string; page?: number }) =>
    ipcRenderer.invoke('island:search-wallpapers', opts),
  getWallpaperState: () => ipcRenderer.invoke('island:get-wallpaper-state'),
  downloadWallpaper: (item: unknown) => ipcRenderer.invoke('island:download-wallpaper', item),
  applyWallpaper: (id: string) => ipcRenderer.invoke('island:apply-wallpaper', id),
  pickCustomWallpaper: () => ipcRenderer.invoke('island:pick-custom-wallpaper'),
  deleteWallpaper: (id: string) => ipcRenderer.invoke('island:delete-wallpaper', id),
  windowMinimize: () => ipcRenderer.send('island:window-minimize'),
  windowMaximize: () => ipcRenderer.send('island:window-maximize'),
  windowClose: () => ipcRenderer.send('island:window-close'),
  getWidgetConfigs: () => ipcRenderer.invoke('island:get-widget-configs'),
  saveWidgetConfig: (cfg: Record<string, unknown>) =>
    ipcRenderer.invoke('island:save-widget-config', cfg),
  toggleDesktopWidget: (id: string, enabled: boolean) =>
    ipcRenderer.invoke('island:toggle-desktop-widget', id, enabled),
  getWidgetsState: () => ipcRenderer.invoke('island:get-widgets-state'),
  onWidgetsUpdated: (cb: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) => cb(state);
    ipcRenderer.on('island:widgets-updated', handler);
    return () => ipcRenderer.removeListener('island:widgets-updated', handler);
  },
  fetchWeather: (city?: string) => ipcRenderer.invoke('island:fetch-weather', city),
  fetchStockQuotes: (symbols: string[]) => ipcRenderer.invoke('island:fetch-stock-quotes', symbols),
  getScreenTimeStats: () => ipcRenderer.invoke('island:get-screentime-stats'),
  getWidgetBatteryInfo: () => ipcRenderer.invoke('island:get-widget-battery-info'),
  setSystemVolume: (pct: number) => ipcRenderer.invoke('island:set-system-volume', pct),
  toggleSystemMute: () => ipcRenderer.invoke('island:toggle-system-mute'),
  showWidgetContextMenu: (id: string) => ipcRenderer.send('island:show-widget-menu', id),
  setWidgetSize: (id: string, size: string) =>
    ipcRenderer.invoke('island:set-widget-size', id, size),
  autoArrangeWidgets: () => ipcRenderer.invoke('island:auto-arrange-widgets'),
  onWidgetRefresh: (cb: (id: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, id: string) => cb(id);
    ipcRenderer.on('island:widget-refresh', handler);
    return () => ipcRenderer.removeListener('island:widget-refresh', handler);
  },
  onWidgetSelectMode: (cb: (payload: { id: string; selected: boolean }) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: { id: string; selected: boolean }
    ) => cb(payload);
    ipcRenderer.on('island:widget-select-mode', handler);
    return () => ipcRenderer.removeListener('island:widget-select-mode', handler);
  },
  clearWidgetSelectMode: (id: string) => ipcRenderer.send('island:clear-widget-select', id),
  onWidgetConfigure: (cb: (id: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, id: string) => cb(id);
    ipcRenderer.on('island:widget-configure', handler);
    return () => ipcRenderer.removeListener('island:widget-configure', handler);
  },
});
