import { createRequire } from 'node:module';
import { PALETTE as C } from './palette.mts';

interface MathJaxSvgEngine {
  config: { options?: Record<string, unknown> };
  startup: {
    defaultReady(): void;
    adaptor: { innerHTML(node: unknown): string };
  };
  tex2svg(tex: string, options: { display: boolean }): unknown;
  init(options: object): Promise<MathJaxSvgEngine>;
}

let enginePromise: Promise<MathJaxSvgEngine> | undefined;

export function loadMathJaxSvg(): Promise<MathJaxSvgEngine> {
  if (!enginePromise) {
    const require = createRequire(import.meta.url);
    const mathjaxMod = require('mathjax') as MathJaxSvgEngine;
    enginePromise = mathjaxMod.init({
      loader: { load: ['input/tex', 'output/svg'] },
      svg: { fontCache: 'none' },
      startup: {
        typeset: false,
        ready: () => {
          if (mathjaxMod.config.options) {
            delete mathjaxMod.config.options['enableMenu'];
            delete mathjaxMod.config.options['menuOptions'];
          }
          mathjaxMod.startup.defaultReady();
        },
      },
    });
  }
  return enginePromise;
}

export interface MathPlacement {
  tex: string;
  x: number;
  y: number;
  /** Target height in px (auto-scales width proportionally, capped by maxWidth). */
  height: number;
  maxWidth?: number;
  color?: string;
  align?: 'left' | 'center';
  display?: boolean;
}

export type LinePart =
  | { text: string; color?: string; bold?: boolean }
  | { tex: string; color?: string; scale?: number };

function sanitizeMathSvg(raw: string, color: string): { vb: number[]; inner: string } {
  const vbMatch = /viewBox="([^"]+)"/.exec(raw);
  const innerMatch = /<svg[^>]*>([\s\S]*?)<\/svg>/.exec(raw);
  if (!vbMatch || !innerMatch) {
    throw new Error('Failed to parse MathJax SVG output');
  }
  const vb = vbMatch[1].split(/\s+/).map(Number);
  const inner = innerMatch[1]
    .replaceAll('currentColor', color)
    .replace(/\sdata-[a-z0-9-]+="[^"]*"/gi, '');
  return { vb, inner };
}

function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  let w = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === ' ') w += 0.3;
    else if (code >= 0x2460)
      w += 1.0; // Circled numbers, CJK, and full-width punctuation
    else if ('ilI1|.,:;!'.includes(ch)) w += 0.34;
    else if ('MW@'.includes(ch)) w += 0.85;
    else if (code >= 65 && code <= 90) w += bold ? 0.68 : 0.64;
    else w += bold ? 0.58 : 0.54;
  }
  return w * fontSize;
}

export function createMathHelpers(mj: MathJaxSvgEngine) {
  function texSvg({
    tex,
    x,
    y,
    height,
    maxWidth,
    color = C.text,
    align = 'left',
    display = true,
  }: MathPlacement): string {
    const node = mj.tex2svg(tex, { display });
    const { vb, inner } = sanitizeMathSvg(mj.startup.adaptor.innerHTML(node), color);
    const [vbX, vbY, vbW, vbH] = vb;
    let scale = height / vbH;
    if (maxWidth && vbW * scale > maxWidth) {
      scale = maxWidth / vbW;
    }
    const finalW = vbW * scale;
    const finalH = vbH * scale;
    const tx = align === 'center' ? x - finalW / 2 : x;
    const ty = y - finalH / 2;
    return `<g transform="translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale.toFixed(5)}) translate(${(-vbX).toFixed(1)}, ${(-vbY).toFixed(1)})" fill="${color}" stroke="${color}">${inner}</g>`;
  }

  function richLine({
    x,
    y,
    fontSize,
    color = C.text,
    bold = false,
    parts,
  }: {
    x: number;
    y: number;
    fontSize: number;
    color?: string;
    bold?: boolean;
    parts: LinePart[];
  }): string {
    let cursor = x;
    const out: string[] = [];
    for (const part of parts) {
      if ('text' in part) {
        const c = part.color ?? color;
        const b = part.bold ?? bold;
        const escaped = part.text
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;');
        out.push(
          `<text x="${cursor.toFixed(1)}" y="${y}" font-family="${C.fontSans}" font-size="${fontSize}"${b ? ' font-weight="700"' : ''} fill="${c}">${escaped}</text>`,
        );
        cursor += estimateTextWidth(part.text, fontSize, b);
      } else {
        const c = part.color ?? color;
        // Wrap in braces so MathJax emits a single unbroken inline <svg>.
        const node = mj.tex2svg(`{${part.tex}}`, { display: false });
        const { vb, inner } = sanitizeMathSvg(mj.startup.adaptor.innerHTML(node), c);
        const [vbX, vbY, vbW] = vb;
        const scale = (fontSize / 980) * (part.scale ?? 1.0);
        const finalW = vbW * scale;
        const ty = y + vbY * scale;
        const pad = fontSize * 0.16;
        cursor += pad;
        out.push(
          `<g transform="translate(${cursor.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale.toFixed(5)}) translate(${(-vbX).toFixed(1)}, ${(-vbY).toFixed(1)})" fill="${c}" stroke="${c}">${inner}</g>`,
        );
        cursor += finalW + pad;
      }
    }
    return out.join('\n  ');
  }

  return { texSvg, richLine };
}

export type MathHelpers = ReturnType<typeof createMathHelpers>;
