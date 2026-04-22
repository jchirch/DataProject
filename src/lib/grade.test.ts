import { describe, expect, it } from 'vitest';
import { bucketLabel, categoryLabel, parseGrade, stripSafety } from './grade';

describe('stripSafety', () => {
  it('returns grade unchanged when no safety rating present', () => {
    expect(stripSafety('5.10a')).toEqual({ grade: '5.10a', safety: null });
    expect(stripSafety('V5')).toEqual({ grade: 'V5', safety: null });
  });

  it.each([
    ['5.10a R', '5.10a', 'R'],
    ['5.11 PG13', '5.11', 'PG13'],
    ['5.12c X', '5.12c', 'X'],
    ['5.10 PG', '5.10', 'PG'],
    ['5.10a G', '5.10a', 'G'],
    ['5.10a R/X', '5.10a', 'R/X'],
  ])('extracts %s -> %s + %s', (input, grade, safety) => {
    expect(stripSafety(input)).toEqual({ grade, safety });
  });

  it('normalises safety to uppercase', () => {
    expect(stripSafety('5.11a r')).toEqual({ grade: '5.11a', safety: 'R' });
  });
});

describe('parseGrade YDS', () => {
  it('parses whole YDS grade', () => {
    const g = parseGrade('5.10');
    expect(g.system).toBe('yds');
    expect(g.category).toBe('rock');
    expect(g.major).toBe(10);
    expect(g.letter).toBeNull();
    expect(g.modifier).toBeNull();
  });

  it('parses letter grade', () => {
    const g = parseGrade('5.11b');
    expect(g.major).toBe(11);
    expect(g.letter).toBe('b');
  });

  it('parses slash grade', () => {
    const g = parseGrade('5.10a/b');
    expect(g.letter).toBe('a');
    expect(g.slashLetter).toBe('b');
  });

  it('parses plus/minus', () => {
    expect(parseGrade('5.10+').modifier).toBe('+');
    expect(parseGrade('5.10-').modifier).toBe('-');
  });

  it('parses YDS with safety rating (strips safety)', () => {
    const g = parseGrade('5.11a R');
    expect(g.system).toBe('yds');
    expect(g.major).toBe(11);
    expect(g.letter).toBe('a');
    expect(g.safety).toBe('R');
  });

  it('parses double-digit YDS', () => {
    expect(parseGrade('5.14d').major).toBe(14);
    expect(parseGrade('5.14d').letter).toBe('d');
  });
});

describe('parseGrade boulder', () => {
  it('parses V grade', () => {
    const g = parseGrade('V5');
    expect(g.system).toBe('v');
    expect(g.category).toBe('boulder');
    expect(g.major).toBe(5);
  });

  it('parses V grade with modifier', () => {
    expect(parseGrade('V5+').modifier).toBe('+');
    expect(parseGrade('V5-').modifier).toBe('-');
  });

  it('parses V range', () => {
    const g = parseGrade('V5-6');
    expect(g.major).toBe(5);
    expect(g.majorUpper).toBe(6);
  });

  it('parses VB', () => {
    expect(parseGrade('V-easy').major).toBe(-1);
    expect(parseGrade('Veasy').major).toBe(-1);
  });

  it('parses bare numeric boulder grades', () => {
    const g = parseGrade('9+');
    expect(g.system).toBe('v');
    expect(g.category).toBe('boulder');
    expect(g.major).toBe(9);
    expect(g.modifier).toBe('+');
  });
});

describe('parseGrade ice / mixed / aid / alpine', () => {
  it('parses ice', () => {
    const g = parseGrade('WI5');
    expect(g.system).toBe('ice');
    expect(g.category).toBe('ice-mixed');
    expect(g.major).toBe(5);
  });

  it('parses AI', () => {
    expect(parseGrade('AI4').system).toBe('ice');
  });

  it('parses mixed', () => {
    const g = parseGrade('M7+');
    expect(g.system).toBe('mixed');
    expect(g.category).toBe('ice-mixed');
    expect(g.modifier).toBe('+');
  });

  it('parses aid', () => {
    expect(parseGrade('A2').system).toBe('aid');
    expect(parseGrade('C1+').system).toBe('aid');
    expect(parseGrade('C1+').category).toBe('aid');
  });

  it('parses snow/alpine', () => {
    expect(parseGrade('Steep Snow').category).toBe('alpine');
  });
});

