# Euler Time Integration

> 原文发布于个人博客：[Euler Time Integration](https://pufanyi.com/blog/cs/notes/euler-time-integration)（原文内置开普勒轨道与二维弹簧质点在线交互实验，知乎版以静态对比图替代）。

在物理仿真中，含 $d$ 个自由度的力学系统由位置向量 $x \in \mathbb{R}^d$ 与速度向量 $v \in \mathbb{R}^d$ 共同描述：

$$
\begin{aligned}
\dot{x} &= v\\
\dot{v} &= M^{-1}f(x)
\end{aligned}
$$

其中 $M \in \mathbb{R}^{d \times d}$ 为对称正定的质量矩阵，$f(x) = -\nabla V(x) \in \mathbb{R}^d$ 为由势能 $V(x)$ 导出的保守力。给定初值 $(x_0, v_0)$，time integration 将时间按步长 $\Delta t$ 离散为 $t_n = n\Delta t$，逐步从 $(x_n, v_n)$ 推进到 $(x_{n+1}, v_{n+1})$。

## 三种一阶 Euler 格式

对光滑轨迹在 $t_n$ 附近做一阶 Taylor 展开：

$$
x(t_n + \Delta t) = x(t_n) + \Delta t\,\dot{x}(t_n) + O(\Delta t^2)
$$

无论右端导数取在区间左端点 $t_n$、右端点 $t_{n+1}$，还是将位置与速度的导数分别取在两端，单步局部截断误差均为 $O(\Delta t^2)$；在有限时长 $T$ 内累计 $T / \Delta t$ 步后，global error 均为 $O(\Delta t)$。三种格式在收敛阶数上完全相同，同属**一阶方法**。决定它们实际表现差异的，并非局部截断精度，而是**数值稳定性**与**长期能量演化**。

按右端导数的取值时刻，得到三种一阶格式：

**Forward Euler (explicit)**：位置与速度的导数均取在已知时刻 $t_n$，每步只需显式求值，计算开销极低。

$$
\begin{aligned}
x_{n+1} &= x_n + \Delta t\,v_n\\
v_{n+1} &= v_n + \Delta t\,M^{-1}f(x_n)
\end{aligned}
$$

**Backward Euler (implicit)**：导数均取在未知时刻 $t_{n+1}$。由于未知量 $x_{n+1}$ 出现在非线性力 $f(x_{n+1})$ 中，每步都需要求解方程组。

$$
\begin{aligned}
x_{n+1} &= x_n + \Delta t\,v_{n+1}\\
v_{n+1} &= v_n + \Delta t\,M^{-1}f(x_{n+1})
\end{aligned}
$$

**Symplectic Euler (semi-implicit)**：将两个方程的更新顺序错开，先用当前位置的力更新速度，再用更新后的速度推进位置。

$$
\begin{aligned}
v_{n+1} &= v_n + \Delta t\,M^{-1}f(x_n)\\
x_{n+1} &= x_n + \Delta t\,v_{n+1}
\end{aligned}
$$

（严格来说，这种无需解方程的显式形式只适用于动能与势能可分离的系统；更一般的情形将在后文讨论。）

尽管三者在代数形式上仅差几个下标，它们的数值行为却截然不同：Forward Euler 会持续注入能量直至发散，Backward Euler 无条件稳定但引入明显的能量耗散，Symplectic Euler 则在步长满足条件时保持长期能量有界。下面通过最简单的线性谐振子分析这一差异的来源。

## 谐振子上的稳定性分析

考虑一维无阻尼弹簧振子 $m\ddot{x} = -kx$，其固有频率为 $\omega = \sqrt{\frac{k}{m}}$。在以位置 $q = x$、动量 $p = mv$ 为坐标轴的 phase space 中，真实物理轨迹的总能量 $H = \frac{p^2}{2m} + \frac{1}{2}kq^2$ 严格守恒；归一化坐标后，轨迹是一条以原点为圆心的圆轨道，系统沿圆周匀速旋转，半径保持不变。

将三种 Euler 格式作用在这一圆轨道上，几何差异如下：

![三种一阶欧拉积分在归一化谐振子相空间中的多步轨迹与单步错切几何对比](../figures/01-phase-space.png)

### Forward Euler 的能量增长

Forward Euler 每一步都沿**当前状态**的切线方向直线外推。由于圆是严格凸的，过圆周上任意一点的切线（除切点外）全部落在圆外。无论步长 $\Delta t$ 取多小，新状态到原点的距离都严格大于当前半径。

从受力过程也可以直接看出这一点：弹簧向外拉伸得越长，指向平衡位置的恢复力越大；而 Forward Euler 在整个时间步 $\Delta t$ 内都沿用起点处较小的恢复力，导致减速不足、每次都产生过冲。结果是每一步都在向系统注入虚假能量，相空间轨迹向外螺旋发散。

### Backward Euler 的无条件稳定与 Numerical Damping

在布料、软体、弹性体等刚性物理仿真中，Backward Euler 是最常用的默认积分器，核心原因在于其无条件稳定性。仅将右端下标从 $n$ 改为 $n+1$ 便彻底改变了稳定性，这可以从物理与几何两个角度理解：

1. **物理视角：用终点处更大的恢复力提前减速**
   弹簧被拉长时，终点 $x_{n+1}$ 处的恢复力大于起点 $x_n$ 处的恢复力。Backward Euler 使用终点处的力决定本步的速度变化，相当于在状态尚未过冲前就以更大的恢复力施加制动。步长越大，这种制动效应越强；即使步长远超振子的固有周期，系统也不会因过冲而发散，而是迅速抑制高频振荡。
2. **几何视角：时间反演切线必然落回圆内**
   将 Backward Euler 改写为 $z_n = z_{n+1} - \Delta t\,\dot{z}_{n+1}$ 后，其几何含义与 Forward Euler 恰好相反：**寻找下一状态 $z_{n+1}$，使得从 $z_{n+1}$ 沿切线反向回退一步恰好回到当前的 $z_n$**。既然沿切线走一步总会增大半径，那么能够“回退到当前圆周”的 $z_{n+1}$ 必然位于圆的**内部**。因此每推进一步，半径单调收缩，轨迹向原点螺旋收敛。

无条件稳定的代价在于能量耗散。这种随步长增强的制动效应不仅会迅速衰减高频振荡，也会逐步削弱原本应当保持的低频主体运动，使振子或布料的运动显得迟滞。这一现象称为 **numerical damping**。

### Symplectic Euler 的条件稳定

Symplectic Euler 将单步更新拆为两次交替的坐标轴向移动（对应上图右侧的折线）：先固定位置，用当前位置的恢复力更新速度；再用更新后的速度推进位置。第一步将状态拉向圆内，第二步再将其推回圆周附近。两步的径向偏移相互抵消，使得轨迹既不会像 Forward Euler 那样持续外扩，也不会像 Backward Euler 那样单调内缩。这个我们在后面会给出详细证明。

### 单步放大因子

将上述一维谐振子的单步演化写成线性转移矩阵 $\begin{bmatrix} q_{n+1} \\ v_{n+1} \end{bmatrix} = G \begin{bmatrix} q_n \\ v_n \end{bmatrix}$，振幅每步按转移矩阵 $G$ 的特征值模长 $|\lambda|$ 缩放：

- **Forward Euler**：$|\lambda| = \sqrt{1 + \omega^2\Delta t^2} > 1$。只要 $\Delta t > 0$，每步均严格放大，对无阻尼振荡系统 **unconditionally unstable**。
- **Backward Euler**：$|\lambda| = \frac{1}{\sqrt{1 + \omega^2\Delta t^2}} < 1$。对任意 $\Delta t > 0$，特征值均落在单位圆内（**A-stable**）；并且当 $\omega\Delta t \to \infty$ 时 $|\lambda| \to 0$（**L-stable**），意味着极高频振荡会在单步内被强烈衰减。
- **Symplectic Euler**：特征方程为 $\lambda^2 - (2 - \omega^2\Delta t^2)\lambda + 1 = 0$。
  - 当 $\omega\Delta t < 2$ 时，特征值为一对共轭复根且严格满足 $|\lambda| = 1$，振幅既不增长也不衰减；
  - 当 $\omega\Delta t > 2$ 时，特征值变为两个实根，其中一个严格满足 $|\lambda| > 1$，振幅按指数发散。

### 多自由度刚性系统的步长限制

在一维谐振子中，$\Delta t < \frac{2}{\omega}$ 看似容易满足；但在包含成千上万个自由度的网格系统（如布料、肌肉或刚性弹性体）中，这一条件会成为主要瓶颈。

任意线性化后的多自由度弹性系统 $M\ddot{u} + Ku = 0$，均可通过广义特征值分解 $K\phi_i = \omega_i^2 M\phi_i$ 解耦为一组独立的谐振子（**normal modes**），其固有频率为 $0 < \omega_1 \le \omega_2 \le \dots \le \omega_{\max}$。低频模态 $\omega_1$ 对应物体的整体平动或弯曲，而最高频 $\omega_{\max}$ 由网格中**刚度最大**或**边长最短**的局部单元决定（量级满足 $\omega_{\max} \propto \sqrt{\frac{k}{m}}$）。

Symplectic Euler 要保持全局稳定，必须使所有模态同时落在稳定域内，即：

$$
\Delta t < \frac{2}{\omega_{\max}}
$$

这意味着整个系统的时间步长受限于局部最硬、最细的单元。一旦提高材料刚度或加密网格，$\omega_{\max}$ 迅速增大，稳定步长可能被压缩至毫秒乃至微秒级，为了推进渲染的一帧（$\frac{1}{60}$ 秒），显式方法不得不切分为成百上千个 substep。

相比之下，Backward Euler 对所有模态均无条件稳定：即使 $\omega_{\max}\Delta t \gg 1$，仍可直接按较大步长推进，并同时衰减视觉上无关的高频刚性振荡。尽管每步需要求解线性系统且引入 numerical damping，但在大多数刚性工程仿真中，摆脱步长上限的收益远大于单步计算成本的增加。

## Backward Euler 的数值求解

由于未知量 $x_{n+1}$ 隐含在非线性力 $f(x_{n+1})$ 中，工程实现需要通过线性化或优化迭代来求解每个时间步。

### 单步线性近似与 Newton 迭代

将位置更新式 $x_{n+1} = x_n + \Delta t\,v_{n+1}$ 代入速度更新式，得到仅含 $v_{n+1}$ 的隐式方程：

$$
v_{n+1} = v_n + \Delta t\,M^{-1} f(x_n + \Delta t\,v_{n+1})
$$

在当前位置 $x_n$ 处对力做一阶 Taylor 展开 $f(x_n + \Delta t\,v_{n+1}) \approx f(x_n) + \frac{\partial f}{\partial x}(x_n)\,\Delta t\,v_{n+1}$，整理后得到线性方程组：

$$
\left[M - \Delta t^2\frac{\partial f}{\partial x}(x_n)\right]v_{n+1} = Mv_n + \Delta t\,f(x_n)
$$

胡渊鸣的 [GAMES 201](https://yuanming.taichi.graphics/teaching/2020-games201/) 课程采用的就是这一单步线性近似；而 [Physics-Based Simulation](https://phys-sim-book.github.io/) 则使用完整的 Newton's method 迭代至收敛。在实时图形学中，受限于单帧算力预算，单步线性近似（等价于只执行一轮 Newton 迭代）非常常见；而在需要严格接触处理、大形变或高精度隐式解的离线仿真中，通常需要执行多轮迭代直到残差低于阈值。

### Incremental Potential 与优化视角

将 $v_{n+1} = \frac{x_{n+1} - x_n}{\Delta t}$ 代回速度更新式，并定义**惯性预测位置** $\tilde{x}_n = x_n + \Delta t\,v_n$（无外力作用时物体沿当前速度到达的位置），Backward Euler 方程可改写为：

$$
M(x_{n+1} - \tilde{x}_n) + \Delta t^2 \nabla V(x_{n+1}) = 0
$$

左端恰好是如下标量目标函数 $E(x)$ 对 $x$ 的梯度：

$$
E(x) = \frac{1}{2}(x - \tilde{x}_n)^{\top}M(x - \tilde{x}_n) + \Delta t^2 V(x)
$$

$E(x)$ 称为 **Incremental Potential**，隐式时间步由此转化为无约束优化问题 $x_{n+1} = \arg\min_x E(x)$。

这一变分形式清晰地刻画了 Backward Euler 每一步的平衡机制：

- 第一项 $\frac{1}{2}(x - \tilde{x}_n)^{\top}M(x - \tilde{x}_n)$ 对应**惯性项**，倾向于使新位置停留在惯性预测点 $\tilde{x}_n$ 附近；
- 第二项 $\Delta t^2 V(x)$ 对应**势能项**，倾向于将系统拉向势能更低的平衡构型；
- $\Delta t^2$ 控制两者的相对权重：步长较小时惯性项占主导，轨迹接近自由滑行；步长增大时势能项权重按平方增长，系统更倾向于直接向低势能态松弛，这也从优化角度解释了大步长下强烈的 numerical damping。

同时，只要势能 $V(x)$ 有下界，Incremental Potential $E(x)$ 也必有下界，每一步求解都在寻找一个有下界能量函数的极小值，不会出现显式积分中能量无界增长的情形。

使用 Newton's method 最小化 $E(x)$ 时，第 $k$ 轮迭代求解的稀疏线性系统为：

$$
\left(M + \Delta t^2 \nabla^2 V(x^{(k)})\right)\Delta x = -\nabla E(x^{(k)})
$$

实际求解时需注意两类数值问题：

- **大步长下的病态条件数**：在平衡态附近，系统矩阵的模态特征值为 $1 + \omega_i^2\Delta t^2$。步长越大或刚度越高，条件数按 $O(\omega_{\max}^2\Delta t^2)$ 增长，导致共轭梯度等迭代求解器收敛变慢。
- **Hessian 非正定与 line search**：弹性体受压屈曲时，势能 Hessian $\nabla^2 V$ 可能出现负特征值，使纯 Newton 方向不再是下降方向。工程上通常将局部单元的 Hessian 投影到半正定锥，并配合 line search 保证每轮迭代严格降低 $E(x)$。

## Symplectic Euler 与辛结构

在刚度适中或步长允许的场景（如天体力学、分子动力学及部分实时物理模拟）中，Symplectic Euler 具有 Backward Euler 难以替代的优势：计算开销极低，且在长时间积分下不引入人为的能量耗散。理解这一性质需要回到 Hamiltonian 力学与 phase space 的几何结构。

令广义坐标 $q = x$、广义动量 $p = Mv$，系统总能量为 $H(q, p) = T(p) + V(q) = \frac{1}{2}p^{\top}M^{-1}p + V(q)$，牛顿第二定律等价于 Hamilton 方程：

$$
\dot{q} = \frac{\partial H}{\partial p}, \qquad \dot{p} = -\frac{\partial H}{\partial q}
$$

（关于 Hamiltonian 力学的推导，参见我的另一篇 [经典力学笔记](https://pufanyi.com/blog/physics/theoretical-minimum/classical-mechanics)。）

记相空间状态 $z = \begin{bmatrix} q \\ p \end{bmatrix}$，引入反对称矩阵 $\Omega = \begin{bmatrix} 0 & I \\ -I & 0 \end{bmatrix}$。连续 Hamiltonian 流的一个核心几何不变性在于它是 **symplectic map**：若离散单步映射 $z_n \mapsto z_{n+1}$ 的 Jacobian $J = \frac{\partial z_{n+1}}{\partial z_n}$ 同样满足

$$
J^{\top}\Omega J = \Omega
$$

则称该积分格式是保辛的（symplectic）。

### Symplectic Map 的几何与能量性质

代数条件 $J^{\top}\Omega J = \Omega$ 在相空间几何与长期动力学上有三条直接推论：

**1. 相空间面积守恒，且高维下保持各共轭平面的投影面积和**

在相空间中任取一小块初始状态区域。随着时间推进，该区域会被拉伸、错切，但保辛条件要求它既不能整体膨胀（虚假注能），也不能整体收缩（虚假耗散）。

在一维系统中，保辛等价于 $(q, p)$ 平面上的面积守恒（$\det J = 1$）。在多自由度系统中，保辛比 Liouville's theorem 更强：仅保证总体积不变时，映射仍可能将 $(q_1, p_1)$ 平面放大 $2$ 倍而将 $(q_2, p_2)$ 平面压缩为 $1/2$，导致一个模态发散而另一个模态衰减。保辛条件要求所有共轭平面 $(q_k, p_k)$ 上的投影有向面积之和严格不变，从而排除了跨模态的虚假能量转移。

![一维相空间微元面积演化与高维保体积/保辛结构对比](../figures/02-symplectic-guarantees.png)

**2. 特征值成对约束，排除单向发散与全局阻尼**

由 $J^{\top}\Omega J = \Omega$ 可推出，Jacobian 的特征值必须按 $(\lambda, 1/\lambda)$ 成对出现：只要存在模长大于 $1$ 的特征值，就必然存在其倒数对应的收缩方向。这排除了两种单向病态：保辛格式既不会像 Backward Euler 那样把所有特征值压入单位圆内（全局 numerical damping），也不会像 Forward Euler 那样把所有振荡模态推出单位圆外（无条件发散）。在稳定域内，振荡模态的特征值必须严格落在单位圆 $|\lambda| = 1$ 上；只有当步长超过临界值 $\omega_{\max}\Delta t = 2$ 时，一对共轭特征值在实轴相撞分岔，系统才突然失稳。

**3. 存在 Shadow Hamiltonian，长期能量有界无漂移**

从 **backward error analysis** 的视角看，任意单步数值格式都可以反过来视为某个修正连续微分方程 $\dot{z} = \tilde{f}(z) = f(z) + O(\Delta t)$ 的精确离散采样。对于 Forward Euler 或 Backward Euler 这类非保辛格式，修正向量场 $\tilde{f}(z)$ 不再是哈密顿系统，多出的 $O(\Delta t)$ 项会引入虚假的负阻尼或正阻尼，导致能量随时间单调漂移。而保辛格式每一步都满足 $J^{\top}\Omega J = \Omega$，这迫使它所对应的修正连续流**依然是哈密顿流**，即存在一个与原能量相差 $O(\Delta t)$ 的修正哈密顿量（**Shadow Hamiltonian**）$\tilde{H}(q, p) = H(q, p) + O(\Delta t)$，使离散轨迹落在 $\tilde{H}$ 的等能面上。既然数值解守恒 $\tilde{H}$，真实能量 $H = \tilde{H} + O(\Delta t)$ 便只会在初值附近做 $O(\Delta t)$ 幅度的有界振荡，而不会发生长期累积漂移。

回到前面的一维谐振子相空间图，Symplectic Euler 的离散状态点严格落在一条**略微倾斜的闭合椭圆**上，其精确方程为：

$$
\hat{H}(q, p) = \frac{p^2}{2m} + \frac{1}{2}kq^2 - \frac{k\Delta t}{2m}qp
$$

这就是一维谐振子的精确影子能量，仅比真实能量多出一个 $O(\Delta t)$ 的交叉项。只要 $\Delta t < \frac{2}{\omega}$，该等值线为封闭椭圆，离散点始终被约束在椭圆上，真实能量只在初值附近做 $O(\Delta t)$ 幅度的有界振荡而不发生长期漂移；一旦 $\Delta t > \frac{2}{\omega}$，二次型失去正定性，等值线变为开口双曲线，轨迹沿双曲线发散，这与前文的谱稳定性判据完全一致。

具体证明和 Carbon 大人对峙了一段时间之后决定不深究了。有兴趣的可以直接跟 Carbon 大人对峙。

### 交替错切与 Semi-Implicit 形式

从面积守恒的角度看，Symplectic Euler 的构造非常直接：在一维相平面中，Forward Euler 的 Jacobian 两个副对角元同时非零，行列式为 $1 + \omega^2\Delta t^2 > 1$；而 Symplectic Euler 将单步更新拆解为两次交替的 **shear** 变换，先固定 $q_n$ 沿竖直方向更新 $p$，再固定 $p_{n+1}$ 沿水平方向更新 $q$：

$$
J_1 =
\begin{bmatrix}
1 & 0 \\
-V''(q_n)\Delta t & 1
\end{bmatrix},
\qquad
J_2 =
\begin{bmatrix}
1 & T''(p_{n+1})\Delta t \\
0 & 1
\end{bmatrix}
$$

错切变换只改变形状而不改变面积（$\det J_1 = \det J_2 = 1$），因此两者的复合严格保面积。推广到高维时，只要保守力由势能导出 $f(q) = -\nabla V(q)$（从而 Hessian $\nabla^2 V$ 对称），这两步分块错切同样严格满足高维辛条件 $J^{\top}\Omega J = \Omega$。

这也是该格式被称为 **Semi-Implicit Euler** 的原因：在更一般、动能与势能耦合的 non-separable 系统中（例如广义坐标下质量矩阵依赖位形 $M(q)$ 的多体系统），为了保持辛结构，两个梯度必须同时在混合状态 $(q_n, p_{n+1})$ 处求值：第一步求解 $p_{n+1}$ 是隐式的，再显式代入第二步求解 $q_{n+1}$，整体呈半隐半显结构。在笛卡尔坐标下，由于势能仅依赖 $q$、动能仅依赖 $p$，第一步的隐式方程退化为显式计算，从而同时获得了显式格式的低开销与保辛格式的长期稳定性。

（若将“先更新 $v$ 再更新 $x$”与其对称版本“先更新 $x$ 再更新 $v$”各走半步复合，即可消去一阶误差，得到二阶保辛格式 **Störmer–Verlet / Leapfrog**。）

## 开普勒轨道长期演化实验

线性谐振子的势能是二次型，不易体现非线性系统中保辛格式与隐式阻尼的长期差异。下面在二维开普勒引力场（中心势能 $V(r) = -\frac{\mu}{r}$，加速度 $a(r) = -\frac{\mu}{\|r\|^3}r$）中，从同一组初值同时运行四种积分器，并同步绘制总机械能 $H(t) = \frac{1}{2}\|v\|^2 - \frac{\mu}{\|r\|}$ 的演化曲线：

- **Forward Euler** 每绕行一圈都向轨道注入虚假能量，轨迹向外螺旋并最终逃逸；
- **Backward Euler**（每步通过二维 Newton 迭代精确求解隐式方程 $r_{n+1} - \tilde{r}_n - \Delta t^2 a(r_{n+1}) = 0$）持续耗散轨道能量，行星向内螺旋坠入恒星；
- **Symplectic Euler** 在数十上百个周期内保持轨道有界、能量仅在初值 $H_0$ 附近做周期性小幅振荡而无长期漂移；同时因为 $O(\Delta t)$ 影子哈密顿量打破了开普勒势精确闭合的特殊对称性，椭圆轨道会呈现缓慢而规则的**近日点进动**；
- 图中同时叠加了二阶保辛格式 **Störmer–Verlet / Leapfrog**，直观对比一阶与二阶保辛方法在能量振幅与轨道进动上的差异。

提高偏心率 $e$ 会把近日点拉近恒星，导致该处的瞬时速度与局部曲率骤增（等价于局部最高频率 $\omega_{\max}$ 升高）；即使步长 $\Delta t$ 不变，固定步长的保辛格式在近日点附近也会出现更剧烈的进动乃至失稳。

![开普勒行星轨道长期演化与总机械能曲线对比（e = 0.45, Δt = 0.08）；在线可交互调参版本见原博客](../figures/03-kepler-orbit.png)

## 二维弹簧质点系统实验

为了直观对比三种积分器的发散、条件稳定与数值阻尼，下面构造一个二维 **mass-spring system**（与 GAMES 201 课堂示例类似）。顶部若干锚点固定，其余质点受重力与胡克弹簧作用。对边向量 $d = x_j - x_i$（单位方向向量 $\hat{d} = d / \|d\|$、原长 $L_{ij}$、劲度系数 $k$），弹簧力与切线刚度块为：

$$
f_{ij} = k\left(\|d\| - L_{ij}\right)\hat{d},
\qquad
K_{ij} = -\frac{\partial f_{ij}}{\partial x_i} = k\left[\left(1 - \frac{L_{ij}}{\|d\|}\right)I + \frac{L_{ij}}{\|d\|}\hat{d}\hat{d}^{\top}\right]
$$

其中隐式格式采用单步线性近似 $\left(M + \Delta t^2 K\right)v_{n+1} = Mv_n + \Delta t\,f(x_n)$（当弹簧受压 $\|d\| < L_{ij}$ 导致横向特征值变负时将其截断为 $0$，保证矩阵半正定）。下图以频闪残影与总能量曲线并排展示了同一桁架在三种积分器下的演化：Forward Euler 迅速发散，Symplectic Euler 在 $\omega_{\max}\Delta t < 2$ 时保持有界振荡（增大 $\Delta t$ 或 $k$ 超过阈值后失稳），而 Backward Euler 保持稳定并呈现明显的数值阻尼。

![二维弹簧质点桁架多步频闪对比与系统总机械能演化；支持拖拽与添加节点的在线交互版见原博客](../figures/04-mass-spring.png)

## 三种方法的对比与选型

将三种一阶格式的精度、计算成本、稳定性与长期能量行为汇总如下：

| 积分格式 | 全局精度 | 单步求解开销 | 单模态 \|λ\| 与几何特征 | 稳定性条件 | 长期能量表现 |
| --- | --- | --- | --- | --- | --- |
| **Forward Euler** | O(Δt) | 显式，极低 | \|λ\| = √(1 + ω²Δt²) > 1，沿切线外推、相面积膨胀 | 振荡系统无条件失稳 | 持续注入虚假能量，最高频模态最先发散 |
| **Symplectic Euler** | O(Δt) | 显式（可分离系统），极低 | 稳定域内 \|λ\| = 1，两次错切保辛 | 条件稳定（Δt < 2/ω_max） | 保持影子能量，真实能量 O(Δt) 有界振荡 |
| **Backward Euler** | O(Δt) | 隐式，需线性求解或 Newton 迭代 | \|λ\| = (1 + ω²Δt²)⁻¹/² < 1，终点制动、相面积收缩 | 无条件稳定（A/L-stable） | 衰减高频振荡，同时耗散低频能量（numerical damping） |

工程选型的基本原则如下：

- **Forward Euler**：对无阻尼振荡系统无条件失稳，实际力学仿真中基本不直接使用。
- **Symplectic Euler**：适合刚度较低、步长充裕或需要长期保持能量活力的场景（如粒子系统、游戏轻量物理与天体轨道积分），以极低的计算成本获得无长期漂移的能量表现。
- **Backward Euler**：适合刚性弹性体、布料、高分辨率网格及复杂接触仿真。当系统最高固有频率 $\omega_{\max}$ 极高时，它能够摆脱显式步长上限的限制，以可控的求解开销与数值阻尼换取大步长下的稳定推进。
