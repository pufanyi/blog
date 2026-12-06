import type { CSSProperties } from 'react';

interface Point2D {
  x: number;
  y: number;
}

// Exact 1D harmonic oscillator (omega = 1, dt = 0.55) patch transformation
// Initial square patch in (q, p) coordinates: [0.25, 0.95] x [0.2, 0.9]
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

// Left panel plot viewport: (q, p) in [-0.2, 1.65] x [-0.58, 1.22]
const LEFT = {
  width: 296,
  height: 248,
  xMin: -0.2,
  xMax: 1.65,
  yMin: -0.58,
  yMax: 1.22,
} as const;

const MINI = {
  width: 140,
  height: 96,
  cx: 70,
  cy: 52,
} as const;

function projectLeft(p: Point2D): Point2D {
  return {
    x: ((p.x - LEFT.xMin) / (LEFT.xMax - LEFT.xMin)) * LEFT.width,
    y: ((LEFT.yMax - p.y) / (LEFT.yMax - LEFT.yMin)) * LEFT.height,
  };
}

function polygonPoints(pts: readonly Point2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function miniRect(rx: number, ry: number, shear = 0): string {
  const pts: Point2D[] = [
    { x: MINI.cx - rx + shear, y: MINI.cy - ry },
    { x: MINI.cx + rx + shear, y: MINI.cy - ry },
    { x: MINI.cx + rx - shear, y: MINI.cy + ry },
    { x: MINI.cx - rx - shear, y: MINI.cy + ry },
  ];
  return polygonPoints(pts);
}

function leftOverlayStyle(x: number, y: number): CSSProperties {
  return {
    '--se-sg-x': `${((x / LEFT.width) * 100).toFixed(2)}%`,
    '--se-sg-y': `${((y / LEFT.height) * 100).toFixed(2)}%`,
  } as CSSProperties;
}

function MathInline({ tex }: { tex: string }) {
  return <span className="math-inline">{`\\(${tex}\\)`}</span>;
}

interface MiniPlaneCardProps {
  planeTex: string;
  badgeTex: string;
  badgeTone: 'fe' | 'be' | 'se';
  mappedPoints: string;
  mappedClass: string;
  ariaLabel: string;
}

function MiniPlaneCard({
  planeTex,
  badgeTex,
  badgeTone,
  mappedPoints,
  mappedClass,
  ariaLabel,
}: MiniPlaneCardProps) {
  return (
    <div className="se-sg-mini-stage">
      <svg viewBox={`0 0 ${MINI.width} ${MINI.height}`} role="img" aria-label={ariaLabel}>
        <rect
          className="se-sg-mini-bg"
          x="0.5"
          y="0.5"
          width={MINI.width - 1}
          height={MINI.height - 1}
          rx="5"
        />
        <line className="se-sg-axis" x1="8" y1={MINI.cy} x2={MINI.width - 8} y2={MINI.cy} />
        <line className="se-sg-axis" x1={MINI.cx} y1={MINI.height - 8} x2={MINI.cx} y2="14" />
        <polygon className="se-sg-patch-init" points={miniRect(18, 15)} />
        <polygon className={mappedClass} points={mappedPoints} />
      </svg>
      <span className="se-sg-mini-tex">
        <MathInline tex={planeTex} />
      </span>
      <span className={`se-sg-badge se-sg-badge-${badgeTone}`}>
        面积 <MathInline tex={badgeTex} />
      </span>
    </div>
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

  return (
    <figure className="se-sg">
      <div className="se-sg-panel">
        <div className="se-sg-grid">
          {/* Left column: 1D phase plane area deformation */}
          <div className="se-sg-col">
            <div className="se-sg-heading">
              一维相平面：单步面元变形（
              <MathInline tex={String.raw`\omega = 1,\; \Delta t = 0.55`} />）
            </div>

            <div className="se-sg-left-stage">
              <svg
                viewBox={`0 0 ${LEFT.width} ${LEFT.height}`}
                role="img"
                aria-label={`一维相平面单步面元变形：初始正方形区域经 Forward Euler 放大至 ${detFE} 倍，Backward Euler 收缩至 ${detBE} 倍，Symplectic Euler 通过错切严格保持面积为 1`}
              >
                <title>一维相平面单步面元面积变化</title>
                <desc>
                  在一维谐振子（ω = 1，Δt = 0.55）的 (q, p) 相平面中，将初始正方形区域 D_0
                  分别用三种一阶欧拉法映射一步：Forward Euler 面积倍率 det J = {detFE}（膨胀），
                  Backward Euler 面积倍率 det J = {detBE}（收缩），Symplectic Euler 错切后面积倍率
                  det J = 1.00（严格守恒）。
                </desc>
                <rect
                  className="se-sg-plot-bg"
                  x="0.5"
                  y="0.5"
                  width={LEFT.width - 1}
                  height={LEFT.height - 1}
                  rx="6"
                />
                <line
                  className="se-sg-axis"
                  x1="8"
                  y1={leftOrigin.y}
                  x2={LEFT.width - 8}
                  y2={leftOrigin.y}
                />
                <line
                  className="se-sg-axis"
                  x1={leftOrigin.x}
                  y1={LEFT.height - 8}
                  x2={leftOrigin.x}
                  y2="8"
                />
                <polygon className="se-sg-patch-init" points={basePoly} />
                <polygon className="se-sg-patch-fe" points={fePoly} />
                <polygon className="se-sg-patch-be" points={bePoly} />
                <polygon className="se-sg-patch-se" points={sePoly} />
              </svg>

              <span
                className="se-sg-tex se-sg-axis-tex"
                style={leftOverlayStyle(LEFT.width - 14, leftOrigin.y + 15)}
              >
                <MathInline tex="q" />
              </span>
              <span
                className="se-sg-tex se-sg-axis-tex"
                style={leftOverlayStyle(leftOrigin.x + 14, 14)}
              >
                <MathInline tex="p" />
              </span>
            </div>

            <div className="se-sg-legend-grid">
              <div className="se-sg-legend-item">
                <span className="se-sg-swatch se-sg-swatch-init" aria-hidden="true" />
                <span>
                  初始 <MathInline tex="D_0" />
                  （面积 <MathInline tex="1" />）
                </span>
              </div>
              <div className="se-sg-legend-item">
                <span className="se-sg-swatch se-sg-swatch-se" aria-hidden="true" />
                <span>
                  Symplectic（
                  <MathInline tex={String.raw`\times 1.00`} />）
                </span>
              </div>
              <div className="se-sg-legend-item">
                <span className="se-sg-swatch se-sg-swatch-fe" aria-hidden="true" />
                <span>
                  Forward（
                  <MathInline tex={String.raw`\times ${detFE}`} />）
                </span>
              </div>
              <div className="se-sg-legend-item">
                <span className="se-sg-swatch se-sg-swatch-be" aria-hidden="true" />
                <span>
                  Backward（
                  <MathInline tex={String.raw`\times ${detBE}`} />）
                </span>
              </div>
            </div>
          </div>

          {/* Right column: High-dimensional volume-preserving vs symplectic */}
          <div className="se-sg-col se-sg-col-right">
            <div className="se-sg-heading">
              高维相空间（
              <MathInline tex="d = 2" />
              ）：保体积 <MathInline tex={String.raw`\neq`} /> 保辛
            </div>

            <div className="se-sg-group">
              <div className="se-sg-row-label se-sg-row-warn">
                仅保体积（
                <MathInline tex={String.raw`\det J = 1`} />
                ）：总 4D 体积不变，但模态一胀一缩
              </div>
              <div className="se-sg-mini-row">
                <MiniPlaneCard
                  planeTex="(q_1, p_1)"
                  badgeTex={String.raw`\times 2`}
                  badgeTone="fe"
                  mappedPoints={miniRect(25.5, 21.2)}
                  mappedClass="se-sg-patch-fe"
                  ariaLabel="仅保体积映射下第一共轭平面 (q_1, p_1) 投影面积放大为 2 倍"
                />
                <span className="se-sg-op" aria-hidden="true">
                  <MathInline tex={String.raw`\times`} />
                </span>
                <MiniPlaneCard
                  planeTex="(q_2, p_2)"
                  badgeTex={String.raw`\times \tfrac{1}{2}`}
                  badgeTone="be"
                  mappedPoints={miniRect(12.7, 10.6)}
                  mappedClass="se-sg-patch-be"
                  ariaLabel="仅保体积映射下第二共轭平面 (q_2, p_2) 投影面积压缩为 1/2"
                />
              </div>
            </div>

            <div className="se-sg-group">
              <div className="se-sg-row-label se-sg-row-ok">
                保辛（
                <MathInline tex={String.raw`J^{\top}\Omega J = \Omega`} />
                ）：各共轭平面错切变形，投影面积严格守恒
              </div>
              <div className="se-sg-mini-row">
                <MiniPlaneCard
                  planeTex="(q_1, p_1)"
                  badgeTex={String.raw`\times 1`}
                  badgeTone="se"
                  mappedPoints={miniRect(18, 15, 11)}
                  mappedClass="se-sg-patch-se"
                  ariaLabel="保辛映射下第一共轭平面 (q_1, p_1) 错切变形且面积守恒"
                />
                <span className="se-sg-op" aria-hidden="true">
                  <MathInline tex="+" />
                </span>
                <MiniPlaneCard
                  planeTex="(q_2, p_2)"
                  badgeTex={String.raw`\times 1`}
                  badgeTone="se"
                  mappedPoints={miniRect(18, 15, -9)}
                  mappedClass="se-sg-patch-se"
                  ariaLabel="保辛映射下第二共轭平面 (q_2, p_2) 错切变形且面积守恒"
                />
              </div>
            </div>

            <div className="se-sg-notes">
              <p>虚线框为初始投影，彩色多边形为单步演化结果</p>
              <p>
                保辛 <MathInline tex={String.raw`\Rightarrow`} /> 特征值按{' '}
                <MathInline tex={String.raw`(\lambda, 1/\lambda)`} /> 成对，排除伪吸引子与全局发散
              </p>
            </div>
          </div>
        </div>
      </div>

      <figcaption>
        左：一维振子（
        <MathInline tex={String.raw`\omega = 1,\; \Delta t = 0.55`} />
        ）中初始面元 <MathInline tex="D_0" /> 经一步映射后的面积变化——Forward Euler 使面积膨胀为{' '}
        <MathInline tex={String.raw`1 + \Delta t^2 \approx ${detFE}`} /> 倍，Backward Euler 收缩为{' '}
        <MathInline tex={String.raw`(1 + \Delta t^2)^{-1} \approx ${detBE}`} /> 倍，Symplectic Euler
        仅做保面积错切（倍率严格为 <MathInline tex="1" />
        ）。右：高维（
        <MathInline tex="d = 2" />
        ）下仅满足 Liouville 体积守恒 <MathInline tex={String.raw`\det J = 1`} />{' '}
        仍可能把第一模态放大 <MathInline tex="2" /> 倍、第二模态压缩为 <MathInline tex="1/2" />
        ，而保辛条件 <MathInline tex={String.raw`J^{\top}\Omega J = \Omega`} />{' '}
        守恒各共轭平面上的投影有向面积之和，禁止这种跨模态的伪发散与伪耗散。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { SymplecticGuaranteesFigure };
