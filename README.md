# DataProject — Mountain Project Tick Visualizer

A single-page web app that turns your [Mountain Project](https://www.mountainproject.com)
tick export into a dashboard. Import your CSV, pick the charts you want, and slice
the data by grade, style, date, location, and more.

Everything runs in the browser. Your CSV is never uploaded anywhere. Parsing,
filtering, and charting all happen client-side.

**Note** - This is an agentic engineered project built with Augment Code and Claude Opus 4.7

## Features

- **CSV import** via drag-drop or file picker (the exact CSV Mountain Project
  gives you at *Profile → Ticks → Export CSV*).
- **Grade distribution** broken out by climbing category — Rock (YDS),
  Bouldering (V + Font), Ice/Mixed (WI/AI/M), Alpine, and Aid each get their
  own chart.
- **Three grade-grouping modes**:
  - `5.10` — whole grade
  - `5.10+/−` — plus / minus bucket
  - `5.10a+` — full modifiers (letters and +/−)
- **Safety ratings** (PG13, R, X, G) are stripped from grade labels by default;
  a single checkbox adds them back in.
- **15+ chart types**: grade distribution, send pyramid, sends-vs-attempts,
  route type pie, climbing style, lead style, climbs-over-time (day / week /
  month / year), cumulative, month-of-year, day-of-week, top crags, pitches
  per type, total length, star ratings, your stars vs. community average.
- **Sortable, searchable ticks list** with links back to Mountain Project.
- **Synopsis** — plain-English summary of the currently filtered data
  ("Your bread-and-butter grade is 5.10 … clean send rate: 72% …").
- **Global filters**: date range, location substring, multi-select on route
  type / style / lead style, "clean sends only" toggle.

## Tech stack

- [Vite](https://vitejs.dev/) + [React 19](https://react.dev/) + TypeScript
- [Papa Parse](https://www.papaparse.com/) for CSV parsing
- [Chart.js](https://www.chartjs.org/) via
  [react-chartjs-2](https://react-chartjs-2.js.org/) for visualizations
- [Vitest](https://vitest.dev/) for unit tests

No backend, no analytics, no external API calls.

## Quick start

### Prerequisites

- **Node.js 20+** (any LTS works)
- **npm** (or pnpm / yarn — the lockfile is npm's)

### Install & run

```sh
git clone <this-repo>
cd DataProject
npm install
npm run dev
```

Vite will print a local URL (default `http://localhost:5173`). Open it, drop
your Mountain Project CSV on the landing page, and the dashboard takes over.

### Getting your CSV

1. Log into [mountainproject.com](https://www.mountainproject.com).
2. Go to your profile → **Ticks**.
3. Click **Export CSV** at the bottom of the ticks list.
4. Drop that file onto the DataProject landing page.

## Available scripts

| Script              | What it does                                       |
| ------------------- | -------------------------------------------------- |
| `npm run dev`       | Start the Vite dev server with hot reload          |
| `npm run build`     | Type-check with `tsc` and produce a production build in `dist/` |
| `npm run preview`   | Serve the built `dist/` locally                    |
| `npm run lint`      | Run ESLint across the project                      |
| `npm test`          | Run the full unit-test suite once (CI mode)        |
| `npm run test:watch`| Run tests in watch mode                            |

## Testing

Tests live next to the code they cover (e.g. `src/lib/grade.test.ts`) and run
under [Vitest](https://vitest.dev/).

```sh
npm test            # run once
npm run test:watch  # re-run on save
```

The suite covers the data layer:

- `src/lib/grade.test.ts` — grade parser across YDS, V, Font, WI/AI, M, aid,
  bare numeric boulder grades, safety-rating stripping, and every grouping
  mode.
- `src/lib/csv.test.ts` — CSV parsing, blank fields, safety-rated grades,
  multi-row sorting, header case-insensitivity.
- `src/lib/aggregate.test.ts` — `isSend` semantics, filter application,
  grade bucketing, time bucketing, cumulative totals, summary stats, and
  the synopsis generator.

If you add new parsing or aggregation logic, add a matching `*.test.ts` file
alongside it; Vitest will pick it up automatically.

## Project layout

```
src/
  App.tsx                    # top-level routing: Welcome <-> Dashboard
  types.ts                   # shared TypeScript types
  components/
    Welcome.tsx              # landing page / CSV drop zone
    Dashboard.tsx            # chart grid + stat bar
    Sidebar.tsx              # grouping controls, chart checkboxes, filters
    ChartCard.tsx            # reusable card container
    TicksTable.tsx           # sortable / searchable ticks table
    charts/
      BarChart.tsx
      LineChart.tsx
      PieChart.tsx
  lib/
    grade.ts                 # parseGrade, stripSafety, bucketLabel
    csv.ts                   # Papa Parse wrapper -> Tick[]
    aggregate.ts             # filters, buckets, summary, synopsis
    chartSetup.ts            # Chart.js registration + palette
```

## Notes on grade parsing

- **YDS** (`5.10`, `5.10a`, `5.10a/b`, `5.10+`, `5.10-`) → category `rock`.
- **V grades** and **bare numeric boulder grades** (`V5`, `V5+`, `V5-6`,
  `9+`) → category `boulder`.
- **Font** (`6A`, `7a+`) → category `boulder`.
- **WI / AI / M** → category `ice-mixed`.
- **A / C** → category `aid`.
- Anything containing "snow" / "scramble" / "class N" → category `alpine`.
- Safety suffixes (G, PG, PG13, R, R/X, X) are stripped by `stripSafety`
  before parsing and preserved on `ParsedGrade.safety` for optional display.

Sorting within a category uses Mountain Project's `Rating Code` column when
available, so grade ordering matches what you see on the site.

## License

No license specified. Do whatever you want with it — climb harder.
