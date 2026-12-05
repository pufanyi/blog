import { createPresetState, DEFAULT_PARAMS, estimateMaxOmega, STAGE } from './mass-spring-model';

function MassSpringPlayground() {
  const initial = createPresetState('truss', DEFAULT_PARAMS);
  const omegaMax = estimateMaxOmega(initial, DEFAULT_PARAMS);
  const stabilityRatio = omegaMax * DEFAULT_PARAMS.dt;

  return (
    <figure
      className="ms-play"
      data-ms-playground=""
      data-post-enhancement="mass-spring-playground"
      data-ms-integrator={DEFAULT_PARAMS.integrator}
    >
      <div className="ms-play-panel">
        <div className="ms-play-toolbar" data-ms-controls="" data-agent-omit="" hidden>
          <div className="ms-play-row">
            <div className="ms-play-group" role="group" aria-label="时间积分器选择">
              <button
                type="button"
                className="ms-play-tab"
                data-ms-integrator-btn="forward"
                aria-pressed="false"
              >
                Forward Euler
              </button>
              <button
                type="button"
                className="ms-play-tab"
                data-ms-integrator-btn="symplectic"
                aria-pressed="true"
              >
                Symplectic Euler
              </button>
              <button
                type="button"
                className="ms-play-tab"
                data-ms-integrator-btn="backward"
                aria-pressed="false"
              >
                Backward Euler
              </button>
            </div>

            <div className="ms-play-actions">
              <button type="button" className="ms-play-btn ms-play-btn-primary" data-ms-toggle="">
                开始仿真
              </button>
              <button type="button" className="ms-play-btn" data-ms-step="">
                单步 +1
              </button>
              <button type="button" className="ms-play-btn" data-ms-reset="">
                重置
              </button>
            </div>
          </div>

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

            <div className="ms-play-presets" role="group" aria-label="预设结构">
              <button
                type="button"
                className="ms-play-chip"
                data-ms-preset="truss"
                aria-pressed="true"
              >
                悬垂桁架
              </button>
              <button
                type="button"
                className="ms-play-chip"
                data-ms-preset="chain"
                aria-pressed="false"
              >
                弹性摆链
              </button>
              <button
                type="button"
                className="ms-play-chip"
                data-ms-preset="grid"
                aria-pressed="false"
              >
                布料网格
              </button>
            </div>
          </div>
        </div>

        <div className="ms-play-stage-wrap">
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
            <rect
              className="ms-play-bg"
              x="0.5"
              y="0.5"
              width={STAGE.width - 1}
              height={STAGE.height - 1}
              rx="8"
            />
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
              {initial.nodes.map((node, idx) => (
                <circle
                  key={`node-${idx}`}
                  className={node.fixed ? 'ms-play-node ms-play-node-fixed' : 'ms-play-node'}
                  cx={node.x}
                  cy={node.y}
                  r={node.fixed ? 7 : 6.5}
                  data-ms-node={idx}
                />
              ))}
            </g>
          </svg>

          <div className="ms-play-banner" data-ms-banner="" data-agent-omit="" hidden>
            <span data-ms-banner-text="">数值发散（爆炸）</span>
            <button type="button" className="ms-play-btn" data-ms-banner-reset="">
              重置网格
            </button>
          </div>
        </div>

        <div className="ms-play-telemetry" data-ms-telemetry="">
          <span>
            步数 <strong data-ms-stat="step">0</strong>
          </span>
          <span>
            ω<sub>max</sub>Δt <strong data-ms-stat="ratio">{stabilityRatio.toFixed(2)}</strong>
            <span className="ms-play-limit">（辛欧拉上限 2.00）</span>
          </span>
          <span>
            机械能 E <strong data-ms-stat="energy">{initial.initialEnergy.toFixed(1)} J</strong>
          </span>
          <span>
            质点 <strong data-ms-stat="count">{initial.nodes.length}</strong> / {STAGE.maxNodes}
          </span>
        </div>

        <p className="ms-play-hint" data-ms-status="" role="status">
          点击「开始仿真」启动演化；拖动自由质点施加扰动，或点击空白处添加新质点（自动连接邻近弹簧）。
        </p>
      </div>

      <figcaption>
        二维胡克弹簧质点网络（默认悬垂桁架，初始 8 质点、14 根弹簧，默认 Δt = 16 ms、k = 600 N/m，ω
        <sub>max</sub>Δt ≈ {stabilityRatio.toFixed(2)}）。切到 Forward Euler
        后几步内即向外发散爆炸；Symplectic Euler 在 ω<sub>max</sub>Δt &lt; 2 时保持能量有界振荡，将
        Δt 或 k 推过临界值 2 后会沿最高频模态瞬间失稳；线性化 Backward Euler
        在任意步长与刚度下均保持稳定，但能明显观察到数值阻尼对摆动的耗散。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { MassSpringPlayground };
