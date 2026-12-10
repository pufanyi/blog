# 小红书图文笔记发布包：Euler Time Integration

## 配图上传顺序（共 7 张，3:4 比例，1080×1440px）

直接按文件名顺序批量上传 `slides/` 目录下的 7 张图片即可：

1. [01-cover.png](slides/01-cover.png) — 封面：三种 Euler 积分一眼对比 + 相空间轨迹预览
2. [02-formulas-phase-space.png](slides/02-formulas-phase-space.png) — 三种格式公式、放大因子与刚性网格步长瓶颈
3. [03-backward-optimization.png](slides/03-backward-optimization.png) — Backward Euler 单步线性近似、Incremental Potential 变分优化视角与数值问题
4. [04-symplectic-geometry.png](slides/04-symplectic-geometry.png) — 保辛结构、高维投影面积和、成对特征值与 Shadow Hamiltonian
5. [05-kepler-experiment.png](slides/05-kepler-experiment.png) — 开普勒行星轨道长期演化 + 总机械能曲线实测对比
6. [06-mass-spring-experiment.png](slides/06-mass-spring-experiment.png) — 二维弹簧质点桁架 3 栏频闪残影 + 总机械能曲线对比
7. [07-summary-table.png](slides/07-summary-table.png) — 三种 Euler 积分对比速查表与工程选型原则

---

## 备选标题（任选一条，控制在 20 字以内）

- 物理仿真必看：3 种 Euler 积分为什么差这么多？
- 同样是一阶时间积分，为什么显式会炸、隐式发黏？
- GAMES201 笔记：一文看懂 Forward/Backward/Symplectic Euler

---

## 正文文案（可直接复制）

做物理仿真或游戏物理引擎时，最先遇到的三个一阶时间积分格式——Forward Euler、Symplectic Euler、Backward Euler——在公式上只差几个下标，收敛阶数也全是 O(Δt)，实际跑起来却天差地别：

🔴 Forward Euler：沿相空间切线外推，每步都在偷偷注入虚假能量，对无阻尼振荡系统无条件失稳，弹簧一拉就炸。
🟢 Symplectic Euler：拆成两次交替错切变换，满足保辛条件 JᵀΩJ = Ω。只要 Δt < 2/ω_max，能量只在初值附近做有界振荡，不会长期漂移；开普勒轨道下还能看到规则的近日点进动。
🔵 Backward Euler：等价于每步最小化 Incremental Potential。对任意步长无条件稳定，适合布料、弹性体等刚性网格，但代价是必须解稀疏线性系统，并伴随明显的数值阻尼（numerical damping）。

7 张图把相空间几何、刚性步长瓶颈、优化视角、Shadow Hamiltonian，以及开普勒轨道和二维弹簧质点的真实仿真对比一次整理好了，方便复习和查阅，最后一页有工程选型速查表。

#计算机图形学 #物理仿真 #GAMES201 #数值分析 #游戏开发 #计算物理 #笔记分享

---

## 评论区置顶建议（避免正文放外链被限流）

> 完整推导和可以拖拽调参的「开普勒轨道 / 二维弹簧质点」在线交互实验放在个人博客里，搜「Fanyi's Blog Euler Time Integration」即可找到。
