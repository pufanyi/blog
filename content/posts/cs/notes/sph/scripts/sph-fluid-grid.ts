export type SphSolverKind = 'wcsph' | 'pbf';
export type SphPresetKind = 'dam' | 'collide' | 'drop';

export const TANK = {
  /** Physical domain dimensions in meters */
  widthM: 1.6,
  heightM: 0.9,
  /** Visual stage dimensions in SVG / base CSS pixels */
  stageW: 640,
  stageH: 360,
  wallPadM: 0.024,
  dx: 0.034,
  hBar: 0.072,
  rho0: 1000,
  gamma: 7,
  gravity: 9.81,
} as const;

export interface SphSimParams {
  solver: SphSolverKind;
  /** Time step Δt in seconds */
  dt: number;
  /** Tait EOS bulk modulus B in Pascals (used in WCSPH) */
  bulkModulus: number;
  /** PBF position constraint iterations */
  pbfIterations: number;
  showGrid: boolean;
}

export const DEFAULT_SPH_PARAMS: SphSimParams = {
  solver: 'wcsph',
  dt: 0.001,
  bulkModulus: 18000,
  pbfIterations: 4,
  showGrid: false,
};

export interface SphPointerTool {
  active: boolean;
  xM: number;
  yM: number;
  vxM: number;
  vyM: number;
}

export interface SphSimState {
  count: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  predX: Float64Array;
  predY: Float64Array;
  ax: Float64Array;
  ay: Float64Array;
  rho: Float64Array;
  pressure: Float64Array;
  lambda: Float64Array;
  dxCorr: Float64Array;
  dyCorr: Float64Array;
  gridCols: number;
  gridRows: number;
  cellHead: Int32Array;
  cellNext: Int32Array;
  particleMass: number;
  step: number;
  time: number;
  maxSpeed: number;
  maxRhoRatio: number;
  exploded: boolean;
}

export const POLY6_COEFF = 4 / (Math.PI * TANK.hBar ** 8);
export const SPIKY_GRAD_COEFF = -30 / (Math.PI * TANK.hBar ** 5);
export const H_BAR_SQ = TANK.hBar * TANK.hBar;

export function poly6(rSq: number): number {
  if (rSq >= H_BAR_SQ) return 0;
  const diff = H_BAR_SQ - rSq;
  return POLY6_COEFF * diff * diff * diff;
}

function calibrateParticleMass(): number {
  let sumW = 0;
  const span = 3;
  for (let ix = -span; ix <= span; ix++) {
    for (let iy = -span; iy <= span; iy++) {
      const rx = ix * TANK.dx;
      const ry = iy * TANK.dx;
      sumW += poly6(rx * rx + ry * ry);
    }
  }
  return TANK.rho0 / sumW;
}

const CALIBRATED_MASS = calibrateParticleMass();

function wallBoundaryDensity(px: number, py: number, mass: number): number {
  const xMin = TANK.wallPadM;
  const xMax = TANK.widthM - TANK.wallPadM;
  const yMin = TANK.wallPadM;
  let extra = 0;

  const dLeft = px - xMin;
  if (dLeft < TANK.hBar) {
    const r = Math.max(0.45 * TANK.dx, dLeft + 0.5 * TANK.dx);
    extra += 1.65 * mass * poly6(r * r);
  }
  const dRight = xMax - px;
  if (dRight < TANK.hBar) {
    const r = Math.max(0.45 * TANK.dx, dRight + 0.5 * TANK.dx);
    extra += 1.65 * mass * poly6(r * r);
  }
  const dBottom = py - yMin;
  if (dBottom < TANK.hBar) {
    const r = Math.max(0.45 * TANK.dx, dBottom + 0.5 * TANK.dx);
    extra += 1.85 * mass * poly6(r * r);
  }
  return extra;
}

function seedPresetPositions(preset: SphPresetKind): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  const dx = TANK.dx;
  const xMin = TANK.wallPadM + 0.55 * dx;
  const yMin = TANK.wallPadM + 0.55 * dx;

  const pushBlock = (x0: number, y0: number, cols: number, rows: number, jitterScale = 0.04) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = Math.sin((r * 31 + c * 17 + 7) * 12.9898) * 43758.5453;
        const frac = hash - Math.floor(hash) - 0.5;
        xs.push(x0 + c * dx + (r % 2 === 1 ? 0.12 * dx : 0) + frac * jitterScale * dx);
        ys.push(y0 + r * dx);
      }
    }
  };

  if (preset === 'dam') {
    pushBlock(xMin, yMin, 12, 20);
  } else if (preset === 'collide') {
    pushBlock(xMin, yMin, 8, 16);
    const rightStart = TANK.widthM - TANK.wallPadM - 0.55 * dx - 7 * dx;
    pushBlock(rightStart, yMin, 8, 16);
  } else {
    pushBlock(xMin + 0.5 * dx, yMin, 36, 5, 0.02);
    pushBlock(0.5 * TANK.widthM - 4 * dx, 0.48, 9, 8, 0.03);
  }

  return { xs, ys };
}

export function clampCell(val: number, upper: number): number {
  if (val < 0) return 0;
  if (val >= upper) return upper - 1;
  return val;
}

