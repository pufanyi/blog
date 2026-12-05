import { addSymmetricBlock, collectFreeDofs, solveLinearSystem } from './mass-spring-linalg';

export type IntegratorKind = 'forward' | 'symplectic' | 'backward';
export type PresetKind = 'truss' | 'chain' | 'grid';

export interface MassNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  fixed: boolean;
}

export interface SpringEdge {
  a: number;
  b: number;
  restLength: number;
}

export interface SimParams {
  integrator: IntegratorKind;
  dt: number; // seconds
  stiffness: number; // k (N/m)
  gravity: number; // m/s^2 (downward, +y in SVG coordinates)
}

export interface SimState {
  nodes: MassNode[];
  springs: SpringEdge[];
  step: number;
  time: number;
  exploded: boolean;
  initialEnergy: number;
}

export const STAGE = {
  width: 640,
  height: 360,
  padding: 24,
  connectRadius: 125,
  maxNodes: 24,
  explodeLimit: 2400,
} as const;

// Pixels per meter for converting screen coordinates into physical units
const PX_PER_METER = 100;

export const DEFAULT_PARAMS: SimParams = {
  integrator: 'symplectic',
  dt: 0.016,
  stiffness: 600,
  gravity: 9.8,
};

function makeNode(x: number, y: number, fixed = false, vx = 0, vy = 0): MassNode {
  return { x, y, vx, vy, mass: 1, fixed };
}

function connectPair(nodes: MassNode[], springs: SpringEdge[], a: number, b: number) {
  const dx = nodes[b].x - nodes[a].x;
  const dy = nodes[b].y - nodes[a].y;
  const restLength = Math.hypot(dx, dy);
  if (restLength > 1e-6) {
    springs.push({ a, b, restLength });
  }
}

export function createPresetState(preset: PresetKind, params: SimParams): SimState {
  const nodes: MassNode[] = [];
  const springs: SpringEdge[] = [];

  if (preset === 'truss') {
    // Hanging triangular truss (GAMES 201 style) with slight initial swing
    const cx = STAGE.width / 2;
    const topY = 56;
    const dx = 76;
    const dy = 64;
    nodes.push(makeNode(cx - dx, topY, true)); // 0
    nodes.push(makeNode(cx + dx, topY, true)); // 1
    nodes.push(makeNode(cx - dx * 0.5, topY + dy, false, 0.35, 0)); // 2
    nodes.push(makeNode(cx + dx * 0.5, topY + dy, false, 0.35, 0)); // 3
    nodes.push(makeNode(cx - dx * 0.9, topY + dy * 2, false, 0.6, 0)); // 4
    nodes.push(makeNode(cx, topY + dy * 2, false, 0.6, 0)); // 5
    nodes.push(makeNode(cx + dx * 0.9, topY + dy * 2, false, 0.6, 0)); // 6
    nodes.push(makeNode(cx, topY + dy * 3, false, 0.85, 0)); // 7

    const pairs: [number, number][] = [
      [0, 2],
      [1, 3],
      [0, 3],
      [1, 2],
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 5],
      [3, 6],
      [4, 5],
      [5, 6],
      [4, 7],
      [5, 7],
      [6, 7],
    ];
    for (const [a, b] of pairs) connectPair(nodes, springs, a, b);
    // Slightly pull the bottom tip so elastic potential is immediately visible
    nodes[7].x += 18;
    nodes[7].y += 14;
  } else if (preset === 'chain') {
    const cx = STAGE.width / 2;
    const topY = 56;
    const step = 46;
    nodes.push(makeNode(cx, topY, true));
    for (let i = 1; i <= 5; i++) {
      // Displaced sideways so it swings like an elastic pendulum
      nodes.push(makeNode(cx + i * 28, topY + i * step * 0.82, false));
    }
    for (let i = 0; i < nodes.length - 1; i++) {
      connectPair(nodes, springs, i, i + 1);
    }
    // Reset rest length to exact vertical step so the sideways pull creates real tension
    for (const s of springs) s.restLength = step;
  } else {
    // 3x3 hanging cloth grid with structural + shear springs
    const cols = 3;
    const rows = 3;
    const spacing = 68;
    const left = STAGE.width / 2 - ((cols - 1) * spacing) / 2;
    const top = 56;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const fixed = r === 0 && (c === 0 || c === cols - 1);
        nodes.push(makeNode(left + c * spacing + r * 8, top + r * spacing, fixed));
      }
    }
    const idx = (r: number, c: number) => r * cols + c;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (c + 1 < cols) connectPair(nodes, springs, idx(r, c), idx(r, c + 1));
        if (r + 1 < rows) connectPair(nodes, springs, idx(r, c), idx(r + 1, c));
        if (r + 1 < rows && c + 1 < cols) {
          connectPair(nodes, springs, idx(r, c), idx(r + 1, c + 1));
          connectPair(nodes, springs, idx(r, c + 1), idx(r + 1, c));
        }
      }
    }
    for (const s of springs) {
      const a = nodes[s.a];
      const b = nodes[s.b];
      const isDiag = Math.abs(Math.round((a.y - b.y) / spacing)) > 0 && Math.abs(a.x - b.x) > 30;
      s.restLength = isDiag ? spacing * Math.SQRT2 : spacing;
    }
  }

  const state: SimState = {
    nodes,
    springs,
    step: 0,
    time: 0,
    exploded: false,
    initialEnergy: 0,
  };
  state.initialEnergy = computeEnergy(state, params).total;
  return state;
}

