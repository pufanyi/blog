export interface ScreenPoint {
  x: number;
  y: number;
}

export const KERNEL_CANVAS = {
  width: 680,
  height: 332,
} as const;

export const KERNEL_LEFT_BOX = {
  left: 26,
  top: 38,
  width: 264,
  height: 244,
  cx: 158,
  cy: 160,
  hPx: 50, // h in pixels; support radius h_bar = 2 * h = 100 px
} as const;

export const KERNEL_PLOT_BOX = {
  left: 350,
  top: 38,
  width: 300,
  height: 244,
  qMax: 2.35,
  yMin: -1.15,
  yMax: 1.15,
} as const;

export interface KernelSampleParticle {
  id: string;
  /** Offset from x_i in units of smoothing length h */
  dxH: number;
  dyH: number;
  featured?: 'j1' | 'j2';
}

export const KERNEL_PARTICLES: readonly KernelSampleParticle[] = [
  { id: 'j1', dxH: -0.56, dyH: -0.38, featured: 'j1' },
  { id: 'j2', dxH: 1.14, dyH: -0.54, featured: 'j2' },
  { id: 'n3', dxH: 0.48, dyH: 0.64 },
  { id: 'n4', dxH: -0.92, dyH: 0.72 },
  { id: 'n5', dxH: -1.38, dyH: -0.24 },
  { id: 'n6', dxH: 0.34, dyH: -1.32 },
  { id: 'n7', dxH: 1.24, dyH: 0.98 },
  // Outside compact support (q >= 2)
  { id: 'o1', dxH: -1.92, dyH: -1.46 },
  { id: 'o2', dxH: 1.88, dyH: -1.52 },
  { id: 'o3', dxH: -2.06, dyH: 1.32 },
  { id: 'o4', dxH: 2.05, dyH: 1.26 },
  { id: 'o5', dxH: 0.15, dyH: 2.16 },
] as const;

/** Normalized 2D cubic spline W(r, h) / W(0, h) for q = r / h >= 0 (support q < 2). */
export function cubicSplineNormalized(q: number): number {
  if (q < 0) return cubicSplineNormalized(-q);
  if (q < 1) return 1 - 1.5 * q * q + 0.75 * q * q * q;
  if (q < 2) {
    const t = 2 - q;
    return 0.25 * t * t * t;
  }
  return 0;
}

/** Normalized radial slope (h / W(0, h)) * dW/dr for q = r / h >= 0; peak magnitude is -1 at q = 2/3. */
export function cubicSplineSlopeNormalized(q: number): number {
  if (q <= 0 || q >= 2) return 0;
  if (q < 1) return -3 * q + 2.25 * q * q;
  const t = 2 - q;
  return -0.75 * t * t;
}

export function kernelParticleScreen(p: KernelSampleParticle): ScreenPoint {
  return {
    x: KERNEL_LEFT_BOX.cx + p.dxH * KERNEL_LEFT_BOX.hPx,
    y: KERNEL_LEFT_BOX.cy + p.dyH * KERNEL_LEFT_BOX.hPx,
  };
}

export function kernelPlotPoint(q: number, yNorm: number): ScreenPoint {
  const x = KERNEL_PLOT_BOX.left + 20 + (q / KERNEL_PLOT_BOX.qMax) * (KERNEL_PLOT_BOX.width - 36);
  const yRatio = (KERNEL_PLOT_BOX.yMax - yNorm) / (KERNEL_PLOT_BOX.yMax - KERNEL_PLOT_BOX.yMin);
  const y = KERNEL_PLOT_BOX.top + 14 + yRatio * (KERNEL_PLOT_BOX.height - 28);
  return { x, y };
}

export function buildKernelCurvePath(fn: (q: number) => number, samples = 96): string {
  const parts: string[] = [];
  for (let k = 0; k <= samples; k++) {
    const q = (k / samples) * 2.25;
    const pt = kernelPlotPoint(q, fn(q));
    parts.push(`${k === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`);
  }
  return parts.join(' ');
}

export function buildKernelAreaPath(samples = 84): string {
  const base0 = kernelPlotPoint(0, 0);
  const baseEnd = kernelPlotPoint(2, 0);
  const parts: string[] = [`M ${base0.x.toFixed(2)} ${base0.y.toFixed(2)}`];
  for (let k = 0; k <= samples; k++) {
    const q = (k / samples) * 2;
    const pt = kernelPlotPoint(q, cubicSplineNormalized(q));
    parts.push(`L ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`);
  }
  parts.push(`L ${baseEnd.x.toFixed(2)} ${baseEnd.y.toFixed(2)} Z`);
  return parts.join(' ');
}

/* ---------------- Spatial Hashing Figure Data ---------------- */

export const HASH_CANVAS = {
  width: 680,
  height: 328,
} as const;

export const HASH_GRID = {
  left: 28,
  top: 40,
  cols: 5,
  rows: 4,
  cellPx: 54, // exact 1:1 scale, each cell has side length h_bar
  queryPos: { gx: 2.38, gy: 1.56 }, // inside cell (2, 1)
} as const;

export type HashParticleRole = 'query' | 'neighbor' | 'stencil-rejected' | 'pruned';

