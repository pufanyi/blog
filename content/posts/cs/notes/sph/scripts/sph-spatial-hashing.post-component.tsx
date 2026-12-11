import {
  COMPACT_HASH_SUMMARY,
  gridToScreen,
  HASH_CANVAS,
  HASH_GRID,
  HASH_PARTICLES,
  HASH_QUERY_CELL,
} from './sph-diagram-model';
import { SphMathLabel } from './sph-math-label';

function SphSpatialHashingFigure() {
  const gridWidth = HASH_GRID.cols * HASH_GRID.cellPx;
  const gridHeight = HASH_GRID.rows * HASH_GRID.cellPx;
  const queryPt = gridToScreen(HASH_GRID.queryPos.gx, HASH_GRID.queryPos.gy);
  const stencilLeft = HASH_GRID.left + (HASH_QUERY_CELL.cx - 1) * HASH_GRID.cellPx;
  const stencilTop = HASH_GRID.top + (HASH_QUERY_CELL.cy - 1) * HASH_GRID.cellPx;
  const stencilSize = HASH_GRID.cellPx * 3;

  const neighborCount = HASH_PARTICLES.filter((p) => p.role === 'neighbor').length;
  const rejectedCount = HASH_PARTICLES.filter((p) => p.role === 'stencil-rejected').length;
  const prunedCount = HASH_PARTICLES.filter((p) => p.role === 'pruned').length;

  const tableLeft = 338;
  const tableTop = 44;
  const rowH = 17.5;
  const { cells, sortedParticles, emptyCellCount } = COMPACT_HASH_SUMMARY;

  // Sorted particle buffer strip below the compact cell table
  const stripTop = 250;
  const slotW = 14.2;
  const stripStartX = tableLeft + 6;

  return (
    <figure className="sph-fig">
      <div className="sph-fig-panel">
        <div className="sph-fig-scroll">
          <div className="sph-fig-stage">
            <svg
              viewBox={`0 0 ${HASH_CANVAS.width} ${HASH_CANVAS.height}`}
              role="img"
              aria-label="SPH 均匀体素网格与 Compact Spatial Hashing 邻域搜索示意：左图展示边长为 h̄ 的 5×4 网格、围绕目标粒子所在格的 3×3 候选格及半径 h̄ 的支集圆；右图展示仅存储非空格子的哈希区间表与按格子连续重排的粒子数组"
            >
              <title>均匀体素网格 3×3 邻域裁剪与 Compact Spatial Hashing 内存布局</title>
              <desc>{`左图为 5×4 均匀网格（单格边长等于核截断半径 h̄），共 ${HASH_PARTICLES.length} 个粒子。目标粒子 i 位于格子 (${HASH_QUERY_CELL.cx}, ${HASH_QUERY_CELL.cy})，半径 h̄ 的支集圆完全包含在周围 3×3 = 9 个候选格内：其中 ${neighborCount} 个粒子满足 r < h̄ 成为有效邻居，${rejectedCount} 个候选格内粒子经距离比较后排除，其余 ${prunedCount} 个位于 3×3 之外的粒子无需访问直接剪枝。右图展示 Compact Hashing：20 个体素中有 ${emptyCellCount} 个空格不占内存，仅 ${cells.length} 个非空格记录粒子在重排数组中的连续区间 [start, end)，查询时只读取落入 3×3 邻域的非空区间。`}</desc>

              <text
                className="sph-fig-heading"
                x={HASH_GRID.left + gridWidth / 2}
                y="22"
                textAnchor="middle"
              >
                Uniform Voxel Grid (Cell Size = h̄)
              </text>
              <text className="sph-fig-heading" x="498" y="22" textAnchor="middle">
                Compact Cell Table &amp; Sorted Buffer
              </text>

              {/* Base 5x4 grid background */}
              <rect
                className="sph-fig-box"
                x={HASH_GRID.left}
                y={HASH_GRID.top}
                width={gridWidth}
                height={gridHeight}
              />

              {/* Highlight 3x3 stencil */}
              <rect
                className="sph-hash-stencil"
                x={stencilLeft}
                y={stencilTop}
                width={stencilSize}
                height={stencilSize}
              />

              {/* Highlight center cell containing particle i */}
              <rect
                className="sph-hash-home-cell"
                x={HASH_GRID.left + HASH_QUERY_CELL.cx * HASH_GRID.cellPx}
                y={HASH_GRID.top + HASH_QUERY_CELL.cy * HASH_GRID.cellPx}
                width={HASH_GRID.cellPx}
                height={HASH_GRID.cellPx}
              />

              {/* Grid lines */}
              {Array.from({ length: HASH_GRID.cols + 1 }, (_, c) => {
                const x = HASH_GRID.left + c * HASH_GRID.cellPx;
                return (
                  <line
                    key={`vline-${c}`}
                    className="sph-hash-grid-line"
                    x1={x}
                    y1={HASH_GRID.top}
                    x2={x}
                    y2={HASH_GRID.top + gridHeight}
                  />
                );
              })}
              {Array.from({ length: HASH_GRID.rows + 1 }, (_, r) => {
                const y = HASH_GRID.top + r * HASH_GRID.cellPx;
                return (
                  <line
                    key={`hline-${r}`}
                    className="sph-hash-grid-line"
                    x1={HASH_GRID.left}
                    y1={y}
                    x2={HASH_GRID.left + gridWidth}
                    y2={y}
                  />
                );
              })}

              {/* Stencil dashed frame */}
              <rect
                className="sph-hash-stencil-frame"
                x={stencilLeft}
                y={stencilTop}
                width={stencilSize}
                height={stencilSize}
              />

              {/* Support circle of radius h_bar */}
              <circle
                className="sph-fig-support-ring"
                cx={queryPt.x}
                cy={queryPt.y}
                r={HASH_GRID.cellPx}
              />

              {/* Links from i to true neighbors */}
              {HASH_PARTICLES.map((p) => {
                if (p.role !== 'neighbor') return null;
                return (
                  <line
                    key={`nbr-link-${p.id}`}
                    className="sph-fig-pair-line"
                    x1={queryPt.x}
                    y1={queryPt.y}
                    x2={p.screen.x}
                    y2={p.screen.y}
                  />
                );
              })}

              {/* Particles by role */}
              {HASH_PARTICLES.map((p) => {
                if (p.role === 'query') return null;
                if (p.role === 'neighbor') {
                  return (
                    <circle
                      key={p.id}
                      className="sph-fig-dot-inside"
                      cx={p.screen.x}
                      cy={p.screen.y}
                      r="4"
                    />
                  );
                }
                if (p.role === 'stencil-rejected') {
                  return (
                    <rect
                      key={p.id}
                      className="sph-hash-dot-rejected"
                      x={p.screen.x - 3.3}
                      y={p.screen.y - 3.3}
                      width="6.6"
                      height="6.6"
                      rx="1.2"
                    />
                  );
                }
                return (
                  <circle
                    key={p.id}
                    className="sph-fig-dot-outside"
                    cx={p.screen.x}
                    cy={p.screen.y}
                    r="3.2"
                  />
                );
              })}

              <circle className="sph-fig-dot-center" cx={queryPt.x} cy={queryPt.y} r="5.1" />

              {/* Cell width bracket under col 0 */}
              <line
                className="sph-fig-axis"
                x1={HASH_GRID.left}
                y1={HASH_GRID.top + gridHeight + 10}
                x2={HASH_GRID.left + HASH_GRID.cellPx}
                y2={HASH_GRID.top + gridHeight + 10}
              />
              <line
                className="sph-fig-axis"
                x1={HASH_GRID.left}
                y1={HASH_GRID.top + gridHeight + 6}
                x2={HASH_GRID.left}
                y2={HASH_GRID.top + gridHeight + 14}
              />
              <line
                className="sph-fig-axis"
                x1={HASH_GRID.left + HASH_GRID.cellPx}
                y1={HASH_GRID.top + gridHeight + 6}
                x2={HASH_GRID.left + HASH_GRID.cellPx}
                y2={HASH_GRID.top + gridHeight + 14}
              />

              {/* Right Panel: Compact Hash Table + Contiguous Sorted Particle Array */}
              <rect
                className="sph-fig-box"
                x={tableLeft}
                y={HASH_GRID.top}
                width="316"
                height="244"
                rx="8"
              />

              <text className="sph-hash-subhead" x={tableLeft + 12} y={tableTop + 12}>
                Non-empty Cells ({cells.length}/20; {emptyCellCount} empty skipped)
              </text>

              {/* Two-column compact table of non-empty cell ranges */}
              {cells.map((cell, idx) => {
                const col = idx < 6 ? 0 : 1;
                const row = idx < 6 ? idx : idx - 6;
                const x = tableLeft + 12 + col * 150;
                const y = tableTop + 22 + row * (rowH + 4);
                return (
                  <g key={cell.key} transform={`translate(${x}, ${y})`}>
                    <rect
                      className={
                        cell.inStencil ? 'sph-hash-row sph-hash-row-active' : 'sph-hash-row'
                      }
                      x="0"
                      y="0"
                      width="142"
                      height={rowH}
                      rx="4"
                    />
                    <text className="sph-hash-mono" x="7" y="12.2">
                      {`(${cell.cx},${cell.cy})`}
                    </text>
                    <text className="sph-hash-mono-muted" x="56" y="12.2">
                      {`→ [${cell.start}, ${cell.end})`}
                    </text>
                    <text
                      className={cell.inStencil ? 'sph-hash-tag-active' : 'sph-hash-tag-idle'}
                      x="135"
                      y="12.2"
                      textAnchor="end"
                    >
                      {cell.inStencil ? '3×3' : 'skip'}
                    </text>
                  </g>
                );
              })}

              {/* Sorted particle array */}
              <text className="sph-hash-subhead" x={tableLeft + 12} y={stripTop - 10}>
                Cell-Sorted Particle Buffer (O(1) candidates scanned)
              </text>

              {sortedParticles.map((p, idx) => {
                const x = stripStartX + idx * slotW;
                let slotClass = 'sph-hash-slot-pruned';
                if (p.role === 'query') slotClass = 'sph-hash-slot-query';
                else if (p.role === 'neighbor') slotClass = 'sph-hash-slot-nbr';
                else if (p.role === 'stencil-rejected') slotClass = 'sph-hash-slot-rej';

                return (
                  <rect
                    key={`slot-${p.id}`}
                    className={`sph-hash-slot ${slotClass}`}
                    x={x}
                    y={stripTop}
                    width={slotW - 2}
                    height="18"
                    rx="2.5"
                  />
                );
              })}

              {/* Legend */}
              <g transform="translate(32, 308)">
                <circle className="sph-fig-dot-center" cx="6" cy="0" r="4.2" />
                <text className="sph-fig-legend" x="16" y="4">
                  Query i
                </text>

                <circle className="sph-fig-dot-inside" cx="88" cy="0" r="3.8" />
                <text className="sph-fig-legend" x="98" y="4">
                  True Neighbor (r &lt; h̄)
                </text>

                <rect
                  className="sph-hash-dot-rejected"
                  x="252"
                  y="-3.2"
                  width="6.4"
                  height="6.4"
                  rx="1.2"
                />
                <text className="sph-fig-legend" x="265" y="4">
                  3×3 Checked &amp; Rejected (r ≥ h̄)
                </text>

                <circle className="sph-fig-dot-outside" cx="484" cy="0" r="3.2" />
                <text className="sph-fig-legend" x="494" y="4">
                  Pruned Cell (Unvisited)
                </text>
              </g>
            </svg>

            <SphMathLabel
              canvas={HASH_CANVAS}
              at={{ x: queryPt.x - 7, y: queryPt.y - 11 }}
              tex="i"
              align="end"
              className="sph-fig-math-strong"
            />
            <SphMathLabel
              canvas={HASH_CANVAS}
              at={{
                x: HASH_GRID.left + HASH_GRID.cellPx / 2,
                y: HASH_GRID.top + gridHeight + 23,
              }}
              tex="\bar{h}"
              align="center"
              className="sph-fig-math-muted"
            />
          </div>
        </div>
      </div>

      <figcaption>
        基于均匀体素网格与 Compact Spatial Hashing 的{' '}
        <span className="math-inline">{String.raw`\(O(n)\)`}</span> 邻域加速。网格边长设为核截断半径{' '}
        <span className="math-inline">{String.raw`\(\bar{h}\)`}</span> 后，与粒子{' '}
        <span className="math-inline">{String.raw`\(i\)`}</span> 距离小于{' '}
        <span className="math-inline">{String.raw`\(\bar{h}\)`}</span>{' '}
        的邻居必然落在其所在格及相邻一圈构成的{' '}
        <span className="math-inline">{String.raw`\(3\times 3\)`}</span>{' '}
        候选格内（左图虚线框）；右图哈希表只记录非空格在排序粒子缓冲区中的起止下标，既省去大量空气体素的内存，又把每个粒子的距离检测收敛到常数个连续内存槽位。
      </figcaption>
    </figure>
  );
}

export const POST_COMPONENTS = { SphSpatialHashingFigure };
