import { createPresetState, DEFAULT_PARAMS, estimateMaxOmega, STAGE } from './mass-spring-model';

const RAIL_Y = 56;

function MassSpringPlayground() {
  const initial = createPresetState('truss', DEFAULT_PARAMS);
  const omegaMax = estimateMaxOmega(initial, DEFAULT_PARAMS);
  const stabilityRatio = omegaMax * DEFAULT_PARAMS.dt;
  const gaugePct = Math.min(100, (stabilityRatio / 2) * 100).toFixed(1);

  return (
    <figure
      className="ms-play"
      data-ms-playground=""
      data-post-enhancement="mass-spring-playground"
      data-ms-integrator={DEFAULT_PARAMS.integrator}
    >
      <div className="ms-play-card">
        <div className="ms-play-header" data-ms-controls="" data-agent-omit="" hidden>
          <div className="ms-play-segmented" role="group" aria-label="时间积分器选择">
            <button
              type="button"
              className="ms-play-seg"
              data-ms-integrator-btn="forward"
              aria-pressed="false"
            >
              <span className="ms-play-dot ms-play-dot-fe" aria-hidden="true" />
              <span>Forward</span>
            </button>
            <button
              type="button"
              className="ms-play-seg"
              data-ms-integrator-btn="symplectic"
              aria-pressed="true"
            >
              <span className="ms-play-dot ms-play-dot-se" aria-hidden="true" />
              <span>Symplectic</span>
            </button>
            <button
              type="button"
              className="ms-play-seg"
              data-ms-integrator-btn="backward"
              aria-pressed="false"
            >
              <span className="ms-play-dot ms-play-dot-be" aria-hidden="true" />
              <span>Backward</span>
            </button>
          </div>

          <div className="ms-play-actions">
            <button type="button" className="ms-play-play" data-ms-toggle="">
              <svg
                className="ms-play-icon"
                viewBox="0 0 14 14"
                width="12"
                height="12"
                aria-hidden="true"
              >
                <path data-ms-toggle-icon="" d="M3.2 2.2 11.6 7 3.2 11.8Z" fill="currentColor" />
              </svg>
              <span data-ms-toggle-label="">运行</span>
            </button>
            <button
              type="button"
              className="ms-play-ghost"
              data-ms-step=""
              aria-label="单步推进"
              title="单步推进 +1"
            >
              +1
            </button>
            <button
              type="button"
              className="ms-play-ghost"
              data-ms-reset=""
              aria-label="重置网格"
              title="重置网格"
            >
              <svg
                className="ms-play-icon"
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
            </button>
          </div>
        </div>

        <div className="ms-play-stage-wrap">
          <div className="ms-play-float-presets" data-ms-presets="" data-agent-omit="" hidden>
            <div className="ms-play-pills" role="group" aria-label="预设结构">
              <button
                type="button"
                className="ms-play-pill"
                data-ms-preset="truss"
                aria-pressed="true"
              >
                桁架
              </button>
              <button
                type="button"
                className="ms-play-pill"
                data-ms-preset="chain"
                aria-pressed="false"
              >
                摆链
              </button>
              <button
                type="button"
                className="ms-play-pill"
                data-ms-preset="grid"
                aria-pressed="false"
              >
                网格
              </button>
            </div>
          </div>

          <div className="ms-play-hud" data-ms-telemetry="">
            <div className="ms-play-hud-item">
              <span className="ms-play-hud-label">
                ω<sub>max</sub>Δt
              </span>
              <strong className="ms-play-hud-val" data-ms-stat="ratio">
                {stabilityRatio.toFixed(2)}
              </strong>
              <span className="ms-play-gauge" aria-hidden="true">
                <span
                  className="ms-play-gauge-fill"
                  data-ms-gauge=""
                  style={{ width: `${gaugePct}%` }}
                />
              </span>
            </div>
            <span className="ms-play-hud-sep" aria-hidden="true" />
            <div className="ms-play-hud-item">
              <span className="ms-play-hud-label">E</span>
              <strong className="ms-play-hud-val" data-ms-stat="energy">
                {`${initial.initialEnergy.toFixed(1)} J`}
              </strong>
            </div>
            <span className="ms-play-hud-sep" aria-hidden="true" />
            <div className="ms-play-hud-item">
              <span className="ms-play-hud-label">n</span>
              <strong className="ms-play-hud-val" data-ms-stat="step">
                0
              </strong>
            </div>
          </div>

          <svg
            className="ms-play-svg"
            viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
            role="img"
            aria-labelledby="ms-play-title ms-play-desc"
            data-ms-svg=""
          >
            <title id="ms-play-title">二维弹簧质点系统时间积分交互实验</title>
            <desc id="ms-play-desc">
              悬垂二维弹簧质点网络：顶部锚点固定，自由质点受重力与胡克弹簧力作用。支持切换 Forward
              Euler、Symplectic Euler 与线性化 Backward Euler，调节步长 Δt 与刚度 k，
              拖动质点或在空白处点击添加新质点，直观对比发散爆炸、条件稳定与数值阻尼。
            </desc>
            <defs>
              <pattern id="ms-play-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle className="ms-play-grid-dot" cx="12" cy="12" r="0.95" />
              </pattern>
              <pattern
                id="ms-play-rail-hatch"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line className="ms-play-rail-tick" x1="0" y1="0" x2="0" y2="8" />
              </pattern>
            </defs>

            <rect className="ms-play-bg" x="0" y="0" width={STAGE.width} height={STAGE.height} />
            <rect
              fill="url(#ms-play-dot-grid)"
              x="0"
              y="0"
              width={STAGE.width}
              height={STAGE.height}
            />

            <g className="ms-play-rail" aria-hidden="true">
              <rect
                x="196"
                y={RAIL_Y - 10}
                width="248"
                height="9"
                fill="url(#ms-play-rail-hatch)"
              />
              <line
                className="ms-play-rail-line"
                x1="196"
                y1={RAIL_Y - 1}
                x2="444"
                y2={RAIL_Y - 1}
              />
            </g>

            <g data-ms-springs="">
              {initial.springs.map((s, idx) => {
                const na = initial.nodes[s.a];
                const nb = initial.nodes[s.b];
                return (
                  <line
                    key={`${s.a}-${s.b}-${idx}`}
                    className="ms-play-spring"
                    x1={na.x}
                    y1={na.y}
                    x2={nb.x}
                    y2={nb.y}
                  />
                );
              })}
            </g>

            <g data-ms-nodes="">
              {initial.nodes.map((node, idx) =>
                node.fixed ? (
                  <g
                    key={`node-${idx}`}
                    data-ms-node={idx}
                    transform={`translate(${node.x} ${node.y})`}
                  >
                    <circle className="ms-play-anchor-ring" r="7.5" />
                    <circle className="ms-play-anchor-core" r="3" />
                  </g>
                ) : (
                  <g
                    key={`node-${idx}`}
                    data-ms-node={idx}
                    transform={`translate(${node.x} ${node.y})`}
                  >
                    <circle className="ms-play-node-halo" r="10.5" />
                    <circle className="ms-play-node" r="5.6" />
                  </g>
                ),
              )}
            </g>
          </svg>

          <div className="ms-play-banner" data-ms-banner="" data-agent-omit="" hidden>
            <span data-ms-banner-text="">数值发散</span>
            <button type="button" className="ms-play-banner-btn" data-ms-banner-reset="">
              重置
            </button>
          </div>
        </div>

        <div className="ms-play-footer" data-ms-footer="" data-agent-omit="" hidden>
          <div className="ms-play-sliders">
            <label className="ms-play-slider">
              <span className="ms-play-slider-head">
                <span>步长 Δt</span>
                <output data-ms-out="dt">{`${(DEFAULT_PARAMS.dt * 1000).toFixed(0)} ms`}</output>
              </span>
              <input
                type="range"
                aria-label="时间步长 Δt（毫秒）"
                min={2}
                max={40}
                step={1}
                defaultValue={Math.round(DEFAULT_PARAMS.dt * 1000)}
                data-ms-input="dt"
              />
            </label>

            <label className="ms-play-slider">
              <span className="ms-play-slider-head">
                <span>弹簧刚度 k</span>
                <output data-ms-out="stiffness">{`${DEFAULT_PARAMS.stiffness} N/m`}</output>
              </span>
              <input
                type="range"
                aria-label="弹簧刚度 k（N/m）"
                min={50}
                max={2000}
                step={25}
                defaultValue={DEFAULT_PARAMS.stiffness}
                data-ms-input="stiffness"
              />
            </label>
          </div>
          <p className="ms-play-status" data-ms-status="" role="status">
            点击「运行」开始仿真；拖动质点施加扰动，点击空白处可添加新质点。
          </p>
        </div>
      </div>

      <figcaption>
        二维胡克弹簧质点网络（默认悬垂桁架，初始 8 质点、14 根弹簧，默认 Δt = 16 ms、k = 600 N/m，ω
        <sub>max</sub>Δt ≈ {stabilityRatio.toFixed(2)}，辛欧拉稳定上限为 2.00）。切到 Forward Euler
        后数步即发散爆炸；Symplectic Euler 在 ω<sub>max</sub>Δt &lt; 2 时保持有界振荡，推过临界值 2
        后沿最高频模态失稳；线性化 Backward Euler
        在任意步长与刚度下保持稳定，同时呈现明显的数值阻尼。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { MassSpringPlayground };
