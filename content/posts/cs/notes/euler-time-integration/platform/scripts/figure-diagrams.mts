import {
  BE_TRAJECTORY,
  DEMO_FE_NEXT,
  DEMO_SE_NEXT,
  DEMO_SHEAR_MID,
  FE_TRAJECTORY,
  INITIAL_STATE,
  LEFT_VIEW,
  polylinePath,
  project,
  RIGHT_VIEW,
  radius,
  SE_TRAJECTORY,
  unitCircleArcPath,
} from '../../scripts/phase-space-model.ts';
import { PALETTE as C } from './palette.mts';

/** Figure 1: Harmonic oscillator phase-space comparison (from phase-space-model.ts). */
export function buildPhaseSpaceSvg(): string {
  const W = 760;
  const H = 430;
  const leftOrigin = project(LEFT_VIEW, { q: 0, p: 0 });
  const leftUnitR = (1 / (LEFT_VIEW.qMax - LEFT_VIEW.qMin)) * LEFT_VIEW.size;
  const rightOrigin = project(RIGHT_VIEW, { q: 0, p: 0 });
  const pStart = project(RIGHT_VIEW, INITIAL_STATE);
  const pMid = project(RIGHT_VIEW, DEMO_SHEAR_MID);
  const pFe = project(RIGHT_VIEW, DEMO_FE_NEXT);
  const pSe = project(RIGHT_VIEW, DEMO_SE_NEXT);
  const leftInit = project(LEFT_VIEW, INITIAL_STATE);

  const feFinalR = radius(FE_TRAJECTORY[FE_TRAJECTORY.length - 1]).toFixed(2);
  const beFinalR = radius(BE_TRAJECTORY[BE_TRAJECTORY.length - 1]).toFixed(2);
  const seFinalR = radius(SE_TRAJECTORY[SE_TRAJECTORY.length - 1]).toFixed(2);

  const ox = 30;
  const oy = 24;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <marker id="arr-axis" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${C.muted}"/>
    </marker>
    <marker id="arr-fe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${C.fe}"/>
    </marker>
    <marker id="arr-se" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${C.se}"/>
    </marker>
  </defs>

  <rect width="${W}" height="${H}" fill="${C.paper}"/>
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="12" fill="${C.cardBg}" stroke="${C.border}" stroke-width="1.2"/>

  <g transform="translate(${ox}, ${oy})">
    <text x="${LEFT_VIEW.left + LEFT_VIEW.size / 2}" y="22" text-anchor="middle" font-family="${C.fontSans}" font-size="14" font-weight="700" fill="${C.text}">多步相空间轨迹（ω = 1, Δt = 0.30）</text>
    <text x="${RIGHT_VIEW.left + RIGHT_VIEW.size / 2}" y="22" text-anchor="middle" font-family="${C.fontSans}" font-size="14" font-weight="700" fill="${C.text}">单步更新几何放大（Δt = 0.55）</text>

    <!-- Left Plot -->
    <rect x="${LEFT_VIEW.left}" y="${LEFT_VIEW.top}" width="${LEFT_VIEW.size}" height="${LEFT_VIEW.size}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
    <line x1="${LEFT_VIEW.left + 8}" y1="${leftOrigin.y}" x2="${LEFT_VIEW.left + LEFT_VIEW.size - 8}" y2="${leftOrigin.y}" stroke="${C.muted}" stroke-width="1.2" marker-end="url(#arr-axis)"/>
    <line x1="${leftOrigin.x}" y1="${LEFT_VIEW.top + LEFT_VIEW.size - 8}" x2="${leftOrigin.x}" y2="${LEFT_VIEW.top + 8}" stroke="${C.muted}" stroke-width="1.2" marker-end="url(#arr-axis)"/>
    <text x="${LEFT_VIEW.left + LEFT_VIEW.size - 12}" y="${leftOrigin.y - 8}" text-anchor="end" font-family="${C.fontSans}" font-size="13" font-style="italic" fill="${C.muted}">q</text>
    <text x="${leftOrigin.x + 10}" y="${LEFT_VIEW.top + 18}" font-family="${C.fontSans}" font-size="13" font-style="italic" fill="${C.muted}">p</text>

    <circle cx="${leftOrigin.x.toFixed(1)}" cy="${leftOrigin.y.toFixed(1)}" r="${leftUnitR.toFixed(1)}" fill="none" stroke="${C.muted}" stroke-width="1.5" stroke-dasharray="4 4"/>
    <path d="${polylinePath(LEFT_VIEW, FE_TRAJECTORY)}" fill="none" stroke="${C.fe}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${polylinePath(LEFT_VIEW, BE_TRAJECTORY)}" fill="none" stroke="${C.be}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${polylinePath(LEFT_VIEW, SE_TRAJECTORY)}" fill="none" stroke="${C.se}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${leftInit.x.toFixed(1)}" cy="${leftInit.y.toFixed(1)}" r="4.2" fill="${C.text}" stroke="${C.cardBg}" stroke-width="1.5"/>
    <text x="${(leftInit.x + 8).toFixed(1)}" y="${(leftInit.y - 8).toFixed(1)}" font-family="${C.fontSans}" font-size="12" font-weight="600" fill="${C.text}">(q₀, p₀)</text>

    <text x="${LEFT_VIEW.left + LEFT_VIEW.size - 10}" y="${LEFT_VIEW.top + 20}" text-anchor="end" font-family="${C.fontSans}" font-size="11" font-weight="700" fill="${C.fe}">FE 外扩 r=${feFinalR}</text>
    <text x="${LEFT_VIEW.left + 10}" y="${LEFT_VIEW.top + LEFT_VIEW.size - 10}" font-family="${C.fontSans}" font-size="11" font-weight="700" fill="${C.be}">BE 收缩 r=${beFinalR}</text>
    <text x="${LEFT_VIEW.left + LEFT_VIEW.size - 10}" y="${LEFT_VIEW.top + LEFT_VIEW.size - 10}" text-anchor="end" font-family="${C.fontSans}" font-size="11" font-weight="700" fill="${C.se}">SE 椭圆 r=${seFinalR}</text>

    <!-- Right Plot -->
    <rect x="${RIGHT_VIEW.left}" y="${RIGHT_VIEW.top}" width="${RIGHT_VIEW.size}" height="${RIGHT_VIEW.size}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
    <line x1="${RIGHT_VIEW.left + 8}" y1="${rightOrigin.y}" x2="${RIGHT_VIEW.left + RIGHT_VIEW.size - 8}" y2="${rightOrigin.y}" stroke="${C.muted}" stroke-width="1.2" marker-end="url(#arr-axis)"/>
    <line x1="${rightOrigin.x}" y1="${RIGHT_VIEW.top + RIGHT_VIEW.size - 8}" x2="${rightOrigin.x}" y2="${RIGHT_VIEW.top + 8}" stroke="${C.muted}" stroke-width="1.2" marker-end="url(#arr-axis)"/>
    <text x="${RIGHT_VIEW.left + RIGHT_VIEW.size - 12}" y="${rightOrigin.y - 8}" text-anchor="end" font-family="${C.fontSans}" font-size="13" font-style="italic" fill="${C.muted}">q</text>
    <text x="${rightOrigin.x + 10}" y="${RIGHT_VIEW.top + 18}" font-family="${C.fontSans}" font-size="13" font-style="italic" fill="${C.muted}">p</text>

    <path d="${unitCircleArcPath(RIGHT_VIEW, -0.22, 1.55)}" fill="none" stroke="${C.muted}" stroke-width="1.6" stroke-dasharray="4 4"/>
    <line x1="${pStart.x.toFixed(1)}" y1="${pStart.y.toFixed(1)}" x2="${pFe.x.toFixed(1)}" y2="${pFe.y.toFixed(1)}" stroke="${C.fe}" stroke-width="2.3" marker-end="url(#arr-fe)"/>
    <line x1="${pStart.x.toFixed(1)}" y1="${pStart.y.toFixed(1)}" x2="${pMid.x.toFixed(1)}" y2="${pMid.y.toFixed(1)}" stroke="${C.se}" stroke-width="2.3" marker-end="url(#arr-se)"/>
    <line x1="${pMid.x.toFixed(1)}" y1="${pMid.y.toFixed(1)}" x2="${pSe.x.toFixed(1)}" y2="${pSe.y.toFixed(1)}" stroke="${C.se}" stroke-width="2.3" marker-end="url(#arr-se)"/>

    <circle cx="${pStart.x.toFixed(1)}" cy="${pStart.y.toFixed(1)}" r="4.5" fill="${C.text}" stroke="${C.cardBg}" stroke-width="1.5"/>
    <circle cx="${pMid.x.toFixed(1)}" cy="${pMid.y.toFixed(1)}" r="4" fill="${C.cardBg}" stroke="${C.se}" stroke-width="2"/>
    <circle cx="${pFe.x.toFixed(1)}" cy="${pFe.y.toFixed(1)}" r="4.5" fill="${C.fe}"/>
    <circle cx="${pSe.x.toFixed(1)}" cy="${pSe.y.toFixed(1)}" r="4.5" fill="${C.se}"/>

    <text x="${(pStart.x - 10).toFixed(1)}" y="${(pStart.y - 10).toFixed(1)}" text-anchor="end" font-family="${C.fontSans}" font-size="12.5" font-weight="700" fill="${C.text}">zₙ</text>
    <text x="${((pStart.x + pFe.x) / 2 + 12).toFixed(1)}" y="${((pStart.y + pFe.y) / 2 - 14).toFixed(1)}" text-anchor="middle" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${C.fe}">FE 沿切线外冲</text>
    <text x="${(pMid.x - 10).toFixed(1)}" y="${((pStart.y + pMid.y) / 2 + 4).toFixed(1)}" text-anchor="end" font-family="${C.fontSans}" font-size="11.5" font-weight="600" fill="${C.se}">① 更新 p</text>
    <text x="${((pMid.x + pSe.x) / 2).toFixed(1)}" y="${(pMid.y + 18).toFixed(1)}" text-anchor="middle" font-family="${C.fontSans}" font-size="11.5" font-weight="600" fill="${C.se}">② 更新 q</text>
    <text x="${(pSe.x + 2).toFixed(1)}" y="${(pSe.y + 34).toFixed(1)}" text-anchor="middle" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${C.se}">SE 回到圆周附近</text>

    <g transform="translate(36, 354)">
      <line x1="0" y1="0" x2="22" y2="0" stroke="${C.muted}" stroke-width="1.6" stroke-dasharray="4 4"/>
      <text x="28" y="4" font-family="${C.fontSans}" font-size="12" fill="${C.muted}">精确等能圆</text>
      <line x1="130" y1="0" x2="152" y2="0" stroke="${C.fe}" stroke-width="2.2"/>
      <text x="158" y="4" font-family="${C.fontSans}" font-size="12" font-weight="600" fill="${C.fe}">Forward Euler</text>
      <line x1="290" y1="0" x2="312" y2="0" stroke="${C.se}" stroke-width="2.2"/>
      <text x="318" y="4" font-family="${C.fontSans}" font-size="12" font-weight="600" fill="${C.se}">Symplectic Euler</text>
      <line x1="466" y1="0" x2="488" y2="0" stroke="${C.be}" stroke-width="2.2"/>
      <text x="494" y="4" font-family="${C.fontSans}" font-size="12" font-weight="600" fill="${C.be}">Backward Euler</text>
    </g>
  </g>
</svg>`;
}

/** Figure 2: Symplectic area preservation and high-dimensional projection sum. */
export function buildSymplecticGuaranteesSvg(): string {
  const W = 760;
  const H = 370;
  const DT = 0.55;
  const PATCH_BASE = [
    { x: 0.25, y: 0.2 },
    { x: 0.95, y: 0.2 },
    { x: 0.95, y: 0.9 },
    { x: 0.25, y: 0.9 },
  ];
  const applyFE = (p: { x: number; y: number }) => ({ x: p.x + DT * p.y, y: p.y - DT * p.x });
  const applySE = (p: { x: number; y: number }) => {
    const np = p.y - DT * p.x;
    return { x: p.x + DT * np, y: np };
  };
  const applyBE = (p: { x: number; y: number }) => {
    const inv = 1 / (1 + DT * DT);
    return { x: inv * (p.x + DT * p.y), y: inv * (-DT * p.x + p.y) };
  };

  const L = { left: 32, top: 60, w: 320, h: 256, xMin: -0.2, xMax: 1.65, yMin: -0.58, yMax: 1.22 };
  const proj = (p: { x: number; y: number }) => ({
    x: L.left + ((p.x - L.xMin) / (L.xMax - L.xMin)) * L.w,
    y: L.top + ((L.yMax - p.y) / (L.yMax - L.yMin)) * L.h,
  });
  const poly = (pts: { x: number; y: number }[]) =>
    pts
      .map(proj)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');

  const orig = proj({ x: 0, y: 0 });

  const miniCard = (
    x: number,
    y: number,
    plane: string,
    badge: string,
    color: string,
    rx: number,
    ry: number,
    shear: number,
  ) => {
    const mw = 160;
    const mh = 94;
    const cx = x + mw / 2;
    const cy = y + mh / 2 + 4;
    const initPts = `${cx - 18},${cy - 14} ${cx + 18},${cy - 14} ${cx + 18},${cy + 14} ${cx - 18},${cy + 14}`;
    const mapPts = `${cx - rx + shear},${cy - ry} ${cx + rx + shear},${cy - ry} ${cx + rx - shear},${cy + ry} ${cx - rx - shear},${cy + ry}`;
    return `
      <rect x="${x}" y="${y}" width="${mw}" height="${mh}" rx="7" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.1"/>
      <line x1="${x + 10}" y1="${cy}" x2="${x + mw - 10}" y2="${cy}" stroke="${C.border}" stroke-width="1"/>
      <line x1="${cx}" y1="${y + mh - 10}" x2="${cx}" y2="${y + 20}" stroke="${C.border}" stroke-width="1"/>
      <polygon points="${initPts}" fill="${C.muted}" fill-opacity="0.16" stroke="${C.muted}" stroke-width="1.2" stroke-dasharray="3 2"/>
      <polygon points="${mapPts}" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.8"/>
      <text x="${x + 10}" y="${y + 17}" font-family="${C.fontSans}" font-size="11.5" font-weight="600" fill="${C.text}">${plane}</text>
      <text x="${x + mw - 10}" y="${y + 17}" text-anchor="end" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${color}">${badge}</text>
    `;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="${C.paper}"/>
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="12" fill="${C.cardBg}" stroke="${C.border}" stroke-width="1.2"/>

  <text x="${L.left + L.w / 2}" y="42" text-anchor="middle" font-family="${C.fontSans}" font-size="14" font-weight="700" fill="${C.text}">一维相空间微元面积演化（Δt = 0.55）</text>
  <rect x="${L.left}" y="${L.top}" width="${L.w}" height="${L.h}" rx="8" fill="${C.plotBg}" stroke="${C.borderLight}" stroke-width="1.2"/>
  <line x1="${L.left + 8}" y1="${orig.y.toFixed(1)}" x2="${L.left + L.w - 8}" y2="${orig.y.toFixed(1)}" stroke="${C.muted}" stroke-width="1.1"/>
  <line x1="${orig.x.toFixed(1)}" y1="${L.top + L.h - 8}" x2="${orig.x.toFixed(1)}" y2="${L.top + 8}" stroke="${C.muted}" stroke-width="1.1"/>
  <text x="${L.left + L.w - 12}" y="${(orig.y - 6).toFixed(1)}" text-anchor="end" font-family="${C.fontSans}" font-size="12" font-style="italic" fill="${C.muted}">q</text>
  <text x="${(orig.x + 8).toFixed(1)}" y="${L.top + 18}" font-family="${C.fontSans}" font-size="12" font-style="italic" fill="${C.muted}">p</text>

  <polygon points="${poly(PATCH_BASE)}" fill="${C.muted}" fill-opacity="0.16" stroke="${C.muted}" stroke-width="1.5" stroke-dasharray="4 3"/>
  <polygon points="${poly(PATCH_BASE.map(applyFE))}" fill="${C.fe}" fill-opacity="0.20" stroke="${C.fe}" stroke-width="2"/>
  <polygon points="${poly(PATCH_BASE.map(applyBE))}" fill="${C.be}" fill-opacity="0.22" stroke="${C.be}" stroke-width="2"/>
  <polygon points="${poly(PATCH_BASE.map(applySE))}" fill="${C.se}" fill-opacity="0.24" stroke="${C.se}" stroke-width="2.1"/>

  <text x="${L.left + 84}" y="${L.top + 38}" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${C.muted}">初始微元 A = 1</text>
  <text x="${L.left + 234}" y="${L.top + 90}" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${C.fe}">FE: ×1.30</text>
  <text x="${L.left + 120}" y="${L.top + 136}" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${C.be}">BE: ×0.77</text>
  <text x="${L.left + 188}" y="${L.top + 236}" font-family="${C.fontSans}" font-size="11.5" font-weight="700" fill="${C.se}">SE: 面积严格 = 1</text>

  <text x="556" y="42" text-anchor="middle" font-family="${C.fontSans}" font-size="14" font-weight="700" fill="${C.text}">高维区别：仅保体积 vs 保辛结构</text>

  <text x="384" y="76" font-family="${C.fontSans}" font-size="12" font-weight="700" fill="${C.fe}">✗ 仅保总体积（det J = 1）：跨模态能量失衡</text>
  ${miniCard(384, 86, '(q₁, p₁)', '面积 ×2', C.fe, 28, 20, 6)}
  ${miniCard(560, 86, '(q₂, p₂)', '面积 ×½', C.be, 13, 10, -3)}

  <text x="384" y="206" font-family="${C.fontSans}" font-size="12" font-weight="700" fill="${C.se}">✓ 保辛映射（JᵀΩJ = Ω）：各共轭平面投影面积和守恒</text>
  ${miniCard(384, 216, '(q₁, p₁)', '面积 = 1', C.se, 18, 15, 9)}
  ${miniCard(560, 216, '(q₂, p₂)', '面积 = 1', C.se, 18, 15, -7)}

  <text x="380" y="342" text-anchor="middle" font-family="${C.fontSans}" font-size="11.5" fill="${C.muted}">保辛条件排除跨模态虚假能量转移，保证特征值按 (λ, 1/λ) 成对出现并存在 Shadow Hamiltonian</text>
</svg>`;
}
