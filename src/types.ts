// Shape of a single Mountain Project tick row after parsing.
// Matches the CSV columns exported from mountainproject.com.
export interface Tick {
  date: Date | null;
  route: string;
  rating: string;
  notes: string;
  url: string;
  pitches: number;
  location: string;
  avgStars: number;
  yourStars: number;
  style: string;          // Lead | TR | Follow | Solo | Send | Attempt | Flash | etc.
  leadStyle: string;      // Onsight | Flash | Redpoint | Pinkpoint | Fell/Hung | ""
  routeType: string;      // Sport | Trad | Boulder | TR | Ice | Alpine | Mixed | Aid | Snow | Trad, Sport (combos)
  yourRating: string;
  length: number | null;
  ratingCode: number;     // Mountain Project numeric sort code
  // Derived:
  crag: string;           // Last meaningful segment of Location before the specific wall
  area: string;           // Top-level area (state/country)
  grade: ParsedGrade;
}

export type GradeSystem = 'yds' | 'v' | 'font' | 'ice' | 'mixed' | 'aid' | 'snow' | 'other';

// Higher-level buckets the UI surfaces. Maps many systems into user-facing
// categories: rock (YDS), ice-mixed (WI/M), boulder (V + Font), alpine (snow,
// multi-pitch grade), aid (A/C), other (fallback).
export type GradeCategory = 'rock' | 'ice-mixed' | 'boulder' | 'alpine' | 'aid' | 'other';

export interface ParsedGrade {
  original: string;
  system: GradeSystem;
  category: GradeCategory;
  // Numeric "major" grade (e.g. 10 for 5.10a, 5 for V5, 6 for 6A, 5 for WI5).
  major: number | null;
  // Letter for YDS (a/b/c/d) or Font (A/B/C), null otherwise.
  letter: string | null;
  // Optional second letter for slash grades like 5.10a/b -> "b".
  slashLetter: string | null;
  // "+" | "-" | null
  modifier: string | null;
  // Optional upper bound for ranged V grades like V5-6.
  majorUpper: number | null;
  // Safety rating extracted from the grade string, e.g. "R", "PG13", "X".
  safety: string | null;
  // Sort value derived from rating code when available, otherwise computed.
  sort: number;
}

// Grouping granularity for the grade-distribution bar charts.
//  whole -> 5.10
//  pm    -> 5.10, 5.10+, 5.10-
//  full  -> 5.10a, 5.10a/b, 5.10a+, …
export type GradeGrouping = 'whole' | 'pm' | 'full';

export interface ChartPrefs {
  // Visibility of each chart card.
  visible: Record<ChartId, boolean>;
  gradeGrouping: GradeGrouping;
  categoryFilter: GradeCategory | 'all';
  timeBucket: 'day' | 'week' | 'month' | 'year';
  sendsOnly: boolean;
  showSafety: boolean;
}

export type ChartId =
  | 'gradeBar'
  | 'routeType'
  | 'leadStyle'
  | 'style'
  | 'overTime'
  | 'cumulative'
  | 'byMonth'
  | 'byDayOfWeek'
  | 'locations'
  | 'pitches'
  | 'sendsVsAttempts'
  | 'stars'
  | 'length'
  | 'pyramid'
  | 'yourVsAvgStars'
  | 'ticksTable'
  | 'synopsis';

export interface Filters {
  from: string | '';   // ISO date
  to: string | '';
  routeTypes: string[];
  styles: string[];
  leadStyles: string[];
  gradeSystems: GradeSystem[];
  searchLocation: string;
}
