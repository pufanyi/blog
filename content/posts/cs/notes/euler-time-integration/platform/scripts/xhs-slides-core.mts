import type { MathHelpers } from './mathjax-svg.mts';
import { PALETTE as C } from './palette.mts';

export const SLIDE_W = 1080;
export const SLIDE_H = 1440;
export const SLIDE_TOTAL = 7;

export function slideShell(page: number, tag: string, title: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${SLIDE_W} ${SLIDE_H}" width="${SLIDE_W}" height="${SLIDE_H}">
  <rect width="${SLIDE_W}" height="${SLIDE_H}" fill="${C.paper}"/>
  <rect x="34" y="34" width="${SLIDE_W - 68}" height="${SLIDE_H - 68}" rx="28" fill="${C.slideCard}" stroke="${C.border}" stroke-width="2"/>

  <text x="82" y="106" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.se}" letter-spacing="1">${tag}</text>
  <text x="${SLIDE_W - 82}" y="106" text-anchor="end" font-family="${C.fontMono}" font-size="24" font-weight="700" fill="${C.muted}">${String(page).padStart(2, '0')} / ${String(SLIDE_TOTAL).padStart(2, '0')}</text>
  <line x1="82" y1="126" x2="${SLIDE_W - 82}" y2="126" stroke="${C.slideBorderLight}" stroke-width="2"/>

  <text x="82" y="194" font-family="${C.fontSans}" font-size="44" font-weight="700" fill="${C.text}">${title}</text>

  ${body}

  <line x1="82" y1="${SLIDE_H - 110}" x2="${SLIDE_W - 82}" y2="${SLIDE_H - 110}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="82" y="${SLIDE_H - 68}" font-family="${C.fontSans}" font-size="22" fill="${C.muted}">物理仿真笔记 · Euler Time Integration</text>
  <text x="${SLIDE_W - 82}" y="${SLIDE_H - 68}" text-anchor="end" font-family="${C.fontSans}" font-size="22" fill="${C.muted}">完整交互实验见个人博客</text>
