import type { CSSProperties } from 'react';

interface Point2D {
  x: number;
  y: number;
}

const CANVAS = { width: 700, height: 344 } as const;

// Exact 1D harmonic oscillator (omega = 1, dt = 0.55) patch transformation
// Initial unit-square-like patch in (q, p) coordinates: [0.35, 1.05] x [0.25, 0.95]
const DT = 0.55;
const PATCH_BASE: readonly Point2D[] = [
  { x: 0.25, y: 0.2 },
  { x: 0.95, y: 0.2 },
  { x: 0.95, y: 0.9 },
  { x: 0.25, y: 0.9 },
];

const applyFE = (p: Point2D): Point2D => ({
  x: p.x + DT * p.y,
  y: p.y - DT * p.x,
});

const applySE = (p: Point2D): Point2D => {
  const nextP = p.y - DT * p.x;
  return { x: p.x + DT * nextP, y: nextP };
};

const applyBE = (p: Point2D): Point2D => {
  const inv = 1 / (1 + DT * DT);
  return {
    x: inv * (p.x + DT * p.y),
    y: inv * (-DT * p.x + p.y),
  };
};

// Left panel viewport: (q, p) in [-0.25, 1.65] x [-0.6, 1.3]
const LEFT = {
  left: 26,
  top: 44,
  width: 296,
  height: 248,
  xMin: -0.2,
  xMax: 1.65,
  yMin: -0.58,
  yMax: 1.22,
};

function projectLeft(p: Point2D): Point2D {
  return {
    x: LEFT.left + ((p.x - LEFT.xMin) / (LEFT.xMax - LEFT.xMin)) * LEFT.width,
    y: LEFT.top + ((LEFT.yMax - p.y) / (LEFT.yMax - LEFT.yMin)) * LEFT.height,
  };
}

