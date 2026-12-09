import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './CommandPalette.css';

interface CommandItem {
  label: string;
  path: string;
  keywords: string[];
}

const COMMANDS: CommandItem[] = [
  { label: 'Dashboard', path: '/', keywords: ['home', 'overview', 'stats'] },
  { label: 'Devices', path: '/devices', keywords: ['routers', 'hosts', 'network'] },
  { label: 'Flows', path: '/flows', keywords: ['traffic', 'records', 'packets'] },
  { label: 'Alerts', path: '/alerts', keywords: ['warnings', 'notifications', 'events'] },
  { label: 'Alert Rules', path: '/alert-rules', keywords: ['thresholds', 'conditions'] },
  { label: 'Profile', path: '/profile', keywords: ['settings', 'account', 'user'] },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);

  const filtered = COMMANDS.filter((cmd) => {
    const q = query.toLowerCase();
    if (!q) return true;
    return (
      cmd.label.toLowerCase().includes(q) ||
      cmd.keywords.some((kw) => kw.includes(q))
    );
  });

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  function go(path: string) {
    onClose();
    navigate(path);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected((s) => Math.min(s + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected((s) => Math.max(s - 1, 0));
    } else if (e.key === 'Enter' && filtered[selected]) {
      go(filtered[selected].path);
    } else if (e.key === 'Escape') {
      onClose();
    }
  }

  if (!open) return null;

  return (
    <div className="command-overlay" onClick={onClose}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="command-input"
          placeholder="Search pages..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="command-list">
          {filtered.length === 0 ? (
            <div className="command-empty">No results</div>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.path}
                className={`command-item ${i === selected ? 'selected' : ''}`}
                onClick={() => go(cmd.path)}
                onMouseEnter={() => setSelected(i)}
              >
                <span className="command-label">{cmd.label}</span>
                <span className="command-path">{cmd.path}</span>
              </button>
            ))
          )}
        </div>
        <div className="command-footer">
          <kbd>&uarr;&darr;</kbd> navigate <kbd>&crarr;</kbd> go <kbd>esc</kbd> close
        </div>
      </div>
    </div>
  );
}
