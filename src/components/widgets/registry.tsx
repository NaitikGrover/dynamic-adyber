import type { ComponentType } from 'react';
import { BatteryWidget } from './BatteryWidget';
import { CalendarWidget } from './CalendarWidget';
import { ClockWidget } from './ClockWidget';
import { MusicWidget } from './MusicWidget';
import { PetWidget } from './PetWidget';
import { ScreenTimeWidget } from './ScreenTimeWidget';
import { StockWidget } from './StockWidget';
import { SystemMonitorWidget } from './SystemMonitorWidget';
import { TimeWidget } from './TimeWidget';
import { VolumeWidget } from './VolumeWidget';
import { WeatherWidget } from './WeatherWidget';
import type { WidgetComponentProps, WidgetConfig, WidgetDefinition, WidgetId } from './types';

export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
  {
    id: 'weather',
    title: 'Weather',
    description: 'Forecast & temperature',
    keywords: ['weather', 'forecast', 'temp', 'temperature', 'rain', 'sun', 'city'],
    defaultSize: 'small',
    bentoSpan: 'sq',
    accent: '#7ea6ff',
    defaultConfig: { id: 'weather', enabled: false, pinned: false, size: 'small' },
  },
  {
    id: 'music',
    title: 'Music',
    description: 'Now playing controls',
    keywords: ['music', 'media', 'spotify', 'player', 'song', 'audio', 'track'],
    defaultSize: 'small',
    bentoSpan: 'sq',
    accent: '#ff6aa2',
    defaultConfig: { id: 'music', enabled: false, pinned: false, size: 'small' },
  },
  {
    id: 'calendar',
    title: 'Calendar',
    description: 'Monthly date grid',
    keywords: ['calendar', 'month', 'date', 'today', 'schedule', 'day'],
    defaultSize: 'small',
    bentoSpan: 'sq',
    accent: '#ff5e7e',
    defaultConfig: { id: 'calendar', enabled: false, pinned: false, size: 'small' },
  },
  {
    id: 'screentime',
    title: 'Screen Time',
    description: 'Daily app usage',
    keywords: ['screen', 'time', 'usage', 'apps', 'activity', 'dots'],
    defaultSize: 'small',
    bentoSpan: 'sq',
    accent: '#9b7eff',
    defaultConfig: { id: 'screentime', enabled: false, pinned: false, size: 'small' },
  },
  {
    id: 'time',
    title: 'Time',
    description: 'Minimal transparent time',
    keywords: ['time', 'date', 'day', 'transparent', 'minimal', 'clock'],
    defaultSize: 'medium',
    bentoSpan: 'sq',
    accent: '#ffffff',
    defaultConfig: { id: 'time', enabled: false, pinned: false, size: 'medium', width: 290, height: 130 },
  },
  {
    id: 'clock',
    title: 'Clock',
    description: 'Analog dial clock',
    keywords: ['clock', 'analog', 'watch', 'dial', 'time'],
    defaultSize: 'small',
    bentoSpan: 'sq',
    accent: '#ff5e7e',
    defaultConfig: { id: 'clock', enabled: false, pinned: false, size: 'small', clockStyle: 'analog' },
  },
];

export const WIDGET_COMPONENT_MAP: Record<WidgetId, ComponentType<WidgetComponentProps>> = {
  weather: WeatherWidget,
  screentime: ScreenTimeWidget,
  stocks: StockWidget,
  battery: BatteryWidget,
  clock: ClockWidget,
  time: TimeWidget,
  pet: PetWidget,
  music: MusicWidget,
  calendar: CalendarWidget,
  volume: VolumeWidget,
  system: SystemMonitorWidget,
};

export function getWidgetDefinition(id: WidgetId): WidgetDefinition {
  return WIDGET_DEFINITIONS.find((d) => d.id === id) || WIDGET_DEFINITIONS[0];
}

export function mergeWithDefaults(remote: WidgetConfig[] | undefined): Record<WidgetId, WidgetConfig> {
  const map = {} as Record<WidgetId, WidgetConfig>;
  for (const def of WIDGET_DEFINITIONS) {
    map[def.id] = { ...def.defaultConfig };
  }
  if (Array.isArray(remote)) {
    for (const cfg of remote) {
      if (cfg && cfg.id && map[cfg.id]) {
        map[cfg.id] = { ...map[cfg.id], ...cfg };
      }
    }
  }
  return map;
}
