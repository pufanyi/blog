import type { MathHelpers } from './mathjax-svg.mts';
import { PALETTE as C } from './palette.mts';
import { slideShell } from './xhs-slides-core.mts';

export function buildExperimentSlides(
  { texSvg, richLine }: MathHelpers,
  figs: { f3: string; f4: string },
): { name: string; svg: string }[] {
  const s5 = slideShell(
    5,
    '非线性实验 ①',
    '开普勒行星轨道长期演化对比',
    `
  <image x="72" y="226" width="936" height="728" href="${figs.f3}" preserveAspectRatio="xMidYMid meet"/>

  <rect x="82" y="976" width="916" height="314" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="1026" font-family="${C.fontSans}" font-size="26" font-weight="700" fill="${C.text}">同一初值、四种积分器的长期命运：</text>
  <text x="114" y="1072" font-family="${C.fontSans}" font-size="23" fill="${C.fe}">• <tspan font-weight="700">Forward Euler</tspan>：每圈注入虚假能量，向外螺旋逃逸</text>
  <text x="114" y="1116" font-family="${C.fontSans}" font-size="23" fill="${C.be}">• <tspan font-weight="700">Backward Euler</tspan>：每步二维 Newton 求解，能量持续耗散并坠入恒星</text>
  <text x="114" y="1160" font-family="${C.fontSans}" font-size="23" fill="${C.se}">• <tspan font-weight="700">Symplectic Euler</tspan>：轨道有界、能量在初值附近周期振荡，呈现近日点进动</text>
  <text x="114" y="1204" font-family="${C.fontSans}" font-size="23" fill="${C.verlet}">• <tspan font-weight="700">Störmer–Verlet</tspan>：二阶保辛，能量振幅与轨道进动显著小于一阶格式</text>
  <text x="114" y="1254" font-family="${C.fontSans}" font-size="21" fill="${C.muted}">注：偏心率 e 越高，近日点曲率与局部最高频率越大，固定步长越容易失稳。</text>
  `,
  );

  const s6 = slideShell(
    6,
    '非线性实验 ②',
    '二维弹簧质点桁架频闪与能量对比',
    `
  <image x="72" y="230" width="936" height="658" href="${figs.f4}" preserveAspectRatio="xMidYMid meet"/>

  <rect x="82" y="916" width="916" height="374" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="968" font-family="${C.fontSans}" font-size="27" font-weight="700" fill="${C.text}">频闪残影 + 总机械能曲线一览：</text>
  <text x="114" y="1020" font-family="${C.fontSans}" font-size="24" fill="${C.fe}">• <tspan font-weight="700">Forward Euler</tspan>：弹簧拉伸迅速放大，第 27 步即彻底发散失稳</text>
  <text x="114" y="1070" font-family="${C.fontSans}" font-size="24" fill="${C.se}">• <tspan font-weight="700">Symplectic Euler</tspan>：满足稳定步长条件，保持清晰摆幅与有界能量</text>
  <text x="114" y="1120" font-family="${C.fontSans}" font-size="24" fill="${C.be}">• <tspan font-weight="700">Backward Euler</tspan>：单步线性化求解（截断负特征值保证半正定），</text>
  <text x="140" y="1158" font-family="${C.fontSans}" font-size="24" fill="${C.be}">稳定推进但总能量单调衰减，残影快速收拢至平衡位置</text>
  ${richLine({
    x: 114,
    y: 1220,
    fontSize: 22,
    color: C.muted,
    parts: [
      { text: '若继续调大刚度' },
      { tex: 'k', color: C.text },
      { text: '或步长' },
      { tex: String.raw`\Delta t`, color: C.text },
      { text: '超过稳定阈值，Symplectic 也会失稳，' },
    ],
  })}
  <text x="114" y="1254" font-family="${C.fontSans}" font-size="22" fill="${C.muted}">此时只有 Backward Euler 仍能稳住整个刚性网络。</text>
  `,
  );

  const s7 = slideShell(
    7,
    '总结与工程选型',
    '三种 Euler 积分速查表（建议收藏）',
    `
  <rect x="82" y="238" width="916" height="546" rx="16" fill="${C.soft}" stroke="${C.border}" stroke-width="1.6"/>
  <rect x="82" y="238" width="916" height="68" rx="16" fill="#e4dfd5"/>
  <text x="106" y="282" font-family="${C.fontSans}" font-size="23" font-weight="700" fill="${C.text}">积分格式</text>
  <text x="342" y="282" font-family="${C.fontSans}" font-size="23" font-weight="700" fill="${C.text}">稳定性与放大因子</text>
  <text x="656" y="282" font-family="${C.fontSans}" font-size="23" font-weight="700" fill="${C.text}">长期能量与开销</text>

  <line x1="82" y1="306" x2="998" y2="306" stroke="${C.border}" stroke-width="1.4"/>
  <text x="106" y="362" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.fe}">Forward Euler</text>
  <text x="106" y="396" font-family="${C.fontSans}" font-size="20" fill="${C.muted}">显式 · 全局一阶</text>
  <text x="342" y="356" font-family="${C.fontSans}" font-size="21" font-weight="700" fill="${C.fe}">无条件失稳</text>
  ${texSvg({
    tex: String.raw`|\lambda| = \sqrt{1 + \omega^2\Delta t^2} > 1`,
    x: 342,
    y: 404,
    height: 32,
    maxWidth: 280,
    color: C.text,
  })}
  <text x="656" y="362" font-family="${C.fontSans}" font-size="21.5" fill="${C.text}">持续注入虚假能量</text>
  <text x="656" y="396" font-family="${C.fontSans}" font-size="19.5" fill="${C.muted}">单步开销极低，高频最先发散</text>

  <line x1="82" y1="458" x2="998" y2="458" stroke="${C.slideBorderLight}" stroke-width="1.4"/>
  <text x="106" y="514" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.se}">Symplectic Euler</text>
  <text x="106" y="548" font-family="${C.fontSans}" font-size="20" fill="${C.muted}">半隐式 · 全局一阶</text>
  ${richLine({
    x: 342,
    y: 504,
    fontSize: 21,
    color: C.se,
    bold: true,
    parts: [
      { text: '条件稳定（稳定域内' },
      { tex: String.raw`|\lambda| = 1`, color: C.se },
      { text: '）' },
    ],
  })}
  ${texSvg({
    tex: String.raw`\Delta t < \frac{2}{\omega_{\max}}`,
    x: 342,
    y: 556,
    height: 44,
    maxWidth: 220,
    color: C.se,
  })}
  <text x="656" y="514" font-family="${C.fontSans}" font-size="21.5" fill="${C.text}">保持影子能量，有界振荡</text>
  <text x="656" y="548" font-family="${C.fontSans}" font-size="19.5" fill="${C.muted}">可分离系统下显式求值、低开销</text>

  <line x1="82" y1="616" x2="998" y2="616" stroke="${C.slideBorderLight}" stroke-width="1.4"/>
  <text x="106" y="672" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.be}">Backward Euler</text>
  <text x="106" y="706" font-family="${C.fontSans}" font-size="20" fill="${C.muted}">隐式 · 全局一阶</text>
  <text x="342" y="662" font-family="${C.fontSans}" font-size="21" font-weight="700" fill="${C.be}">无条件稳定（A/L-stable）</text>
  ${texSvg({
    tex: String.raw`|\lambda| = \frac{1}{\sqrt{1 + \omega^2\Delta t^2}} < 1`,
    x: 342,
    y: 718,
    height: 46,
    maxWidth: 275,
    color: C.text,
  })}
  <text x="656" y="672" font-family="${C.fontSans}" font-size="21.5" fill="${C.text}">衰减高频，同时耗散低频能量</text>
  <text x="656" y="706" font-family="${C.fontSans}" font-size="19.5" fill="${C.muted}">需解稀疏线性系统或 Newton 迭代</text>

  <rect x="82" y="814" width="916" height="476" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="870" font-family="${C.fontSans}" font-size="30" font-weight="700" fill="${C.text}">工程选型三条原则</text>

  <text x="114" y="932" font-family="${C.fontSans}" font-size="26" font-weight="700" fill="${C.fe}">✗ Forward Euler</text>
  <text x="114" y="972" font-family="${C.fontSans}" font-size="23" fill="${C.muted}">对无阻尼振荡系统无条件失稳，实际力学仿真中基本不直接使用。</text>

  <text x="114" y="1040" font-family="${C.fontSans}" font-size="26" font-weight="700" fill="${C.se}">✓ Symplectic Euler</text>
  <text x="114" y="1080" font-family="${C.fontSans}" font-size="23" fill="${C.muted}">适合刚度适中、步长充裕或需要长期保持能量活力的场景</text>
  <text x="114" y="1114" font-family="${C.fontSans}" font-size="23" fill="${C.muted}">（粒子系统、游戏轻量物理、天体轨道积分），低开销且无长期漂移。</text>

  <text x="114" y="1182" font-family="${C.fontSans}" font-size="26" font-weight="700" fill="${C.be}">✓ Backward Euler</text>
  <text x="114" y="1222" font-family="${C.fontSans}" font-size="23" fill="${C.muted}">适合刚性弹性体、布料、高分辨率网格与复杂接触仿真；以可控求解</text>
  <text x="114" y="1256" font-family="${C.fontSans}" font-size="23" fill="${C.muted}">开销与数值阻尼，换取摆脱显式步长上限的大步长稳定推进。</text>
  `,
  );

  return [
    { name: '05-kepler-experiment', svg: s5 },
    { name: '06-mass-spring-experiment', svg: s6 },
    { name: '07-summary-table', svg: s7 },
  ];
}
