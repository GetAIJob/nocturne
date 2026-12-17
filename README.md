# NOCTURNE — A Cinema of Quiet Moments

A midnight projection-room homepage: a violet-to-magenta beam lights a curling film strip with five gel-coloured frames, then a scroll-snap reel presents five scenes from films that never were. A concept piece by GrowthSite.

**Live:** https://nocturne.risesitelab.com

## What is on the page

- **Hero** — CSS/SVG poster first, WebGL beam and film-strip ribbon loaded lazily. The strip drifts slowly at rest (`ADVANCE` in `BeamScene.tsx`, default 0.12 gel frames per second) with a "Pause film" / "Play film" control (WCAG 2.2.2). The canvas replaces the poster only after it has drawn at the right size (readback check); otherwise, or on context loss, the poster stays.

  **Idle budget.** Only while the hero is visible, the tab is visible, the film is not paused and reduced motion is off, the scene renders about 30 times per second. Everywhere else: 0 renders off-screen, 0 with the tab hidden, 0 when paused (at most 6 rAF ticks per 2 s), 0 under reduced motion (poster only). If frames average over 50 ms the idle advance stops for the session.
- **Reel** — a native scroll-snap strip with prev/next buttons, dots, keyboard and mouse drag. The readout counts the real 06:11 runtime.
- **Featured scene, atelier, marquee, closing, "About this build".**
- **24 fps film grain** — one baked tile stepped with CSS `steps()`; paused off-screen and in hidden tabs.
- **Reduced motion** — poster only, no WebGL chunk, no animation.

Palette: ground `#06070F` · violet `#8B5CF6` · magenta `#E85D9C` · ink `#F4F2FF` (tokens in `src/index.css`, mirrored in `src/lib/palette.ts` and checked by `scripts/check-palette.mjs`).
Type: Instrument Serif and JetBrains Mono, self-hosted woff2 in `public/fonts/`.

## Stack

- Vite 5 + React 18 + TypeScript (strict), prerendered to static HTML
- Tailwind CSS v4
- React Three Fiber 8 + three 0.169 (no post-processing; the glow is a CSS backing layer)
- GSAP + ScrollTrigger and Lenis, loaded after first paint

## Develop

```bash
npm ci
npm run dev        # ?tier=high|mid forces a GPU tier in dev
npm run build      # tsc, client + SSR build, prerender, prerender and palette checks
```

## Deploy

Cloudflare Pages direct upload from `dist/` (project `nocturne`, production branch `main`).

By GrowthSite · MMXXVI
