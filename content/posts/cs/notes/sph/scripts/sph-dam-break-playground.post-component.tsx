import {
  createSphState,
  DEFAULT_SPH_PARAMS,
  estimateCourantNumber,
  TANK,
  worldToStageX,
  worldToStageY,
} from './sph-fluid-model';

function SphDamBreakPlayground() {
  const initial = createSphState('dam', DEFAULT_SPH_PARAMS);
  const cfl = estimateCourantNumber(initial, DEFAULT_SPH_PARAMS);
  const cflGaugePct = Math.min(100, (cfl / 0.8) * 100).toFixed(1);
  const dtMs = (DEFAULT_SPH_PARAMS.dt * 1000).toFixed(1);
  const bKpa = (DEFAULT_SPH_PARAMS.bulkModulus / 1000).toFixed(0);

  const wallLeft = worldToStageX(TANK.wallPadM);
  const wallRight = worldToStageX(TANK.widthM - TANK.wallPadM);
  const wallBottom = worldToStageY(TANK.wallPadM);
  const wallTop = worldToStageY(TANK.heightM - TANK.wallPadM);

  return (
    <figure
      className="sph-play"
      data-sph-playground=""
      data-post-enhancement="sph-dam-break-playground"
      data-sph-solver={DEFAULT_SPH_PARAMS.solver}
    >
      <div className="sph-play-card">
        <div className="sph-play-header" data-sph-controls="" data-agent-omit="" hidden>
          <div className="sph-play-segmented" role="group" aria-label="流体不可压求解方式">
            <button
              type="button"
              className="sph-play-seg"
              data-sph-solver-btn="wcsph"
              aria-pressed="true"
            >
              <span className="sph-play-dot sph-play-dot-wcsph" aria-hidden="true" />
              <span>WCSPH (EOS)</span>
            </button>
            <button
              type="button"
              className="sph-play-seg"
              data-sph-solver-btn="pbf"
              aria-pressed="false"
            >
              <span className="sph-play-dot sph-play-dot-pbf" aria-hidden="true" />
              <span>PBF</span>
            </button>
          </div>

          <div className="sph-play-header-right">
            <div className="sph-play-pills" role="group" aria-label="流体初始场景">
              <button
                type="button"
                className="sph-play-pill"
                data-sph-preset="dam"
                aria-pressed="true"
              >
                溃坝
              </button>
              <button
                type="button"
                className="sph-play-pill"
                data-sph-preset="collide"
                aria-pressed="false"
              >
                双柱对撞
              </button>
              <button
                type="button"
                className="sph-play-pill"
                data-sph-preset="drop"
                aria-pressed="false"
              >
                落水飞溅
              </button>
            </div>

            <button
              type="button"
              className="sph-play-grid-btn"
              data-sph-grid-toggle=""
              aria-pressed="false"
            >
              网格 h̄
            </button>
          </div>
        </div>

        <div className="sph-play-stage-wrap">
          <div className="sph-play-hud" data-sph-telemetry="">
            <div className="sph-play-hud-item">
              <span className="sph-play-hud-label">CFL</span>
              <strong className="sph-play-hud-val" data-sph-stat="cfl">
                {cfl.toFixed(2)}
              </strong>
              <span className="sph-play-gauge" aria-hidden="true">
                <span
                  className="sph-play-gauge-fill"
                  data-sph-gauge=""
                  style={{ width: `${cflGaugePct}%` }}
                />
              </span>
            </div>
            <span className="sph-play-hud-sep" aria-hidden="true" />
            <div className="sph-play-hud-item">
              <span className="sph-play-hud-label">
                ρ<sub>max</sub>/ρ<sub>0</sub>
              </span>
              <strong className="sph-play-hud-val" data-sph-stat="rho">
                {initial.maxRhoRatio.toFixed(2)}
              </strong>
            </div>
            <span className="sph-play-hud-sep" aria-hidden="true" />
            <div className="sph-play-hud-item">
              <span className="sph-play-hud-label">n</span>
              <strong className="sph-play-hud-val" data-sph-stat="step">
                0
              </strong>
            </div>
          </div>

          {/* Static SSR / no-JS accessible SVG preview */}
          <svg
            className="sph-play-svg"
            viewBox={`0 0 ${TANK.stageW} ${TANK.stageH}`}
            role="img"
            aria-label="二维 SPH 溃坝流体仿真实验：左侧水柱共 240 个粒子在重力驱动下坍塌，对比显式状态方程 WCSPH 与位置约束投影 PBF 在不同步长 Δt 与体积模量 B 下的压缩率及 CFL 稳定性"
            data-sph-static-svg=""
          >
            <title>二维 SPH 溃坝流体仿真交互实验（WCSPH 与 PBF 对比）</title>
            <desc>{`水槽尺寸 ${TANK.widthM.toFixed(1)} m × ${TANK.heightM.toFixed(1)} m，核截断半径 h̄ = ${(TANK.hBar * 100).toFixed(1)} cm，初始左侧溃坝水柱包含 ${initial.count} 个粒子，参考密度 ρ_0 = ${TANK.rho0} kg/m²。默认 WCSPH 模式采用 Tait 状态方程（γ = 7，B = ${bKpa} kPa）与 Symplectic Euler 时间积分（Δt = ${dtMs} ms，初始声速主导 CFL ≈ ${cfl.toFixed(2)}）。支持切换至 PBF 位置密度约束求解、开启 h̄ 均匀网格叠加显示，或在画布中拖动鼠标搅动流体。`}</desc>

            <rect className="sph-play-bg" x="0" y="0" width={TANK.stageW} height={TANK.stageH} />
            <path
              className="sph-play-tank-wall"
              d={`M ${wallLeft.toFixed(1)} ${wallTop.toFixed(1)} V ${wallBottom.toFixed(1)} H ${wallRight.toFixed(1)} V ${wallTop.toFixed(1)}`}
            />
            <g>
              {Array.from({ length: initial.count }, (_, idx) => {
                const cx = worldToStageX(initial.x[idx]);
                const cy = worldToStageY(initial.y[idx]);
                return (
                  <circle
                    key={`p-${idx}`}
                    className="sph-play-static-particle"
                    cx={cx.toFixed(1)}
                    cy={cy.toFixed(1)}
                    r="4.8"
                  />
                );
              })}
            </g>
          </svg>

          {/* Hydrated interactive high-DPI canvas */}
          <canvas
            className="sph-play-canvas"
            width={TANK.stageW}
            height={TANK.stageH}
            role="img"
            aria-label="二维 SPH 流体仿真交互画布，可按住指针在水中搅动施加外力"
            data-sph-canvas=""
            hidden
          />

          <div className="sph-play-bottom-overlay" data-sph-dock="" data-agent-omit="" hidden>
            <div className="sph-play-alert" data-sph-banner="" hidden>
              <span data-sph-banner-text="" />
            </div>
            <div className="sph-play-dock">
              <button type="button" className="sph-play-primary" data-sph-toggle="">
                <svg
                  className="sph-play-icon"
                  viewBox="0 0 14 14"
                  width="12"
                  height="12"
                  aria-hidden="true"
                >
                  <path data-sph-toggle-icon="" d="M3.2 2.2 11.6 7 3.2 11.8Z" fill="currentColor" />
                </svg>
                <span data-sph-toggle-label="">开始</span>
              </button>
              <button type="button" className="sph-play-secondary" data-sph-reset="">
                <svg
                  className="sph-play-icon"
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
                className="sph-play-step"
                data-sph-step=""
                aria-label="+1 步（单步推进一个时间步）"
              >
                +1 步
              </button>
            </div>
          </div>
        </div>

        <div className="sph-play-footer" data-sph-footer="" data-agent-omit="" hidden>
          <div className="sph-play-sliders">
            <div className="sph-play-slider">
              <div className="sph-play-slider-head">
                <label htmlFor="sph-dt-slider">时间步长 Δt</label>
                <output htmlFor="sph-dt-slider" data-sph-out="dt">{`${dtMs} ms`}</output>
              </div>
              <input
                id="sph-dt-slider"
                type="range"
                min={0.4}
                max={4.0}
                step={0.1}
                defaultValue={1.0}
                aria-valuetext={`${dtMs} 毫秒`}
                data-sph-input="dt"
              />
            </div>

            <div className="sph-play-slider" data-sph-b-group="">
              <div className="sph-play-slider-head">
                <label htmlFor="sph-b-slider" data-sph-b-label="">
                  状态方程刚度 B
                </label>
                <output htmlFor="sph-b-slider" data-sph-out="stiffness">{`${bKpa} kPa`}</output>
              </div>
              <input
                id="sph-b-slider"
                type="range"
                min={2}
                max={60}
                step={2}
                defaultValue={18}
                aria-valuetext={`${bKpa} 千帕`}
                data-sph-input="stiffness"
              />
            </div>
          </div>
          <p className="sph-play-status" data-sph-status="" role="status">
            点击「开始」运行溃坝模拟；可在画布内按住拖动搅动水流，或开启「网格 h̄」观察均匀体素分桶。
          </p>
        </div>
      </div>

      <figcaption>
        二维 SPH 溃坝流体实验（水槽{' '}
        <span className="math-inline">{String.raw`\(1.6\text{ m}\times 0.9\text{ m}\)`}</span>，初始{' '}
        {initial.count} 个粒子，核截断半径{' '}
        <span className="math-inline">{String.raw`\(\bar{h}=7.2\text{ cm}\)`}</span>）。默认 WCSPH
        采用 Tait 状态方程（
        <span className="math-inline">{String.raw`\(\gamma=7,\;B=${bKpa}\text{ kPa}\)`}</span>）与
        Symplectic Euler 积分（
        <span className="math-inline">{String.raw`\(\Delta t=${dtMs}\text{ ms}\)`}</span>
        ）：粒子颜色随局部密度压缩率{' '}
        <span className="math-inline">{String.raw`\(\rho_i/\rho_0\)`}</span>{' '}
        升高由青蓝渐变为暖玫瑰色。将 <span className="math-inline">{String.raw`\(\Delta t\)`}</span>{' '}
        推高至 <span className="math-inline">{String.raw`\(3\text{ ms}\)`}</span> 以上使声速主导的
        CFL 越过显式稳定界后，WCSPH 会发生压强过冲爆炸；而在相同大步长下切换至 PBF
        依然稳定维持不可压。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { SphDamBreakPlayground };
