export type KeplerIntegrator = 'forward' | 'symplectic' | 'backward' | 'verlet';

export type TrackStatus = 'active' | 'crashed' | 'escaped';

export interface KeplerParams {
  dt: number;
  eccentricity: number;
  mu: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface OrbitPoint {
  x: number;
  y: number;
  energy: number;
}

export interface IntegratorTrack {
  kind: KeplerIntegrator;
  x: number;
  y: number;
  vx: number;
  vy: number;
  energy: number;
  status: TrackStatus;
  statusStep: number;
  trail: OrbitPoint[];
}

export interface KeplerSimState {
  step: number;
  time: number;
  initialEnergy: number;
  initialPos: Vec2;
  initialVel: Vec2;
  tracks: Record<KeplerIntegrator, IntegratorTrack>;
}

export const KEPLER_ORDER: readonly KeplerIntegrator[] = [
  'forward',
  'symplectic',
  'backward',
  'verlet',
];

export const DEFAULT_KEPLER_PARAMS: KeplerParams = {
  dt: 0.08,
  eccentricity: 0.45,
  mu: 1,
};

export const ORBIT_STAGE = {
  width: 640,
  height: 356,
  cx: 320,
  cy: 178,
  scale: 100,
  starRadiusWorld: 0.16,
  escapeRadiusWorld: 3.4,
  maxTrailPoints: 520,
} as const;

export const ENERGY_CHART = {
  width: 640,
  height: 112,
  padLeft: 46,
  padRight: 18,
  padTop: 14,
  padBottom: 22,
} as const;

export const INITIAL_PREVIEW_STEPS = 170;

export function worldToStage(x: number, y: number): Vec2 {
  return {
    x: ORBIT_STAGE.cx + x * ORBIT_STAGE.scale,
    y: ORBIT_STAGE.cy - y * ORBIT_STAGE.scale,
  };
}

export function stageToWorld(sx: number, sy: number): Vec2 {
  return {
    x: (sx - ORBIT_STAGE.cx) / ORBIT_STAGE.scale,
    y: (ORBIT_STAGE.cy - sy) / ORBIT_STAGE.scale,
  };
}

export function computeKeplerEnergy(x: number, y: number, vx: number, vy: number, mu = 1): number {
  const r = Math.hypot(x, y);
  if (r <= 1e-9) return Number.NEGATIVE_INFINITY;
  return 0.5 * (vx * vx + vy * vy) - mu / r;
}

export function initialConditionsForEccentricity(
  eccentricity: number,
  mu = 1,
): { pos: Vec2; vel: Vec2 } {
  const e = Math.max(0, Math.min(0.75, eccentricity));
  const x = 1 + e;
  const vy = Math.sqrt((mu * (1 - e)) / (1 + e));
  return {
    pos: { x, y: 0 },
    vel: { x: 0, y: vy },
  };
}

function gravityAccel(x: number, y: number, mu: number): Vec2 {
  const r2 = x * x + y * y;
  const r = Math.sqrt(r2);
  const invR3 = r > 1e-6 ? -mu / (r2 * r) : 0;
  return { x: invR3 * x, y: invR3 * y };
}

function makeTrack(kind: KeplerIntegrator, pos: Vec2, vel: Vec2, energy: number): IntegratorTrack {
  return {
    kind,
    x: pos.x,
    y: pos.y,
    vx: vel.x,
    vy: vel.y,
    energy,
    status: 'active',
    statusStep: 0,
    trail: [{ x: pos.x, y: pos.y, energy }],
  };
}

export function createKeplerState(
  params: KeplerParams,
  custom?: { pos: Vec2; vel: Vec2 },
): KeplerSimState {
  const ic = custom ?? initialConditionsForEccentricity(params.eccentricity, params.mu);
  const e0 = computeKeplerEnergy(ic.pos.x, ic.pos.y, ic.vel.x, ic.vel.y, params.mu);
  return {
    step: 0,
    time: 0,
    initialEnergy: e0,
    initialPos: { ...ic.pos },
    initialVel: { ...ic.vel },
    tracks: {
      forward: makeTrack('forward', ic.pos, ic.vel, e0),
      symplectic: makeTrack('symplectic', ic.pos, ic.vel, e0),
      backward: makeTrack('backward', ic.pos, ic.vel, e0),
      verlet: makeTrack('verlet', ic.pos, ic.vel, e0),
    },
  };
}

function stepForward(track: IntegratorTrack, dt: number, mu: number): void {
  const a = gravityAccel(track.x, track.y, mu);
  track.x += dt * track.vx;
  track.y += dt * track.vy;
  track.vx += dt * a.x;
  track.vy += dt * a.y;
}

function stepSymplectic(track: IntegratorTrack, dt: number, mu: number): void {
  const a = gravityAccel(track.x, track.y, mu);
  track.vx += dt * a.x;
  track.vy += dt * a.y;
  track.x += dt * track.vx;
  track.y += dt * track.vy;
}

function stepVerlet(track: IntegratorTrack, dt: number, mu: number): void {
  const a0 = gravityAccel(track.x, track.y, mu);
  const vhX = track.vx + 0.5 * dt * a0.x;
  const vhY = track.vy + 0.5 * dt * a0.y;
  track.x += dt * vhX;
  track.y += dt * vhY;
  const a1 = gravityAccel(track.x, track.y, mu);
  track.vx = vhX + 0.5 * dt * a1.x;
  track.vy = vhY + 0.5 * dt * a1.y;
}

/**
 * Implicit Backward Euler solved via damped 2D Newton-Raphson on
 * g(r) = r - r_tilde - dt^2 * a(r) = 0, where r_tilde = r_n + dt * v_n.
 * Returns true if the implicit step collapses into the central singularity
 * (no local positive-curvature root remains).
 */
function stepBackward(track: IntegratorTrack, dt: number, mu: number): boolean {
  const tx = track.x + dt * track.vx;
  const ty = track.y + dt * track.vy;
  const dt2 = dt * dt;

  // Initial guess from a symplectic step keeps Newton close to the root
  const a0 = gravityAccel(track.x, track.y, mu);
  let rx = tx + dt2 * a0.x;
  let ry = ty + dt2 * a0.y;

  const residual = (x: number, y: number): Vec2 => {
    const a = gravityAccel(x, y, mu);
    return { x: x - tx - dt2 * a.x, y: y - ty - dt2 * a.y };
  };

  for (let iter = 0; iter < 12; iter++) {
    const r2 = rx * rx + ry * ry;
    if (r2 < 1e-8) return true;
    const r = Math.sqrt(r2);
    // Radial eigenvalue of J is 1 - 2 * mu * dt^2 / r^3; past this threshold
    // the implicit gravity step collapses into the origin.
    const c = (mu * dt2) / (r2 * r);
    if (2 * c >= 0.98) return true;

    const g = residual(rx, ry);
    const norm2 = g.x * g.x + g.y * g.y;
    if (norm2 < 1e-20) break;

    // J = I + (mu * dt^2 / r^3) * (I - 3 * r_hat * r_hat^T)
    const ux = rx / r;
    const uy = ry / r;
    const j00 = 1 + c * (1 - 3 * ux * ux);
    const j01 = -3 * c * ux * uy;
    const j10 = j01;
    const j11 = 1 + c * (1 - 3 * uy * uy);

    const det = j00 * j11 - j01 * j10;
    if (Math.abs(det) < 1e-12) return true;

    const dx = -(j11 * g.x - j01 * g.y) / det;
    const dy = -(-j10 * g.x + j00 * g.y) / det;

    let alpha = 1;
    let accepted = false;
    for (let ls = 0; ls < 5; ls++) {
      const nx = rx + alpha * dx;
      const ny = ry + alpha * dy;
      if (nx * nx + ny * ny > 1e-8) {
        const ng = residual(nx, ny);
        if (ng.x * ng.x + ng.y * ng.y < norm2) {
          rx = nx;
          ry = ny;
          accepted = true;
          break;
        }
      }
      alpha *= 0.5;
    }
    if (!accepted) {
      rx += alpha * dx;
      ry += alpha * dy;
    }
    if (dx * dx + dy * dy < 1e-20) break;
  }

  const finalR = Math.hypot(rx, ry);
  if (!Number.isFinite(finalR) || (2 * mu * dt2) / (finalR * finalR * finalR) >= 0.98) {
    return true;
  }

  track.vx = (rx - track.x) / dt;
  track.vy = (ry - track.y) / dt;
  track.x = rx;
  track.y = ry;
  return false;
}

function segmentMinDistToOrigin(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 1e-12) return Math.hypot(ax, ay);
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

export function stepKeplerState(state: KeplerSimState, params: KeplerParams): void {
  state.step += 1;
  state.time += params.dt;

  for (const kind of KEPLER_ORDER) {
    const track = state.tracks[kind];
    if (track.status !== 'active') continue;

    const prevX = track.x;
    const prevY = track.y;

    let collapsed = false;
    if (kind === 'forward') stepForward(track, params.dt, params.mu);
    else if (kind === 'symplectic') stepSymplectic(track, params.dt, params.mu);
    else if (kind === 'backward') collapsed = stepBackward(track, params.dt, params.mu);
    else stepVerlet(track, params.dt, params.mu);

    const r = Math.hypot(track.x, track.y);
    const minDist = segmentMinDistToOrigin(prevX, prevY, track.x, track.y);
    track.energy = computeKeplerEnergy(track.x, track.y, track.vx, track.vy, params.mu);

    if (collapsed || r < ORBIT_STAGE.starRadiusWorld || minDist < ORBIT_STAGE.starRadiusWorld) {
      track.status = 'crashed';
      track.statusStep = state.step;
      const prevR = Math.hypot(prevX, prevY);
      if (prevR > 1e-6) {
        const s = ORBIT_STAGE.starRadiusWorld / prevR;
        track.x = prevX * s;
        track.y = prevY * s;
      }
      track.energy = Math.min(track.energy, state.initialEnergy - 1.5);
    } else if (!Number.isFinite(r) || r > ORBIT_STAGE.escapeRadiusWorld) {
      track.status = 'escaped';
      track.statusStep = state.step;
    }

    track.trail.push({ x: track.x, y: track.y, energy: track.energy });
    if (track.trail.length > ORBIT_STAGE.maxTrailPoints) {
      track.trail.shift();
    }
  }
}

export function createPreviewKeplerState(
  params: KeplerParams,
  steps = INITIAL_PREVIEW_STEPS,
): KeplerSimState {
  const state = createKeplerState(params);
  for (let i = 0; i < steps; i++) {
    stepKeplerState(state, params);
  }
  return state;
}

/**
 * Sample points along the exact analytical Kepler ellipse for (pos, vel)
 * when the initial orbit is bound (H < 0). Returns null if unbound.
 */
export function sampleAnalyticalEllipse(
  pos: Vec2,
  vel: Vec2,
  mu = 1,
  segments = 96,
): Vec2[] | null {
  const r0 = Math.hypot(pos.x, pos.y);
  if (r0 < 1e-6) return null;
  const energy = computeKeplerEnergy(pos.x, pos.y, vel.x, vel.y, mu);
  if (!Number.isFinite(energy) || energy >= -1e-4) return null;

  const h = pos.x * vel.y - pos.y * vel.x;
  if (Math.abs(h) < 1e-6) return null;

  // Eccentricity vector: e_vec = (v x h_vec) / mu - r_hat
  const ex = (vel.y * h) / mu - pos.x / r0;
  const ey = (-vel.x * h) / mu - pos.y / r0;
  const e = Math.hypot(ex, ey);
  if (e >= 0.96) return null;

  const p = (h * h) / mu;
  const omega = Math.atan2(ey, ex);
  const pts: Vec2[] = [];
  for (let i = 0; i <= segments; i++) {
    const nu = (i / segments) * Math.PI * 2;
    const r = p / (1 + e * Math.cos(nu));
    const angle = nu + omega;
    pts.push({ x: r * Math.cos(angle), y: r * Math.sin(angle) });
  }
  return pts;
}

export function buildTrailPath(trail: readonly OrbitPoint[]): string {
  if (trail.length < 2) return '';
  const parts: string[] = [];
  for (let i = 0; i < trail.length; i++) {
    const pt = worldToStage(trail[i].x, trail[i].y);
    parts.push(`${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }
  return parts.join(' ');
}

export function buildEllipsePath(pts: readonly Vec2[] | null): string {
  if (!pts || pts.length < 2) return '';
  const parts: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const pt = worldToStage(pts[i].x, pts[i].y);
    parts.push(`${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

export interface EnergyChartRange {
  eMin: number;
  eMax: number;
  maxSamples: number;
}

export function computeEnergyChartRange(
  state: KeplerSimState,
  visible: ReadonlySet<KeplerIntegrator>,
): EnergyChartRange {
  const e0 = Number.isFinite(state.initialEnergy) ? state.initialEnergy : -0.5;
  const spanFloor = Math.max(0.28, Math.abs(e0) * 0.6);
  let eMin = e0 - spanFloor;
  let eMax = e0 + spanFloor;
  let maxSamples = 60;

  for (const kind of KEPLER_ORDER) {
    if (!visible.has(kind)) continue;
    const trail = state.tracks[kind].trail;
    if (trail.length > maxSamples) maxSamples = trail.length;
    for (const pt of trail) {
      if (!Number.isFinite(pt.energy)) continue;
      const clamped = Math.max(e0 - 2.2, Math.min(e0 + 1.8, pt.energy));
      if (clamped < eMin) eMin = clamped;
      if (clamped > eMax) eMax = clamped;
    }
  }

  const pad = (eMax - eMin) * 0.1;
  return { eMin: eMin - pad, eMax: eMax + pad, maxSamples };
}

export function energyToChartY(energy: number, range: EnergyChartRange): number {
  const plotH = ENERGY_CHART.height - ENERGY_CHART.padTop - ENERGY_CHART.padBottom;
  const clamped = Math.max(range.eMin, Math.min(range.eMax, energy));
  const t = (clamped - range.eMin) / Math.max(1e-6, range.eMax - range.eMin);
  return ENERGY_CHART.padTop + (1 - t) * plotH;
}

export function buildEnergyPath(trail: readonly OrbitPoint[], range: EnergyChartRange): string {
  if (trail.length < 2) return '';
  const plotW = ENERGY_CHART.width - ENERGY_CHART.padLeft - ENERGY_CHART.padRight;
  const denom = Math.max(1, range.maxSamples - 1);
  const parts: string[] = [];
  for (let i = 0; i < trail.length; i++) {
    const e = trail[i].energy;
    if (!Number.isFinite(e)) break;
    const x = ENERGY_CHART.padLeft + (i / denom) * plotW;
    const y = energyToChartY(e, range);
    parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}
