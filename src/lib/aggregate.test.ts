import { describe, expect, it } from 'vitest';
import type { Filters, Tick } from '../types';
import { parseGrade } from './grade';
import {
  applyFilters, byDayOfWeek, byMonth, countBy, cumulative, gradeBuckets,
  isSend, summarize, synopsis, timeBuckets,
} from './aggregate';

function makeTick(overrides: Partial<Tick> = {}): Tick {
  const rating = overrides.rating ?? '5.10a';
  const ratingCode = overrides.ratingCode ?? 4700;
  return {
    date: new Date('2024-06-15T12:00:00Z'),
    route: 'Test route', rating, notes: '', url: '',
    pitches: 1, location: 'State > Area > Crag > Wall',
    avgStars: 3, yourStars: 3,
    style: 'Lead', leadStyle: 'Redpoint', routeType: 'Sport',
    yourRating: '', length: 80, ratingCode,
    crag: 'Crag', area: 'State',
    grade: parseGrade(rating, ratingCode),
    ...overrides,
  };
}

function emptyFilters(): Filters {
  return { from: '', to: '', routeTypes: [], styles: [], leadStyles: [], gradeSystems: [], searchLocation: '' };
}

describe('isSend', () => {
  it('considers Onsight/Flash/Redpoint/Pinkpoint as sends', () => {
    for (const ls of ['Onsight', 'Flash', 'Redpoint', 'Pinkpoint']) {
      expect(isSend(makeTick({ leadStyle: ls }))).toBe(true);
    }
  });
  it('considers Fell/Hung as not a send', () => {
    expect(isSend(makeTick({ leadStyle: 'Fell/Hung' }))).toBe(false);
  });
  it('boulder "Send" is a send, "Attempt" is not', () => {
    expect(isSend(makeTick({ leadStyle: '', style: 'Send' }))).toBe(true);
    expect(isSend(makeTick({ leadStyle: '', style: 'Attempt' }))).toBe(false);
  });
});

describe('applyFilters', () => {
  const t1 = makeTick({ date: new Date('2024-01-15'), routeType: 'Sport', ratingCode: 4700 });
  const t2 = makeTick({ date: new Date('2024-06-15'), routeType: 'Trad', ratingCode: 4500, location: 'Yosemite > El Cap' });
  const t3 = makeTick({ date: new Date('2025-01-15'), routeType: 'Boulder', leadStyle: '' });

  it('filters by date range', () => {
    const r = applyFilters([t1, t2, t3], { ...emptyFilters(), from: '2024-03-01', to: '2024-12-31' });
    expect(r).toEqual([t2]);
  });
  it('filters by route type', () => {
    const r = applyFilters([t1, t2, t3], { ...emptyFilters(), routeTypes: ['Trad', 'Boulder'] });
    expect(r).toEqual([t2, t3]);
  });
  it('filters by location substring (case-insensitive)', () => {
    const r = applyFilters([t1, t2, t3], { ...emptyFilters(), searchLocation: 'yosemite' });
    expect(r).toEqual([t2]);
  });
  it('returns all when no filters set', () => {
    expect(applyFilters([t1, t2, t3], emptyFilters())).toHaveLength(3);
  });
});

