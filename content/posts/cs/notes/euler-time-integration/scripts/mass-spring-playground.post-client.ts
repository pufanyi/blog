import {
  addMassNode,
  computeEnergy,
  createPresetState,
  DEFAULT_PARAMS,
  estimateMaxOmega,
  type IntegratorKind,
  type PresetKind,
  type SimParams,
  type SimState,
  STAGE,
  springStrain,
  stepSimulation,
} from './mass-spring-model';

const SVG_NS = 'http://www.w3.org/2000/svg';

function bindMassSpringPlayground(root: HTMLElement): () => void {
  const view = root.ownerDocument.defaultView;
  if (!view) return () => undefined;

  const abort = new view.AbortController();
  const { signal } = abort;

  const controls = root.querySelector<HTMLElement>('[data-ms-controls]');
  const svg = root.querySelector<SVGSVGElement>('[data-ms-svg]');
  const springsLayer = root.querySelector<SVGGElement>('[data-ms-springs]');
  const nodesLayer = root.querySelector<SVGGElement>('[data-ms-nodes]');
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-ms-toggle]');
  const stepBtn = root.querySelector<HTMLButtonElement>('[data-ms-step]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-ms-reset]');
  const banner = root.querySelector<HTMLElement>('[data-ms-banner]');
  const bannerText = root.querySelector<HTMLElement>('[data-ms-banner-text]');
  const bannerReset = root.querySelector<HTMLButtonElement>('[data-ms-banner-reset]');
  const statusEl = root.querySelector<HTMLElement>('[data-ms-status]');

  const dtInput = root.querySelector<HTMLInputElement>('[data-ms-input="dt"]');
  const kInput = root.querySelector<HTMLInputElement>('[data-ms-input="stiffness"]');
  const dtOut = root.querySelector<HTMLOutputElement>('[data-ms-out="dt"]');
  const kOut = root.querySelector<HTMLOutputElement>('[data-ms-out="stiffness"]');

  const statStep = root.querySelector<HTMLElement>('[data-ms-stat="step"]');
  const statRatio = root.querySelector<HTMLElement>('[data-ms-stat="ratio"]');
  const statEnergy = root.querySelector<HTMLElement>('[data-ms-stat="energy"]');
  const statCount = root.querySelector<HTMLElement>('[data-ms-stat="count"]');

  if (
    !controls ||
    !svg ||
    !springsLayer ||
    !nodesLayer ||
    !toggleBtn ||
    !stepBtn ||
    !resetBtn ||
    !banner ||
    !bannerText ||
    !bannerReset ||
    !statusEl ||
    !dtInput ||
    !kInput ||
    !dtOut ||
    !kOut ||
    !statStep ||
    !statRatio ||
    !statEnergy ||
    !statCount
  ) {
    return () => undefined;
  }

  const integratorBtns = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-ms-integrator-btn]'),
  );
  const presetBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-ms-preset]'));

  const params: SimParams = { ...DEFAULT_PARAMS };
  let preset: PresetKind = 'truss';
  let state: SimState = createPresetState(preset, params);
  let running = false;
  let rafId = 0;
  let lastFrameTs = 0;
  let accumulator = 0;
  let dragNodeIdx = -1;
  let dragPointerId = -1;
  let cachedOmegaMax = estimateMaxOmega(state, params);

  const springEls: SVGLineElement[] = [];
  const nodeEls: SVGCircleElement[] = [];

  const syncSliderProgress = (input: HTMLInputElement) => {
    if (view.CSS?.supports?.('accent-color', 'auto')) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const pct = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--progress', `${pct.toFixed(1)}%`);
  };

  const rebuildDom = () => {
    springsLayer.textContent = '';
    nodesLayer.textContent = '';
    springEls.length = 0;
    nodeEls.length = 0;

    for (const spring of state.springs) {
      const line = root.ownerDocument.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'ms-play-spring');
      line.dataset['msSpring'] = `${spring.a}-${spring.b}`;
      springsLayer.appendChild(line);
      springEls.push(line);
    }

    for (let i = 0; i < state.nodes.length; i++) {
      const node = state.nodes[i];
      const circle = root.ownerDocument.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('class', node.fixed ? 'ms-play-node ms-play-node-fixed' : 'ms-play-node');
      circle.setAttribute('r', node.fixed ? '7' : '6.5');
      circle.dataset['msNode'] = String(i);
      nodesLayer.appendChild(circle);
      nodeEls.push(circle);
    }
    cachedOmegaMax = estimateMaxOmega(state, params);
  };

  const updateStatusText = () => {
    const ratio = cachedOmegaMax * params.dt;
    if (state.exploded) {
      statusEl.textContent =
        params.integrator === 'forward'
          ? 'Forward Euler 无条件失稳，系统能量指数发散导致网格爆炸。可重置后切换为 Symplectic 或 Backward Euler 对比。'
          : `步长越过辛欧拉临界值（ω_max Δt ≈ ${ratio.toFixed(2)} > 2），最高频模态失稳爆炸。减小 Δt、降低 k 或切到 Backward Euler 即可恢复稳定。`;
      return;
    }
    if (!running) {
      statusEl.textContent =
        '点击「开始仿真」启动演化；拖动自由质点施加扰动，或点击空白处添加新质点（自动连接邻近弹簧）。';
      return;
    }
    if (params.integrator === 'forward') {
      statusEl.textContent =
        'Forward Euler：单模态 |λ| = √(1 + ω²Δt²) > 1，相空间面积每步膨胀，很快会发散爆炸。';
    } else if (params.integrator === 'symplectic') {
      statusEl.textContent =
        ratio >= 2
          ? `Symplectic Euler：当前 ω_max Δt ≈ ${ratio.toFixed(2)} ≥ 2，最高频模态已越过稳定边界！`
          : `Symplectic Euler：ω_max Δt ≈ ${ratio.toFixed(2)} < 2，严格保辛，机械能在初值附近有界振荡。`;
    } else {
      statusEl.textContent =
        'Backward Euler（线性化隐式步）：无条件稳定，可承受极大 Δt 与刚度 k，但数值阻尼会逐渐耗散摆动能量。';
    }
  };

  const render = () => {
    for (let i = 0; i < state.springs.length; i++) {
      const s = state.springs[i];
      const na = state.nodes[s.a];
      const nb = state.nodes[s.b];
      const line = springEls[i];
      if (!line) continue;
      line.setAttribute('x1', na.x.toFixed(2));
      line.setAttribute('y1', na.y.toFixed(2));
      line.setAttribute('x2', nb.x.toFixed(2));
      line.setAttribute('y2', nb.y.toFixed(2));
      const strain = Math.min(1, Math.abs(springStrain(state, s)) * 3.2);
      line.style.setProperty('--strain', strain.toFixed(3));
    }

    for (let i = 0; i < state.nodes.length; i++) {
      const node = state.nodes[i];
      const circle = nodeEls[i];
      if (!circle) continue;
      circle.setAttribute('cx', node.x.toFixed(2));
      circle.setAttribute('cy', node.y.toFixed(2));
      circle.classList.toggle('is-dragging', i === dragNodeIdx);
    }

    const ratio = cachedOmegaMax * params.dt;
    const energy = computeEnergy(state, params);
    statStep.textContent = String(state.step);
    statRatio.textContent = ratio.toFixed(2);
    statRatio.classList.toggle('is-danger', ratio >= 2 && params.integrator !== 'backward');
    statEnergy.textContent = Number.isFinite(energy.total) ? `${energy.total.toFixed(1)} J` : '∞';
    statCount.textContent = String(state.nodes.length);

    banner.hidden = !state.exploded;
    if (state.exploded) {
      bannerText.textContent =
        params.integrator === 'forward'
          ? `Forward Euler 在第 ${state.step} 步发生数值爆炸`
          : `Symplectic Euler 在第 ${state.step} 步失稳爆炸（ω_max Δt ≈ ${ratio.toFixed(2)}）`;
    }

    root.dataset['msIntegrator'] = params.integrator;
    toggleBtn.textContent = running ? '暂停仿真' : '开始仿真';
    updateStatusText();
  };

  const stopLoop = () => {
    running = false;
    if (rafId) {
      view.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    toggleBtn.textContent = '开始仿真';
    updateStatusText();
  };

  const tick = (ts: number) => {
    if (!running) return;
    if (lastFrameTs === 0) lastFrameTs = ts;
    const elapsed = Math.min(0.05, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;
    accumulator += elapsed;

    // Advance up to 6 substeps per animation frame to match real-time dt smoothly
    let substeps = 0;
    const maxSubsteps = 6;
    while (accumulator >= params.dt && substeps < maxSubsteps && !state.exploded) {
      stepSimulation(state, params);
      accumulator -= params.dt;
      substeps += 1;
    }
    // Always advance at least 1 step when dt > 16ms so large-dt experiments respond immediately
    if (substeps === 0 && accumulator >= 0.016 && !state.exploded) {
      stepSimulation(state, params);
      accumulator = 0;
    }

    if (state.exploded) {
      stopLoop();
    }
    render();
    if (running) {
      rafId = view.requestAnimationFrame(tick);
    }
  };

  const startLoop = () => {
    if (state.exploded) {
      resetSimulation();
    }
    if (running) return;
    running = true;
    lastFrameTs = 0;
    accumulator = 0;
    render();
    rafId = view.requestAnimationFrame(tick);
  };

  const resetSimulation = () => {
    stopLoop();
    dragNodeIdx = -1;
    state = createPresetState(preset, params);
    rebuildDom();
    render();
  };

  const toStageCoords = (event: PointerEvent): { x: number; y: number } | null => {
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
    };
  };

  const findNearestFreeNode = (x: number, y: number): number => {
    let best = -1;
    let bestDist = 20;
    for (let i = 0; i < state.nodes.length; i++) {
      if (state.nodes[i].fixed) continue;
      const dist = Math.hypot(state.nodes[i].x - x, state.nodes[i].y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  // Wire controls
  for (const btn of integratorBtns) {
    btn.addEventListener(
      'click',
      () => {
        const next = btn.dataset['msIntegratorBtn'] as IntegratorKind | undefined;
        if (!next) return;
        params.integrator = next;
        for (const other of integratorBtns) {
          other.setAttribute('aria-pressed', String(other === btn));
        }
        if (state.exploded) {
          resetSimulation();
        } else {
          render();
        }
      },
      { signal },
    );
  }

  for (const btn of presetBtns) {
    btn.addEventListener(
      'click',
      () => {
        const next = btn.dataset['msPreset'] as PresetKind | undefined;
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
      if (state.exploded) resetSimulation();
      stepSimulation(state, params);
      render();
    },
    { signal },
  );

  resetBtn.addEventListener('click', resetSimulation, { signal });
  bannerReset.addEventListener('click', resetSimulation, { signal });

  dtInput.addEventListener(
    'input',
    () => {
      const ms = Number(dtInput.value);
      params.dt = ms / 1000;
      dtOut.value = `${ms} ms`;
      syncSliderProgress(dtInput);
      render();
    },
    { signal },
  );

  kInput.addEventListener(
    'input',
    () => {
      params.stiffness = Number(kInput.value);
      kOut.value = `${params.stiffness} N/m`;
      syncSliderProgress(kInput);
      cachedOmegaMax = estimateMaxOmega(state, params);
      render();
    },
    { signal },
  );

  // Pointer interaction: drag free mass or click empty space to add a new mass
  svg.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0 || state.exploded) return;
      const pt = toStageCoords(event);
      if (!pt) return;
      const hit = findNearestFreeNode(pt.x, pt.y);
      if (hit >= 0) {
        event.preventDefault();
        dragNodeIdx = hit;
        dragPointerId = event.pointerId;
        svg.setPointerCapture(event.pointerId);
        state.nodes[hit].x = pt.x;
        state.nodes[hit].y = pt.y;
        state.nodes[hit].vx = 0;
        state.nodes[hit].vy = 0;
        render();
      } else if (addMassNode(state, pt.x, pt.y)) {
        rebuildDom();
        render();
      }
    },
    { signal },
  );

  svg.addEventListener(
    'pointermove',
    (event) => {
      if (dragNodeIdx < 0 || event.pointerId !== dragPointerId) return;
      const pt = toStageCoords(event);
      if (!pt) return;
      const node = state.nodes[dragNodeIdx];
      node.x = Math.max(STAGE.padding, Math.min(STAGE.width - STAGE.padding, pt.x));
      node.y = Math.max(STAGE.padding, Math.min(STAGE.height - STAGE.padding, pt.y));
      node.vx = 0;
      node.vy = 0;
      render();
    },
    { signal },
  );

  const releaseDrag = (event: PointerEvent) => {
    if (dragNodeIdx < 0 || event.pointerId !== dragPointerId) return;
    if (svg.hasPointerCapture(dragPointerId)) {
      svg.releasePointerCapture(dragPointerId);
    }
    dragNodeIdx = -1;
    dragPointerId = -1;
    render();
  };

  svg.addEventListener('pointerup', releaseDrag, { signal });
  svg.addEventListener('pointercancel', releaseDrag, { signal });

  // Pause automatically when hidden or scrolled out of viewport
  root.ownerDocument.addEventListener(
    'visibilitychange',
    () => {
      if (root.ownerDocument.hidden && running) stopLoop();
    },
    { signal },
  );

  let observer: IntersectionObserver | null = null;
  if ('IntersectionObserver' in view) {
    observer = new view.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting && running) stopLoop();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(root);
  }

  // Reveal interactive controls and sync initial state
  controls.hidden = false;
  syncSliderProgress(dtInput);
  syncSliderProgress(kInput);
  rebuildDom();
  render();
  root.dataset['msReady'] = 'true';

  return () => {
    stopLoop();
    observer?.disconnect();
    abort.abort();
  };
}

export function enhancePost(container: HTMLElement): () => void {
  const cleanups: (() => void)[] = [];
  for (const root of container.querySelectorAll<HTMLElement>('[data-ms-playground]')) {
    cleanups.push(bindMassSpringPlayground(root));
  }
  return () => {
    for (const fn of cleanups) fn();
  };
}