export function buildSpatialGrid(state: SphSimState, px: Float64Array, py: Float64Array): void {
  state.cellHead.fill(-1);
  const invH = 1 / TANK.hBar;
  const cols = state.gridCols;
  const rows = state.gridRows;

  for (let i = 0; i < state.count; i++) {
    const cx = clampCell(Math.floor(px[i] * invH), cols);
    const cy = clampCell(Math.floor(py[i] * invH), rows);
    const cellIdx = cy * cols + cx;
    state.cellNext[i] = state.cellHead[cellIdx];
    state.cellHead[cellIdx] = i;
  }
}

export function computeDensities(
  state: SphSimState,
  px: Float64Array,
  py: Float64Array,
  params: SphSimParams,
): void {
  const invH = 1 / TANK.hBar;
  const cols = state.gridCols;
  const rows = state.gridRows;
  const mass = state.particleMass;
  let maxRatio = 0;

  for (let i = 0; i < state.count; i++) {
    const xi = px[i];
    const yi = py[i];
    const cx = clampCell(Math.floor(xi * invH), cols);
    const cy = clampCell(Math.floor(yi * invH), rows);

    let rhoI = wallBoundaryDensity(xi, yi, mass);
    for (let ny = Math.max(0, cy - 1); ny <= Math.min(rows - 1, cy + 1); ny++) {
      const rowOffset = ny * cols;
      for (let nx = Math.max(0, cx - 1); nx <= Math.min(cols - 1, cx + 1); nx++) {
        let j = state.cellHead[rowOffset + nx];
        while (j !== -1) {
          const dx = xi - px[j];
          const dy = yi - py[j];
          const rSq = dx * dx + dy * dy;
          if (rSq < H_BAR_SQ) {
            rhoI += mass * poly6(rSq);
          }
          j = state.cellNext[j];
        }
      }
    }

    state.rho[i] = rhoI;
    const ratio = rhoI / TANK.rho0;
    if (ratio > maxRatio) maxRatio = ratio;

    if (params.solver === 'wcsph') {
      const eos = params.bulkModulus * (ratio ** TANK.gamma - 1);
      state.pressure[i] = Math.max(eos, 0);
    } else {
      state.pressure[i] = 0;
    }
  }

  state.maxRhoRatio = maxRatio;
}

export function createSphState(preset: SphPresetKind, params: SphSimParams): SphSimState {
  const { xs, ys } = seedPresetPositions(preset);
  const count = xs.length;
  const gridCols = Math.ceil(TANK.widthM / TANK.hBar) + 1;
  const gridRows = Math.ceil(TANK.heightM / TANK.hBar) + 1;

  const state: SphSimState = {
    count,
    x: Float64Array.from(xs),
    y: Float64Array.from(ys),
    vx: new Float64Array(count),
    vy: new Float64Array(count),
    predX: Float64Array.from(xs),
    predY: Float64Array.from(ys),
    ax: new Float64Array(count),
    ay: new Float64Array(count),
    rho: new Float64Array(count),
    pressure: new Float64Array(count),
    lambda: new Float64Array(count),
    dxCorr: new Float64Array(count),
    dyCorr: new Float64Array(count),
    gridCols,
    gridRows,
    cellHead: new Int32Array(gridCols * gridRows),
    cellNext: new Int32Array(count),
    particleMass: CALIBRATED_MASS,
    step: 0,
    time: 0,
    maxSpeed: 0,
    maxRhoRatio: 1,
    exploded: false,
  };

  buildSpatialGrid(state, state.x, state.y);
  computeDensities(state, state.x, state.y, params);
  return state;
}

export function applyPointerForce(
  xi: number,
  yi: number,
  tool: SphPointerTool | undefined,
): { fx: number; fy: number } {
  if (!tool?.active) return { fx: 0, fy: 0 };
  const dx = xi - tool.xM;
  const dy = yi - tool.yM;
  const rSq = dx * dx + dy * dy;
  const radius = 0.14;
  if (rSq >= radius * radius || rSq < 1e-10) return { fx: 0, fy: 0 };
  const r = Math.sqrt(rSq);
  const weight = 1 - r / radius;
  const repulse = 38 * weight * weight;
  return {
    fx: (dx / r) * repulse + tool.vxM * 14 * weight,
    fy: (dy / r) * repulse + tool.vyM * 14 * weight,
  };
}

export function enforceWalls(state: SphSimState, restitution: number): void {
  const xMin = TANK.wallPadM;
  const xMax = TANK.widthM - TANK.wallPadM;
  const yMin = TANK.wallPadM;
  const yMax = TANK.heightM - TANK.wallPadM;

  for (let i = 0; i < state.count; i++) {
    if (state.x[i] < xMin) {
      state.x[i] = xMin;
      if (state.vx[i] < 0) state.vx[i] *= -restitution;
    } else if (state.x[i] > xMax) {
      state.x[i] = xMax;
      if (state.vx[i] > 0) state.vx[i] *= -restitution;
    }

    if (state.y[i] < yMin) {
      state.y[i] = yMin;
      if (state.vy[i] < 0) state.vy[i] *= -restitution;
    } else if (state.y[i] > yMax) {
      state.y[i] = yMax;
      if (state.vy[i] > 0) state.vy[i] *= -restitution;
    }
  }
}

export function worldToStageX(xM: number): number {
  return (xM / TANK.widthM) * TANK.stageW;
}

export function worldToStageY(yM: number): number {
  return TANK.stageH - (yM / TANK.heightM) * TANK.stageH;
}