export interface RawGridParticle {
  id: string;
  gx: number;
  gy: number;
  isQuery?: boolean;
}

const RAW_GRID_PARTICLES: readonly RawGridParticle[] = [
  { id: 'i', gx: HASH_GRID.queryPos.gx, gy: HASH_GRID.queryPos.gy, isQuery: true },
  // Neighbors within distance < 1.0 cell (h_bar)
  { id: 'p1', gx: 1.72, gy: 1.32 },
  { id: 'p2', gx: 2.15, gy: 0.84 },
  { id: 'p3', gx: 2.86, gy: 1.24 },
  { id: 'p4', gx: 3.12, gy: 1.74 },
  { id: 'p5', gx: 2.54, gy: 2.28 },
  { id: 'p6', gx: 1.84, gy: 2.08 },
  // Inside 3x3 stencil ([1..3] x [0..2]) but distance >= 1.0 cell
  { id: 'c1', gx: 1.22, gy: 0.34 },
  { id: 'c2', gx: 3.74, gy: 0.42 },
  { id: 'c3', gx: 1.26, gy: 2.68 },
  { id: 'c4', gx: 3.68, gy: 2.62 },
  { id: 'c5', gx: 3.62, gy: 1.22 },
  // Outside 3x3 stencil (pruned without distance check)
  { id: 'u1', gx: 0.36, gy: 0.54 },
  { id: 'u2', gx: 0.62, gy: 1.64 },
  { id: 'u3', gx: 0.44, gy: 2.58 },
  { id: 'u4', gx: 0.72, gy: 3.48 },
  { id: 'u5', gx: 1.58, gy: 3.42 },
  { id: 'u6', gx: 2.46, gy: 3.56 },
  { id: 'u7', gx: 4.38, gy: 1.48 },
  { id: 'u8', gx: 4.52, gy: 2.64 },
  { id: 'u9', gx: 4.28, gy: 3.46 },
] as const;

export interface ClassifiedGridParticle extends RawGridParticle {
  cx: number;
  cy: number;
  distHBar: number;
  inStencil: boolean;
  role: HashParticleRole;
  screen: ScreenPoint;
}

export interface CompactCellEntry {
  cx: number;
  cy: number;
  key: string;
  inStencil: boolean;
  start: number;
  end: number;
  particles: ClassifiedGridParticle[];
}

export function gridToScreen(gx: number, gy: number): ScreenPoint {
  return {
    x: HASH_GRID.left + gx * HASH_GRID.cellPx,
    y: HASH_GRID.top + gy * HASH_GRID.cellPx,
  };
}

const QUERY_CX = Math.floor(HASH_GRID.queryPos.gx);
const QUERY_CY = Math.floor(HASH_GRID.queryPos.gy);

export const HASH_PARTICLES: readonly ClassifiedGridParticle[] = RAW_GRID_PARTICLES.map((p) => {
  const cx = Math.floor(p.gx);
  const cy = Math.floor(p.gy);
  const distHBar = Math.hypot(p.gx - HASH_GRID.queryPos.gx, p.gy - HASH_GRID.queryPos.gy);
  const inStencil = Math.abs(cx - QUERY_CX) <= 1 && Math.abs(cy - QUERY_CY) <= 1;
  let role: HashParticleRole = 'pruned';
  if (p.isQuery) {
    role = 'query';
  } else if (distHBar < 1) {
    role = 'neighbor';
  } else if (inStencil) {
    role = 'stencil-rejected';
  }
  return {
    ...p,
    cx,
    cy,
    distHBar,
    inStencil,
    role,
    screen: gridToScreen(p.gx, p.gy),
  };
});

function buildCompactCells(): {
  cells: CompactCellEntry[];
  sortedParticles: ClassifiedGridParticle[];
  emptyCellCount: number;
} {
  const byCell = new Map<string, ClassifiedGridParticle[]>();
  for (const p of HASH_PARTICLES) {
    const key = `${p.cx},${p.cy}`;
    const bucket = byCell.get(key);
    if (bucket) bucket.push(p);
    else byCell.set(key, [p]);
  }

  const orderedKeys = Array.from(byCell.keys()).sort((a, b) => {
    const [ax, ay] = a.split(',').map(Number);
    const [bx, by] = b.split(',').map(Number);
    return ay !== by ? ay - by : ax - bx;
  });

  const cells: CompactCellEntry[] = [];
  const sortedParticles: ClassifiedGridParticle[] = [];
  for (const key of orderedKeys) {
    const list = byCell.get(key) ?? [];
    const [cx, cy] = key.split(',').map(Number);
    const start = sortedParticles.length;
    sortedParticles.push(...list);
    const end = sortedParticles.length;
    const inStencil = Math.abs(cx - QUERY_CX) <= 1 && Math.abs(cy - QUERY_CY) <= 1;
    cells.push({ cx, cy, key, inStencil, start, end, particles: list });
  }

  const totalCells = HASH_GRID.cols * HASH_GRID.rows;
  return {
    cells,
    sortedParticles,
    emptyCellCount: totalCells - cells.length,
  };
}

export const COMPACT_HASH_SUMMARY = buildCompactCells();
export const HASH_QUERY_CELL = { cx: QUERY_CX, cy: QUERY_CY } as const;
