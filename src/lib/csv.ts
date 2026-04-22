import Papa from 'papaparse';
import type { Tick } from '../types';
import { parseGrade } from './grade';

// Keys we expect from Mountain Project. We normalise header names to be
// lowercase + trimmed so minor export differences don't break parsing.
const H = (s: string) => s.toLowerCase().trim();

function toNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').trim());
  return Number.isFinite(n) ? n : 0;
}

function toOptionalNumber(v: unknown): number | null {
  const s = String(v ?? '').trim();
  if (!s) return null;
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

function toDate(v: unknown): Date | null {
  const s = String(v ?? '').trim();
  if (!s) return null;
  // Mountain Project exports YYYY-MM-DD, but also accept other ISO-ish forms.
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function splitLocation(loc: string): { crag: string; area: string } {
  const parts = loc.split('>').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { crag: '', area: '' };
  const area = parts[0];
  // Pick the most specific meaningful crag: often index 2 or 3. Fall back to
  // whatever we have.
  const crag = parts.length >= 3 ? parts[2] : parts[parts.length - 1];
  return { crag, area };
}

export interface ParseResult {
  ticks: Tick[];
  errors: string[];
  skipped: number;
}

export function parseTicksCsv(text: string): ParseResult {
  const res = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: H,
  });

  const errors: string[] = res.errors
    .slice(0, 5)
    .map((e) => `${e.type}: ${e.message}${e.row != null ? ` (row ${e.row})` : ''}`);

  const ticks: Tick[] = [];
  let skipped = 0;

  for (const row of res.data ?? []) {
    if (!row) continue;
    const route = (row['route'] ?? '').trim();
    const rating = (row['rating'] ?? '').trim();
    if (!route && !rating) { skipped++; continue; }

    const location = (row['location'] ?? '').trim();
    const { crag, area } = splitLocation(location);
    const ratingCode = toNumber(row['rating code']);

    ticks.push({
      date: toDate(row['date']),
      route,
      rating,
      notes: (row['notes'] ?? '').trim(),
      url: (row['url'] ?? '').trim(),
      pitches: toNumber(row['pitches']) || 1,
      location,
      avgStars: toNumber(row['avg stars']),
      yourStars: toNumber(row['your stars']),
      style: (row['style'] ?? '').trim(),
      leadStyle: (row['lead style'] ?? '').trim(),
      routeType: (row['route type'] ?? '').trim(),
      yourRating: (row['your rating'] ?? '').trim(),
      length: toOptionalNumber(row['length']),
      ratingCode,
      crag,
      area,
      grade: parseGrade(rating, ratingCode),
    });
  }

  // Sort most recent first.
  ticks.sort((a, b) => {
    const ta = a.date ? a.date.getTime() : 0;
    const tb = b.date ? b.date.getTime() : 0;
    return tb - ta;
  });

  return { ticks, errors, skipped };
}
