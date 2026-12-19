import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import ImageEditor from './ImageEditor';
import SettingsPage from './SettingsPage';
import OnboardingPage from './OnboardingPage';
import { WidgetWindow } from './WidgetWindow';

const params = new URLSearchParams(window.location.search);
const mode = params.get('mode');
const view = params.get('view');
const widgetId = params.get('id') ?? undefined;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {view === 'widget' ? (
      <WidgetWindow widgetId={widgetId} />
    ) : mode === 'editor' ? (
      <ImageEditor />
    ) : mode === 'settings' ? (
      <SettingsPage />
    ) : mode === 'onboarding' ? (
      <OnboardingPage />
    ) : (
      <App />
    )}
  </StrictMode>
);
