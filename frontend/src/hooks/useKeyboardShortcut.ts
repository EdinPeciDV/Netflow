import { useEffect } from 'react';

export function useKeyboardShortcut(
  key: string,
  callback: () => void,
  opts: { ctrlOrMeta?: boolean } = {},
) {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (opts.ctrlOrMeta && !(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() !== key.toLowerCase()) return;
      e.preventDefault();
      callback();
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [key, callback, opts.ctrlOrMeta]);
}
