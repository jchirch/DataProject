import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  PieController,
  TimeScale,
  Title,
  Tooltip,
} from 'chart.js';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  PieController,
  TimeScale,
  Title,
  Tooltip,
);

// Global defaults so charts look reasonable on the dark dashboard theme.
Chart.defaults.color = '#cbd5e1';
Chart.defaults.borderColor = 'rgba(148, 163, 184, 0.15)';
Chart.defaults.font.family =
  'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const palette = [
  '#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa',
  '#fb7185', '#22d3ee', '#f59e0b', '#4ade80', '#c084fc',
  '#38bdf8', '#fb923c', '#f87171', '#2dd4bf', '#e879f9',
];

export function colorFor(i: number): string {
  return palette[i % palette.length];
}