</svg>`;
}

export function buildCoreSlides(
  { texSvg, richLine }: MathHelpers,
  figs: { f1: string; f2: string },
): { name: string; svg: string }[] {
  const s1 = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${SLIDE_W} ${SLIDE_H}" width="${SLIDE_W}" height="${SLIDE_H}">
  <rect width="${SLIDE_W}" height="${SLIDE_H}" fill="${C.paper}"/>
  <rect x="34" y="34" width="${SLIDE_W - 68}" height="${SLIDE_H - 68}" rx="28" fill="${C.slideCard}" stroke="${C.border}" stroke-width="2"/>

  <rect x="82" y="96" width="276" height="46" rx="23" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="220" y="127" text-anchor="middle" font-family="${C.fontSans}" font-size="22" font-weight="700" fill="${C.se}">物理仿真 · 数值积分笔记</text>

  <text x="82" y="246" font-family="${C.fontSans}" font-size="68" font-weight="700" fill="${C.text}">Euler Time Integration</text>
  <text x="82" y="324" font-family="${C.fontSans}" font-size="42" font-weight="700" fill="${C.muted}">同样是一阶格式，为什么差这么多？</text>

  <rect x="82" y="378" width="286" height="84" rx="14" fill="${C.soft}" stroke="${C.fe}" stroke-width="2"/>
  <text x="108" y="414" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.fe}">Forward Euler</text>
  <text x="108" y="446" font-family="${C.fontSans}" font-size="20" fill="${C.muted}">持续注能 · 螺旋发散</text>

  <rect x="396" y="378" width="294" height="84" rx="14" fill="${C.soft}" stroke="${C.se}" stroke-width="2"/>
  <text x="422" y="414" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.se}">Symplectic Euler</text>
  <text x="422" y="446" font-family="${C.fontSans}" font-size="20" fill="${C.muted}">保辛结构 · 能量有界</text>

  <rect x="718" y="378" width="280" height="84" rx="14" fill="${C.soft}" stroke="${C.be}" stroke-width="2"/>
  <text x="744" y="414" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.be}">Backward Euler</text>
  <text x="744" y="446" font-family="${C.fontSans}" font-size="20" fill="${C.muted}">无条件稳定 · 数值阻尼</text>

  <image x="72" y="510" width="936" height="530" href="${figs.f1}" preserveAspectRatio="xMidYMid meet"/>

  <rect x="82" y="1084" width="916" height="196" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="1136" font-family="${C.fontSans}" font-size="26" font-weight="700" fill="${C.text}">这篇笔记一次讲透 3 个核心问题：</text>
  <text x="114" y="1182" font-family="${C.fontSans}" font-size="24" fill="${C.muted}">1. 相空间几何与单步放大因子：为什么刚性网格容易炸</text>
  <text x="114" y="1222" font-family="${C.fontSans}" font-size="24" fill="${C.muted}">2. Backward Euler 的 Incremental Potential 变分优化视角</text>
  <text x="114" y="1262" font-family="${C.fontSans}" font-size="24" fill="${C.muted}">3. 保辛映射、Shadow Hamiltonian 与开普勒/弹簧质点实测对比</text>

  <text x="82" y="${SLIDE_H - 68}" font-family="${C.fontSans}" font-size="22" fill="${C.muted}">左滑看完整图解与推导 →</text>
  <text x="${SLIDE_W - 82}" y="${SLIDE_H - 68}" text-anchor="end" font-family="${C.fontMono}" font-size="22" fill="${C.muted}">01 / 07</text>
</svg>`;

  const s2 = slideShell(
    2,
    '一阶格式与稳定性',
    '只差几个下标，相空间几何完全不同',
    `
  <rect x="82" y="232" width="292" height="206" rx="14" fill="${C.soft}" stroke="${C.fe}" stroke-width="2"/>
  <text x="228" y="266" text-anchor="middle" font-family="${C.fontSans}" font-size="22" font-weight="700" fill="${C.fe}">Forward (explicit)</text>
  ${texSvg({
    tex: String.raw`\begin{aligned}x_{n+1} &= x_n + \Delta t\,v_n \\ v_{n+1} &= v_n + \Delta t\,M^{-1}f(x_n)\end{aligned}`,
    x: 228,
    y: 330,
    height: 68,
    maxWidth: 262,
    align: 'center',
  })}
  <line x1="106" y1="382" x2="350" y2="382" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`|\lambda| = \sqrt{1 + \omega^2\Delta t^2} > 1`,
    x: 228,
    y: 410,
    height: 28,
    maxWidth: 256,
    color: C.fe,
    align: 'center',
  })}

  <rect x="394" y="232" width="292" height="206" rx="14" fill="${C.soft}" stroke="${C.se}" stroke-width="2"/>
  <text x="540" y="266" text-anchor="middle" font-family="${C.fontSans}" font-size="22" font-weight="700" fill="${C.se}">Symplectic (semi-implicit)</text>
  ${texSvg({
    tex: String.raw`\begin{aligned}v_{n+1} &= v_n + \Delta t\,M^{-1}f(x_n) \\ x_{n+1} &= x_n + \Delta t\,v_{n+1}\end{aligned}`,
    x: 540,
    y: 330,
    height: 68,
    maxWidth: 262,
    align: 'center',
  })}
  <line x1="418" y1="382" x2="662" y2="382" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`|\lambda| = 1 \;\; (\omega\Delta t < 2)`,
    x: 540,
    y: 410,
    height: 24,
    maxWidth: 256,
    color: C.se,
    align: 'center',
  })}

  <rect x="706" y="232" width="292" height="206" rx="14" fill="${C.soft}" stroke="${C.be}" stroke-width="2"/>
  <text x="852" y="266" text-anchor="middle" font-family="${C.fontSans}" font-size="22" font-weight="700" fill="${C.be}">Backward (implicit)</text>
  ${texSvg({
    tex: String.raw`\begin{aligned}x_{n+1} &= x_n + \Delta t\,v_{n+1} \\ v_{n+1} &= v_n + \Delta t\,M^{-1}f(x_{n+1})\end{aligned}`,
    x: 852,
    y: 330,
    height: 68,
    maxWidth: 262,
    align: 'center',
  })}
  <line x1="730" y1="382" x2="974" y2="382" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`|\lambda| = \frac{1}{\sqrt{1 + \omega^2\Delta t^2}} < 1`,
    x: 852,
    y: 410,
    height: 42,
    maxWidth: 260,
    color: C.be,
    align: 'center',
  })}

  <image x="72" y="454" width="936" height="528" href="${figs.f1}" preserveAspectRatio="xMidYMid meet"/>

  <rect x="82" y="1000" width="916" height="296" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="1048" font-family="${C.fontSans}" font-size="27" font-weight="700" fill="${C.text}">多自由度刚性系统的步长瓶颈</text>
  <text x="114" y="1096" font-family="${C.fontSans}" font-size="22.5" fill="${C.text}">• 线性化弹性系统解耦为一组独立谐振子，最高固有频率由最硬/最细单元决定：</text>
  <rect x="114" y="1116" width="852" height="72" rx="10" fill="${C.slideCard}" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`M\ddot{u} + Ku = 0, \qquad \omega_{\max} \propto \sqrt{\frac{k}{m}}, \qquad \Delta t < \frac{2}{\omega_{\max}}`,
    x: 540,
    y: 1152,
    height: 54,
    maxWidth: 810,
    align: 'center',
  })}
  <text x="114" y="1226" font-family="${C.fontSans}" font-size="22.5" fill="${C.text}">• 一旦提高材料刚度或加密网格，显式步长会被压到毫秒甚至微秒级；</text>
  <text x="114" y="1266" font-family="${C.fontSans}" font-size="22.5" fill="${C.be}">• Backward Euler 无条件稳定（A/L-stable），可大步长推进但伴随数值阻尼。</text>
  `,
  );

  const s3 = slideShell(
    3,
    '隐式求解与优化视角',
    'Backward Euler 的变分优化视角',
    `
  <rect x="82" y="238" width="916" height="282" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="286" font-family="${C.fontSans}" font-size="27" font-weight="700" fill="${C.be}">1. 单步线性近似 vs 完整 Newton 迭代</text>
  <text x="114" y="330" font-family="${C.fontSans}" font-size="22" fill="${C.text}">在当前位置处对非线性力做一阶 Taylor 展开，整理为线性方程组：</text>
  <rect x="114" y="352" width="852" height="92" rx="12" fill="${C.slideCard}" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`\left[M - \Delta t^2\frac{\partial f}{\partial x}(x_n)\right]v_{n+1} = Mv_n + \Delta t\,f(x_n)`,
    x: 540,
    y: 398,
    height: 54,
    maxWidth: 800,
    align: 'center',
  })}
  <text x="114" y="486" font-family="${C.fontSans}" font-size="20.5" fill="${C.muted}">实时图形学（GAMES 201）常用单步线性近似；离线高精度接触仿真需多轮 Newton 迭代。</text>

  <rect x="82" y="546" width="916" height="404" rx="18" fill="${C.soft}" stroke="${C.be}" stroke-width="2"/>
  <text x="114" y="594" font-family="${C.fontSans}" font-size="27" font-weight="700" fill="${C.be}">2. 变分优化视角：Incremental Potential</text>
  <text x="114" y="638" font-family="${C.fontSans}" font-size="22" fill="${C.text}">定义惯性预测位置后，隐式时间步等价于无约束优化问题：</text>
  <rect x="114" y="660" width="852" height="106" rx="12" fill="${C.slideCard}" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`x_{n+1} = \arg\min_x \left[\frac{1}{2}(x - \tilde{x}_n)^{\top}M(x - \tilde{x}_n) + \Delta t^2 V(x)\right], \quad \tilde{x}_n = x_n + \Delta t\,v_n`,
    x: 540,
    y: 713,
    height: 52,
    maxWidth: 816,
    align: 'center',
  })}
  <text x="114" y="810" font-family="${C.fontSans}" font-size="22.5" fill="${C.text}">• <tspan font-weight="700">惯性项</tspan>：使新位置靠近无外力滑行的惯性预测点</text>
  <text x="114" y="856" font-family="${C.fontSans}" font-size="22.5" fill="${C.text}">• <tspan font-weight="700">势能项</tspan>：把系统拉向低势能平衡构型，相对权重按步长平方增长</text>
  <text x="114" y="902" font-family="${C.fontSans}" font-size="22" fill="${C.be}">• 步长越大，系统越倾向直接向低势能态松弛，即 Numerical Damping 的本质</text>

  <rect x="82" y="976" width="916" height="318" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="1024" font-family="${C.fontSans}" font-size="27" font-weight="700" fill="${C.text}">3. 工程求解 Newton 步时的两类关键数值问题</text>
  <rect x="114" y="1046" width="852" height="72" rx="10" fill="${C.slideCard}" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`\left(M + \Delta t^2 \nabla^2 V(x^{(k)})\right)\Delta x = -\nabla E(x^{(k)})`,
    x: 540,
    y: 1082,
    height: 36,
    maxWidth: 800,
    align: 'center',
  })}
  ${richLine({
    x: 114,
    y: 1164,
    fontSize: 22,
    parts: [
      { text: '① 病态条件数', color: C.fe, bold: true },
      { text: '：大步长下条件数按' },
      { tex: String.raw`O(\omega_{\max}^2 \Delta t^2)` },
      { text: '增长，CG 迭代收敛变慢。' },
    ],
  })}
  <text x="114" y="1212" font-family="${C.fontSans}" font-size="22" fill="${C.text}"><tspan font-weight="700" fill="${C.fe}">② Hessian 非正定</tspan>：弹性体屈曲时势能 Hessian 出现负特征值，</text>
  <text x="140" y="1250" font-family="${C.fontSans}" font-size="22" fill="${C.muted}">工程上需将局部 Hessian 投影到半正定锥并配合 Line Search 保证下降。</text>
  `,
  );

  const s4 = slideShell(
    4,
    '保辛结构与影子能量',
    '为什么 Symplectic Euler 长期不漂移？',
    `
  <rect x="82" y="226" width="916" height="122" rx="14" fill="${C.soft}" stroke="${C.se}" stroke-width="2"/>
  <text x="114" y="276" font-family="${C.fontSans}" font-size="24" font-weight="700" fill="${C.se}">保辛条件：</text>
  ${texSvg({
    tex: String.raw`J^{\top}\Omega J = \Omega, \qquad \Omega = \begin{bmatrix} 0 & I \\ -I & 0 \end{bmatrix}`,
    x: 540,
    y: 268,
    height: 52,
    maxWidth: 500,
    color: C.se,
    align: 'center',
  })}
  ${richLine({
    x: 114,
    y: 330,
    fontSize: 20.5,
    color: C.muted,
    parts: [
      { text: 'Symplectic Euler 拆成两次交替错切（' },
      { tex: String.raw`\det J_1 = \det J_2 = 1`, color: C.se },
      { text: '），复合严格保辛。' },
    ],
  })}

  <image x="72" y="364" width="936" height="452" href="${figs.f2}" preserveAspectRatio="xMidYMid meet"/>

  <rect x="82" y="832" width="916" height="464" rx="18" fill="${C.soft}" stroke="${C.slideBorderLight}" stroke-width="1.5"/>
  <text x="114" y="878" font-family="${C.fontSans}" font-size="26" font-weight="700" fill="${C.text}">保辛条件带来的三条核心推论：</text>

  <text x="114" y="926" font-family="${C.fontSans}" font-size="23" font-weight="700" fill="${C.se}">1. 高维投影面积和守恒（强于 Liouville 保体积）</text>
  <text x="114" y="962" font-family="${C.fontSans}" font-size="21" fill="${C.muted}">排除“一个模态放大 2 倍、另一个压缩为 1/2”的跨模态虚假能量转移。</text>

  ${richLine({
    x: 114,
    y: 1012,
    fontSize: 23,
    color: C.se,
    bold: true,
    parts: [
      { text: '2. 特征值按' },
      { tex: String.raw`(\lambda,\, 1/\lambda)`, color: C.se },
      { text: '成对约束' },
    ],
  })}
  <text x="114" y="1048" font-family="${C.fontSans}" font-size="21" fill="${C.muted}">稳定域内振荡模态特征值被迫锁死在单位圆上，既不单向发散也不全局阻尼。</text>

  <text x="114" y="1098" font-family="${C.fontSans}" font-size="23" font-weight="700" fill="${C.se}">3. 存在 Shadow Hamiltonian（影子哈密顿量）</text>
  ${richLine({
    x: 114,
    y: 1134,
    fontSize: 21,
    color: C.muted,
    parts: [
      { text: '离散点严格守恒修正能量，真实能量仅做' },
      { tex: String.raw`O(\Delta t)`, color: C.text },
      { text: '有界振荡；一维谐振子精确影子能量：' },
    ],
  })}

  <rect x="114" y="1154" width="852" height="78" rx="10" fill="${C.slideCard}" stroke="${C.slideBorderLight}" stroke-width="1.2"/>
  ${texSvg({
    tex: String.raw`\hat{H}(q, p) = \frac{p^2}{2m} + \frac{1}{2}kq^2 - \frac{k\Delta t}{2m}qp`,
    x: 540,
    y: 1193,
    height: 46,
    maxWidth: 780,
    align: 'center',
  })}
  <text x="114" y="1268" font-family="${C.fontSans}" font-size="20.5" fill="${C.muted}">将“先 v 后 x”与“先 x 后 v”各走半步复合，即得二阶保辛 Störmer–Verlet / Leapfrog。</text>
  `,
  );

  return [
    { name: '01-cover', svg: s1 },
    { name: '02-formulas-phase-space', svg: s2 },
    { name: '03-backward-optimization', svg: s3 },
    { name: '04-symplectic-geometry', svg: s4 },
  ];
}
