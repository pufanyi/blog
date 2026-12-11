import {
  applyPointerForce,
  buildSpatialGrid,
  clampCell,
  computeDensities,
  enforceWalls,
  H_BAR_SQ,
  poly6,
  SPIKY_GRAD_COEFF,
  type SphPointerTool,
  type SphSimParams,
  type SphSimState,
  TANK,
} from './sph-fluid-grid';

export {
  createSphState,
  DEFAULT_SPH_PARAMS,
  type SphPointerTool,
  type SphPresetKind,
  type SphSimParams,
  type SphSimState,
  type SphSolverKind,
  TANK,
  worldToStageX,
  worldToStageY,
} from './sph-fluid-grid';

function stepWcsph(state: SphSimState, params: SphSimParams, tool?: SphPointerTool): void {
  buildSpatialGrid(state, state.x, state.y);
  computeDensities(state, state.x, state.y, params);

  const invH = 1 / TANK.hBar;
  const cols = state.gridCols;
  const rows = state.gridRows;
  const mass = state.particleMass;
  const viscAlpha = 0.09;
  const cSound = Math.sqrt((TANK.gamma * params.bulkModulus) / TANK.rho0);

  for (let i = 0; i < state.count; i++) {
    const xi = state.x[i];
    const yi = state.y[i];
    const vxi = state.vx[i];
    const vyi = state.vy[i];
    const rhoI = Math.max(state.rho[i], 0.25 * TANK.rho0);
    const pTermI = state.pressure[i] / (rhoI * rhoI);

    const cx = clampCell(Math.floor(xi * invH), cols);
    const cy = clampCell(Math.floor(yi * invH), rows);

    let ax = 0;
    let ay = -TANK.gravity;

    const ext = applyPointerForce(xi, yi, tool);
    ax += ext.fx;
    ay += ext.fy;

    for (let ny = Math.max(0, cy - 1); ny <= Math.min(rows - 1, cy + 1); ny++) {
      const rowOffset = ny * cols;
      for (let nx = Math.max(0, cx - 1); nx <= Math.min(cols - 1, cx + 1); nx++) {
        let j = state.cellHead[rowOffset + nx];
        while (j !== -1) {
          if (j !== i) {
            const dx = xi - state.x[j];
            const dy = yi - state.y[j];
            const rSq = dx * dx + dy * dy;
            if (rSq > 1e-12 && rSq < H_BAR_SQ) {
              const r = Math.sqrt(rSq);
              const qDiff = TANK.hBar - r;
              const gradScale = (SPIKY_GRAD_COEFF * qDiff * qDiff) / r;
              const gradWx = gradScale * dx;
              const gradWy = gradScale * dy;

              const rhoJ = Math.max(state.rho[j], 0.25 * TANK.rho0);
              const symP = pTermI + state.pressure[j] / (rhoJ * rhoJ);

              ax -= mass * symP * gradWx;
              ay -= mass * symP * gradWy;

              const dvx = vxi - state.vx[j];
              const dvy = vyi - state.vy[j];
              const vrDot = dvx * dx + dvy * dy;
              if (vrDot < 0) {
                const mu = (TANK.hBar * vrDot) / (rSq + 0.01 * H_BAR_SQ);
                const piVisc = (-viscAlpha * cSound * mu) / (0.5 * (rhoI + rhoJ));
                ax -= mass * piVisc * gradWx;
                ay -= mass * piVisc * gradWy;
              }
            }
          }
          j = state.cellNext[j];
        }
      }
    }

    state.ax[i] = ax;
    state.ay[i] = ay;
  }

  const dt = params.dt;
  let maxSpd = 0;
  for (let i = 0; i < state.count; i++) {
    const nvx = state.vx[i] + dt * state.ax[i];
    const nvy = state.vy[i] + dt * state.ay[i];
    const nx = state.x[i] + dt * nvx;
    const ny = state.y[i] + dt * nvy;

    const spd = Math.hypot(nvx, nvy);
    if (!Number.isFinite(spd) || !Number.isFinite(nx) || !Number.isFinite(ny) || spd > 85) {
      state.exploded = true;
      state.maxSpeed = Number.isFinite(spd) ? spd : Infinity;
      return;
    }
    if (spd > maxSpd) maxSpd = spd;

    state.vx[i] = nvx;
    state.vy[i] = nvy;
    state.x[i] = nx;
    state.y[i] = ny;
  }

  enforceWalls(state, 0.25);
  state.maxSpeed = maxSpd;
}