describe('gradeBuckets', () => {
  const ticks = [
    makeTick({ rating: '5.10a', ratingCode: 4700 }),
    makeTick({ rating: '5.10a', ratingCode: 4700 }),
    makeTick({ rating: '5.10b', ratingCode: 4710 }),
    makeTick({ rating: '5.10d', ratingCode: 4730 }),
    makeTick({ rating: '5.11a', ratingCode: 4800 }),
  ];

  it('groups by "whole" mode', () => {
    const r = gradeBuckets(ticks, 'whole');
    expect(r).toEqual([
      { label: '5.10', count: 4 },
      { label: '5.11', count: 1 },
    ]);
  });
  it('groups by "pm" mode', () => {
    const r = gradeBuckets(ticks, 'pm');
    expect(r.find((b) => b.label === '5.10-')?.count).toBe(3); // a, a, b
    expect(r.find((b) => b.label === '5.10+')?.count).toBe(1); // d
    expect(r.find((b) => b.label === '5.11-')?.count).toBe(1); // a
  });
  it('groups by "full" mode', () => {
    const r = gradeBuckets(ticks, 'full');
    expect(r.find((b) => b.label === '5.10a')?.count).toBe(2);
    expect(r.find((b) => b.label === '5.10b')?.count).toBe(1);
  });
  it('hides safety rating unless requested', () => {
    const withR = [makeTick({ rating: '5.10a R' }), makeTick({ rating: '5.10a' })];
    expect(gradeBuckets(withR, 'full').find((b) => b.label === '5.10a')?.count).toBe(2);
    const withSafety = gradeBuckets(withR, 'full', true);
    expect(withSafety.find((b) => b.label === '5.10a R')?.count).toBe(1);
    expect(withSafety.find((b) => b.label === '5.10a')?.count).toBe(1);
  });
  it('sorts by rating code ascending', () => {
    const r = gradeBuckets(ticks, 'whole');
    expect(r.map((b) => b.label)).toEqual(['5.10', '5.11']);
  });
});

describe('countBy / time helpers', () => {
  const ticks = [
    makeTick({ date: new Date('2024-01-05T12:00:00Z'), routeType: 'Sport' }),
    makeTick({ date: new Date('2024-01-06T12:00:00Z'), routeType: 'Sport' }),
    makeTick({ date: new Date('2024-03-01T12:00:00Z'), routeType: 'Trad' }),
    makeTick({ date: new Date('2024-03-01T12:00:00Z'), routeType: 'Trad' }),
  ];
  it('counts and sorts descending', () => {
    const r = countBy(ticks, (t) => t.routeType);
    expect(r).toEqual([{ label: 'Sport', count: 2 }, { label: 'Trad', count: 2 }]);
  });
  it('ignores empty keys', () => {
    const r = countBy([...ticks, makeTick({ routeType: '' })], (t) => t.routeType || null);
    expect(r.reduce((s, x) => s + x.count, 0)).toBe(4);
  });
  it('timeBuckets groups by month', () => {
    const r = timeBuckets(ticks, 'month');
    expect(r.map((b) => b.count)).toEqual([2, 2]);
  });
  it('cumulative builds running total', () => {
    const r = cumulative(timeBuckets(ticks, 'month'));
    expect(r.map((b) => b.count)).toEqual([2, 4]);
  });
  it('byMonth returns 12 buckets', () => {
    const r = byMonth(ticks);
    expect(r).toHaveLength(12);
    expect(r[0].count).toBe(2); // Jan
    expect(r[2].count).toBe(2); // Mar
  });
  it('byDayOfWeek returns 7 buckets', () => {
    expect(byDayOfWeek(ticks)).toHaveLength(7);
  });
});

describe('summarize / synopsis', () => {
  const ticks = [
    makeTick({ rating: '5.10a', leadStyle: 'Redpoint', pitches: 1, length: 80 }),
    makeTick({ rating: '5.10b', leadStyle: 'Onsight', pitches: 1, length: 50 }),
    makeTick({ rating: '5.11a', leadStyle: 'Fell/Hung', pitches: 1, length: 60 }),
  ];
  it('summarize counts sends', () => {
    const s = summarize(ticks);
    expect(s.total).toBe(3);
    expect(s.sends).toBe(2);
    expect(s.hardestSend).toBeTruthy();
  });
  it('synopsis returns non-empty list for empty input', () => {
    expect(synopsis([])).toEqual(['No ticks match the current filters.']);
  });
  it('synopsis mentions send rate', () => {
    const lines = synopsis(ticks).join(' ');
    expect(lines).toMatch(/send rate/i);
    expect(lines).toMatch(/ticks/i);
  });
});
