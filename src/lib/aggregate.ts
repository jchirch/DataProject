import type { Filters, GradeGrouping, Tick } from '../types';
import { bucketLabel } from './grade';

// Apply UI filters to the full tick list.
export function applyFilters(ticks: Tick[], f: Filters): Tick[] {
  const from = f.from ? new Date(f.from).getTime() : null;
  const to = f.to ? new Date(f.to).getTime() : null;
  const search = f.searchLocation.trim().toLowerCase();

  return ticks.filter((t) => {
    if (from != null && (!t.date || t.date.getTime() < from)) return false;
    if (to != null && (!t.date || t.date.getTime() > to + 86_399_999)) return false;
    if (f.routeTypes.length && !f.routeTypes.includes(t.routeType)) return false;
    if (f.styles.length && !f.styles.includes(t.style)) return false;
    if (f.leadStyles.length && !f.leadStyles.includes(t.leadStyle)) return false;
    if (f.gradeSystems.length && !f.gradeSystems.includes(t.grade.system)) return false;
    if (search && !t.location.toLowerCase().includes(search)) return false;
    return true;
  });
}

// A tick counts as a "send" (clean ascent) based on MP conventions.
export function isSend(t: Tick): boolean {
  const ls = t.leadStyle.toLowerCase();
  if (ls === 'onsight' || ls === 'flash' || ls === 'redpoint' || ls === 'pinkpoint') return true;
  if (ls === 'fell/hung' || ls === 'fell' || ls === 'hung') return false;
  const s = t.style.toLowerCase();
  // For boulders: Style is Send / Attempt / Flash.
  if (s === 'send' || s === 'flash' || s === 'onsight') return true;
  if (s === 'attempt') return false;
  // Follow / TR / Solo without a lead style — treat as ticked but not "sent".
  return false;
}

interface Bucket { label: string; count: number; sort: number }

export function gradeBuckets(
  ticks: Tick[],
  grouping: GradeGrouping,
  includeSafety = false,
): Array<{ label: string; count: number }> {
  const map = new Map<string, Bucket>();
  for (const t of ticks) {
    if (!t.grade.original) continue;
    const label = bucketLabel(t.grade, grouping, includeSafety);
    const existing = map.get(label);
    if (existing) existing.count++;
    else map.set(label, { label, count: 1, sort: t.grade.sort });
  }
  return [...map.values()]
    .sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label))
    .map(({ label, count }) => ({ label, count }));
}

