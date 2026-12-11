import { drawSphCanvas, readThemePalette } from './sph-canvas-renderer';
import {
  createSphState,
  DEFAULT_SPH_PARAMS,
  estimateCourantNumber,
  type SphPointerTool,
  type SphPresetKind,
  type SphSimParams,
  type SphSimState,
  type SphSolverKind,
  stepSphSimulation,
  TANK,
} from './sph-fluid-model';

const PLAY_ICON = 'M3.2 2.2 11.6 7 3.2 11.8Z';
const PAUSE_ICON = 'M3.2 2.4h2.6v9.2H3.2ZM8.2 2.4h2.6v9.2H8.2Z';

function bindSphPlayground(root: HTMLElement): () => void {
  const view = root.ownerDocument.defaultView;
  if (!view) return () => undefined;

  const abort = new view.AbortController();
  const { signal } = abort;

  const controls = root.querySelector<HTMLElement>('[data-sph-controls]');
  const dockWrap = root.querySelector<HTMLElement>('[data-sph-dock]');
  const footer = root.querySelector<HTMLElement>('[data-sph-footer]');
  const staticSvg = root.querySelector<SVGSVGElement>('[data-sph-static-svg]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-sph-canvas]');
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-sph-toggle]');
  const toggleLabel = root.querySelector<HTMLElement>('[data-sph-toggle-label]');
  const toggleIcon = root.querySelector<SVGPathElement>('[data-sph-toggle-icon]');
  const stepBtn = root.querySelector<HTMLButtonElement>('[data-sph-step]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-sph-reset]');
  const gridToggleBtn = root.querySelector<HTMLButtonElement>('[data-sph-grid-toggle]');
  const banner = root.querySelector<HTMLElement>('[data-sph-banner]');
  const bannerText = root.querySelector<HTMLElement>('[data-sph-banner-text]');
  const statusEl = root.querySelector<HTMLElement>('[data-sph-status]');

  const dtInput = root.querySelector<HTMLInputElement>('[data-sph-input="dt"]');
  const bInput = root.querySelector<HTMLInputElement>('[data-sph-input="stiffness"]');
  const bLabel = root.querySelector<HTMLElement>('[data-sph-b-label]');
  const dtOut = root.querySelector<HTMLOutputElement>('[data-sph-out="dt"]');
  const bOut = root.querySelector<HTMLOutputElement>('[data-sph-out="stiffness"]');

  const statCfl = root.querySelector<HTMLElement>('[data-sph-stat="cfl"]');
  const statRho = root.querySelector<HTMLElement>('[data-sph-stat="rho"]');
  const statStep = root.querySelector<HTMLElement>('[data-sph-stat="step"]');
  const gaugeFill = root.querySelector<HTMLElement>('[data-sph-gauge]');

  if (
    !controls ||
    !dockWrap ||
    !footer ||
    !staticSvg ||
    !canvas ||
    !toggleBtn ||
    !toggleLabel ||
    !toggleIcon ||
    !stepBtn ||
    !resetBtn ||
    !gridToggleBtn ||
    !banner ||
    !bannerText ||
    !statusEl ||
    !dtInput ||
    !bInput ||
    !bLabel ||
    !dtOut ||
    !bOut ||
    !statCfl ||
    !statRho ||
    !statStep ||
    !gaugeFill
  ) {
    return () => undefined;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => undefined;

  const solverBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sph-solver-btn]'));
  const presetBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sph-preset]'));

  const params: SphSimParams = { ...DEFAULT_SPH_PARAMS };
  let preset: SphPresetKind = 'dam';
  let state: SphSimState = createSphState(preset, params);
  let palette = readThemePalette(root, view);
  let running = false;
  let rafId = 0;
  let lastTs = 0;
  let accumulator = 0;
  let activePointerId = -1;
  const pointerTool: SphPointerTool = { active: false, xM: 0, yM: 0, vxM: 0, vyM: 0 };

  const syncSliderVars = (input: HTMLInputElement) => {
    input.style.setProperty('--attr-min', input.min || '0');
    input.style.setProperty('--attr-max', input.max || '100');
    input.style.setProperty('--control-value', input.value);
  };

  const syncSecondarySliderMode = () => {
    if (params.solver === 'wcsph') {
      bLabel.textContent = '状态方程刚度 B';
      bInput.min = '2';
      bInput.max = '60';
      bInput.step = '2';
      const kPa = Math.round(params.bulkModulus / 1000);
      bInput.value = String(kPa);
      bInput.setAttribute('aria-valuetext', `${kPa} 千帕`);
      bOut.value = `${kPa} kPa`;
    } else {
      bLabel.textContent = 'PBF 约束投影迭代次数';
      bInput.min = '1';
      bInput.max = '8';
      bInput.step = '1';
      bInput.value = String(params.pbfIterations);
      bInput.setAttribute('aria-valuetext', `${params.pbfIterations} 次迭代`);
      bOut.value = `${params.pbfIterations} iters`;
    }
    syncSliderVars(bInput);
  };

  const updateStatusText = (cfl: number) => {
    if (state.exploded) {
      statusEl.textContent = `WCSPH 显式积分在第 ${state.step} 步发生压强过冲爆炸（CFL ≈ ${cfl.toFixed(2)}）。减小 Δt / B 或切换到 PBF 即可在相同步长下稳定运行。`;
      return;
    }
    if (!running) {
      statusEl.textContent =
        '点击「开始」运行模拟；在画布内按住拖动可搅动水流，开启「网格 h̄」可查看均匀体素邻域分桶。';
      return;
    }
    if (params.solver === 'wcsph') {
      statusEl.textContent =
        cfl > 0.65
          ? `WCSPH：声速主导 CFL ≈ ${cfl.toFixed(2)} 偏高，继续调大 Δt 或 B 极易触发显式失稳。`
          : `WCSPH：Tait 状态方程显式排斥（CFL ≈ ${cfl.toFixed(2)}），调低 B 可观察到底部水层明显压缩。`;
    } else {
      statusEl.textContent = `PBF：通过 ${params.pbfIterations} 轮局部位置密度约束投影直接消除压缩，大步长下依然稳定。`;
    }
  };

  const draw = () => {
    drawSphCanvas(ctx, canvas, view, state, params, palette, pointerTool);
  };

  const renderUi = () => {
    draw();

    const cfl = estimateCourantNumber(state, params);
    const danger = params.solver === 'wcsph' && (cfl > 0.72 || state.exploded);

    statCfl.textContent = Number.isFinite(cfl) ? cfl.toFixed(2) : '∞';
    statCfl.classList.toggle('is-danger', danger);
    gaugeFill.style.width = `${Math.min(100, ((Number.isFinite(cfl) ? cfl : 1) / 0.8) * 100).toFixed(1)}%`;
    gaugeFill.classList.toggle('is-danger', danger);
    statRho.textContent = Number.isFinite(state.maxRhoRatio) ? state.maxRhoRatio.toFixed(2) : '∞';
    statStep.textContent = String(state.step);

    banner.hidden = !state.exploded;
    if (state.exploded) {
      bannerText.textContent = `WCSPH 在第 ${state.step} 步失稳爆炸（CFL ≈ ${cfl.toFixed(2)}）`;
    }

    root.dataset['sphSolver'] = params.solver;
    toggleLabel.textContent = running ? '暂停' : '开始';
    toggleIcon.setAttribute('d', running ? PAUSE_ICON : PLAY_ICON);
    updateStatusText(cfl);
  };

  const stopLoop = () => {
    running = false;
    if (rafId) {
      view.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    toggleLabel.textContent = '开始';
    toggleIcon.setAttribute('d', PLAY_ICON);
    updateStatusText(estimateCourantNumber(state, params));
  };

  const tick = (ts: number) => {
    if (!running) return;
    if (lastTs === 0) lastTs = ts;
    const reducedMotion = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const simScale = reducedMotion ? 0.5 : 1;
    const elapsed = Math.min(0.032, ((ts - lastTs) / 1000) * simScale);
    lastTs = ts;
    accumulator += elapsed;

    let substeps = 0;
    const maxSubsteps = 18;
    while (accumulator >= params.dt && substeps < maxSubsteps && !state.exploded) {
      stepSphSimulation(state, params, pointerTool);
      accumulator -= params.dt;
      substeps += 1;
    }
    if (substeps === maxSubsteps) {
      accumulator = 0;
    }

    if (state.exploded) stopLoop();
    renderUi();
    if (running) {
      rafId = view.requestAnimationFrame(tick);
    }
  };

  const resetSimulation = () => {
    stopLoop();
    pointerTool.active = false;
    state = createSphState(preset, params);
    renderUi();
  };

  const startLoop = () => {
    if (state.exploded) {
      state = createSphState(preset, params);
    }
    if (running) return;
    palette = readThemePalette(root, view);
    running = true;
    lastTs = 0;
    accumulator = 0;
    renderUi();
    rafId = view.requestAnimationFrame(tick);
  };

  for (const btn of solverBtns) {
    btn.addEventListener(
      'click',
      () => {
        const next = btn.dataset['sphSolverBtn'] as SphSolverKind | undefined;
        if (!next || next === params.solver) return;
        params.solver = next;
        for (const other of solverBtns) {
          other.setAttribute('aria-pressed', String(other === btn));
        }
        syncSecondarySliderMode();
        if (state.exploded) resetSimulation();
        else renderUi();
      },
      { signal },
    );
  }

  for (const btn of presetBtns) {
    btn.addEventListener(
      'click',
      () => {
        const next = btn.dataset['sphPreset'] as SphPresetKind | undefined;
        if (!next) return;
        preset = next;
        for (const other of presetBtns) {
          other.setAttribute('aria-pressed', String(other === btn));
        }
        resetSimulation();
      },
      { signal },
    );
  }

  gridToggleBtn.addEventListener(
    'click',
    () => {
      params.showGrid = !params.showGrid;
      gridToggleBtn.setAttribute('aria-pressed', String(params.showGrid));
      renderUi();
    },
    { signal },
  );

  toggleBtn.addEventListener(
    'click',
    () => {
      if (running) stopLoop();
      else startLoop();
    },
    { signal },
  );

  stepBtn.addEventListener(
    'click',
    () => {
      if (running) stopLoop();
      if (state.exploded) state = createSphState(preset, params);
      stepSphSimulation(state, params);
      renderUi();
    },
    { signal },
  );

  resetBtn.addEventListener('click', resetSimulation, { signal });

  dtInput.addEventListener(
    'input',
    () => {
      const ms = Number(dtInput.value);
      params.dt = ms / 1000;
      const formatted = ms.toFixed(1);
      dtOut.value = `${formatted} ms`;
      dtInput.setAttribute('aria-valuetext', `${formatted} 毫秒`);
      syncSliderVars(dtInput);
      renderUi();
    },
    { signal },
  );

  bInput.addEventListener(
    'input',
    () => {
      const val = Number(bInput.value);
      if (params.solver === 'wcsph') {
        params.bulkModulus = val * 1000;
        bOut.value = `${val} kPa`;
        bInput.setAttribute('aria-valuetext', `${val} 千帕`);
      } else {
        params.pbfIterations = Math.round(val);
        bOut.value = `${params.pbfIterations} iters`;
        bInput.setAttribute('aria-valuetext', `${params.pbfIterations} 次迭代`);
      }
      syncSliderVars(bInput);
      renderUi();
    },
    { signal },
  );

  const toWorld = (ev: PointerEvent): { xM: number; yM: number } | null => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const xM = ((ev.clientX - rect.left) / rect.width) * TANK.widthM;
    const yM = (1 - (ev.clientY - rect.top) / rect.height) * TANK.heightM;
    return { xM, yM };
  };

  canvas.addEventListener(
    'pointerdown',
    (ev) => {
      if (!ev.isPrimary || ev.button !== 0 || state.exploded) return;
      const pt = toWorld(ev);
      if (!pt) return;
      activePointerId = ev.pointerId;
      canvas.setPointerCapture(ev.pointerId);
      pointerTool.active = true;
      pointerTool.xM = pt.xM;
      pointerTool.yM = pt.yM;
      pointerTool.vxM = 0;
      pointerTool.vyM = 0;
      if (!running) renderUi();
    },
    { signal },
  );

  canvas.addEventListener(
    'pointermove',
    (ev) => {
      if (!pointerTool.active || ev.pointerId !== activePointerId) return;
      const pt = toWorld(ev);
      if (!pt) return;
      pointerTool.vxM = Math.max(-5, Math.min(5, (pt.xM - pointerTool.xM) * 28));
      pointerTool.vyM = Math.max(-5, Math.min(5, (pt.yM - pointerTool.yM) * 28));
      pointerTool.xM = pt.xM;
      pointerTool.yM = pt.yM;
      if (!running) renderUi();
    },
    { signal },
  );

  const endPointer = (ev: PointerEvent) => {
    if (ev.pointerId !== activePointerId) return;
    if (canvas.hasPointerCapture(activePointerId)) {
      canvas.releasePointerCapture(activePointerId);
    }
    activePointerId = -1;
    pointerTool.active = false;
    pointerTool.vxM = 0;
    pointerTool.vyM = 0;
    if (!running) renderUi();
  };

  canvas.addEventListener('pointerup', endPointer, { signal });
  canvas.addEventListener('pointercancel', endPointer, { signal });

  root.ownerDocument.addEventListener(
    'visibilitychange',
    () => {
      if (root.ownerDocument.hidden && running) stopLoop();
    },
    { signal },
  );

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in view) {
    io = new view.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting && running) stopLoop();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(root);
  }

  let ro: ResizeObserver | null = null;
  if ('ResizeObserver' in view) {
    ro = new view.ResizeObserver(() => {
      palette = readThemePalette(root, view);
      draw();
    });
    ro.observe(canvas);
  }

  let themeObserver: MutationObserver | null = null;
  if ('MutationObserver' in view) {
    themeObserver = new view.MutationObserver(() => {
      palette = readThemePalette(root, view);
      draw();
    });
    themeObserver.observe(root.ownerDocument.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  staticSvg.setAttribute('hidden', '');
  canvas.hidden = false;
  controls.hidden = false;
  dockWrap.hidden = false;
  footer.hidden = false;
  syncSliderVars(dtInput);
  syncSecondarySliderMode();
  renderUi();
  root.dataset['sphReady'] = 'true';

  return () => {
    stopLoop();
    io?.disconnect();
    ro?.disconnect();
    themeObserver?.disconnect();
    abort.abort();
  };
}

export function enhancePost(container: HTMLElement): () => void {
  const cleanups: (() => void)[] = [];
  for (const root of container.querySelectorAll<HTMLElement>('[data-sph-playground]')) {
    cleanups.push(bindSphPlayground(root));
  }
  return () => {
    for (const fn of cleanups) fn();
  };
}