function polygonPoints(pts: readonly Point2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function labelStyle(x: number, y: number): CSSProperties {
  return {
    '--se-sg-x': `${((x / CANVAS.width) * 100).toFixed(2)}%`,
    '--se-sg-y': `${((y / CANVAS.height) * 100).toFixed(2)}%`,
  } as CSSProperties;
}

function MathOverlay({
  x,
  y,
  tex,
  className = '',
  align = 'center',
}: {
  x: number;
  y: number;
  tex: string;
  className?: string;
  align?: 'center' | 'start' | 'end';
}) {
  return (
    <span className={`se-sg-tex se-sg-tex-${align} ${className}`.trim()} style={labelStyle(x, y)}>
      <span className="math-inline">{`\\(${tex}\\)`}</span>
    </span>
  );
}

// Mini conjugate plane projection helper for the right panel (d = 2)
interface MiniPlane {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

function miniRect(plane: MiniPlane, rx: number, ry: number, shear = 0): string {
  const hw = rx;
  const hh = ry;
  const pts: Point2D[] = [
    { x: plane.cx - hw + shear, y: plane.cy - hh },
    { x: plane.cx + hw + shear, y: plane.cy - hh },
    { x: plane.cx + hw - shear, y: plane.cy + hh },
    { x: plane.cx - hw - shear, y: plane.cy + hh },
  ];
  return polygonPoints(pts);
}

function MiniAxes({ plane }: { plane: MiniPlane }) {
  const x0 = plane.cx - plane.w / 2;
  const y0 = plane.cy - plane.h / 2;
  return (
    <g>
      <rect className="se-sg-mini-bg" x={x0} y={y0} width={plane.w} height={plane.h} rx="5" />
      <line className="se-sg-axis" x1={x0 + 8} y1={plane.cy} x2={x0 + plane.w - 8} y2={plane.cy} />
      <line className="se-sg-axis" x1={plane.cx} y1={y0 + plane.h - 8} x2={plane.cx} y2={y0 + 8} />
    </g>
  );
}

function SymplecticGuaranteesFigure() {
  const leftOrigin = projectLeft({ x: 0, y: 0 });
  const basePoly = polygonPoints(PATCH_BASE.map(projectLeft));
  const fePoly = polygonPoints(PATCH_BASE.map((p) => projectLeft(applyFE(p))));
  const sePoly = polygonPoints(PATCH_BASE.map((p) => projectLeft(applySE(p))));
  const bePoly = polygonPoints(PATCH_BASE.map((p) => projectLeft(applyBE(p))));

  const detFE = (1 + DT * DT).toFixed(2);
  const detBE = (1 / (1 + DT * DT)).toFixed(2);

  // Right panel: 2 rows (volume-only vs symplectic), 2 conjugate planes each
  const vpPlane1: MiniPlane = { cx: 432, cy: 112, w: 126, h: 86 };
  const vpPlane2: MiniPlane = { cx: 598, cy: 112, w: 126, h: 86 };
  const spPlane1: MiniPlane = { cx: 432, cy: 238, w: 126, h: 86 };
  const spPlane2: MiniPlane = { cx: 598, cy: 238, w: 126, h: 86 };

  return (
    <figure className="se-sg">
      <div className="se-sg-panel">
        <div className="se-sg-scroll">
          <div className="se-sg-stage">
            <svg
              viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
              role="img"
              aria-label="保辛条件的几何含义对比：左图展示一维相平面上单位正方形区域经单步演化后的面积变化，Forward Euler 将面积放大至 1.30 倍，Backward Euler 将面积压缩至 0.77 倍，Symplectic Euler 通过错切严格保持面积为 1；右图展示二维耦合系统（d=2）中仅保体积与保辛的区别：仅保体积允许一个模态放大 2 倍而另一个模态压缩为 1/2，而保辛同时守恒各共轭平面的投影有向面积之和。"
            >
              <title>Symplectic map 的几何不变量：一维相面积守恒与高维保辛强于保体积</title>
              <desc>
                左图在一维谐振子（ω = 1，Δt = 0.55）的 (q, p) 相平面中，将初始正方形区域 D_0
                分别用三种一阶欧拉法映射一步：Forward Euler 面积倍率 det J = {detFE}（膨胀），
                Backward Euler 面积倍率 det J = {detBE}（收缩），Symplectic Euler 错切后面积倍率 det
                J = 1.00（严格守恒）。右图对比 d = 2 四维相空间在两个共轭平面 (q_1, p_1) 与 (q_2,
                p_2) 上的投影：仅保体积（det J = 1）可以把第一平面面积拉伸为 2 倍、第二平面压缩为
                1/2，总四维体积不变但破坏各模态守恒；保辛（J^T Ω J =
                Ω）则要求两个共轭平面的投影有向面积均不发生系统性胀缩。
              </desc>

              {/* Panel headings */}
              <text className="se-sg-heading" x="26" y="28">
                一维相平面：单步面元变形（ω = 1, Δt = 0.55）
              </text>
              <text className="se-sg-heading" x="369" y="28">
                高维相空间（d = 2）：保体积 ≠ 保辛
              </text>

              {/* Left panel: 1D area deformation */}
              <rect
                className="se-sg-plot-bg"
                x={LEFT.left}
                y={LEFT.top}
                width={LEFT.width}
                height={LEFT.height}
                rx="6"
              />
              <line
                className="se-sg-axis"
                x1={LEFT.left + 8}
                y1={leftOrigin.y}
                x2={LEFT.left + LEFT.width - 8}
                y2={leftOrigin.y}
              />
              <line
                className="se-sg-axis"
                x1={leftOrigin.x}
                y1={LEFT.top + LEFT.height - 8}
                x2={leftOrigin.x}
                y2={LEFT.top + 8}
              />

              {/* Initial patch + 3 mapped patches */}
              <polygon className="se-sg-patch-init" points={basePoly} />
              <polygon className="se-sg-patch-fe" points={fePoly} />
              <polygon className="se-sg-patch-be" points={bePoly} />
              <polygon className="se-sg-patch-se" points={sePoly} />

              {/* Left legend */}
              <g transform="translate(26, 306)">
                <rect className="se-sg-swatch-init" x="0" y="0" width="12" height="12" rx="2" />
                <text className="se-sg-legend" x="17" y="10">
                  初始 D₀ (面积 1)
                </text>
                <rect className="se-sg-swatch-se" x="118" y="0" width="12" height="12" rx="2" />
                <text className="se-sg-legend" x="135" y="10">
                  Symplectic (×1.00)
                </text>
                <rect className="se-sg-swatch-fe" x="0" y="19" width="12" height="12" rx="2" />
                <text className="se-sg-legend" x="17" y="29">
                  Forward (×{detFE})
                </text>
                <rect className="se-sg-swatch-be" x="118" y="19" width="12" height="12" rx="2" />
                <text className="se-sg-legend" x="135" y="29">
                  Backward (×{detBE})
                </text>
              </g>

              {/* Right panel: Row 1 — Volume-preserving only */}
              <text className="se-sg-row-label se-sg-row-warn" x="369" y="59">
                仅保体积（det J = 1）：总 4D 体积不变，但模态一胀一缩
              </text>
              <MiniAxes plane={vpPlane1} />
              <MiniAxes plane={vpPlane2} />
              <polygon className="se-sg-patch-init" points={miniRect(vpPlane1, 18, 15)} />
              <polygon className="se-sg-patch-fe" points={miniRect(vpPlane1, 25.5, 21.2)} />
              <polygon className="se-sg-patch-init" points={miniRect(vpPlane2, 18, 15)} />
              <polygon className="se-sg-patch-be" points={miniRect(vpPlane2, 12.7, 10.6)} />
              <text
                className="se-sg-badge se-sg-badge-fe"
                x={vpPlane1.cx + 57}
                y={vpPlane1.cy - 28}
                textAnchor="end"
              >
                面积 ×2
              </text>
              <text
                className="se-sg-badge se-sg-badge-be"
                x={vpPlane2.cx + 57}
                y={vpPlane2.cy - 28}
                textAnchor="end"
              >
                面积 ×½
              </text>
              <text className="se-sg-op" x="515" y="116" textAnchor="middle">
                ×
              </text>

              {/* Right panel: Row 2 — Symplectic */}
              <text className="se-sg-row-label se-sg-row-ok" x="369" y="185">
                保辛（JᵀΩJ = Ω）：各共轭平面错切变形，投影面积严格守恒
              </text>
              <MiniAxes plane={spPlane1} />
              <MiniAxes plane={spPlane2} />
              <polygon className="se-sg-patch-init" points={miniRect(spPlane1, 18, 15)} />
              <polygon className="se-sg-patch-se" points={miniRect(spPlane1, 18, 15, 11)} />
              <polygon className="se-sg-patch-init" points={miniRect(spPlane2, 18, 15)} />
              <polygon className="se-sg-patch-se" points={miniRect(spPlane2, 18, 15, -9)} />
              <text
                className="se-sg-badge se-sg-badge-se"
                x={spPlane1.cx + 57}
                y={spPlane1.cy - 28}
                textAnchor="end"
              >
                面积 ×1
              </text>
              <text
                className="se-sg-badge se-sg-badge-se"
                x={spPlane2.cx + 57}
                y={spPlane2.cy - 28}
                textAnchor="end"
              >
                面积 ×1
              </text>
              <text className="se-sg-op" x="515" y="242" textAnchor="middle">
                +
              </text>

              {/* Right footer note */}
              <text className="se-sg-legend" x="369" y="308">
                实线虚框为初始投影，彩色多边形为单步演化结果
              </text>
              <text className="se-sg-legend" x="369" y="327">
                保辛 ⇒ 特征值按 (λ, 1/λ) 成对，排除伪吸引子与全局发散
              </text>
            </svg>

            {/* MathJax overlays */}
            <MathOverlay
              x={LEFT.left + LEFT.width - 14}
              y={leftOrigin.y + 15}
              tex="q"
              className="se-sg-axis-tex"
            />
            <MathOverlay
              x={leftOrigin.x + 14}
              y={LEFT.top + 14}
              tex="p"
              className="se-sg-axis-tex"
            />
            <MathOverlay
              x={vpPlane1.cx - 48}
              y={vpPlane1.cy - 28}
              tex="(q_1,p_1)"
              align="start"
              className="se-sg-mini-tex"
            />
            <MathOverlay
              x={vpPlane2.cx - 48}
              y={vpPlane2.cy - 28}
              tex="(q_2,p_2)"
              align="start"
              className="se-sg-mini-tex"
            />
            <MathOverlay
              x={spPlane1.cx - 48}
              y={spPlane1.cy - 28}
              tex="(q_1,p_1)"
              align="start"
              className="se-sg-mini-tex"
            />
            <MathOverlay
              x={spPlane2.cx - 48}
              y={spPlane2.cy - 28}
              tex="(q_2,p_2)"
              align="start"
              className="se-sg-mini-tex"
            />
          </div>
        </div>
      </div>
      <figcaption>
        左：一维振子（ω = 1, Δt = 0.55）中初始面元 D₀ 经一步映射后的面积变化——Forward Euler
        使面积膨胀为 1 + Δt² ≈ {detFE} 倍，Backward Euler 收缩为 (1 + Δt²)⁻¹ ≈ {detBE}{' '}
        倍，Symplectic Euler 仅做保面积错切（倍率严格为 1）。右：高维（d = 2）下仅满足 Liouville
        体积守恒 det J = 1 仍可能把第一模态放大 2 倍、第二模态压缩为 1/2，而保辛条件 JᵀΩJ = Ω
        守恒各共轭平面上的投影有向面积之和，禁止这种跨模态的伪发散与伪耗散。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { SymplecticGuaranteesFigure };