export function addMassNode(state: SimState, x: number, y: number): boolean {
  if (state.nodes.length >= STAGE.maxNodes) return false;
  const clampedX = Math.max(STAGE.padding, Math.min(STAGE.width - STAGE.padding, x));
  const clampedY = Math.max(STAGE.padding, Math.min(STAGE.height - STAGE.padding, y));
  const newIdx = state.nodes.length;
  const added = makeNode(clampedX, clampedY, false);

  const candidates: { idx: number; dist: number }[] = [];
  for (let i = 0; i < state.nodes.length; i++) {
    const dist = Math.hypot(state.nodes[i].x - clampedX, state.nodes[i].y - clampedY);
    if (dist <= STAGE.connectRadius && dist > 8) {
      candidates.push({ idx: i, dist });
    }
  }
  // If clicked far from existing nodes, connect to the 2 nearest nodes so it never floats detached
  if (candidates.length === 0 && state.nodes.length > 0) {
    for (let i = 0; i < state.nodes.length; i++) {
      const dist = Math.hypot(state.nodes[i].x - clampedX, state.nodes[i].y - clampedY);
      if (dist > 8) candidates.push({ idx: i, dist });
    }
    candidates.sort((u, v) => u.dist - v.dist);
    candidates.splice(2);
  }

  state.nodes.push(added);
  for (const c of candidates) {
    state.springs.push({ a: c.idx, b: newIdx, restLength: c.dist });
  }
  return true;
}

export function computeForces(
  state: SimState,
  params: SimParams,
): { fx: Float64Array; fy: Float64Array } {
  const n = state.nodes.length;
  const fx = new Float64Array(n);
  const fy = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    if (!state.nodes[i].fixed) {
      fy[i] += state.nodes[i].mass * params.gravity;
    }
  }

  for (const s of state.springs) {
    const na = state.nodes[s.a];
    const nb = state.nodes[s.b];
    const dx = (nb.x - na.x) / PX_PER_METER;
    const dy = (nb.y - na.y) / PX_PER_METER;
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;
    const rest = s.restLength / PX_PER_METER;
    const mag = params.stiffness * (len - rest);
    const ux = dx / len;
    const uy = dy / len;
    const fSpringX = mag * ux;
    const fSpringY = mag * uy;
    if (!na.fixed) {
      fx[s.a] += fSpringX;
      fy[s.a] += fSpringY;
    }
    if (!nb.fixed) {
      fx[s.b] -= fSpringX;
      fy[s.b] -= fSpringY;
    }
  }

  return { fx, fy };
}

export function computeEnergy(
  state: SimState,
  params: SimParams,
): { kinetic: number; potential: number; total: number } {
  let kinetic = 0;
  let potential = 0;
  const refY = STAGE.height / PX_PER_METER;

  for (const node of state.nodes) {
    if (node.fixed) continue;
    kinetic += 0.5 * node.mass * (node.vx * node.vx + node.vy * node.vy);
    potential += node.mass * params.gravity * (refY - node.y / PX_PER_METER);
  }
  for (const s of state.springs) {
    const na = state.nodes[s.a];
    const nb = state.nodes[s.b];
    const len = Math.hypot(nb.x - na.x, nb.y - na.y) / PX_PER_METER;
    const stretch = len - s.restLength / PX_PER_METER;
    potential += 0.5 * params.stiffness * stretch * stretch;
  }
  return { kinetic, potential, total: kinetic + potential };
}

/**
 * Estimate the highest natural angular frequency omega_max of the mass-spring
 * network via power iteration on M^{-1} K (using rest-configuration directional stiffness).
 */
export function estimateMaxOmega(state: SimState, params: SimParams): number {
  const { freeIndices, dofMap } = collectFreeDofs(state.nodes);
  const m = freeIndices.length;
  if (m === 0 || state.springs.length === 0) return 0;

  const dim = m * 2;
  const K = new Float64Array(dim * dim);

  for (const s of state.springs) {
    const na = state.nodes[s.a];
    const nb = state.nodes[s.b];
    const dx = nb.x - na.x;
    const dy = nb.y - na.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;
    const ux = dx / len;
    const uy = dy / len;
    addSymmetricBlock(
      K,
      dim,
      dofMap[s.a],
      dofMap[s.b],
      params.stiffness * ux * ux,
      params.stiffness * ux * uy,
      params.stiffness * uy * uy,
    );
  }

  // Power iteration for largest eigenvalue of M^{-1} K
  const v = new Float64Array(dim);
  for (let i = 0; i < dim; i++) v[i] = (i % 2 === 0 ? 1 : -0.7) / Math.sqrt(dim);
  const w = new Float64Array(dim);
  let lambda = 0;

  for (let iter = 0; iter < 16; iter++) {
    let normSq = 0;
    for (let r = 0; r < dim; r++) {
      let sum = 0;
      const rowOff = r * dim;
      for (let c = 0; c < dim; c++) sum += K[rowOff + c] * v[c];
      const mass = state.nodes[freeIndices[r >> 1]].mass;
      w[r] = sum / mass;
      normSq += w[r] * w[r];
    }
    const norm = Math.sqrt(normSq);
    if (norm < 1e-12) return 0;
    let rayleigh = 0;
    for (let i = 0; i < dim; i++) {
      rayleigh += v[i] * w[i];
      v[i] = w[i] / norm;
    }
    lambda = Math.max(0, rayleigh);
  }
  return Math.sqrt(lambda);
}

