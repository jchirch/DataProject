import { describe, expect, it } from 'vitest';
import { parseTicksCsv } from './csv';

function csv(rows: string[][]): string {
  const header = 'Date,Route,Rating,Notes,URL,Pitches,Location,Avg Stars,Your Stars,Style,Lead Style,Route Type,Your Rating,Length,Rating Code';
  const quote = (v: string) =>
    /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const body = rows.map((r) => r.map(quote).join(',')).join('\n');
  return `${header}\n${body}`;
}

describe('parseTicksCsv', () => {
  it('parses the sample row from the prompt', () => {
    // Use real comma-separated form since MP CSV export is comma-separated.
    const text = csv([[
      '2026-03-01', 'Bust a Nut', '5.11b',
      'Fell at the last move ahhh. Fin and thoughtful.',
      'https://www.mountainproject.com/route/106604800/bust-a-nut',
      '1', 'Wyoming > Lander Area > Sinks Canyon > The Wilds & Achin\' For Booty',
      '3.0', '3', 'Lead', 'Fell/Hung', 'Sport', '5.11b', '50', '4900',
    ]]);
    const { ticks, errors } = parseTicksCsv(text);
    expect(errors).toEqual([]);
    expect(ticks).toHaveLength(1);
    const t = ticks[0];
    expect(t.route).toBe('Bust a Nut');
    expect(t.rating).toBe('5.11b');
    expect(t.pitches).toBe(1);
    expect(t.avgStars).toBe(3);
    expect(t.yourStars).toBe(3);
    expect(t.style).toBe('Lead');
    expect(t.leadStyle).toBe('Fell/Hung');
    expect(t.routeType).toBe('Sport');
    expect(t.length).toBe(50);
    expect(t.ratingCode).toBe(4900);
    expect(t.area).toBe('Wyoming');
    expect(t.crag).toBe('Sinks Canyon');
    expect(t.grade.system).toBe('yds');
    expect(t.grade.major).toBe(11);
    expect(t.grade.letter).toBe('b');
    expect(t.date).toBeInstanceOf(Date);
    expect(t.date?.toISOString().slice(0, 10)).toBe('2026-03-01');
  });

  it('handles blank optional fields', () => {
    const text = csv([[
      '2024-06-01', 'Crimper', 'V3', '', 'https://x', '1',
      'Nevada > Red Rock', '', '', '', '', 'Boulder', '', '', '1050',
    ]]);
    const { ticks } = parseTicksCsv(text);
    expect(ticks).toHaveLength(1);
    expect(ticks[0].length).toBeNull();
    expect(ticks[0].avgStars).toBe(0);
    expect(ticks[0].yourStars).toBe(0);
    expect(ticks[0].grade.category).toBe('boulder');
  });

  it('handles safety-rated grade string', () => {
    const text = csv([[
      '2024-06-02', 'Sketchy Slab', '5.10a R', '', '', '1',
      'Colorado > Eldorado', '3', '3', 'Lead', 'Redpoint', 'Trad', '', '80', '4700',
    ]]);
    const { ticks } = parseTicksCsv(text);
    expect(ticks[0].grade.system).toBe('yds');
    expect(ticks[0].grade.major).toBe(10);
    expect(ticks[0].grade.letter).toBe('a');
    expect(ticks[0].grade.safety).toBe('R');
    expect(ticks[0].rating).toBe('5.10a R');
  });

  it('parses multiple rows and sorts most-recent first', () => {
    const text = csv([
      ['2020-01-01', 'Old', '5.9', '', '', '1', 'A > B > C', '', '', '', '', 'Sport', '', '', '4500'],
      ['2024-01-01', 'Newer', '5.10a', '', '', '1', 'A > B > C', '', '', '', '', 'Sport', '', '', '4800'],
      ['2026-01-01', 'Newest', '5.11', '', '', '1', 'A > B > C', '', '', '', '', 'Sport', '', '', '4900'],
    ]);
    const { ticks } = parseTicksCsv(text);
    expect(ticks.map((t) => t.route)).toEqual(['Newest', 'Newer', 'Old']);
  });

  it('skips empty rows', () => {
    const text = csv([
      ['2024-01-01', 'Valid', '5.9', '', '', '1', 'X', '', '', '', '', 'Sport', '', '', '4500'],
    ]) + '\n\n';
    const { ticks, skipped } = parseTicksCsv(text);
    expect(ticks).toHaveLength(1);
    expect(skipped).toBeGreaterThanOrEqual(0);
  });

  it('returns empty ticks for unrelated data', () => {
    const { ticks } = parseTicksCsv('foo,bar\n1,2\n');
    expect(ticks).toHaveLength(0);
  });

  it('handles header case insensitivity', () => {
    const text = 'date,route,rating,Notes,URL,Pitches,Location,Avg Stars,Your Stars,Style,Lead Style,Route Type,Your Rating,Length,Rating Code\n' +
      '2024-01-01,Foo,5.10,,, 1, X,,, Lead, Redpoint, Sport,,,4800';
    const { ticks } = parseTicksCsv(text);
    expect(ticks).toHaveLength(1);
    expect(ticks[0].route).toBe('Foo');
  });

});
