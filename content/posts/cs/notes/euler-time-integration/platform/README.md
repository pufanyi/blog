# Cross-platform publishing assets

This directory holds static-image adaptations of [index.mdx](../index.mdx) for external platforms that do not support custom JSX components or client-side interactive playgrounds. The original blog article keeps its interactive widgets untouched.

## Directory layout

```text
platform/
├── README.md                  # This guide
├── scripts/                   # Reproducible figure & Xiaohongshu slide generators (TypeScript + MathJax SVG + rsvg-convert)
│   ├── palette.mts
│   ├── mathjax-svg.mts
│   ├── figure-diagrams.mts
│   ├── figure-experiments.mts
│   ├── generate-figures.mts
│   ├── xhs-slides-core.mts
│   ├── xhs-slides-experiments.mts
│   └── generate-xhs-slides.mts
├── figures/                   # 4 standalone high-res static PNG figures rendered from the article's real models
│   ├── 01-phase-space.png
│   ├── 02-symplectic-guarantees.png
│   ├── 03-kepler-orbit.png
│   └── 04-mass-spring.png
├── zhihu/
│   └── index.md               # Ready-to-import Zhihu Markdown (original prose preserved, components replaced with PNGs)
└── xiaohongshu/
    ├── index.md               # Title options, body copy, tags, and pinned-comment guide
    └── slides/                # 7 ready-to-upload 3:4 (1080×1440) PNG knowledge cards
        ├── 01-cover.png
        ├── 02-formulas-phase-space.png
        ├── 03-backward-optimization.png
        ├── 04-symplectic-geometry.png
        ├── 05-kepler-experiment.png
        ├── 06-mass-spring-experiment.png
        └── 07-summary-table.png
```

## Regenerating images

Requires `rsvg-convert` (`librsvg2-bin`) and `Noto Sans CJK SC` installed on the host:

```bash
pnpm exec tsx content/posts/cs/notes/euler-time-integration/platform/scripts/generate-figures.mts
pnpm exec tsx content/posts/cs/notes/euler-time-integration/platform/scripts/generate-xhs-slides.mts
```

## Quick publishing checklist

### Zhihu (`zhihu/index.md`)

1. Open the Zhihu article editor and choose **导入文档 → 导入 Markdown**, selecting `zhihu/index.md`.
2. Upload the four PNGs from `figures/` in order (`01` through `04`) to replace the local image paths.
3. Preview display equations (`\begin{aligned}`, `\begin{bmatrix}`) and the final comparison table (table cells already use Unicode math for Zhihu compatibility).
4. Recommended topics: `物理引擎`, `计算机图形学`, `数值计算`, `GAMES201`, `仿真`.

### Xiaohongshu (`xiaohongshu/`)

1. Upload all 7 images from `xiaohongshu/slides/` in numerical order (`01` through `07`).
2. Copy a title, body text, and tags from `xiaohongshu/index.md`.
3. Do not put raw URLs in the body or images; optionally pin the blog search hint in the comments.
