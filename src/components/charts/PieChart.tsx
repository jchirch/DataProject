import { Pie } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { palette } from '../../lib/chartSetup';

interface Props {
  labels: string[];
  values: number[];
  height?: number;
}

export function PieChart({ labels, values, height = 260 }: Props) {
  const data = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: labels.map((_, i) => palette[i % palette.length]),
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };
  const options: ChartOptions<'pie'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right' } },
  };
  return (
    <div style={{ height }}>
      <Pie data={data} options={options} />
    </div>
  );
}