describe('parseGrade Font', () => {
  it('parses font grade', () => {
    const g = parseGrade('6A');
    expect(g.system).toBe('font');
    expect(g.category).toBe('boulder');
    expect(g.major).toBe(6);
    expect(g.letter).toBe('A');
  });
  it('parses font with plus', () => {
    expect(parseGrade('7a+').modifier).toBe('+');
  });
});

describe('parseGrade unknown', () => {
  it('returns other for gibberish', () => {
    const g = parseGrade('totally not a grade');
    expect(g.system).toBe('other');
    expect(g.category).toBe('other');
  });
  it('returns other for empty', () => {
    expect(parseGrade('').system).toBe('other');
  });
});

describe('categoryLabel', () => {
  it('has human readable strings', () => {
    expect(categoryLabel('rock')).toMatch(/Rock/);
    expect(categoryLabel('boulder')).toMatch(/Boulder/);
    expect(categoryLabel('ice-mixed')).toMatch(/Ice/);
  });
});

describe('bucketLabel YDS', () => {
  it('whole mode collapses letter + modifier', () => {
    expect(bucketLabel(parseGrade('5.10a'), 'whole')).toBe('5.10');
    expect(bucketLabel(parseGrade('5.10d'), 'whole')).toBe('5.10');
    expect(bucketLabel(parseGrade('5.10+'), 'whole')).toBe('5.10');
  });

  it('pm mode collapses to plus/minus', () => {
    expect(bucketLabel(parseGrade('5.10a'), 'pm')).toBe('5.10-');
    expect(bucketLabel(parseGrade('5.10b'), 'pm')).toBe('5.10-');
    expect(bucketLabel(parseGrade('5.10c'), 'pm')).toBe('5.10+');
    expect(bucketLabel(parseGrade('5.10d'), 'pm')).toBe('5.10+');
    expect(bucketLabel(parseGrade('5.10+'), 'pm')).toBe('5.10+');
    expect(bucketLabel(parseGrade('5.10'), 'pm')).toBe('5.10');
  });

  it('full mode preserves letters and slash', () => {
    expect(bucketLabel(parseGrade('5.10a'), 'full')).toBe('5.10a');
    expect(bucketLabel(parseGrade('5.10a/b'), 'full')).toBe('5.10a/b');
    expect(bucketLabel(parseGrade('5.10b+'), 'full')).toBe('5.10b+');
  });

  it('omits safety rating when includeSafety=false', () => {
    expect(bucketLabel(parseGrade('5.10a R'), 'full', false)).toBe('5.10a');
  });

  it('includes safety rating when includeSafety=true', () => {
    expect(bucketLabel(parseGrade('5.10a R'), 'full', true)).toBe('5.10a R');
    expect(bucketLabel(parseGrade('5.11 PG13'), 'whole', true)).toBe('5.11 PG13');
  });
});

describe('bucketLabel boulder / ice', () => {
  it('V grade at various modes', () => {
    expect(bucketLabel(parseGrade('V5+'), 'whole')).toBe('V5');
    expect(bucketLabel(parseGrade('V5+'), 'pm')).toBe('V5+');
    expect(bucketLabel(parseGrade('V5+'), 'full')).toBe('V5+');
    expect(bucketLabel(parseGrade('V5-6'), 'full')).toBe('V5-6');
  });
  it('ice grade', () => {
    expect(bucketLabel(parseGrade('WI5+'), 'whole')).toBe('WI5');
    expect(bucketLabel(parseGrade('WI5+'), 'pm')).toBe('WI5+');
  });
});
