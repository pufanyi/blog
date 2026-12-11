import {
  buildKernelAreaPath,
  buildKernelCurvePath,
  cubicSplineNormalized,
  cubicSplineSlopeNormalized,
  KERNEL_CANVAS,
  KERNEL_LEFT_BOX,
  KERNEL_PARTICLES,
  KERNEL_PLOT_BOX,
  kernelParticleScreen,
  kernelPlotPoint,
} from './sph-diagram-model';
import { SphMathLabel } from './sph-math-label';

function SphKernelSmoothingFigure() {
  const center = { x: KERNEL_LEFT_BOX.cx, y: KERNEL_LEFT_BOX.cy };
  const hPx = KERNEL_LEFT_BOX.hPx;
  const supportPx = hPx * 2;

  const axisLeft = kernelPlotPoint(0, 0);
  const axisRight = kernelPlotPoint(KERNEL_PLOT_BOX.qMax, 0);
  const axisTop = kernelPlotPoint(0, KERNEL_PLOT_BOX.yMax);
  const axisBottom = kernelPlotPoint(0, KERNEL_PLOT_BOX.yMin);
  const tickH = kernelPlotPoint(1, 0);
  const tick2H = kernelPlotPoint(2, 0);
  const tickY1 = kernelPlotPoint(0, 1);
  const tickYm1 = kernelPlotPoint(0, -1);

  const wCurvePath = buildKernelCurvePath(cubicSplineNormalized);
  const dwCurvePath = buildKernelCurvePath(cubicSplineSlopeNormalized);
  const wAreaPath = buildKernelAreaPath();

  const evaluated = KERNEL_PARTICLES.map((p) => {
    const q = Math.hypot(p.dxH, p.dyH);
    const w = cubicSplineNormalized(q);
    const dw = cubicSplineSlopeNormalized(q);
    const pt = kernelParticleScreen(p);
    return { ...p, q, w, dw, pt };
  });

  const insideCount = evaluated.filter((p) => p.q < 2).length;
  const outsideCount = evaluated.length - insideCount;
  const j1 = evaluated.find((p) => p.featured === 'j1')!;
  const j2 = evaluated.find((p) => p.featured === 'j2')!;

  // Direction of repulsive vector -grad_{x_i} W_{ij} along (x_i - x_j)
  const j1DirX = -j1.dxH / j1.q;
  const j1DirY = -j1.dyH / j1.q;
  const repulseLen = Math.abs(j1.dw) * 36;
  const repulseEnd = {
    x: center.x + j1DirX * repulseLen,
    y: center.y + j1DirY * repulseLen,
  };

  // Angle line for support radius h_bar = 2h
  const radAngle = -0.34;
  const radEnd = {
    x: center.x + Math.cos(radAngle) * supportPx,
    y: center.y + Math.sin(radAngle) * supportPx,
  };

  return (
    <figure className="sph-fig">
      <div className="sph-fig-panel">
        <div className="sph-fig-scroll">
          <div className="sph-fig-stage">
            <svg
              viewBox={`0 0 ${KERNEL_CANVAS.width} ${KERNEL_CANVAS.height}`}
              role="img"
              aria-label="SPH 光滑核插值与径向导数示意：左图展示目标粒子 x_i 的紧支集圆域（半径 2h）、内部邻居采样权重与沿连线方向的排斥梯度；右图展示归一化二维三次样条核 W(r, h) 与径向导数 ∂W/∂r 随距离的变化曲线"
            >
              <title>SPH 二维紧支集光滑核重构与径向梯度曲线</title>
              <desc>{`采用二维三次样条核（支集半径 h̄ = 2h，IEEE 754 双精度计算）展示粒子场插值：左图中心为待求值粒子 x_i，圆域内含 ${insideCount} 个有效邻居粒子（贡献权重 W > 0），圆域外 ${outsideCount} 个粒子权重严格为 0。典型近邻 j_1 距离 r = ${j1.q.toFixed(2)}h，归一化核权重 W/W(0) = ${j1.w.toFixed(2)}，径向斜率 (h/W(0))∂W/∂r = ${j1.dw.toFixed(2)}，对应沿 x_i - x_{j_1} 方向的排斥核梯度 -∇_{x_i}W；较远邻居 j_2 距离 r = ${j2.q.toFixed(2)}h，归一化权重降至 ${j2.w.toFixed(2)}，斜率为 ${j2.dw.toFixed(2)}。右图将 j_1 与 j_2 的半径投影到 W(r, h) 实线与 ∂W/∂r 虚线上，在 r ≥ 2h 处两条曲线平滑归零。`}</desc>

              <defs>
                <radialGradient id="sph-kern-radial" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--accent-teal)" stopOpacity="0.22" />
                  <stop offset="50%" stopColor="var(--accent-teal)" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="var(--accent-teal)" stopOpacity="0" />
                </radialGradient>
                <marker
                  id="sph-fig-axis-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path className="sph-fig-axis-head" d="M 1 2 L 9 5 L 1 8 L 2.6 5 Z" />
                </marker>
                <marker
                  id="sph-fig-teal-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.8"
                  markerHeight="5.8"
                  orient="auto-start-reverse"
                >
                  <path className="sph-fig-teal-head" d="M 1 1.8 L 9 5 L 1 8.2 L 2.8 5 Z" />
                </marker>
                <marker
                  id="sph-fig-rose-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path className="sph-fig-rose-head" d="M 1 1.8 L 9 5 L 1 8.2 L 2.8 5 Z" />
                </marker>
              </defs>

              <text
                className="sph-fig-heading"
                x={KERNEL_LEFT_BOX.left + KERNEL_LEFT_BOX.width / 2}
                y="22"
                textAnchor="middle"
              >
                Compact Support Domain (r &lt; 2h)
              </text>
              <text
                className="sph-fig-heading"
                x={KERNEL_PLOT_BOX.left + KERNEL_PLOT_BOX.width / 2}
                y="22"
                textAnchor="middle"
              >
                Radial Profile W(r, h) &amp; Slope ∂W/∂r
              </text>

              {/* Left viewport */}
              <rect
                className="sph-fig-box"
                x={KERNEL_LEFT_BOX.left}
                y={KERNEL_LEFT_BOX.top}
                width={KERNEL_LEFT_BOX.width}
                height={KERNEL_LEFT_BOX.height}
                rx="8"
              />
              <circle cx={center.x} cy={center.y} r={supportPx} fill="url(#sph-kern-radial)" />
              <circle className="sph-fig-inner-ring" cx={center.x} cy={center.y} r={hPx} />
              <circle className="sph-fig-support-ring" cx={center.x} cy={center.y} r={supportPx} />

              {/* Support radius ruler */}
              <line
                className="sph-fig-radius-guide"
                x1={center.x}
                y1={center.y}
                x2={radEnd.x - 2}
                y2={radEnd.y + 1}
                markerEnd="url(#sph-fig-axis-arrow)"
              />

              {/* Neighbor links */}
              {evaluated.map((p) => {
                if (p.q >= 2) return null;
                return (
                  <line
                    key={`link-${p.id}`}
                    className={p.featured ? 'sph-fig-pair-featured' : 'sph-fig-pair-line'}
                    x1={center.x}
                    y1={center.y}
                    x2={p.pt.x}
                    y2={p.pt.y}
                  />
                );
              })}

              {/* Repulsive gradient vector -grad_{x_i} W_{i, j1} */}
              <line
                className="sph-fig-repulse-vec"
                x1={center.x}
                y1={center.y}
                x2={repulseEnd.x}
                y2={repulseEnd.y}
                markerEnd="url(#sph-fig-rose-arrow)"
              />

              {/* Sample particles */}
              {evaluated.map((p) => {
                if (p.q >= 2) {
                  return (
                    <circle
                      key={p.id}
                      className="sph-fig-dot-outside"
                      cx={p.pt.x}
                      cy={p.pt.y}
                      r="3.4"
                    />
                  );
                }
                const haloR = 5.5 + p.w * 8.5;
                return (
                  <g key={p.id}>
                    <circle
                      className="sph-fig-dot-halo"
                      cx={p.pt.x}
                      cy={p.pt.y}
                      r={haloR.toFixed(1)}
                    />
                    <circle
                      className={p.featured ? 'sph-fig-dot-featured' : 'sph-fig-dot-inside'}
                      cx={p.pt.x}
                      cy={p.pt.y}
                      r={p.featured ? '4.4' : '3.7'}
                    />
                  </g>
                );
              })}

              {/* Center target particle x_i */}
              <circle className="sph-fig-dot-center" cx={center.x} cy={center.y} r="5.2" />

              {/* Right viewport: kernel & derivative plot */}
              <rect
                className="sph-fig-box"
                x={KERNEL_PLOT_BOX.left}
                y={KERNEL_PLOT_BOX.top}
                width={KERNEL_PLOT_BOX.width}
                height={KERNEL_PLOT_BOX.height}
                rx="8"
              />

              {/* Vertical dashed guides at r = h, r = 2h, and sample particles j1, j2 */}
              <line
                className="sph-fig-grid-guide"
                x1={tickH.x}
                y1={KERNEL_PLOT_BOX.top + 14}
                x2={tickH.x}
                y2={KERNEL_PLOT_BOX.top + KERNEL_PLOT_BOX.height - 14}
              />
              <line
                className="sph-fig-grid-guide"
                x1={tick2H.x}
                y1={KERNEL_PLOT_BOX.top + 14}
                x2={tick2H.x}
                y2={KERNEL_PLOT_BOX.top + KERNEL_PLOT_BOX.height - 14}
              />

              {[j1, j2].map((sample) => {
                const pW = kernelPlotPoint(sample.q, sample.w);
                const pDw = kernelPlotPoint(sample.q, sample.dw);
                return (
                  <g key={`proj-${sample.id}`}>
                    <line
                      className="sph-fig-sample-drop"
                      x1={pW.x}
                      y1={pW.y}
                      x2={pDw.x}
                      y2={pDw.y}
                    />
                  </g>
                );
              })}

              <path className="sph-fig-w-area" d={wAreaPath} />

              {/* Axes */}
              <line
                className="sph-fig-axis"
                x1={axisLeft.x - 4}
                y1={axisLeft.y}
                x2={axisRight.x}
                y2={axisRight.y}
                markerEnd="url(#sph-fig-axis-arrow)"
              />
              <line
                className="sph-fig-axis"
                x1={axisBottom.x}
                y1={axisBottom.y}
                x2={axisTop.x}
                y2={axisTop.y}
                markerEnd="url(#sph-fig-axis-arrow)"
              />

              {/* Tick marks */}
              <line
                className="sph-fig-axis"
                x1={tickY1.x - 3.5}
                y1={tickY1.y}
                x2={tickY1.x + 3.5}
                y2={tickY1.y}
              />
              <line
                className="sph-fig-axis"
                x1={tickYm1.x - 3.5}
                y1={tickYm1.y}
                x2={tickYm1.x + 3.5}
                y2={tickYm1.y}
              />

              {/* Curves */}
              <path className="sph-fig-w-curve" d={wCurvePath} />
              <path className="sph-fig-dw-curve" d={dwCurvePath} />

              {/* Sample points projected onto curves */}
              {[j1, j2].map((sample) => {
                const pW = kernelPlotPoint(sample.q, sample.w);
                const pDw = kernelPlotPoint(sample.q, sample.dw);
                return (
                  <g key={`pts-${sample.id}`}>
                    <circle className="sph-fig-w-pt" cx={pW.x} cy={pW.y} r="3.8" />
                    <rect
                      className="sph-fig-dw-pt"
                      x={pDw.x - 3.1}
                      y={pDw.y - 3.1}
                      width="6.2"
                      height="6.2"
                    />
                  </g>
                );
              })}

              {/* Legend row */}
              <g transform="translate(36, 309)">
                <line className="sph-fig-w-curve" x1="0" y1="0" x2="22" y2="0" />
                <circle className="sph-fig-w-pt" cx="11" cy="0" r="3.1" />
                <text className="sph-fig-legend" x="29" y="4">
                  Normalized W(r, h) / W(0, h)
                </text>

                <line className="sph-fig-dw-curve" x1="226" y1="0" x2="250" y2="0" />
                <rect className="sph-fig-dw-pt" x="235.2" y="-2.8" width="5.6" height="5.6" />
                <text className="sph-fig-legend" x="257" y="4">
                  Normalized Slope (h / W(0)) ∂W/∂r
                </text>

                <circle className="sph-fig-dot-outside" cx="496" cy="0" r="3.3" />
                <text className="sph-fig-legend" x="506" y="4">
                  Outside Support (W = 0)
                </text>
              </g>
            </svg>

            {/* MathJax labels */}
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: center.x - 7, y: center.y + 16 }}
              tex="\mathbf{x}_i"
              align="end"
              className="sph-fig-math-strong"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: j1.pt.x - 8, y: j1.pt.y - 10 }}
              tex="\mathbf{x}_{j_1}"
              align="end"
              className="sph-fig-math-teal"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: j2.pt.x + 8, y: j2.pt.y - 8 }}
              tex="\mathbf{x}_{j_2}"
              align="start"
              className="sph-fig-math-teal"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: repulseEnd.x + 6, y: repulseEnd.y + 6 }}
              tex="-\nabla_{\mathbf{x}_i} W_{i j_1}"
              align="start"
              className="sph-fig-math-rose"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{
                x: (center.x + radEnd.x) / 2 + 12,
                y: (center.y + radEnd.y) / 2 - 11,
              }}
              tex="\bar{h} = 2h"
              align="center"
              className="sph-fig-math-muted"
            />

            {/* Right plot axis & tick labels */}
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: axisRight.x + 5, y: axisRight.y }}
              tex="r"
              align="start"
              className="sph-fig-math-muted"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: tickH.x, y: axisLeft.y + 15 }}
              tex="h"
              align="center"
              className="sph-fig-math-muted"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: tick2H.x, y: axisLeft.y + 15 }}
              tex="2h"
              align="center"
              className="sph-fig-math-muted"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: tickY1.x - 7, y: tickY1.y }}
              tex="1"
              align="end"
              className="sph-fig-math-muted"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{ x: tickYm1.x - 7, y: tickYm1.y }}
              tex="-1"
              align="end"
              className="sph-fig-math-muted"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{
                x: kernelPlotPoint(j1.q, j1.w).x + 6,
                y: kernelPlotPoint(j1.q, j1.w).y - 9,
              }}
              tex="j_1"
              align="start"
              className="sph-fig-math-teal"
            />
            <SphMathLabel
              canvas={KERNEL_CANVAS}
              at={{
                x: kernelPlotPoint(j2.q, j2.w).x + 6,
                y: kernelPlotPoint(j2.q, j2.w).y - 10,
              }}
              tex="j_2"
              align="start"
              className="sph-fig-math-teal"
            />
          </div>
        </div>
      </div>

      <figcaption>
        SPH 二维紧支集光滑核重构与径向梯度（以支集半径{' '}
        <span className="math-inline">{String.raw`\(\bar{h}=2h\)`}</span>{' '}
        的归一化三次样条核为例）。左图中目标粒子{' '}
        <span className="math-inline">{String.raw`\(\mathbf{x}_i\)`}</span>{' '}
        仅累加支集圆内的邻居贡献，粒子光晕半径按{' '}
        <span className="math-inline">{String.raw`\(W(r_{ij},h)/W(0,h)\)`}</span>{' '}
        缩放；圆外粒子权重与梯度严格为零。右图将邻居距离投影到核函数与径向斜率曲线上：由于支集内{' '}
        <span className="math-inline">{String.raw`\(\partial W/\partial r < 0\)`}</span>，压强力中的{' '}
        <span className="math-inline">{String.raw`\(-\nabla_{\mathbf{x}_i} W_{ij}\)`}</span>{' '}
        沿两粒子连线产生指向 <span className="math-inline">{String.raw`\(\mathbf{x}_i\)`}</span>{' '}
        的对称排斥作用。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { SphKernelSmoothingFigure };
