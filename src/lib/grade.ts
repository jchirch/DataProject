import type { GradeCategory, GradeGrouping, GradeSystem, ParsedGrade } from '../types';

// Mountain Project appends safety ratings (G, PG, PG13, R, X) at the end of
// YDS grades. Pull them off so downstream parsing sees a clean grade and the
// UI can choose whether to display them.
const SAFETY_RE = /\s+(PG13|PG|R\/X|R|X|G)\s*$/i;

export function stripSafety(raw: string): { grade: string; safety: string | null } {
  const s = raw.trim();
  const m = s.match(SAFETY_RE);
  if (!m) return { grade: s, safety: null };
  const safety = m[1].toUpperCase();
  return { grade: s.slice(0, m.index).trim(), safety };
}

function categoryFor(system: GradeSystem): GradeCategory {
  switch (system) {
    case 'yds': return 'rock';
    case 'v':
    case 'font': return 'boulder';
    case 'ice':
    case 'mixed': return 'ice-mixed';
    case 'aid': return 'aid';
    case 'snow': return 'alpine';
    default: return 'other';
  }
}

// Parse a Mountain Project rating string into a structured ParsedGrade.
// Handles YDS (5.10a, 5.10+, 5.10-, 5.10a/b, plus safety G/PG/PG13/R/X),
// boulder (V5, V5+, V5-6), Font (6A, 7a+), ice (WI5, AI4), mixed (M7),
// aid (A2, C1+), and bare number grades like "9", "9+", "9-".
export function parseGrade(raw: string, ratingCode = 0): ParsedGrade {
  const originalRaw = (raw ?? '').trim();
  const { grade: cleaned, safety } = stripSafety(originalRaw);
  const base: ParsedGrade = {
    original: originalRaw, system: 'other', category: 'other',
    major: null, letter: null, slashLetter: null, modifier: null,
    majorUpper: null, safety, sort: ratingCode,
  };
  if (!cleaned) return base;

  // Ice / Mixed / Aid prefix systems.
  const pref = cleaned.match(/^(WI|AI|M|A|C)\s*(\d+)\s*([+-])?$/i);
  if (pref) {
    const p = pref[1].toUpperCase();
    const system: GradeSystem =
      p === 'WI' || p === 'AI' ? 'ice' : p === 'M' ? 'mixed' : 'aid';
    return {
      ...base, system, category: categoryFor(system),
      major: parseInt(pref[2], 10),
      modifier: pref[3] ?? null,
    };
  }

  // YDS: 5.x, 5.xa, 5.xa/b, 5.x+, 5.x-
  const yds = cleaned.match(
    /^5\.(\d+)\s*([a-d])?\s*(?:\/\s*([a-d]))?\s*([+-])?$/i,
  );
  if (yds) {
    return {
      ...base, system: 'yds', category: 'rock',
      major: parseInt(yds[1], 10),
      letter: yds[2]?.toLowerCase() ?? null,
      slashLetter: yds[3]?.toLowerCase() ?? null,
      modifier: yds[4] ?? null,
    };
  }

  // Boulder V grades incl. V-easy and ranges/modifiers.
  if (/^V[-\s]?easy$/i.test(cleaned)) {
    return { ...base, system: 'v', category: 'boulder', major: -1 };
  }
  const vg = cleaned.match(/^V\s*(\d+)\s*(?:-\s*(\d+))?\s*([+-])?$/i);
  if (vg) {
    const hasRange = vg[2] != null;
    return {
      ...base, system: 'v', category: 'boulder',
      major: parseInt(vg[1], 10),
      modifier: hasRange ? null : (vg[3] ?? null),
      majorUpper: hasRange ? parseInt(vg[2], 10) : null,
    };
  }

  // Bare numeric (boulder shorthand) "9", "9+", "9-"
  const bare = cleaned.match(/^(\d+)\s*([+-])?$/);
  if (bare) {
    return {
      ...base, system: 'v', category: 'boulder',
      major: parseInt(bare[1], 10),
      modifier: bare[2] ?? null,
    };
  }

  // Font: 6A, 6A+, 7a+, 8B+.
  const font = cleaned.match(/^([3-9])\s*([a-cA-C])\s*([+])?$/);
  if (font) {
    return {
      ...base, system: 'font', category: 'boulder',
      major: parseInt(font[1], 10),
      letter: font[2].toUpperCase(),
      modifier: font[3] ?? null,
    };
  }

  if (/snow|scramble|class\s*\d/i.test(cleaned)) {
    return { ...base, system: 'snow', category: 'alpine' };
  }
  return base;
}

// Produce a human-readable bucket label at the requested grouping.
// If includeSafety is true and the grade carried a safety token, it's appended.
export function bucketLabel(
  g: ParsedGrade,
  mode: GradeGrouping,
  includeSafety = false,
): string {
  const safetySuffix = includeSafety && g.safety ? ` ${g.safety}` : '';
  if (!g.original) return '—';

  switch (g.system) {
    case 'yds': {
      const base = `5.${g.major}`;
      if (mode === 'whole') return base + safetySuffix;
      if (mode === 'pm') {
        const pm = g.modifier ?? letterToPm(g.letter);
        return (pm ? `${base}${pm}` : base) + safetySuffix;
      }
      // full
      const slash = g.slashLetter ? `/${g.slashLetter}` : '';
      return `${base}${g.letter ?? ''}${slash}${g.modifier ?? ''}${safetySuffix}`;
    }
    case 'v': {
      if (g.major === -1) return 'VB' + safetySuffix;
      const base = `V${g.major}`;
      if (mode === 'whole') return base + safetySuffix;
      if (mode === 'pm') return (g.modifier ? `${base}${g.modifier}` : base) + safetySuffix;
      if (g.majorUpper != null) return `V${g.major}-${g.majorUpper}${safetySuffix}`;
      return (g.modifier ? `${base}${g.modifier}` : base) + safetySuffix;
    }
    case 'font': {
      const whole = `${g.major}`;
      const withLetter = `${g.major}${g.letter ?? ''}`;
      if (mode === 'whole') return whole + safetySuffix;
      if (mode === 'pm') return withLetter + safetySuffix;
      return (g.modifier ? `${withLetter}${g.modifier}` : withLetter) + safetySuffix;
    }
    case 'ice':
    case 'mixed':
    case 'aid': {
      const up = g.original.toUpperCase().replace(/\s+/g, '');
      const prefix = g.system === 'ice'
        ? (up.startsWith('AI') ? 'AI' : 'WI')
        : g.system === 'mixed' ? 'M'
        : (up.startsWith('C') ? 'C' : 'A');
      const base = `${prefix}${g.major}`;
      if (mode === 'whole') return base + safetySuffix;
      return (g.modifier ? `${base}${g.modifier}` : base) + safetySuffix;
    }
    default:
      return (g.original || '—') + safetySuffix;
  }
}

// YDS letter → plus/minus bucket. a,b → '-', c,d → '+'.
function letterToPm(letter: string | null): string | null {
  if (!letter) return null;
  if (letter === 'a' || letter === 'b') return '-';
  if (letter === 'c' || letter === 'd') return '+';
  return null;
}

export function categoryLabel(c: GradeCategory): string {
  switch (c) {
    case 'rock': return 'Rock (sport / trad)';
    case 'boulder': return 'Bouldering';
    case 'ice-mixed': return 'Ice / Mixed';
    case 'alpine': return 'Alpine / Snow';
    case 'aid': return 'Aid';
    default: return 'Other';
  }
}