export function countBy<T extends string | number>(
  ticks: Tick[],
  key: (t: Tick) => T | null | undefined,
): Array<{ label: string; count: number }> {
  const map = new Map<string, number>();
  for (const t of ticks) {
    const v = key(t);
    if (v == null || v === '') continue;
    const s = String(v);
    map.set(s, (map.get(s) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function timeBuckets(
  ticks: Tick[],
  bucket: 'day' | 'week' | 'month' | 'year',
): Array<{ label: string; count: number; ts: number }> {
  const map = new Map<string, { count: number; ts: number }>();
  for (const t of ticks) {
    if (!t.date) continue;
    const key = formatBucketKey(t.date, bucket);
    const ts = bucketStart(t.date, bucket).getTime();
    const e = map.get(key);
    if (e) e.count++;
    else map.set(key, { count: 1, ts });
  }
  return [...map.entries()]
    .map(([label, v]) => ({ label, count: v.count, ts: v.ts }))
    .sort((a, b) => a.ts - b.ts);
}

function formatBucketKey(d: Date, b: 'day' | 'week' | 'month' | 'year'): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  if (b === 'year') return `${y}`;
  if (b === 'month') return `${y}-${m}`;
  if (b === 'week') {
    const start = bucketStart(d, 'week');
    const ym = String(start.getMonth() + 1).padStart(2, '0');
    const yd = String(start.getDate()).padStart(2, '0');
    return `${start.getFullYear()}-${ym}-${yd}`;
  }
  return `${y}-${m}-${day}`;
}

function bucketStart(d: Date, b: 'day' | 'week' | 'month' | 'year'): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  if (b === 'day') return r;
  if (b === 'week') { r.setDate(r.getDate() - r.getDay()); return r; }
  if (b === 'month') { r.setDate(1); return r; }
  r.setMonth(0, 1);
  return r;
}

export function cumulative(
  series: Array<{ label: string; count: number; ts: number }>,
): Array<{ label: string; count: number; ts: number }> {
  let total = 0;
  return series.map((s) => ({ label: s.label, ts: s.ts, count: (total += s.count) }));
}

export function byDayOfWeek(ticks: Tick[]): Array<{ label: string; count: number }> {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const t of ticks) if (t.date) counts[t.date.getDay()]++;
  return names.map((label, i) => ({ label, count: counts[i] }));
}

export function byMonth(ticks: Tick[]): Array<{ label: string; count: number }> {
  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const counts = new Array(12).fill(0);
  for (const t of ticks) if (t.date) counts[t.date.getMonth()]++;
  return names.map((label, i) => ({ label, count: counts[i] }));
}

export interface StatSummary {
  total: number;
  days: number;
  pitches: number;
  length: number;
  sends: number;
  hardestSend: string;
  hardestAttempt: string;
}

export function summarize(ticks: Tick[]): StatSummary {
  const days = new Set<string>();
  let pitches = 0, length = 0, sends = 0;
  let hardestSendCode = -Infinity, hardestAttemptCode = -Infinity;
  let hardestSend = '', hardestAttempt = '';
  for (const t of ticks) {
    if (t.date) days.add(t.date.toISOString().slice(0, 10));
    pitches += t.pitches || 0;
    length += (t.length ?? 0) * (t.pitches || 1);
    if (t.ratingCode > hardestAttemptCode) {
      hardestAttemptCode = t.ratingCode; hardestAttempt = t.rating;
    }
    if (isSend(t)) {
      sends++;
      if (t.ratingCode > hardestSendCode) {
        hardestSendCode = t.ratingCode; hardestSend = t.rating;
      }
    }
  }
  return {
    total: ticks.length, days: days.size, pitches, length, sends,
    hardestSend, hardestAttempt,
  };
}


// Plain-English narrative describing the current filtered set.
// Returns an array of paragraphs / bullets the UI can render directly.
export function synopsis(ticks: Tick[]): string[] {
  if (ticks.length === 0) return ['No ticks match the current filters.'];

  const s = summarize(ticks);
  const out: string[] = [];

  // Top grade (mode at "whole" granularity).
  const topBase = countBy(ticks, (t) => {
    const g = t.grade;
    if (g.system === 'yds') return `5.${g.major}`;
    if (g.system === 'v' && g.major != null) return g.major === -1 ? 'VB' : `V${g.major}`;
    if (g.system === 'ice') return `WI${g.major}`;
    if (g.system === 'mixed') return `M${g.major}`;
    return null;
  })[0];

  const topType = countBy(ticks, (t) => t.routeType || null)[0];
  const topLead = countBy(ticks, (t) => t.leadStyle || null)[0];
  const topStyle = countBy(ticks, (t) => t.style || null)[0];
  const topCrag = countBy(ticks, (t) => t.crag || null)[0];
  const topArea = countBy(ticks, (t) => t.area || null)[0];

  const months = byMonth(ticks);
  const topMonth = [...months].sort((a, b) => b.count - a.count)[0];
  const dows = byDayOfWeek(ticks);
  const topDow = [...dows].sort((a, b) => b.count - a.count)[0];

  const sendRate = s.total ? Math.round((s.sends / s.total) * 100) : 0;
  const pitchesPerDay = s.days ? (s.pitches / s.days).toFixed(1) : '0';

  out.push(
    `You've logged ${fmt(s.total)} ticks across ${fmt(s.days)} climbing day${s.days === 1 ? '' : 's'}, ` +
    `totaling ${fmt(s.pitches)} pitches${s.length ? ` (~${fmt(Math.round(s.length))} ft)` : ''}.`,
  );

  if (topBase) {
    out.push(`Your bread-and-butter grade is ${topBase.label} (${pct(topBase.count, s.total)} of ticks).`);
  }
  if (topType) {
    out.push(`${pct(topType.count, s.total)} of your ticks are ${topType.label.toLowerCase()}.`);
  }
  if (topLead) {
    out.push(`Most common lead style: ${topLead.label} (${pct(topLead.count, s.total)}).`);
  } else if (topStyle) {
    out.push(`Most common style: ${topStyle.label} (${pct(topStyle.count, s.total)}).`);
  }
  out.push(
    `Clean send rate: ${sendRate}% (${fmt(s.sends)} of ${fmt(s.total)}). ` +
    `Hardest send: ${s.hardestSend || '—'}. Hardest attempted: ${s.hardestAttempt || '—'}.`,
  );
  if (topCrag || topArea) {
    const where = topCrag ? `${topCrag.label}` : `${topArea.label}`;
    out.push(`Top haunt: ${where} (${pct((topCrag ?? topArea).count, s.total)} of ticks).`);
  }
  if (topMonth && topDow) {
    out.push(
      `Climb most in ${topMonth.label}, usually on ${topDow.label}. ` +
      `That works out to ~${pitchesPerDay} pitches per climb day.`,
    );
  }
  return out;
}

function fmt(n: number): string {
  return n.toLocaleString();
}
function pct(n: number, total: number): string {
  if (!total) return '0%';
  return `${Math.round((n / total) * 100)}%`;
}
