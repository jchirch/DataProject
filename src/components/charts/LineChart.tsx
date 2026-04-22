import { Line } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { colorFor } from '../../lib/chartSetup';

interface Series { label: string; data: number[]; color?: string; fill?: boolean }
interface Props {
  labels: string[];
  series: Series[];
  height?: number;
}

export function LineChart({ labels, series, height = 260 }: Props) {
  const data = {
    labels,
    datasets: series.map((s, i) => {
      const color = s.color ?? colorFor(i);
      return {
        label: s.label,
        data: s.data,
        borderColor: color,
        backgroundColor: s.fill ? `${color}33` : color,
        fill: !!s.fill,
        tension: 0.25,
        pointRadius: 2,
        pointHoverRadius: 4,
      };
    }),
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
    plugins: {
      legend: { display: series.length > 1, position: 'bottom' },
      tooltip: { mode: 'index', intersect: false },
    },
  };

  return (
    <div style={{ height }}>
      <Line data={data} options={options} />
    </div>
  );
}
