import { useEffect, useState } from 'react';
import type { WidgetComponentProps } from './types';

function formatTimeParts(date: Date) {
  const parts = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? String(date.getHours()).padStart(2, '0');
  const minute = parts.find((p) => p.type === 'minute')?.value ?? String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute}`;
}

function formatFullDate(date: Date): string {
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date);
  const day = date.getDate();
  const month = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date);
  const year = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

export function TimeWidget({ size, previewMode }: WidgetComponentProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const displayTime = previewMode ? '18:14' : formatTimeParts(now);
  const displayDate = previewMode ? 'Saturday, 22 May 2021' : formatFullDate(now);

  return (
    <div className={`dw-card dw-time-bare dw-size-${size} ${previewMode ? 'is-preview' : ''}`}>
      <div className="dw-time-bare-digits">{displayTime}</div>
      <div className="dw-time-bare-date">{displayDate}</div>
    </div>
  );
}
