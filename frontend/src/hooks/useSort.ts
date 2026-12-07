import { useMemo, useState } from 'react';

type Direction = 'asc' | 'desc';

interface SortState<K extends string> {
  key: K;
  dir: Direction;
}

export function useSort<T, K extends string>(items: T[], defaultKey: K) {
  const [sort, setSort] = useState<SortState<K>>({ key: defaultKey, dir: 'asc' });

  function toggle(key: K) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' },
    );
  }

  const sorted = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const av = (a as Record<string, unknown>)[sort.key];
      const bv = (b as Record<string, unknown>)[sort.key];
      let cmp = 0;
      if (av == null && bv == null) cmp = 0;
      else if (av == null) cmp = -1;
      else if (bv == null) cmp = 1;
      else if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv;
      else cmp = String(av).localeCompare(String(bv));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [items, sort]);

  return { sorted, sort, toggle };
}
