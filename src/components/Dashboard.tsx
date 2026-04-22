import { useMemo } from 'react';
import type { ChartPrefs, Filters, GradeCategory, Tick } from '../types';
import {
  applyFilters, byDayOfWeek, byMonth, countBy, cumulative, gradeBuckets,
  isSend, summarize, synopsis, timeBuckets,
} from '../lib/aggregate';
import { bucketLabel, categoryLabel } from '../lib/grade';
import { Sidebar } from './Sidebar';
import { ChartCard } from './ChartCard';
import { BarChart } from './charts/BarChart';
import { LineChart } from './charts/LineChart';
import { PieChart } from './charts/PieChart';
import { TicksTable } from './TicksTable';

interface Props {
  ticks: Tick[];
  prefs: ChartPrefs;
  setPrefs: (p: ChartPrefs) => void;
  filters: Filters;
  setFilters: (f: Filters) => void;
  onReset: () => void;
  fileName: string;
}

// Categories we split the grade-distribution chart into, in preferred order.
const GRADE_CATEGORIES: GradeCategory[] = ['rock', 'ice-mixed', 'boulder', 'aid', 'alpine'];

export function Dashboard({
  ticks, prefs, setPrefs, filters, setFilters, onReset, fileName,
}: Props) {
  // Apply global filters + category/sends toggles from prefs.
  const filtered = useMemo(() => {
    let list = applyFilters(ticks, filters);
    if (prefs.categoryFilter !== 'all') {
      list = list.filter((t) => t.grade.category === prefs.categoryFilter);
    }
    if (prefs.sendsOnly) list = list.filter(isSend);
    return list;
  }, [ticks, filters, prefs.categoryFilter, prefs.sendsOnly]);

  const stats = useMemo(() => summarize(filtered), [filtered]);
  const narrative = useMemo(() => synopsis(filtered), [filtered]);

  // Per-category grade buckets.
  const gradeByCategory = useMemo(() => {
    const map = new Map<GradeCategory, ReturnType<typeof gradeBuckets>>();
    for (const cat of GRADE_CATEGORIES) {
      const ticksInCat = filtered.filter((t) => t.grade.category === cat);
      if (!ticksInCat.length) continue;
      map.set(cat, gradeBuckets(ticksInCat, prefs.gradeGrouping, prefs.showSafety));
    }
    return map;
  }, [filtered, prefs.gradeGrouping, prefs.showSafety]);

  // Combined label-order used for sends vs. attempts chart (preserves grade sort).
  const allGradeOrder = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const list of gradeByCategory.values()) {
      for (const g of list) if (!seen.has(g.label)) { seen.add(g.label); out.push(g.label); }
    }
    return out;
  }, [gradeByCategory]);

  const sendsVsAttempts = useMemo(() => {
    const sends = gradeBuckets(filtered.filter(isSend), prefs.gradeGrouping, prefs.showSafety);
    const atts  = gradeBuckets(filtered.filter((t) => !isSend(t)), prefs.gradeGrouping, prefs.showSafety);
    const labels = [...new Set([...sends.map((s) => s.label), ...atts.map((a) => a.label)])];
    const ordered = allGradeOrder.filter((l) => labels.includes(l));
    const extra = labels.filter((l) => !ordered.includes(l));
    const final = [...ordered, ...extra];
    const sMap = new Map(sends.map((s) => [s.label, s.count]));
    const aMap = new Map(atts.map((a) => [a.label, a.count]));
    return {
      labels: final,
      send: final.map((l) => sMap.get(l) ?? 0),
      attempt: final.map((l) => aMap.get(l) ?? 0),
    };
  }, [filtered, allGradeOrder, prefs.gradeGrouping, prefs.showSafety]);

  const pyramid = useMemo(() => {
    const sends = filtered.filter(isSend);
    const byLabel = new Map<string, { count: number; sort: number }>();
    for (const t of sends) {
      const l = bucketLabel(t.grade, prefs.gradeGrouping, prefs.showSafety);
      const e = byLabel.get(l);
      if (e) e.count++;
      else byLabel.set(l, { count: 1, sort: t.grade.sort });
    }
    return [...byLabel.entries()]
      .map(([label, v]) => ({ label, count: v.count, sort: v.sort }))
      .sort((a, b) => b.sort - a.sort)
      .slice(0, 10)
      .reverse();
  }, [filtered, prefs.gradeGrouping, prefs.showSafety]);

  const over = useMemo(() => timeBuckets(filtered, prefs.timeBucket), [filtered, prefs.timeBucket]);
  const cum = useMemo(() => cumulative(over), [over]);

  const typeCounts = useMemo(() => countBy(filtered, (t) => t.routeType), [filtered]);
  const styleCounts = useMemo(() => countBy(filtered, (t) => t.style), [filtered]);
  const leadCounts = useMemo(() => countBy(filtered, (t) => t.leadStyle || null), [filtered]);
  const cragCounts = useMemo(
    () => countBy(filtered, (t) => t.crag || t.area || null).slice(0, 12),
    [filtered],
  );

  const pitchesByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filtered) {
      if (!t.routeType) continue;
      map.set(t.routeType, (map.get(t.routeType) ?? 0) + (t.pitches || 1));
    }
    return [...map.entries()].map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  const lengthByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filtered) {
      if (!t.routeType || !t.length) continue;
      map.set(t.routeType, (map.get(t.routeType) ?? 0) + (t.length * (t.pitches || 1)));
    }
    return [...map.entries()].map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  const starsDist = useMemo(() => {
    const buckets = [0, 1, 2, 3, 4];
    const counts = buckets.map((b) => filtered.filter((t) => t.yourStars === b).length);
    return { labels: buckets.map((b) => b === 0 ? 'no rating' : `${b}★`), counts };
  }, [filtered]);

  const yourVsAvg = useMemo(() => {
    const rated = filtered.filter((t) => t.yourStars > 0 && t.avgStars > 0);
    const map = new Map<string, { y: number; a: number; n: number; sort: number }>();
    for (const t of rated) {
      const key = bucketLabel(t.grade, 'whole', false) || '—';
      const e = map.get(key);
      if (e) { e.y += t.yourStars; e.a += t.avgStars; e.n++; }
      else map.set(key, { y: t.yourStars, a: t.avgStars, n: 1, sort: t.grade.sort });
    }
    return [...map.entries()]
      .map(([label, v]) => ({ label, your: v.y / v.n, avg: v.a / v.n, n: v.n, sort: v.sort }))
      .filter((r) => r.n >= 2)
      .sort((a, b) => a.sort - b.sort)
      .slice(0, 20);
  }, [filtered]);

  const p = prefs.visible;
  const anyVisible = Object.values(p).some(Boolean);

  return (
    <div className="app">
      <Sidebar
        ticks={ticks}
        prefs={prefs} setPrefs={setPrefs}
        filters={filters} setFilters={setFilters}
        onReset={onReset}
        fileName={fileName}
      />

      <main className="main">
        <header className="topbar">
          <div>
            <h2 className="topbar__title">Your climbing, by the numbers</h2>
            <p className="topbar__sub">
              {filtered.length.toLocaleString()} ticks shown of {ticks.length.toLocaleString()} total
            </p>
          </div>
          <div className="stats">
            <Stat label="Ticks" value={stats.total.toLocaleString()} />
            <Stat label="Sends" value={stats.sends.toLocaleString()} />
            <Stat label="Climb days" value={stats.days.toLocaleString()} />
            <Stat label="Pitches" value={stats.pitches.toLocaleString()} />
            <Stat label="Length (ft)" value={Math.round(stats.length).toLocaleString()} />
            <Stat label="Hardest send" value={stats.hardestSend || '—'} />
            <Stat label="Hardest tried" value={stats.hardestAttempt || '—'} />
          </div>
        </header>

        {!anyVisible && (
          <div className="empty">Pick some charts in the sidebar to start visualizing.</div>
        )}

        <div className="grid">
          {p.gradeBar && [...gradeByCategory.entries()].map(([cat, data]) => (
            <ChartCard
              key={`grade-${cat}`}
              title={`Grade distribution — ${categoryLabel(cat)}`}
              subtitle={`Grouping: ${gradingLabel(prefs.gradeGrouping)}${prefs.showSafety ? ' · safety shown' : ''}`}
              wide
            >
              <BarChart labels={data.map((g) => g.label)}
                series={[{ label: 'Ticks', data: data.map((g) => g.count) }]} />
            </ChartCard>
          ))}
          {p.gradeBar && gradeByCategory.size === 0 && (
            <ChartCard title="Grade distribution" wide>
              <div className="empty">No grades match the current filters.</div>
            </ChartCard>
          )}
          {p.pyramid && (
            <ChartCard title="Send pyramid" subtitle="Top 10 hardest sent grades">
              <BarChart horizontal labels={pyramid.map((g) => g.label)}
                series={[{ label: 'Sends', data: pyramid.map((g) => g.count) }]} />
            </ChartCard>
          )}
          {p.sendsVsAttempts && (
            <ChartCard title="Sends vs. attempts by grade" wide>
              <BarChart stacked labels={sendsVsAttempts.labels}
                series={[
                  { label: 'Sends', data: sendsVsAttempts.send, color: '#34d399' },
                  { label: 'Fell / hung / attempts', data: sendsVsAttempts.attempt, color: '#fb7185' },
                ]} />
            </ChartCard>
          )}
          {p.routeType && (
            <ChartCard title="Route type">
              <PieChart labels={typeCounts.map((c) => c.label)} values={typeCounts.map((c) => c.count)} />
            </ChartCard>
          )}
          {p.style && (
            <ChartCard title="Climbing style">
              <PieChart labels={styleCounts.map((c) => c.label)} values={styleCounts.map((c) => c.count)} />
            </ChartCard>
          )}
          {p.leadStyle && (
            <ChartCard title="Lead style">
              <BarChart labels={leadCounts.map((c) => c.label)}
                series={[{ label: 'Ticks', data: leadCounts.map((c) => c.count) }]} />
            </ChartCard>
          )}
          {p.overTime && (
            <ChartCard title="Climbs over time" subtitle={`By ${prefs.timeBucket}`} wide>
              <LineChart labels={over.map((o) => o.label)}
                series={[{ label: 'Ticks', data: over.map((o) => o.count), fill: true }]} />
            </ChartCard>
          )}
          {p.cumulative && (
            <ChartCard title="Cumulative climbs" wide>
              <LineChart labels={cum.map((o) => o.label)}
                series={[{ label: 'Cumulative ticks', data: cum.map((o) => o.count), fill: true, color: '#a78bfa' }]} />
            </ChartCard>
          )}
          {p.byMonth && (
            <ChartCard title="By month of year">
              <BarChart labels={byMonth(filtered).map((m) => m.label)}
                series={[{ label: 'Ticks', data: byMonth(filtered).map((m) => m.count) }]} />
            </ChartCard>
          )}
          {p.byDayOfWeek && (
            <ChartCard title="By day of week">
              <BarChart labels={byDayOfWeek(filtered).map((d) => d.label)}
                series={[{ label: 'Ticks', data: byDayOfWeek(filtered).map((d) => d.count) }]} />
            </ChartCard>
          )}
          {p.locations && (
            <ChartCard title="Top crags / areas" wide>
              <BarChart horizontal height={320} labels={cragCounts.map((c) => c.label)}
                series={[{ label: 'Ticks', data: cragCounts.map((c) => c.count) }]} />
            </ChartCard>
          )}
          {p.pitches && (
            <ChartCard title="Pitches by route type">
              <BarChart labels={pitchesByType.map((c) => c.label)}
                series={[{ label: 'Pitches', data: pitchesByType.map((c) => c.count) }]} />
            </ChartCard>
          )}
          {p.length && (
            <ChartCard title="Total length climbed by type" subtitle="feet, length × pitches">
              <BarChart labels={lengthByType.map((c) => c.label)}
                series={[{ label: 'Feet', data: lengthByType.map((c) => c.count) }]} />
            </ChartCard>
          )}
          {p.stars && (
            <ChartCard title="Your star ratings">
              <BarChart labels={starsDist.labels}
                series={[{ label: 'Routes', data: starsDist.counts }]} />
            </ChartCard>
          )}
          {p.yourVsAvgStars && (
            <ChartCard title="Your stars vs. average stars" subtitle="by whole grade (avg of each)" wide>
              <BarChart labels={yourVsAvg.map((r) => r.label)}
                series={[
                  { label: 'Your stars', data: yourVsAvg.map((r) => +r.your.toFixed(2)), color: '#60a5fa' },
                  { label: 'Community avg', data: yourVsAvg.map((r) => +r.avg.toFixed(2)), color: '#fbbf24' },
                ]} />
            </ChartCard>
          )}
          {p.ticksTable && (
            <ChartCard title="Ticks" subtitle="Sortable & searchable — click column headers" wide>
              <TicksTable ticks={filtered} />
            </ChartCard>
          )}
          {p.synopsis && (
            <ChartCard title="Synopsis" subtitle="Based on the data currently shown" wide>
              <ul className="synopsis">
                {narrative.map((line, i) => <li key={i}>{line}</li>)}
              </ul>
            </ChartCard>
          )}
        </div>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
    </div>
  );
}

function gradingLabel(g: ChartPrefs['gradeGrouping']): string {
  return g === 'whole' ? 'whole grade (5.10)'
    : g === 'pm' ? 'plus / minus (5.10+/−)'
    : 'all modifiers (5.10a+)';
}
