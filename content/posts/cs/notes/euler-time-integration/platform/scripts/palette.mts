import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Morandi light palette matching src/styles/morandi.css. */
export const PALETTE = {
  paper: '#f4f1eb',
  plotBg: '#ede9e0',
  cardBg: '#f8f6f1',
  slideCard: '#faf8f3',
  soft: '#ede9e0',
  border: '#b4aea5',
  borderLight: '#d5d0c7',
  slideBorderLight: '#d8d3ca',
  text: '#454a47',
  muted: '#656b66',
  fe: '#875f5a', // accent-rose
  se: '#526f6b', // accent-teal
  be: '#536b80', // accent-blue
  verlet: '#75613e', // accent-ochre
  star: '#8c6d3f',
  fontSans: "'Noto Sans CJK SC', 'DejaVu Sans', sans-serif",
  fontMono: "'DejaVu Sans Mono', monospace",
} as const;

/** Rasterizes an SVG string into a PNG file using rsvg-convert. */
export function renderSvgToPng(svg: string, outPngPath: string, widthPx: number): void {
  const dir = mkdtempSync(join(tmpdir(), 'euler-platform-svg-'));
  try {
    const svgPath = join(dir, 'render.svg');
    writeFileSync(svgPath, svg, 'utf8');
    mkdirSync(join(outPngPath, '..'), { recursive: true });
    execFileSync('rsvg-convert', ['-w', String(widthPx), '-o', outPngPath, svgPath]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
