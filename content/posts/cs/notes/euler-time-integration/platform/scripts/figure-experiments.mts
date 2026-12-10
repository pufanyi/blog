import {
  buildEllipsePath,
  buildEnergyPath,
  buildTrailPath,
  computeEnergyChartRange,
  createPreviewKeplerState,
  DEFAULT_KEPLER_PARAMS,
  ENERGY_CHART,
  energyToChartY,
  KEPLER_ORDER,
  type KeplerIntegrator,
  ORBIT_STAGE,
  sampleAnalyticalEllipse,
  worldToStage,
} from '../../scripts/kepler-orbit-model.ts';
import {
  computeEnergy,
  createPresetState,
  DEFAULT_PARAMS,
  estimateMaxOmega,
  type IntegratorKind,
  type SimParams,
  stepSimulation,
} from '../../scripts/mass-spring-model.ts';
import { PALETTE as C } from './palette.mts';

/** Figure 3: Kepler orbit 4-integrator comparison with synchronized total energy H(t). */
export function buildKeplerSvg(): string {
  const state = createPreviewKeplerState(DEFAULT_KEPLER_PARAMS, 360);
  const visible = new Set<KeplerIntegrator>(['forward', 'symplectic', 'backward', 'verlet']);
  const ellipsePts = sampleAnalyticalEllipse(
    state.initialPos,
    state.initialVel,
    DEFAULT_KEPLER_PARAMS.mu,
  );
  const ellipsePath = buildEllipsePath(ellipsePts);
  const chartRange = computeEnergyChartRange(state, visible);
  const e0Y = energyToChartY(state.initialEnergy, chartRange);
  const star = worldToStage(0, 0);
  const orbits = (state.time / (Math.PI * 2)).toFixed(2);

  const W = 720;
  const H = 560;
  const sx = 40;
  const sy = 58;
  const chartY = sy + ORBIT_STAGE.height + 24;

  const colors: Record<KeplerIntegrator, string> = {
    forward: C.fe,
    symplectic: C.se,
    backward: C.be,
    verlet: C.verlet,
  };
  const names: Record<KeplerIntegrator, string> = {
    forward: 'Forward Euler（逃逸）',
    symplectic: 'Symplectic Euler（进动有界）',
    backward: 'Backward Euler（坠星）',
    verlet: 'Störmer–Verlet（二阶保辛）',
  };

  const trailsSvg = KEPLER_ORDER.map((kind) => {
    const tr = state.tracks[kind];
    const d = buildTrailPath(tr.trail);
    const end = worldToStage(tr.x, tr.y);
    const dash = kind === 'verlet' ? ' stroke-dasharray="5 3"' : '';
    return `
      <path d="${d}" fill="none" stroke="${colors[kind]}" stroke-width="${kind === 'symplectic' ? 2.2 : 1.9}" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"${dash}/>
      <circle cx="${end.x.toFixed(1)}" cy="${end.y.toFixed(1)}" r="4.5" fill="${colors[kind]}" stroke="${C.cardBg}" stroke-width="1.5"/>
    `;
  }).join('\n');

  const energySvg = KEPLER_ORDER.map((kind) => {
    const tr = state.tracks[kind];
    const d = buildEnergyPath(tr.trail, chartRange);
    const dash = kind === 'verlet' ? ' stroke-dasharray="5 3"' : '';
    return `<path d="${d}" fill="none" stroke="${colors[kind]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <clipPath id="kp-stage-clip">
      <rect x="0" y="0" width="${ORBIT_STAGE.width}" height="${ORBIT_STAGE.height}" rx="8"/>
    </clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="${C.paper}"/>
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="12" fill="${C.cardBg}" stroke="${C.border}" stroke-width="1.2"/>

  <text x="40" y="38" font-family="${C.fontSans}" font-size="14.5" font-weight="700" fill="${C.text}">开普勒行星轨道长期演化（e = 0.45, Δt = 0.08, t/T = ${orbits}, n = ${state.step}）</text>

  <g transform="translate(${sx}, ${sy})">
    <rect width="${ORBIT_STAGE.width}" height="${ORBIT_STAGE.height}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
    <g clip-path="url(#kp-stage-clip)">
      <circle cx="${star.x}" cy="${star.y}" r="100" fill="none" stroke="${C.borderLight}" stroke-width="1" stroke-dasharray="2 5"/>
      <circle cx="${star.x}" cy="${star.y}" r="165" fill="none" stroke="${C.borderLight}" stroke-width="1" stroke-dasharray="2 5"/>
      ${ellipsePath ? `<path d="${ellipsePath}" fill="none" stroke="${C.muted}" stroke-width="1.3" stroke-dasharray="4 4"/>` : ''}
      ${trailsSvg}
    </g>
    <circle cx="${star.x}" cy="${star.y}" r="14" fill="${C.star}" fill-opacity="0.20"/>
    <circle cx="${star.x}" cy="${star.y}" r="7.5" fill="${C.star}" stroke="${C.cardBg}" stroke-width="1.8"/>
    <text x="${star.x}" y="${star.y + 24}" text-anchor="middle" font-family="${C.fontSans}" font-size="11" font-weight="600" fill="${C.star}">恒星</text>

    <rect x="12" y="12" width="198" height="94" rx="6" fill="${C.cardBg}" fill-opacity="0.92" stroke="${C.borderLight}" stroke-width="1"/>
    ${KEPLER_ORDER.map(
      (kind, i) => `
      <line x1="22" y1="${29 + i * 20}" x2="40" y2="${29 + i * 20}" stroke="${colors[kind]}" stroke-width="2.2"${kind === 'verlet' ? ' stroke-dasharray="4 2"' : ''}/>
      <text x="48" y="${33 + i * 20}" font-family="${C.fontSans}" font-size="11" font-weight="600" fill="${colors[kind]}">${names[kind]}</text>
    `,
    ).join('')}
  </g>

  <g transform="translate(${sx}, ${chartY})">
    <text x="0" y="-7" font-family="${C.fontSans}" font-size="12" font-weight="700" fill="${C.text}">总机械能演化 H(t) = ½‖v‖² − μ/‖r‖（虚线为初始能量 H₀ = ${state.initialEnergy.toFixed(2)}）</text>
    <rect width="${ENERGY_CHART.width}" height="${ENERGY_CHART.height}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
    <line x1="${ENERGY_CHART.padLeft}" y1="${e0Y.toFixed(1)}" x2="${ENERGY_CHART.width - ENERGY_CHART.padRight}" y2="${e0Y.toFixed(1)}" stroke="${C.muted}" stroke-width="1.2" stroke-dasharray="4 4"/>
    <text x="${ENERGY_CHART.padLeft - 6}" y="${(e0Y + 4).toFixed(1)}" text-anchor="end" font-family="${C.fontMono}" font-size="10.5" fill="${C.muted}">H₀</text>
    ${energySvg}
    <text x="${ENERGY_CHART.width - ENERGY_CHART.padRight}" y="${ENERGY_CHART.height - 6}" text-anchor="end" font-family="${C.fontSans}" font-size="10.5" fill="${C.muted}">时间步 n →</text>
  </g>
</svg>`;
}

/** Figure 4: 2D mass-spring 3-column stroboscopic ghost comparison + total energy E(t). */
export function buildMassSpringSvg(): string {
  const baseParams: Omit<SimParams, 'integrator'> = {
    dt: DEFAULT_PARAMS.dt,
    stiffness: DEFAULT_PARAMS.stiffness,
    gravity: DEFAULT_PARAMS.gravity,
  };
  const TOTAL_STEPS = 110;
  const GHOST_STEPS = [0, 22, 46, 76, 110];

  interface Snapshot {
    step: number;
    nodes: { x: number; y: number; fixed: boolean }[];
    springs: { a: number; b: number }[];
  }
  interface RunResult {
    kind: IntegratorKind;
    label: string;
    subtitle: string;
    color: string;
    snapshots: Snapshot[];
    energies: { step: number; e: number }[];
    explodedAt: number | null;
    omegaDt: number;
  }

  const meta: { kind: IntegratorKind; label: string; subtitle: string; color: string }[] = [
    { kind: 'forward', label: 'Forward Euler', subtitle: '持续注能 → 迅速发散', color: C.fe },
    {
      kind: 'symplectic',
      label: 'Symplectic Euler',
      subtitle: 'ω<tspan baseline-shift="sub" font-size="8.5">max</tspan>Δt &lt; 2 稳定振荡',
      color: C.se,
    },
    { kind: 'backward', label: 'Backward Euler', subtitle: '无条件稳定 + 数值阻尼', color: C.be },
  ];

  const runs: RunResult[] = meta.map((m) => {
    const params: SimParams = { ...baseParams, integrator: m.kind };
    const state = createPresetState('truss', params);
    const omegaDt = estimateMaxOmega(state, params) * params.dt;
    const snapshots: Snapshot[] = [];
    const energies: { step: number; e: number }[] = [];
    let explodedAt: number | null = null;

    const pushSnap = (s: number) =>
      snapshots.push({
        step: s,
        nodes: state.nodes.map((n) => ({ x: n.x, y: n.y, fixed: n.fixed })),
        springs: state.springs.map((sp) => ({ a: sp.a, b: sp.b })),
      });

    pushSnap(0);
    energies.push({ step: 0, e: computeEnergy(state, params).total });

    for (let step = 1; step <= TOTAL_STEPS; step++) {
      if (!state.exploded) {
        stepSimulation(state, params);
        if (state.exploded && explodedAt === null) explodedAt = step;
      }
      const e = state.exploded ? Number.NaN : computeEnergy(state, params).total;
      energies.push({ step, e });
      if (m.kind === 'forward') {
        if (!state.exploded && [7, 13, 18, 22].includes(step)) pushSnap(step);
      } else if (GHOST_STEPS.includes(step)) {
        pushSnap(step);
      }
    }
    return { ...m, snapshots, energies, explodedAt, omegaDt };
  });

  const W = 780;
  const H = 548;
  const colW = 232;
  const colGap = 16;
  const startX = 26;
  const stageTop = 80;
  const stageH = 268;

  const mapPt = (x: number, y: number, panelX: number) => ({
    x: panelX + ((x - 165) / 310) * colW,
    y: stageTop + ((y - 30) / 320) * stageH,
  });

  const clipsSvg = runs
    .map(
      (_, idx) =>
        `<clipPath id="ms-clip-${idx}"><rect x="${startX + idx * (colW + colGap)}" y="${stageTop}" width="${colW}" height="${stageH - 40}" rx="8"/></clipPath>`,
    )
    .join('\n');

  const panelsSvg = runs
    .map((run, idx) => {
      const px = startX + idx * (colW + colGap);
      const snaps = run.snapshots.slice(-5);
      const railY = mapPt(320, 56, px).y;

      const ghostsSvg = snaps
        .map((snap, si) => {
          const isLast = si === snaps.length - 1;
          const opacity = isLast ? 0.95 : 0.14 + si * 0.14;
          const sw = isLast ? 2.0 : 1.15;
          const edges = snap.springs
            .map((sp) => {
              const a = mapPt(snap.nodes[sp.a].x, snap.nodes[sp.a].y, px);
              const b = mapPt(snap.nodes[sp.b].x, snap.nodes[sp.b].y, px);
              return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${run.color}" stroke-width="${sw}" opacity="${opacity.toFixed(2)}" stroke-linecap="round"/>`;
            })
            .join('');
          const nodes = snap.nodes
            .map((n) => {
              const p = mapPt(n.x, n.y, px);
              return n.fixed
                ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${C.cardBg}" stroke="${C.text}" stroke-width="1.6"/>`
                : `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isLast ? 4 : 2.6}" fill="${run.color}" opacity="${opacity.toFixed(2)}"/>`;
            })
            .join('');
          return edges + nodes;
        })
        .join('\n');

      const badgeText =
        run.explodedAt !== null ? `第 ${run.explodedAt} 步发散失稳` : `稳定运行 ${TOTAL_STEPS} 步`;

      return `
        <g>
          <text x="${px + colW / 2}" y="${stageTop - 8}" text-anchor="middle" font-family="${C.fontSans}" font-size="13.5" font-weight="700" fill="${run.color}">${run.label}</text>
          <rect x="${px}" y="${stageTop}" width="${colW}" height="${stageH}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
          <g clip-path="url(#ms-clip-${idx})">
            <line x1="${px + 18}" y1="${railY.toFixed(1)}" x2="${px + colW - 18}" y2="${railY.toFixed(1)}" stroke="${C.muted}" stroke-width="1.4" stroke-dasharray="3 3"/>
            ${ghostsSvg}
          </g>
          <text x="${px + colW / 2}" y="${stageTop + stageH - 22}" text-anchor="middle" font-family="${C.fontSans}" font-size="11" font-weight="600" fill="${run.color}">${run.subtitle}</text>
          <text x="${px + colW / 2}" y="${stageTop + stageH - 7}" text-anchor="middle" font-family="${C.fontMono}" font-size="10" fill="${C.muted}">${badgeText}</text>
        </g>
      `;
    })
    .join('\n');

  const chartX = startX;
  const chartY = stageTop + stageH + 34;
  const chartW = colW * 3 + colGap * 2;
  const chartH = 128;
  const padL = 54;
  const padR = 18;
  const padT = 16;
  const padB = 22;

  const initE = runs[1].energies[0].e;
  const eMin = initE * 0.45;
  const eMax = initE * 1.65;
  const mapEx = (step: number) => chartX + padL + (step / TOTAL_STEPS) * (chartW - padL - padR);
  const mapEy = (e: number) => {
    const clamped = Math.max(eMin, Math.min(eMax, e));
    return chartY + padT + (1 - (clamped - eMin) / (eMax - eMin)) * (chartH - padT - padB);
  };

  const eLinesSvg = runs
    .map((run) => {
      const pts: string[] = [];
      for (const pt of run.energies) {
        if (!Number.isFinite(pt.e) || pt.e > eMax * 1.15) break;
        pts.push(
          `${pts.length === 0 ? 'M' : 'L'}${mapEx(pt.step).toFixed(1)},${mapEy(pt.e).toFixed(1)}`,
        );
      }
      return `<path d="${pts.join(' ')}" fill="none" stroke="${run.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('\n');

  const e0LineY = mapEy(initE);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>${clipsSvg}</defs>
  <rect width="${W}" height="${H}" fill="${C.paper}"/>
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="12" fill="${C.cardBg}" stroke="${C.border}" stroke-width="1.2"/>

  <text x="${startX}" y="40" font-family="${C.fontSans}" font-size="14.5" font-weight="700" fill="${C.text}">二维弹簧质点桁架多步频闪对比（k = ${baseParams.stiffness} N/m, Δt = ${baseParams.dt} s, ω<tspan baseline-shift="sub" font-size="10">max</tspan>Δt = ${runs[1].omegaDt.toFixed(2)}）</text>
  <text x="${W - startX}" y="40" text-anchor="end" font-family="${C.fontSans}" font-size="11.5" fill="${C.muted}">浅色 → 深色表示时间推进</text>

  ${panelsSvg}

  <text x="${chartX}" y="${chartY - 8}" font-family="${C.fontSans}" font-size="12" font-weight="700" fill="${C.text}">系统总机械能 E(t) 演化对比（Forward 迅速越界发散，Symplectic 有界振荡，Backward 单调耗散）</text>
  <rect x="${chartX}" y="${chartY}" width="${chartW}" height="${chartH}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
  <line x1="${chartX + padL}" y1="${e0LineY.toFixed(1)}" x2="${chartX + chartW - padR}" y2="${e0LineY.toFixed(1)}" stroke="${C.muted}" stroke-width="1.2" stroke-dasharray="4 4"/>
  <text x="${chartX + padL - 6}" y="${(e0LineY + 4).toFixed(1)}" text-anchor="end" font-family="${C.fontMono}" font-size="10.5" fill="${C.muted}">E₀</text>
  ${eLinesSvg}
  <text x="${chartX + chartW - padR}" y="${chartY + chartH - 6}" text-anchor="end" font-family="${C.fontSans}" font-size="10.5" fill="${C.muted}">时间步 n = 0 → ${TOTAL_STEPS}</text>
</svg>`;
}
