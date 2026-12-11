import { type SphPointerTool, type SphSimParams, type SphSimState, TANK } from './sph-fluid-model';

export interface ThemePalette {
  bg: string;
  wall: string;
  gridLine: string;
  activeCell: string;
  fluidBase: string;
  fluidFast: string;
  fluidCompressed: string;
  pbfBase: string;
  pointerRing: string;
}

export function readThemePalette(el: HTMLElement, view: Window): ThemePalette {
  const probe = el.ownerDocument.createElement('div');
  probe.style.display = 'none';
  el.appendChild(probe);

  const resolve = (expr: string, fallback: string): string => {
    probe.style.color = expr;
    const computed = view.getComputedStyle(probe).color;
    return computed || fallback;
  };

  const palette: ThemePalette = {
    bg: resolve('color-mix(in oklab, var(--surface-soft) 26%, var(--paper-bg))', '#ece8e0'),
    wall: resolve('color-mix(in oklab, var(--text-secondary) 56%, transparent)', '#787d78'),
    gridLine: resolve('color-mix(in oklab, var(--border-color) 42%, transparent)', '#b5b0a6'),
    activeCell: resolve('color-mix(in oklab, var(--accent-ochre) 16%, transparent)', '#c0aa7a33'),
    fluidBase: resolve('var(--accent-teal)', '#526f6b'),
    fluidFast: resolve('var(--accent-sky)', '#586f77'),
    fluidCompressed: resolve('var(--accent-rose)', '#875f5a'),
    pbfBase: resolve('var(--accent-blue)', '#536b80'),
    pointerRing: resolve('var(--accent-ochre)', '#75613e'),
  };

  probe.remove();
  return palette;
}

function parseRgb(cssColor: string): [number, number, number] {
  const nums = cssColor.match(/[\d.]+/g);
  if (!nums || nums.length < 3) return [82, 111, 107];
  return [Number(nums[0]), Number(nums[1]), Number(nums[2])];
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * k);
  const g = Math.round(a[1] + (b[1] - a[1]) * k);
  const bl = Math.round(a[2] + (b[2] - a[2]) * k);
  return `rgb(${r} ${g} ${bl})`;
}

export function resizeSphCanvas(canvas: HTMLCanvasElement, view: Window): void {
  const rect = canvas.getBoundingClientRect();
  const cssW = rect.width > 10 ? rect.width : TANK.stageW;
  const cssH = (cssW * TANK.stageH) / TANK.stageW;
  const dpr = Math.min(2, view.devicePixelRatio || 1);
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
}

export function drawSphCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  view: Window,
  state: SphSimState,
  params: SphSimParams,
  palette: ThemePalette,
  pointerTool: SphPointerTool,
): void {
  resizeSphCanvas(canvas, view);
  const w = canvas.width;
  const h = canvas.height;
  const scaleX = w / TANK.widthM;
  const scaleY = h / TANK.heightM;
  const toPxX = (xM: number) => xM * scaleX;
  const toPxY = (yM: number) => h - yM * scaleY;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  if (params.showGrid) {
    ctx.fillStyle = palette.activeCell;
    for (let cy = 0; cy < state.gridRows; cy++) {
      for (let cx = 0; cx < state.gridCols; cx++) {
        if (state.cellHead[cy * state.gridCols + cx] !== -1) {
          const gx0 = toPxX(cx * TANK.hBar);
          const gy1 = toPxY((cy + 1) * TANK.hBar);
          ctx.fillRect(gx0, gy1, TANK.hBar * scaleX, TANK.hBar * scaleY);
        }
      }
    }

    ctx.strokeStyle = palette.gridLine;
    ctx.lineWidth = Math.max(1, w / 640);
    ctx.beginPath();
    for (let cx = 0; cx <= state.gridCols; cx++) {
      const x = toPxX(cx * TANK.hBar);
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let cy = 0; cy <= state.gridRows; cy++) {
      const y = toPxY(cy * TANK.hBar);
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  const wl = toPxX(TANK.wallPadM);
  const wr = toPxX(TANK.widthM - TANK.wallPadM);
  const wb = toPxY(TANK.wallPadM);
  const wt = toPxY(TANK.heightM - TANK.wallPadM);
  ctx.strokeStyle = palette.wall;
  ctx.lineWidth = Math.max(1.8, (w / 640) * 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(wl, wt);
  ctx.lineTo(wl, wb);
  ctx.lineTo(wr, wb);
  ctx.lineTo(wr, wt);
  ctx.stroke();

  const baseRgb = parseRgb(params.solver === 'wcsph' ? palette.fluidBase : palette.pbfBase);
  const fastRgb = parseRgb(palette.fluidFast);
  const compRgb = parseRgb(palette.fluidCompressed);
  const radiusPx = Math.max(3.2, 0.36 * TANK.dx * scaleX);

  for (let i = 0; i < state.count; i++) {
    const px = toPxX(state.x[i]);
    const py = toPxY(state.y[i]);
    if (!Number.isFinite(px) || !Number.isFinite(py)) continue;

    const compression = Math.max(0, (state.rho[i] / TANK.rho0 - 1) * 5.2);
    const speedMix = Math.min(1, Math.hypot(state.vx[i], state.vy[i]) / 4.2);
    const midColor: [number, number, number] = [
      Math.round(baseRgb[0] + (fastRgb[0] - baseRgb[0]) * speedMix * 0.55),
      Math.round(baseRgb[1] + (fastRgb[1] - baseRgb[1]) * speedMix * 0.55),
      Math.round(baseRgb[2] + (fastRgb[2] - baseRgb[2]) * speedMix * 0.55),
    ];

    ctx.fillStyle = mixRgb(midColor, compRgb, Math.min(1, compression));
    ctx.beginPath();
    ctx.arc(px, py, radiusPx, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pointerTool.active) {
    ctx.strokeStyle = palette.pointerRing;
    ctx.lineWidth = Math.max(1.4, (w / 640) * 1.5);
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(toPxX(pointerTool.xM), toPxY(pointerTool.yM), 0.14 * scaleX, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
