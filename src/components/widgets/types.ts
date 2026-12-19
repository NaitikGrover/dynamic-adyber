import type {
  DesktopWidgetConfig,
  DesktopWidgetId,
  DesktopWidgetSize,
  ScreenTimeAppStat,
  ScreenTimeStats,
  StockQuote,
  WeatherData,
  WidgetBatteryInfo,
  WidgetBtDevice,
  WidgetsState,
} from '../../types';

export type WidgetId = DesktopWidgetId;
export type WidgetSize = DesktopWidgetSize;
export type WidgetConfig = DesktopWidgetConfig;

export type {
  DesktopWidgetConfig,
  DesktopWidgetId,
  DesktopWidgetSize,
  ScreenTimeAppStat,
  ScreenTimeStats,
  StockQuote,
  WeatherData,
  WidgetBatteryInfo,
  WidgetBtDevice,
  WidgetsState,
};

export interface WidgetDefinition {
  id: WidgetId;
  title: string;
  description: string;
  keywords: string[];
  defaultSize: WidgetSize;
  bentoSpan: 'sq' | 'wide' | 'tall' | 'med';
  accent: string;
  defaultConfig: WidgetConfig;
}

export interface WidgetComponentProps {
  size: WidgetSize;
  config: WidgetConfig;
  onConfigChange?: (patch: Partial<WidgetConfig>) => void;
  refreshToken?: number;
  previewMode?: boolean;
  configuring?: boolean;
  onCloseConfigure?: () => void;
}
