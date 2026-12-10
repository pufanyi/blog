import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMathHelpers, loadMathJaxSvg } from './mathjax-svg.mts';
import { renderSvgToPng } from './palette.mts';
import { buildCoreSlides, SLIDE_W } from './xhs-slides-core.mts';
import { buildExperimentSlides } from './xhs-slides-experiments.mts';

const here = dirname(fileURLToPath(import.meta.url));
const figDir = resolve(here, '../figures');
const outDir = resolve(here, '../xiaohongshu/slides');

function imgHref(file: string): string {
  const buf = readFileSync(resolve(figDir, file));
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const mj = await loadMathJaxSvg();
const helpers = createMathHelpers(mj);

const slides = [
  ...buildCoreSlides(helpers, {
    f1: imgHref('01-phase-space.png'),
    f2: imgHref('02-symplectic-guarantees.png'),
  }),
  ...buildExperimentSlides(helpers, {
    f3: imgHref('03-kepler-orbit.png'),
    f4: imgHref('04-mass-spring.png'),
  }),
];

for (const { name, svg } of slides) {
  const outPath = resolve(outDir, `${name}.png`);
  renderSvgToPng(svg, outPath, SLIDE_W);
  console.log(`Generated ${outPath}`);
}
