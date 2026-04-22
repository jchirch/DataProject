import type { ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  children: ReactNode;
  controls?: ReactNode;
  wide?: boolean;
}

export function ChartCard({ title, subtitle, children, controls, wide }: Props) {
  return (
    <section className={`card${wide ? ' card--wide' : ''}`}>
      <header className="card__header">
        <div>
          <h3 className="card__title">{title}</h3>
          {subtitle && <p className="card__subtitle">{subtitle}</p>}
        </div>
        {controls && <div className="card__controls">{controls}</div>}
      </header>
      <div className="card__body">{children}</div>
    </section>
  );
}
