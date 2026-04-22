import { Bar } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { colorFor } from '../../lib/chartSetup';

interface Series { label: string; data: number[]; color?: string }
interface Props {
  labels: string[];
  series: Series[];
  stacked?: boolean;
  horizontal?: boolean;
  height?: number;
}

export function BarChart({ labels, series, stacked, horizontal, height = 260 }: Props) {
  const data = {
    labels,
    datasets: series.map((s, i) => ({
      label: s.label,
      data: s.data,
      backgroundColor: s.color ?? colorFor(i),
      borderRadius: 4,
      borderSkipped: false as const,
    })),
  };

  const options: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    scales: {
      x: { stacked, grid: { display: !horizontal } },
      y: { stacked, grid: { display: horizontal }, beginAtZero: true, ticks: { precision: 0 } },
    },
    plugins: {
      legend: { display: series.length > 1, position: 'bottom' },
      tooltip: { mode: 'index', intersect: false },
    },
  };

  return (
    <div style={{ height }}>
      <Bar data={data} options={options} />
    </div>
  );
}
