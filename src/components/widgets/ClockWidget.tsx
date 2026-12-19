import { useEffect, useState } from 'react';
import type { WidgetComponentProps } from './types';

export function ClockWidget({ size, previewMode }: WidgetComponentProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (previewMode) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [previewMode]);

  const seconds = previewMode ? 32 : now.getSeconds();
  const minutes = previewMode ? 9 : now.getMinutes();
  const hours = previewMode ? 10 : now.getHours() % 12;

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hrDeg = hours * 30 + minutes * 0.5;

  const ticks = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div className={`dw-card dw-analog-clock dw-size-${size}`}>
      <svg className="dw-analog-svg" viewBox="0 0 120 120" aria-label="Analog clock">
        <circle cx="60" cy="60" r="54" fill="#11131a" stroke="rgba(255,255,255,0.16)" strokeWidth="1.8" />
        {ticks.map((i) => {
          const major = i % 3 === 0;
          return (
            <line
              key={i}
              x1="60"
              y1={major ? 12 : 14}
              x2="60"
              y2={major ? 20 : 18}
              stroke={major ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.34)'}
              strokeWidth={major ? 2.4 : 1.4}
              strokeLinecap="round"
              transform={`rotate(${i * 30} 60 60)`}
            />
          );
        })}

        {/* Hour hand */}
        <line
          x1="60"
          y1="60"
          x2="60"
          y2="34"
          stroke="#ffffff"
          strokeWidth="4.2"
          strokeLinecap="round"
          transform={`rotate(${hrDeg} 60 60)`}
        />
        {/* Minute hand */}
        <line
          x1="60"
          y1="60"
          x2="60"
          y2="22"
          stroke="#e5e7eb"
          strokeWidth="2.8"
          strokeLinecap="round"
          transform={`rotate(${minDeg} 60 60)`}
        />
        {/* Second hand */}
        <line
          x1="60"
          y1="68"
          x2="60"
          y2="18"
          stroke="#ff5e7e"
          strokeWidth="1.5"
          strokeLinecap="round"
          transform={`rotate(${secDeg} 60 60)`}
        />
        <circle cx="60" cy="60" r="3.6" fill="#ffffff" />
        <circle cx="60" cy="60" r="1.6" fill="#ff5e7e" />
      </svg>
    </div>
  );
}
