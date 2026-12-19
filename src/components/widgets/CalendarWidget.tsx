import { useMemo } from 'react';
import type { WidgetComponentProps } from './types';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function CalendarWidget({ size }: WidgetComponentProps) {
  const today = useMemo(() => new Date(), []);
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = today.toLocaleDateString(undefined, { month: 'long' });

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className={`dw-card dw-calendar dw-size-${size}`}>
      <div className="dw-head" style={{ marginBottom: 4 }}>
        <span className="dw-label" style={{ color: '#ff7fa3' }}>
          {monthLabel}
        </span>
        <span className="dw-badge" style={{ background: 'rgba(255,94,126,0.18)', color: '#ffb3c7' }}>
          {today.getDate()}
        </span>
      </div>

      <div className="dw-cal-grid">
        {WEEKDAYS.map((wd, idx) => (
          <div className="dw-cal-wd" key={`${wd}-${idx}`}>
            {wd}
          </div>
        ))}
        {cells.map((day, idx) =>
          day === null ? (
            <div className="dw-cal-cell empty" key={`e-${idx}`} />
          ) : (
            <div key={day} className={`dw-cal-cell ${day === today.getDate() ? 'today' : ''}`}>
              {day}
            </div>
          )
        )}
      </div>
    </div>
  );
}