function stepBackwardEuler(state: SimState, params: SimParams, fx: Float64Array, fy: Float64Array) {
  const { freeIndices, dofMap } = collectFreeDofs(state.nodes);
  const m = freeIndices.length;
  if (m === 0) return;

  const dim = m * 2;
  const dt = params.dt;
  const dt2 = dt * dt;
  const A = new Float64Array(dim * dim);
  const rhs = new Float64Array(dim);

  // Assemble M on diagonal and rhs = M v_n + dt * f(x_n)
  for (let i = 0; i < m; i++) {
    const nodeIdx = freeIndices[i];
    const node = state.nodes[nodeIdx];
    const r0 = i * 2;
    A[r0 * dim + r0] = node.mass;
    A[(r0 + 1) * dim + r0 + 1] = node.mass;
    rhs[r0] = node.mass * node.vx + dt * fx[nodeIdx];
    rhs[r0 + 1] = node.mass * node.vy + dt * fy[nodeIdx];
  }

  // Assemble -dt^2 * df/dx into A (SPD-projected Hookean spring Jacobian)
  for (const s of state.springs) {
    const na = state.nodes[s.a];
    const nb = state.nodes[s.b];
    const dx = (nb.x - na.x) / PX_PER_METER;
    const dy = (nb.y - na.y) / PX_PER_METER;
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;
    const rest = s.restLength / PX_PER_METER;
    const ux = dx / len;
    const uy = dy / len;
    const iso = Math.max(0, 1 - rest / len);
    const dir = 1 - iso;
    addSymmetricBlock(
      A,
      dim,
      dofMap[s.a],
      dofMap[s.b],
      params.stiffness * (iso + dir * ux * ux) * dt2,
      params.stiffness * (dir * ux * uy) * dt2,
      params.stiffness * (iso + dir * uy * uy) * dt2,
    );
  }

  const vNext = solveLinearSystem(A, rhs, dim);
  for (let i = 0; i < m; i++) {
    const node = state.nodes[freeIndices[i]];
    node.vx = vNext[i * 2];
    node.vy = vNext[i * 2 + 1];
    node.x += dt * node.vx * PX_PER_METER;
    node.y += dt * node.vy * PX_PER_METER;
  }
}

export function stepSimulation(state: SimState, params: SimParams): void {
  if (state.exploded) return;
  const { fx, fy } = computeForces(state, params);
  const dt = params.dt;

  if (params.integrator === 'forward') {
    for (let i = 0; i < state.nodes.length; i++) {
      const node = state.nodes[i];
      if (node.fixed) continue;
      // Forward Euler: use OLD velocity to update position, OLD position for force
      const nextX = node.x + dt * node.vx * PX_PER_METER;
      const nextY = node.y + dt * node.vy * PX_PER_METER;
      node.vx += (dt * fx[i]) / node.mass;
      node.vy += (dt * fy[i]) / node.mass;
      node.x = nextX;
      node.y = nextY;
    }
  } else if (params.integrator === 'symplectic') {
    for (let i = 0; i < state.nodes.length; i++) {
      const node = state.nodes[i];
      if (node.fixed) continue;
      // Symplectic Euler: update velocity first, then position with NEW velocity
      node.vx += (dt * fx[i]) / node.mass;
      node.vy += (dt * fy[i]) / node.mass;
      node.x += dt * node.vx * PX_PER_METER;
      node.y += dt * node.vy * PX_PER_METER;
    }
  } else {
    stepBackwardEuler(state, params, fx, fy);
  }

  state.step += 1;
  state.time += dt;

  // Detect numerical blow-up
  for (const node of state.nodes) {
    if (
      !Number.isFinite(node.x) ||
      !Number.isFinite(node.y) ||
      !Number.isFinite(node.vx) ||
      !Number.isFinite(node.vy) ||
      Math.abs(node.x - STAGE.width / 2) > STAGE.explodeLimit ||
      Math.abs(node.y - STAGE.height / 2) > STAGE.explodeLimit
    ) {
      state.exploded = true;
      break;
    }
  }
}

export function springStrain(state: SimState, spring: SpringEdge): number {
  const na = state.nodes[spring.a];
  const nb = state.nodes[spring.b];
  const len = Math.hypot(nb.x - na.x, nb.y - na.y);
  return (len - spring.restLength) / Math.max(1, spring.restLength);
}
