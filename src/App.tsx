import { useState } from 'react';
import './App.css';
import './lib/chartSetup';
import { Welcome } from './components/Welcome';
import { Dashboard } from './components/Dashboard';
import type { ChartId, ChartPrefs, Filters, Tick } from './types';

const DEFAULT_VISIBLE: ChartId[] = [
  'gradeBar', 'routeType', 'leadStyle', 'overTime', 'locations', 'synopsis',
];

const ALL_CHART_IDS: ChartId[] = [
  'gradeBar', 'routeType', 'leadStyle', 'style', 'overTime', 'cumulative',
  'byMonth', 'byDayOfWeek', 'locations', 'pitches', 'sendsVsAttempts',
  'stars', 'length', 'pyramid', 'yourVsAvgStars', 'ticksTable', 'synopsis',
];

function initialPrefs(): ChartPrefs {
  const visible = Object.fromEntries(
    ALL_CHART_IDS.map((id) => [id, DEFAULT_VISIBLE.includes(id)]),
  ) as Record<ChartId, boolean>;
  return {
    visible,
    gradeGrouping: 'pm',
    categoryFilter: 'all',
    timeBucket: 'month',
    sendsOnly: false,
    showSafety: false,
  };
}

function initialFilters(): Filters {
  return {
    from: '', to: '',
    routeTypes: [], styles: [], leadStyles: [], gradeSystems: [],
    searchLocation: '',
  };
}

export default function App() {
  const [ticks, setTicks] = useState<Tick[] | null>(null);
  const [fileName, setFileName] = useState('');
  const [prefs, setPrefs] = useState<ChartPrefs>(initialPrefs);
  const [filters, setFilters] = useState<Filters>(initialFilters);

  if (!ticks) {
    return (
      <Welcome
        onLoaded={(list, name) => {
          setTicks(list);
          setFileName(name);
        }}
      />
    );
  }

  return (
    <Dashboard
      ticks={ticks}
      prefs={prefs}
      setPrefs={setPrefs}
      filters={filters}
      setFilters={setFilters}
      fileName={fileName}
      onReset={() => {
        setTicks(null);
        setFileName('');
        setFilters(initialFilters());
      }}
    />
  );
}


