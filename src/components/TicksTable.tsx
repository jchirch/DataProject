import { useMemo, useState } from 'react';
import type { Tick } from '../types';

type SortKey =
  | 'date' | 'route' | 'rating' | 'ratingCode' | 'routeType' | 'style'
  | 'leadStyle' | 'pitches' | 'length' | 'location' | 'avgStars' | 'yourStars';

interface Props { ticks: Tick[] }

const COLS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: 'date', label: 'Date' },
  { key: 'route', label: 'Route' },
  { key: 'rating', label: 'Grade' },
  { key: 'routeType', label: 'Type' },
  { key: 'style', label: 'Style' },
  { key: 'leadStyle', label: 'Lead style' },
  { key: 'pitches', label: 'P', numeric: true },
  { key: 'length', label: 'Len', numeric: true },
  { key: 'yourStars', label: 'You ★', numeric: true },
  { key: 'avgStars', label: 'Avg ★', numeric: true },
  { key: 'location', label: 'Location' },
];

function fmtDate(d: Date | null): string {
  if (!d) return '';
  return d.toISOString().slice(0, 10);
}

function compareTicks(a: Tick, b: Tick, key: SortKey, dir: 1 | -1): number {
  let av: unknown;
  let bv: unknown;
  if (key === 'rating') { av = a.ratingCode; bv = b.ratingCode; }
  else if (key === 'date') {
    av = a.date?.getTime() ?? 0; bv = b.date?.getTime() ?? 0;
  } else {
    av = (a as unknown as Record<string, unknown>)[key];
    bv = (b as unknown as Record<string, unknown>)[key];
  }
  if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
  const as = String(av ?? '').toLowerCase();
  const bs = String(bv ?? '').toLowerCase();
  if (as < bs) return -1 * dir;
  if (as > bs) return 1 * dir;
  return 0;
}

export function TicksTable({ ticks }: Props) {
  const [q, setQ] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [limit, setLimit] = useState(50);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return ticks;
    return ticks.filter((t) =>
      t.route.toLowerCase().includes(needle) ||
      t.rating.toLowerCase().includes(needle) ||
      t.location.toLowerCase().includes(needle) ||
      t.notes.toLowerCase().includes(needle) ||
      t.routeType.toLowerCase().includes(needle) ||
      t.style.toLowerCase().includes(needle) ||
      t.leadStyle.toLowerCase().includes(needle),
    );
  }, [ticks, q]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => compareTicks(a, b, sortKey, sortDir));
    return copy;
  }, [filtered, sortKey, sortDir]);

  const shown = sorted.slice(0, limit);

  const setSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(key); setSortDir(key === 'date' || key === 'rating' ? -1 : 1); }
  };

  return (
    <div className="ticks-table">
      <div className="ticks-table__toolbar">
        <input
          className="ticks-table__search"
          placeholder="Search route, grade, crag, notes…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setLimit(50); }}
        />
        <span className="ticks-table__count">
          {shown.length.toLocaleString()} of {sorted.length.toLocaleString()} shown
          {sorted.length !== ticks.length && (
            <> ({ticks.length.toLocaleString()} before search)</>
          )}
        </span>
      </div>
      <div className="ticks-table__scroll">
        <table>
          <thead>
            <tr>
              {COLS.map((c) => (
                <th
                  key={c.key}
                  className={`${c.numeric ? 'num' : ''}${sortKey === c.key ? ' is-sorted' : ''}`}
                  onClick={() => setSort(c.key)}
                >
                  {c.label}
                  {sortKey === c.key && <span className="sort-arrow">{sortDir === 1 ? '▲' : '▼'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((t, i) => (
              <tr key={i}>
                <td className="mono">{fmtDate(t.date)}</td>
                <td>
                  {t.url
                    ? <a href={t.url} target="_blank" rel="noreferrer">{t.route}</a>
                    : t.route}
                </td>
                <td className="mono">{t.rating}</td>
                <td>{t.routeType}</td>
                <td>{t.style}</td>
                <td>{t.leadStyle}</td>
                <td className="num">{t.pitches || ''}</td>
                <td className="num">{t.length ?? ''}</td>
                <td className="num">{t.yourStars > 0 ? t.yourStars : ''}</td>
                <td className="num">{t.avgStars ? t.avgStars.toFixed(1) : ''}</td>
                <td className="dim">{t.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > limit && (
        <div className="ticks-table__more">
          <button className="btn" onClick={() => setLimit(limit + 100)}>
            Show {Math.min(100, sorted.length - limit)} more
          </button>
          <button className="btn btn--ghost" onClick={() => setLimit(sorted.length)}>
            Show all ({sorted.length.toLocaleString()})
          </button>
        </div>
      )}
    </div>
  );
}
