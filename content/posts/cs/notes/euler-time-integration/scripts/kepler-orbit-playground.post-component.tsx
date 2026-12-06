import {
  buildEllipsePath,
  buildEnergyPath,
  buildTrailPath,
  computeEnergyChartRange,
  createPreviewKeplerState,
  DEFAULT_KEPLER_PARAMS,
  ENERGY_CHART,
  energyToChartY,
  INITIAL_PREVIEW_STEPS,
  KEPLER_ORDER,
  type KeplerIntegrator,
  ORBIT_STAGE,
  sampleAnalyticalEllipse,
  worldToStage,
} from './kepler-orbit-model';

const DEFAULT_VISIBLE = new Set<KeplerIntegrator>(['forward', 'symplectic', 'backward']);

const LABELS: Record<KeplerIntegrator, string> = {
  forward: 'Forward',
  symplectic: 'Symplectic',
  backward: 'Backward',
  verlet: 'Verlet',
};

function KeplerOrbitPlayground() {
  const initial = createPreviewKeplerState(DEFAULT_KEPLER_PARAMS, INITIAL_PREVIEW_STEPS);
  const ellipsePts = sampleAnalyticalEllipse(
    initial.initialPos,
    initial.initialVel,
    DEFAULT_KEPLER_PARAMS.mu,
  );
  const ellipsePath = buildEllipsePath(ellipsePts);
  const chartRange = computeEnergyChartRange(initial, DEFAULT_VISIBLE);
  const e0Y = energyToChartY(initial.initialEnergy, chartRange);
  const orbits = initial.time / (Math.PI * 2);

  return (
    <figure
      className="kp-play"
      data-kp-playground=""
      data-post-enhancement="kepler-orbit-playground"
    >
      <div className="kp-play-card">
        <div className="kp-play-header" data-kp-controls="" data-agent-omit="" hidden>
          <div className="kp-play-toggles" role="group" aria-label="显示的时间积分器">
            {KEPLER_ORDER.map((kind) => {
              const active = DEFAULT_VISIBLE.has(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  className="kp-play-toggle"
                  data-kp-track-btn={kind}
                  aria-pressed={active ? 'true' : 'false'}
                >
                  <span className={`kp-play-dot kp-play-dot-${kind}`} aria-hidden="true" />
                  <span>{LABELS[kind]}</span>
                </button>
              );
            })}
          </div>

          <div className="kp-play-pills" role="group" aria-label="轨道偏心率预设">
            <button type="button" className="kp-play-pill" data-kp-preset="0" aria-pressed="false">
              近圆
            </button>
            <button
              type="button"
              className="kp-play-pill"
              data-kp-preset="0.45"
              aria-pressed="true"
            >
              椭圆
            </button>
            <button
              type="button"
              className="kp-play-pill"
              data-kp-preset="0.65"
              aria-pressed="false"
            >
              高偏心
            </button>
          </div>
        </div>

        <div className="kp-play-stage-wrap">
          <div className="kp-play-hud" data-kp-telemetry="">
            <div className="kp-play-hud-item">
              <span className="kp-play-hud-label">t / T</span>
              <strong className="kp-play-hud-val" data-kp-stat="orbits">
                {orbits.toFixed(2)}
              </strong>
            </div>
            <span className="kp-play-hud-sep" aria-hidden="true" />
            <div className="kp-play-hud-item">
              <span className="kp-play-hud-label">
                H<sub>0</sub>
              </span>
              <strong className="kp-play-hud-val" data-kp-stat="e0">
                {initial.initialEnergy.toFixed(2)}
              </strong>
            </div>
            <span className="kp-play-hud-sep" aria-hidden="true" />
            <div className="kp-play-hud-item">
              <span className="kp-play-hud-label">n</span>
              <strong className="kp-play-hud-val" data-kp-stat="step">
                {initial.step}
              </strong>
            </div>
          </div>

          <svg
            className="kp-play-svg"
            viewBox={`0 0 ${ORBIT_STAGE.width} ${ORBIT_STAGE.height}`}
            role="img"
            aria-labelledby="kp-play-title kp-play-desc"
            data-kp-svg=""
          >
            <title id="kp-play-title">开普勒行星轨道时间积分对比实验</title>
            <desc id="kp-play-desc">
              二维开普勒引力场中的长期轨道演化对比：同一组初值下，Forward Euler
              持续吸能向外螺旋逃逸，Backward Euler 因数值阻尼向内螺旋坠入恒星，Symplectic Euler
              保持有界轨道并因 Shadow Hamiltonian 产生缓慢近日点进动，Störmer–Verlet
              二阶保辛格式则紧贴解析椭圆。
            </desc>
            <defs>
              <pattern id="kp-play-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle className="kp-play-grid-dot" cx="12" cy="12" r="0.9" />
              </pattern>
            </defs>

            <rect
              className="kp-play-bg"
              x="0"
              y="0"
              width={ORBIT_STAGE.width}
              height={ORBIT_STAGE.height}
            />
            <rect
              fill="url(#kp-play-dot-grid)"
              x="0"
              y="0"
              width={ORBIT_STAGE.width}
              height={ORBIT_STAGE.height}
            />

            <g className="kp-play-rings" aria-hidden="true">
              <circle
                className="kp-play-ring"
                cx={ORBIT_STAGE.cx}
                cy={ORBIT_STAGE.cy}
                r={ORBIT_STAGE.scale}
              />
              <circle
                className="kp-play-ring"
                cx={ORBIT_STAGE.cx}
                cy={ORBIT_STAGE.cy}
                r={ORBIT_STAGE.scale * 2}
              />
            </g>

            <path className="kp-play-ref-ellipse" d={ellipsePath} data-kp-ref-ellipse="" />

            <g data-kp-trails="">
              {KEPLER_ORDER.map((kind) => {
                const track = initial.tracks[kind];
                const hidden = !DEFAULT_VISIBLE.has(kind);
                return (
                  <path
                    key={`trail-${kind}`}
                    className={`kp-play-trail kp-play-trail-${kind}${hidden ? ' is-hidden' : ''}`}
                    data-kp-trail={kind}
                    d={buildTrailPath(track.trail)}
                  />
                );
              })}
            </g>

            <g className="kp-play-star" aria-hidden="true">
              <circle
                className="kp-play-star-halo"
                cx={ORBIT_STAGE.cx}
                cy={ORBIT_STAGE.cy}
                r={ORBIT_STAGE.starRadiusWorld * ORBIT_STAGE.scale + 5}
              />
              <circle
                className="kp-play-star-core"
                cx={ORBIT_STAGE.cx}
                cy={ORBIT_STAGE.cy}
                r={ORBIT_STAGE.starRadiusWorld * ORBIT_STAGE.scale * 0.62}
              />
            </g>

            <g className="kp-play-vel-group is-hidden" data-kp-vel-group="">
              <line className="kp-play-vel-line" data-kp-vel-line="" x1="0" y1="0" x2="0" y2="0" />
              <circle className="kp-play-vel-handle" data-kp-vel-handle="" cx="0" cy="0" r="6.5" />
            </g>

            <g data-kp-bodies="">
              {KEPLER_ORDER.map((kind) => {
                const track = initial.tracks[kind];
                const pt = worldToStage(track.x, track.y);
                const hidden = !DEFAULT_VISIBLE.has(kind);
                return (
                  <g
                    key={`body-${kind}`}
                    className={`kp-play-body-group kp-play-body-${kind}${hidden ? ' is-hidden' : ''}`}
                    data-kp-body={kind}
                    transform={`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`}
                  >
                    <circle className="kp-play-body-halo" r="9.5" />
                    <circle className="kp-play-body" r="4.8" />
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="kp-play-bottom-overlay" data-kp-dock="" data-agent-omit="" hidden>
            <div className="kp-play-dock">
              <button type="button" className="kp-play-primary" data-kp-toggle="">
                <svg
                  className="kp-play-icon"
                  viewBox="0 0 14 14"
                  width="12"
                  height="12"
                  aria-hidden="true"
                >
                  <path data-kp-toggle-icon="" d="M3.2 2.2 11.6 7 3.2 11.8Z" fill="currentColor" />
                </svg>
                <span data-kp-toggle-label="">继续</span>
              </button>
              <button type="button" className="kp-play-secondary" data-kp-reset="">
                <svg
                  className="kp-play-icon"
                  viewBox="0 0 16 16"
                  width="13"
                  height="13"
                  aria-hidden="true"
                >
                  <path
                    d="M3.2 8a4.8 4.8 0 1 0 1.4-3.4L2.8 6.4M2.8 3.2v3.2H6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>重置</span>
              </button>
              <button
                type="button"
                className="kp-play-step"
                data-kp-step=""
                aria-label="单步推进"
                title="单步推进 +1"
              >
                +1
              </button>
            </div>
          </div>
        </div>

        <div className="kp-play-energy-wrap">
          <div className="kp-play-energy-head">
            <span className="kp-play-energy-title">总能量演化 H(t)</span>
            <div className="kp-play-energy-readout" data-kp-energy-readout="">
              {KEPLER_ORDER.map((kind) => {
                const track = initial.tracks[kind];
                const dH = track.energy - initial.initialEnergy;
                const hidden = !DEFAULT_VISIBLE.has(kind);
                return (
                  <span
                    key={`readout-${kind}`}
                    className={`kp-play-delta kp-play-delta-${kind}`}
                    data-kp-delta={kind}
                    hidden={hidden}
                  >
                    <span className={`kp-play-dot kp-play-dot-${kind}`} aria-hidden="true" />
                    <span data-kp-delta-val={kind}>
                      {Number.isFinite(dH) ? `${dH >= 0 ? '+' : ''}${dH.toFixed(2)}` : '∞'}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>

          <svg
            className="kp-play-energy-svg"
            viewBox={`0 0 ${ENERGY_CHART.width} ${ENERGY_CHART.height}`}
            role="img"
            aria-label="总能量 H(t) 随时间步的演化曲线"
            data-kp-energy-svg=""
          >
            <line
              className="kp-play-energy-axis"
              x1={ENERGY_CHART.padLeft}
              y1={ENERGY_CHART.padTop}
              x2={ENERGY_CHART.padLeft}
              y2={ENERGY_CHART.height - ENERGY_CHART.padBottom}
            />
            <line
              className="kp-play-energy-axis"
              x1={ENERGY_CHART.padLeft}
              y1={ENERGY_CHART.height - ENERGY_CHART.padBottom}
              x2={ENERGY_CHART.width - ENERGY_CHART.padRight}
              y2={ENERGY_CHART.height - ENERGY_CHART.padBottom}
            />
            <line
              className="kp-play-energy-ref"
              data-kp-energy-ref=""
              x1={ENERGY_CHART.padLeft}
              y1={e0Y.toFixed(1)}
              x2={ENERGY_CHART.width - ENERGY_CHART.padRight}
              y2={e0Y.toFixed(1)}
            />
            <text
              className="kp-play-energy-tick"
              data-kp-energy-max=""
              x={ENERGY_CHART.padLeft - 6}
              y={ENERGY_CHART.padTop + 4}
              textAnchor="end"
            >
              {chartRange.eMax.toFixed(1)}
            </text>
            <text
              className="kp-play-energy-tick"
              data-kp-energy-e0=""
              x={ENERGY_CHART.padLeft - 6}
              y={(e0Y + 3).toFixed(1)}
              textAnchor="end"
            >
              H₀
            </text>
            <text
              className="kp-play-energy-tick"
              data-kp-energy-min=""
              x={ENERGY_CHART.padLeft - 6}
              y={ENERGY_CHART.height - ENERGY_CHART.padBottom}
              textAnchor="end"
            >
              {chartRange.eMin.toFixed(1)}
            </text>

            <g data-kp-energy-paths="">
              {KEPLER_ORDER.map((kind) => {
                const track = initial.tracks[kind];
                const hidden = !DEFAULT_VISIBLE.has(kind);
                return (
                  <path
                    key={`epath-${kind}`}
                    className={`kp-play-epath kp-play-epath-${kind}${hidden ? ' is-hidden' : ''}`}
                    data-kp-epath={kind}
                    d={buildEnergyPath(track.trail, chartRange)}
                  />
                );
              })}
            </g>
          </svg>
        </div>

        <div className="kp-play-footer" data-kp-footer="" data-agent-omit="" hidden>
          <div className="kp-play-sliders">
            <label className="kp-play-slider">
              <span className="kp-play-slider-head">
                <span>步长 Δt</span>
                <output data-kp-out="dt">{DEFAULT_KEPLER_PARAMS.dt.toFixed(3)}</output>
              </span>
              <input
                type="range"
                aria-label="时间步长 Δt"
                min={0.02}
                max={0.16}
                step={0.005}
                defaultValue={DEFAULT_KEPLER_PARAMS.dt}
                data-kp-input="dt"
              />
            </label>

            <label className="kp-play-slider">
              <span className="kp-play-slider-head">
                <span>偏心率 e</span>
                <output data-kp-out="ecc">{DEFAULT_KEPLER_PARAMS.eccentricity.toFixed(2)}</output>
              </span>
              <input
                type="range"
                aria-label="初始轨道偏心率 e"
                min={0}
                max={0.72}
                step={0.01}
                defaultValue={DEFAULT_KEPLER_PARAMS.eccentricity}
                data-kp-input="ecc"
              />
            </label>
          </div>
          <p className="kp-play-status" data-kp-status="" role="status">
            初始画面已预演 {INITIAL_PREVIEW_STEPS}{' '}
            步；点击「继续」观察长期进动，或点击「重置」回到起点并拖动速度矢量发射自定义轨道。
          </p>
        </div>
      </div>

      <figcaption>
        二维开普勒引力轨道（归一化引力常数 μ = 1，半长轴 a = 1，理论能量 H<sub>0</sub> = -0.50，
        默认 e = 0.45、Δt = 0.08，虚线为精确解析椭圆）。Forward Euler
        每圈持续吸能并向外逃逸；Backward Euler（2D Newton 精确求解）因数值阻尼向内螺旋坠入恒星；
        Symplectic Euler 在长时间内保持能量有界振荡，并因 O(Δt) 影子哈密顿量产生近日点进动；可开启
        Verlet 对比二阶保辛格式的精度提升。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { KeplerOrbitPlayground };
