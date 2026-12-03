import { useRef, useState } from 'react';
import './ExportButton.css';

interface Props {
  onExport: (format: 'csv' | 'json') => void;
  disabled?: boolean;
}

export default function ExportButton({ onExport, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  function handleBlur(e: React.FocusEvent) {
    if (!ref.current?.contains(e.relatedTarget as Node)) {
      setOpen(false);
    }
  }

  function handleSelect(format: 'csv' | 'json') {
    setOpen(false);
    onExport(format);
  }

  return (
    <div className="export-wrapper" ref={ref} onBlur={handleBlur}>
      <button
        className="btn-secondary export-btn"
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        Export ▾
      </button>
      {open && (
        <div className="export-dropdown">
          <button className="export-option" onClick={() => handleSelect('csv')}>
            CSV
          </button>
          <button className="export-option" onClick={() => handleSelect('json')}>
            JSON
          </button>
        </div>
      )}
    </div>
  );
}
