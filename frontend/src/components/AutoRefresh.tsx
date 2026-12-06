import { useEffect, useRef, useState } from 'react';
import './AutoRefresh.css';

const INTERVALS = [
  { label: 'Off', value: 0 },
  { label: '10s', value: 10_000 },
  { label: '30s', value: 30_000 },
  { label: '1m', value: 60_000 },
  { label: '5m', value: 300_000 },
];

interface Props {
  onRefresh: () => void;
}

export default function AutoRefresh({ onRefresh }: Props) {
  const [interval, setInterval_] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (interval > 0) {
      timerRef.current = setInterval(onRefresh, interval);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [interval, onRefresh]);

  return (
    <div className="auto-refresh">
      <span className="auto-refresh-label">Auto-refresh:</span>
      <div className="auto-refresh-options">
        {INTERVALS.map((opt) => (
          <button
            key={opt.value}
            className={`ar-btn ${interval === opt.value ? 'active' : ''}`}
            onClick={() => setInterval_(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <button className="ar-manual" onClick={onRefresh} title="Refresh now">
        ↻
      </button>
    </div>
  );
}
