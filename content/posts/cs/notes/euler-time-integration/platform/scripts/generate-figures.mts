import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPhaseSpaceSvg, buildSymplecticGuaranteesSvg } from './figure-diagrams.mts';
import { buildKeplerSvg, buildMassSpringSvg } from './figure-experiments.mts';
import { renderSvgToPng } from './palette.mts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../figures');

const figures: { file: string; svg: string; width: number }[] = [
  { file: '01-phase-space.png', svg: buildPhaseSpaceSvg(), width: 1520 },
  { file: '02-symplectic-guarantees.png', svg: buildSymplecticGuaranteesSvg(), width: 1520 },
  { file: '03-kepler-orbit.png', svg: buildKeplerSvg(), width: 1440 },
  { file: '04-mass-spring.png', svg: buildMassSpringSvg(), width: 1560 },
];

for (const { file, svg, width } of figures) {
  const outPath = resolve(outDir, file);
  renderSvgToPng(svg, outPath, width);
  console.log(`Generated ${outPath}`);
}