function stepPbf(state: SphSimState, params: SphSimParams, tool?: SphPointerTool): void {
  const dt = params.dt;
  const invH = 1 / TANK.hBar;
  const cols = state.gridCols;
  const rows = state.gridRows;
  const mass = state.particleMass;
  const invRho0 = 1 / TANK.rho0;
  const cfmEps = 180;

  for (let i = 0; i < state.count; i++) {
    const ext = applyPointerForce(state.x[i], state.y[i], tool);
    const pvx = state.vx[i] + dt * ext.fx;
    const pvy = state.vy[i] + dt * (-TANK.gravity + ext.fy);
    state.predX[i] = Math.max(
      TANK.wallPadM,
      Math.min(TANK.widthM - TANK.wallPadM, state.x[i] + dt * pvx),
    );
    state.predY[i] = Math.max(
      TANK.wallPadM,
      Math.min(TANK.heightM - TANK.wallPadM, state.y[i] + dt * pvy),
    );
  }

  buildSpatialGrid(state, state.predX, state.predY);

  for (let iter = 0; iter < params.pbfIterations; iter++) {
    computeDensities(state, state.predX, state.predY, params);

    for (let i = 0; i < state.count; i++) {
      const ci = Math.max(0, state.rho[i] * invRho0 - 1);
      if (ci <= 0) {
        state.lambda[i] = 0;
        continue;
      }

      const xi = state.predX[i];
      const yi = state.predY[i];
      const cx = clampCell(Math.floor(xi * invH), cols);
      const cy = clampCell(Math.floor(yi * invH), rows);

      let sumGradSq = 0;
      let gradIx = 0;
      let gradIy = 0;

      for (let ny = Math.max(0, cy - 1); ny <= Math.min(rows - 1, cy + 1); ny++) {
        const rowOffset = ny * cols;
        for (let nx = Math.max(0, cx - 1); nx <= Math.min(cols - 1, cx + 1); nx++) {
          let j = state.cellHead[rowOffset + nx];
          while (j !== -1) {
            if (j !== i) {
              const dx = xi - state.predX[j];
              const dy = yi - state.predY[j];
              const rSq = dx * dx + dy * dy;
              if (rSq > 1e-12 && rSq < H_BAR_SQ) {
                const r = Math.sqrt(rSq);
                const qDiff = TANK.hBar - r;
                const scale = (mass * invRho0 * SPIKY_GRAD_COEFF * qDiff * qDiff) / r;
                const gx = scale * dx;
                const gy = scale * dy;
                gradIx += gx;
                gradIy += gy;
                sumGradSq += gx * gx + gy * gy;
              }
            }
            j = state.cellNext[j];
          }
        }
      }

      sumGradSq += gradIx * gradIx + gradIy * gradIy;
      state.lambda[i] = -ci / (sumGradSq + cfmEps);
    }

    const wDeltaQ = poly6((0.25 * TANK.hBar) ** 2);
    for (let i = 0; i < state.count; i++) {
      const xi = state.predX[i];
      const yi = state.predY[i];
      const lamI = state.lambda[i];
      const cx = clampCell(Math.floor(xi * invH), cols);
      const cy = clampCell(Math.floor(yi * invH), rows);

      let corrX = 0;
      let corrY = 0;

      for (let ny = Math.max(0, cy - 1); ny <= Math.min(rows - 1, cy + 1); ny++) {
        const rowOffset = ny * cols;
        for (let nx = Math.max(0, cx - 1); nx <= Math.min(cols - 1, cx + 1); nx++) {
          let j = state.cellHead[rowOffset + nx];
          while (j !== -1) {
            if (j !== i) {
              const dx = xi - state.predX[j];
              const dy = yi - state.predY[j];
              const rSq = dx * dx + dy * dy;
              if (rSq > 1e-12 && rSq < H_BAR_SQ) {
                const r = Math.sqrt(rSq);
                const qDiff = TANK.hBar - r;
                const gradScale = (SPIKY_GRAD_COEFF * qDiff * qDiff) / r;
                const ratioW = wDeltaQ > 0 ? poly6(rSq) / wDeltaQ : 0;
                const sCorr = -0.00015 * ratioW ** 4;
                const factor = mass * invRho0 * (lamI + state.lambda[j] + sCorr) * gradScale;
                corrX += factor * dx;
                corrY += factor * dy;
              }
            }
            j = state.cellNext[j];
          }
        }
      }

      state.dxCorr[i] = corrX;
      state.dyCorr[i] = corrY;
    }

    const xMin = TANK.wallPadM;
    const xMax = TANK.widthM - TANK.wallPadM;
    const yMin = TANK.wallPadM;
    const yMax = TANK.heightM - TANK.wallPadM;
    for (let i = 0; i < state.count; i++) {
      state.predX[i] = Math.max(xMin, Math.min(xMax, state.predX[i] + state.dxCorr[i]));
      state.predY[i] = Math.max(yMin, Math.min(yMax, state.predY[i] + state.dyCorr[i]));
    }
  }

  const invDt = 1 / dt;
  for (let i = 0; i < state.count; i++) {
    state.vx[i] = (state.predX[i] - state.x[i]) * invDt;
    state.vy[i] = (state.predY[i] - state.y[i]) * invDt;
  }

  let maxSpd = 0;
  for (let i = 0; i < state.count; i++) {
    const xi = state.predX[i];
    const yi = state.predY[i];
    const cx = clampCell(Math.floor(xi * invH), cols);
    const cy = clampCell(Math.floor(yi * invH), rows);
    let dvxSum = 0;
    let dvySum = 0;

    for (let ny = Math.max(0, cy - 1); ny <= Math.min(rows - 1, cy + 1); ny++) {
      const rowOffset = ny * cols;
      for (let nx = Math.max(0, cx - 1); nx <= Math.min(cols - 1, cx + 1); nx++) {
        let j = state.cellHead[rowOffset + nx];
        while (j !== -1) {
          if (j !== i) {
            const dx = xi - state.predX[j];
            const dy = yi - state.predY[j];
            const rSq = dx * dx + dy * dy;
            if (rSq < H_BAR_SQ) {
              const w = (mass / Math.max(state.rho[j], 0.5 * TANK.rho0)) * poly6(rSq);
              dvxSum += (state.vx[j] - state.vx[i]) * w;
              dvySum += (state.vy[j] - state.vy[i]) * w;
            }
          }
          j = state.cellNext[j];
        }
      }
    }

    state.ax[i] = state.vx[i] + 0.04 * dvxSum;
    state.ay[i] = state.vy[i] + 0.04 * dvySum;
  }

  for (let i = 0; i < state.count; i++) {
    state.vx[i] = state.ax[i];
    state.vy[i] = state.ay[i];
    state.x[i] = state.predX[i];
    state.y[i] = state.predY[i];
    const spd = Math.hypot(state.vx[i], state.vy[i]);
    if (spd > maxSpd) maxSpd = spd;
  }

  computeDensities(state, state.x, state.y, params);
  state.maxSpeed = maxSpd;
}

export function stepSphSimulation(
  state: SphSimState,
  params: SphSimParams,
  tool?: SphPointerTool,
): void {
  if (state.exploded) return;
  if (params.solver === 'wcsph') {
    stepWcsph(state, params, tool);
  } else {
    stepPbf(state, params, tool);
  }
  if (!state.exploded) {
    state.step += 1;
    state.time += params.dt;
  }
}

export function estimateCourantNumber(state: SphSimState, params: SphSimParams): number {
  if (params.solver === 'wcsph') {
    const cSound = Math.sqrt((TANK.gamma * params.bulkModulus) / TANK.rho0);
    return ((cSound + state.maxSpeed) * params.dt) / TANK.dx;
  }
  return (Math.max(1.2, state.maxSpeed) * params.dt) / TANK.dx;
}
