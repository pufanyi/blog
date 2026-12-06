import {
  buildEllipsePath,
  buildEnergyPath,
  buildTrailPath,
  computeEnergyChartRange,
  createKeplerState,
  createPreviewKeplerState,
  DEFAULT_KEPLER_PARAMS,
  ENERGY_CHART,
  energyToChartY,
  INITIAL_PREVIEW_STEPS,
  KEPLER_ORDER,
  type KeplerIntegrator,
  type KeplerParams,
  type KeplerSimState,
  ORBIT_STAGE,
  sampleAnalyticalEllipse,
  stageToWorld,
  stepKeplerState,
  type Vec2,
  worldToStage,
} from './kepler-orbit-model';

const PLAY_ICON = 'M3.2 2.2 11.6 7 3.2 11.8Z';
const PAUSE_ICON = 'M3.2 2.4h2.6v9.2H3.2ZM8.2 2.4h2.6v9.2H8.2Z';
const VEL_DISPLAY_SCALE = 0.85;

function bindKeplerPlayground(root: HTMLElement): () => void {
  const view = root.ownerDocument.defaultView;
  if (!view) return () => undefined;

  const abort = new view.AbortController();
  const { signal } = abort;

  const controls = root.querySelector<HTMLElement>('[data-kp-controls]');
  const dockWrap = root.querySelector<HTMLElement>('[data-kp-dock]');
  const footer = root.querySelector<HTMLElement>('[data-kp-footer]');
  const svg = root.querySelector<SVGSVGElement>('[data-kp-svg]');
  const refEllipse = root.querySelector<SVGPathElement>('[data-kp-ref-ellipse]');
  const velGroup = root.querySelector<SVGGElement>('[data-kp-vel-group]');
  const velLine = root.querySelector<SVGLineElement>('[data-kp-vel-line]');
  const velHandle = root.querySelector<SVGCircleElement>('[data-kp-vel-handle]');

  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-kp-toggle]');
  const toggleLabel = root.querySelector<HTMLElement>('[data-kp-toggle-label]');
  const toggleIcon = root.querySelector<SVGPathElement>('[data-kp-toggle-icon]');
  const stepBtn = root.querySelector<HTMLButtonElement>('[data-kp-step]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-kp-reset]');
  const statusEl = root.querySelector<HTMLElement>('[data-kp-status]');

  const dtInput = root.querySelector<HTMLInputElement>('[data-kp-input="dt"]');
  const eccInput = root.querySelector<HTMLInputElement>('[data-kp-input="ecc"]');
  const dtOut = root.querySelector<HTMLOutputElement>('[data-kp-out="dt"]');
  const eccOut = root.querySelector<HTMLOutputElement>('[data-kp-out="ecc"]');

  const statOrbits = root.querySelector<HTMLElement>('[data-kp-stat="orbits"]');
  const statE0 = root.querySelector<HTMLElement>('[data-kp-stat="e0"]');
  const statStep = root.querySelector<HTMLElement>('[data-kp-stat="step"]');

  const energyRef = root.querySelector<SVGLineElement>('[data-kp-energy-ref]');
  const energyMax = root.querySelector<SVGTextElement>('[data-kp-energy-max]');
  const energyE0 = root.querySelector<SVGTextElement>('[data-kp-energy-e0]');
  const energyMin = root.querySelector<SVGTextElement>('[data-kp-energy-min]');

  if (
    !controls ||
    !dockWrap ||
    !footer ||
    !svg ||
    !refEllipse ||
    !velGroup ||
    !velLine ||
    !velHandle ||
    !toggleBtn ||
    !toggleLabel ||
    !toggleIcon ||
    !stepBtn ||
    !resetBtn ||
    !statusEl ||
    !dtInput ||
    !eccInput ||
    !dtOut ||
    !eccOut ||
    !statOrbits ||
    !statE0 ||
    !statStep ||
    !energyRef ||
    !energyMax ||
    !energyE0 ||
    !energyMin
  ) {
    return () => undefined;
  }

  const trackBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-kp-track-btn]'));
  const presetBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-kp-preset]'));

  const trailEls = new Map<KeplerIntegrator, SVGPathElement>();
  const bodyEls = new Map<KeplerIntegrator, SVGGElement>();
  const epathEls = new Map<KeplerIntegrator, SVGPathElement>();
  const deltaWrapEls = new Map<KeplerIntegrator, HTMLElement>();
  const deltaValEls = new Map<KeplerIntegrator, HTMLElement>();

  for (const kind of KEPLER_ORDER) {
    const trail = root.querySelector<SVGPathElement>(`[data-kp-trail="${kind}"]`);
    const body = root.querySelector<SVGGElement>(`[data-kp-body="${kind}"]`);
    const epath = root.querySelector<SVGPathElement>(`[data-kp-epath="${kind}"]`);
    const deltaWrap = root.querySelector<HTMLElement>(`[data-kp-delta="${kind}"]`);
    const deltaVal = root.querySelector<HTMLElement>(`[data-kp-delta-val="${kind}"]`);
    if (trail) trailEls.set(kind, trail);
    if (body) bodyEls.set(kind, body);
    if (epath) epathEls.set(kind, epath);
    if (deltaWrap) deltaWrapEls.set(kind, deltaWrap);
    if (deltaVal) deltaValEls.set(kind, deltaVal);
  }

  const params: KeplerParams = { ...DEFAULT_KEPLER_PARAMS };
  const visible = new Set<KeplerIntegrator>(['forward', 'symplectic', 'backward']);
  let customLaunch: { pos: Vec2; vel: Vec2 } | undefined;
  let state: KeplerSimState = createPreviewKeplerState(params, INITIAL_PREVIEW_STEPS);
  let running = false;
  let rafId = 0;
  let lastFrameTs = 0;
  let accumulator = 0;
  let draggingVel = false;
  let dragPointerId = -1;

  const syncSliderProgress = (input: HTMLInputElement) => {
    if (view.CSS?.supports?.('accent-color', 'auto')) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const pct = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--progress', `${pct.toFixed(1)}%`);
  };

  const formatDelta = (track: KeplerSimState['tracks'][KeplerIntegrator]): string => {
    if (track.status === 'escaped') return '逃逸';
    if (track.status === 'crashed') return '坠毁';
    const dH = track.energy - state.initialEnergy;
    if (!Number.isFinite(dH)) return '∞';
    return `${dH >= 0 ? '+' : ''}${dH.toFixed(2)}`;
  };

  const updateStatusText = () => {
    const notes: string[] = [];
    if (visible.has('forward') && state.tracks.forward.status === 'escaped') {
      notes.push(`Forward Euler 在第 ${state.tracks.forward.statusStep} 步逃逸`);
    }
    if (visible.has('backward') && state.tracks.backward.status === 'crashed') {
      notes.push(`Backward Euler 在第 ${state.tracks.backward.statusStep} 步坠入恒星`);
    }
    if (state.step === 0) {
      statusEl.textContent =
        '处于初始时刻 n = 0：可拖动行星上的白色速度手柄自定义发射速度，或点击「开始」运行。';
      return;
    }
    if (notes.length > 0) {
      statusEl.textContent = `${notes.join('；')}；Symplectic Euler 仍保持能量有界振荡。`;
      return;
    }
    statusEl.textContent = running
      ? '实时积分中：对比四条轨道的长期稳定性与下方 H(t) 能量漂移。'
      : '已暂停：点击「继续」观察长期进动，或点击「重置」回到 n = 0 拖动发射速度。';
  };

  const render = () => {
    const ellipsePts = sampleAnalyticalEllipse(state.initialPos, state.initialVel, params.mu);
    refEllipse.setAttribute('d', buildEllipsePath(ellipsePts));

    const chartRange = computeEnergyChartRange(state, visible);
    const e0Y = energyToChartY(state.initialEnergy, chartRange);
    energyRef.setAttribute('y1', e0Y.toFixed(1));
    energyRef.setAttribute('y2', e0Y.toFixed(1));
    energyMax.textContent = chartRange.eMax.toFixed(1);
    energyMin.textContent = chartRange.eMin.toFixed(1);
    energyE0.setAttribute('y', Math.min(ENERGY_CHART.height - 6, Math.max(12, e0Y + 3)).toFixed(1));

    for (const kind of KEPLER_ORDER) {
      const show = visible.has(kind);
      const track = state.tracks[kind];
      const trail = trailEls.get(kind);
      const body = bodyEls.get(kind);
      const epath = epathEls.get(kind);
      const deltaWrap = deltaWrapEls.get(kind);
      const deltaVal = deltaValEls.get(kind);

      if (trail) {
        trail.classList.toggle('is-hidden', !show);
        if (show) trail.setAttribute('d', buildTrailPath(track.trail));
      }
      if (body) {
        body.classList.toggle('is-hidden', !show || track.status === 'escaped');
        if (show && track.status !== 'escaped') {
          const pt = worldToStage(track.x, track.y);
          body.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        }
      }
      if (epath) {
        epath.classList.toggle('is-hidden', !show);
        if (show) epath.setAttribute('d', buildEnergyPath(track.trail, chartRange));
      }
      if (deltaWrap) deltaWrap.hidden = !show;
      if (deltaVal && show) deltaVal.textContent = formatDelta(track);
    }

    const showVelHandle = state.step === 0 && !running;
    velGroup.classList.toggle('is-hidden', !showVelHandle);
    if (showVelHandle) {
      const p0 = worldToStage(state.initialPos.x, state.initialPos.y);
      const tip = worldToStage(
        state.initialPos.x + state.initialVel.x * VEL_DISPLAY_SCALE,
        state.initialPos.y + state.initialVel.y * VEL_DISPLAY_SCALE,
      );
      velLine.setAttribute('x1', p0.x.toFixed(1));
      velLine.setAttribute('y1', p0.y.toFixed(1));
      velLine.setAttribute('x2', tip.x.toFixed(1));
      velLine.setAttribute('y2', tip.y.toFixed(1));
      velHandle.setAttribute('cx', tip.x.toFixed(1));
      velHandle.setAttribute('cy', tip.y.toFixed(1));
      velHandle.classList.toggle('is-dragging', draggingVel);
    }

    statOrbits.textContent = (state.time / (Math.PI * 2)).toFixed(2);
    statE0.textContent = Number.isFinite(state.initialEnergy)
      ? state.initialEnergy.toFixed(2)
      : '∞';
    statStep.textContent = String(state.step);

    toggleLabel.textContent = running ? '暂停' : state.step > 0 ? '继续' : '开始';
    toggleIcon.setAttribute('d', running ? PAUSE_ICON : PLAY_ICON);
    updateStatusText();
  };

  const stopLoop = () => {
    running = false;
    if (rafId) {
      view.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    toggleLabel.textContent = state.step > 0 ? '继续' : '开始';
    toggleIcon.setAttribute('d', PLAY_ICON);
    updateStatusText();
  };

  const hasActiveVisibleTrack = () => {
    for (const kind of visible) {
      if (state.tracks[kind].status === 'active') return true;
    }
    return false;
  };

  const tick = (ts: number) => {
    if (!running) return;
    if (lastFrameTs === 0) lastFrameTs = ts;
    const elapsed = Math.min(0.05, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;
    // Run at ~2.8 rad/s (about one full orbit every ~2.2 seconds)
    accumulator += elapsed * 2.8;

    let substeps = 0;
    while (accumulator >= params.dt && substeps < 6 && hasActiveVisibleTrack()) {
      stepKeplerState(state, params);
      accumulator -= params.dt;
      substeps += 1;
    }

    if (!hasActiveVisibleTrack()) stopLoop();
    render();
    if (running) {
      rafId = view.requestAnimationFrame(tick);
    }
  };

  const startLoop = () => {
    if (!hasActiveVisibleTrack()) {
      state = createKeplerState(params, customLaunch);
    }
    if (running) return;
    running = true;
    lastFrameTs = 0;
    accumulator = 0;
    render();
    rafId = view.requestAnimationFrame(tick);
  };

  const resetToOrigin = () => {
    stopLoop();
    state = createKeplerState(params, customLaunch);
    render();
  };

  const syncPresetButtons = (ecc: number) => {
    for (const btn of presetBtns) {
      const val = Number(btn.dataset['kpPreset']);
      const matched = !customLaunch && Math.abs(val - ecc) < 0.005;
      btn.setAttribute('aria-pressed', String(matched));
    }
  };

  const toStageCoords = (event: PointerEvent): Vec2 | null => {
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * ORBIT_STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * ORBIT_STAGE.height,
    };
  };

  for (const btn of trackBtns) {
    btn.addEventListener(
      'click',
      () => {
        const kind = btn.dataset['kpTrackBtn'] as KeplerIntegrator | undefined;
        if (!kind) return;
        if (visible.has(kind)) {
          if (visible.size <= 1) return;
          visible.delete(kind);
          btn.setAttribute('aria-pressed', 'false');
        } else {
          visible.add(kind);
          btn.setAttribute('aria-pressed', 'true');
        }
        render();
      },
      { signal },
    );
  }

  for (const btn of presetBtns) {
    btn.addEventListener(
      'click',
      () => {
        const ecc = Number(btn.dataset['kpPreset']);
        if (!Number.isFinite(ecc)) return;
        customLaunch = undefined;
        params.eccentricity = ecc;
        eccInput.value = ecc.toFixed(2);
        eccOut.value = ecc.toFixed(2);
        syncSliderProgress(eccInput);
        syncPresetButtons(ecc);
        resetToOrigin();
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
      stepKeplerState(state, params);
      render();
    },
    { signal },
  );

  resetBtn.addEventListener('click', resetToOrigin, { signal });

  dtInput.addEventListener(
    'input',
    () => {
      params.dt = Number(dtInput.value);
      dtOut.value = params.dt.toFixed(3);
      syncSliderProgress(dtInput);
      if (state.step === 0) render();
    },
    { signal },
  );

  eccInput.addEventListener(
    'input',
    () => {
      customLaunch = undefined;
      params.eccentricity = Number(eccInput.value);
      eccOut.value = params.eccentricity.toFixed(2);
      syncSliderProgress(eccInput);
      syncPresetButtons(params.eccentricity);
      resetToOrigin();
    },
    { signal },
  );

  velHandle.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0 || state.step !== 0 || running) return;
      event.preventDefault();
      draggingVel = true;
      dragPointerId = event.pointerId;
      svg.setPointerCapture(event.pointerId);
      render();
    },
    { signal },
  );

  svg.addEventListener(
    'pointermove',
    (event) => {
      if (!draggingVel || event.pointerId !== dragPointerId) return;
      const pt = toStageCoords(event);
      if (!pt) return;
      const world = stageToWorld(pt.x, pt.y);
      const vx = Math.max(-1.6, Math.min(1.6, (world.x - state.initialPos.x) / VEL_DISPLAY_SCALE));
      const vy = Math.max(-1.6, Math.min(1.6, (world.y - state.initialPos.y) / VEL_DISPLAY_SCALE));
      customLaunch = { pos: { ...state.initialPos }, vel: { x: vx, y: vy } };
      state = createKeplerState(params, customLaunch);
      syncPresetButtons(-1);
      render();
    },
    { signal },
  );

  const releaseDrag = (event: PointerEvent) => {
    if (!draggingVel || event.pointerId !== dragPointerId) return;
    if (svg.hasPointerCapture(dragPointerId)) {
      svg.releasePointerCapture(dragPointerId);
    }
    draggingVel = false;
    dragPointerId = -1;
    render();
  };

  svg.addEventListener('pointerup', releaseDrag, { signal });
  svg.addEventListener('pointercancel', releaseDrag, { signal });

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

  controls.hidden = false;
  dockWrap.hidden = false;
  footer.hidden = false;
  syncSliderProgress(dtInput);
  syncSliderProgress(eccInput);
  render();
  root.dataset['kpReady'] = 'true';

  return () => {
    stopLoop();
    observer?.disconnect();
    abort.abort();
  };
}

export function enhancePost(container: HTMLElement): () => void {
  const cleanups: (() => void)[] = [];
  for (const root of container.querySelectorAll<HTMLElement>('[data-kp-playground]')) {
    cleanups.push(bindKeplerPlayground(root));
  }
  return () => {
    for (const fn of cleanups) fn();
  };
}
