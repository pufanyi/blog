import type { CSSProperties } from 'react';
import type { ScreenPoint } from './sph-diagram-model';

export function SphMathLabel({
  at,
  canvas,
  tex,
  align = 'center',
  className = '',
}: {
  at: ScreenPoint;
  canvas: { width: number; height: number };
  tex: string;
  align?: 'center' | 'start' | 'end';
  className?: string;
}) {
  const style = {
    '--sph-fig-x': `${((at.x / canvas.width) * 100).toFixed(2)}%`,
    '--sph-fig-y': `${((at.y / canvas.height) * 100).toFixed(2)}%`,
  } as CSSProperties;

  return (
    <span className={`sph-fig-tex sph-fig-tex-${align} ${className}`.trim()} style={style}>
      <span className="math-inline">{`\\(${tex}\\)`}</span>
    </span>
  );
}
