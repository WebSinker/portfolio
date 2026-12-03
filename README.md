# Lee Yong Han – Portfolio

Personal portfolio of Lee Yong Han, a Computer Science (AI) student at Asia Pacific University building full-stack platforms, agentic AI, AR/3D and robotics projects.

## What's inside
- **Scroll-driven Three.js scene:** one cloud of 20,000 particles (9,000 on phones) that morphs into a new shape for each section as you scroll: a planet core, a torus knot, a double helix, a cube lattice, a rippling terrain, orbit rings and a spiral galaxy. The morph runs on the GPU in a custom shader, and colours, position and tilt shift per section.
- **GSAP ScrollTrigger:** masked headline reveals, scramble-text section titles, counters, stacked sticky project cards, skill belts that slide with scroll, and accent bars that fill as you read.
- **Lenis smooth scrolling**, a blend-mode cursor, magnetic buttons and a chapter progress rail.
- Responsive down to phone width, and respects `prefers-reduced-motion`.

## Stack
Vite · Three.js · GSAP · Lenis · vanilla JavaScript and CSS

## Run it
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production files in dist/
```

## Structure
```
├── index.html            # Page content
├── public/               # Served as-is (resume PDF)
├── src/
│   ├── main.js           # Scroll, animation and interaction
│   ├── style.css         # Theme and layout
│   └── scene/
│       ├── World.js      # Three.js renderer, shaders and per-section stages
│       └── shapes.js     # Point clouds the particles morph between
├── old-v1/, old-v2/      # Previous versions, not deployed
└── vite.config.js
```

## Deploy on Vercel
Import the repo in Vercel. It detects Vite automatically: build command `npm run build`, output folder `dist`.

## Contact
[GitHub](https://github.com/WebSinker) · [LinkedIn](https://www.linkedin.com/in/yong-han-lee-491b682a1/) · [Email](mailto:yonghan91503@gmail.com)
