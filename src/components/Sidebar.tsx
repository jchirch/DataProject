import type { ChartId, ChartPrefs, Filters, GradeCategory, Tick } from '../types';
import { categoryLabel } from '../lib/grade';

export const CHART_LIST: Array<{ id: ChartId; label: string; group: string }> = [
  { id: 'gradeBar', label: 'Grade distribution', group: 'Grades' },
  { id: 'pyramid', label: 'Send pyramid (hardest grades)', group: 'Grades' },
  { id: 'sendsVsAttempts', label: 'Sends vs. attempts by grade', group: 'Grades' },
  { id: 'routeType', label: 'Route type breakdown', group: 'Styles' },
  { id: 'style', label: 'Climbing style (Lead / TR / …)', group: 'Styles' },
  { id: 'leadStyle', label: 'Lead style (Onsight / Redpoint / …)', group: 'Styles' },
  { id: 'overTime', label: 'Climbs over time', group: 'When' },
  { id: 'cumulative', label: 'Cumulative climbs', group: 'When' },
  { id: 'byMonth', label: 'By month of year', group: 'When' },
  { id: 'byDayOfWeek', label: 'By day of week', group: 'When' },
  { id: 'locations', label: 'Top crags / areas', group: 'Where' },
  { id: 'pitches', label: 'Pitches by route type', group: 'Volume' },
  { id: 'length', label: 'Total length climbed by type', group: 'Volume' },
  { id: 'stars', label: 'Your star ratings', group: 'Quality' },
  { id: 'yourVsAvgStars', label: 'Your stars vs. average stars', group: 'Quality' },
  { id: 'ticksTable', label: 'Ticks list (sortable, searchable)', group: 'Detail' },
  { id: 'synopsis', label: 'Synopsis (plain-English summary)', group: 'Detail' },
];

interface Props {
  ticks: Tick[];
  prefs: ChartPrefs;
  setPrefs: (p: ChartPrefs) => void;
  filters: Filters;
  setFilters: (f: Filters) => void;
  onReset: () => void;
  fileName: string;
}

function unique(values: Array<string | undefined | null>): string[] {
  return [...new Set(values.filter((v): v is string => !!v && v.trim() !== ''))].sort();
}

export function Sidebar({
  ticks, prefs, setPrefs, filters, setFilters, onReset, fileName,
}: Props) {
  const routeTypes = unique(ticks.map((t) => t.routeType));
  const styles = unique(ticks.map((t) => t.style));
  const leadStyles = unique(ticks.map((t) => t.leadStyle));
  const categories = unique(ticks.map((t) => t.grade.category)) as GradeCategory[];

  const toggleVisible = (id: ChartId) => {
    setPrefs({ ...prefs, visible: { ...prefs.visible, [id]: !prefs.visible[id] } });
  };
  const setAll = (v: boolean) => {
    const visible = { ...prefs.visible };
    for (const c of CHART_LIST) visible[c.id] = v;
    setPrefs({ ...prefs, visible });
  };

  const toggleMulti = (arr: string[], v: string): string[] =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];

  const groups = [...new Set(CHART_LIST.map((c) => c.group))];

  return (
    <aside className="sidebar">
      <div className="sidebar__section">
        <div className="sidebar__file">
          <span className="sidebar__file-label">Loaded</span>
          <span className="sidebar__file-name" title={fileName}>{fileName}</span>
          <button className="btn btn--ghost" onClick={onReset}>Change</button>
        </div>
      </div>

      <div className="sidebar__section">
        <h4>Grade grouping</h4>
        <div className="segmented">
          {(['whole', 'pm', 'full'] as const).map((m) => (
            <button
              key={m}
              className={`segmented__btn${prefs.gradeGrouping === m ? ' is-active' : ''}`}
              onClick={() => setPrefs({ ...prefs, gradeGrouping: m })}
              title={
                m === 'whole' ? 'Whole grade only'
                  : m === 'pm' ? 'Plus / minus grouping'
                  : 'All modifiers (letters + plus / minus)'
              }
            >
              {m === 'whole' ? '5.10' : m === 'pm' ? '5.10+/−' : '5.10a+'}
            </button>
          ))}
        </div>

        <label className="field">
          <span>Climbing category</span>
          <select
            value={prefs.categoryFilter}
            onChange={(e) => setPrefs({ ...prefs, categoryFilter: e.target.value as GradeCategory | 'all' })}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{categoryLabel(c)}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Time bucket</span>
          <select
            value={prefs.timeBucket}
            onChange={(e) => setPrefs({ ...prefs, timeBucket: e.target.value as ChartPrefs['timeBucket'] })}
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
            <option value="year">Year</option>
          </select>
        </label>

        <label className="check">
          <input
            type="checkbox"
            checked={prefs.sendsOnly}
            onChange={(e) => setPrefs({ ...prefs, sendsOnly: e.target.checked })}
          />
          <span>Clean sends only</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.showSafety}
            onChange={(e) => setPrefs({ ...prefs, showSafety: e.target.checked })}
          />
          <span>Show safety ratings (PG13 / R / X)</span>
        </label>
      </div>

      <div className="sidebar__section">
        <div className="sidebar__section-head">
          <h4>Charts</h4>
          <div className="sidebar__section-actions">
            <button className="link" onClick={() => setAll(true)}>all</button>
            <span>·</span>
            <button className="link" onClick={() => setAll(false)}>none</button>
          </div>
        </div>
        {groups.map((g) => (
          <div key={g} className="sidebar__group">
            <div className="sidebar__group-title">{g}</div>
            {CHART_LIST.filter((c) => c.group === g).map((c) => (
              <label key={c.id} className="check">
                <input
                  type="checkbox"
                  checked={!!prefs.visible[c.id]}
                  onChange={() => toggleVisible(c.id)}
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        ))}
      </div>

      <div className="sidebar__section">
        <h4>Filters</h4>
        <label className="field">
          <span>From</span>
          <input type="date" value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        </label>
        <label className="field">
          <span>To</span>
          <input type="date" value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        </label>
        <label className="field">
          <span>Location contains</span>
          <input type="text" value={filters.searchLocation}
            placeholder="e.g. Wyoming, Sinks"
            onChange={(e) => setFilters({ ...filters, searchLocation: e.target.value })} />
        </label>
        <FilterChecks title="Route type" values={routeTypes}
          selected={filters.routeTypes}
          onToggle={(v) => setFilters({ ...filters, routeTypes: toggleMulti(filters.routeTypes, v) })} />
        <FilterChecks title="Style" values={styles}
          selected={filters.styles}
          onToggle={(v) => setFilters({ ...filters, styles: toggleMulti(filters.styles, v) })} />
        <FilterChecks title="Lead style" values={leadStyles}
          selected={filters.leadStyles}
          onToggle={(v) => setFilters({ ...filters, leadStyles: toggleMulti(filters.leadStyles, v) })} />
      </div>
    </aside>
  );
}

function FilterChecks({ title, values, selected, onToggle }:
  { title: string; values: string[]; selected: string[]; onToggle: (v: string) => void }) {
  if (values.length === 0) return null;
  return (
    <div className="filter-checks">
      <div className="filter-checks__title">{title}</div>
      {values.map((v) => (
        <label key={v} className="check check--sm">
          <input type="checkbox" checked={selected.includes(v)} onChange={() => onToggle(v)} />
          <span>{v}</span>
        </label>
      ))}
    </div>
  );
}
