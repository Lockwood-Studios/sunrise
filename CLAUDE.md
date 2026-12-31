# CLAUDE.md

## Project overview

Single-file satirical startup landing page (`index.html`). All HTML, CSS, and JavaScript live in one file, with no framework. A small build step packages it with its font into `dist/`.

## Key architecture

- **Hero animation** — driven by a `scroll` event listener that maps scroll progress (0–1) to sky gradient stops, sun position, and star opacity. See `#skyBg`, `#sunWrap`, `#starsLayer` elements and the `onScroll()` function.
- **Scroll-reveal** — `IntersectionObserver` toggles the `.visible` class on `.reveal` elements as they enter the viewport.
- **Marquee divider** — CSS `animation: marquee` on `.marquee-track` (duplicated content for seamless loop).
- **Responsive breakpoints** — `@media (max-width: 900px)`, then `480px` (phones) and `374px` (the smallest phones), at the bottom of the `<style>` block.

## Editing guidelines

- All styles are in the `<style>` block in `<head>`. CSS is organized with section comments like `/* ── HERO ── */`.
- All JavaScript is in a single `<script>` block at the end of `<body>`.
- The sunrise color sequence (used in `onScroll()`) goes: deep night → dawn purple → crimson → orange → golden yellow → morning blue. Preserve this order when adjusting colors.
- The marquee section (`.marquee-section`) is a mid-page divider, separate from the removed bottom ticker.
- Load nothing from another site. The build refuses a page that contains an outside address. Put a new font or picture in the repository, and have `tools/build.mjs` copy it into `dist/`.
- Keep the `<style>` tag bare and each Google Fonts `<link>` on a line of its own: `tools/build.mjs` finds them that way.

## Preview and build

Open `index.html` directly in a browser to preview changes.

What ships is `dist/`, made by `npm ci` and `npm run build` (`tools/build.mjs`): the page without its Google Fonts links, `inter.woff2` and `Inter-LICENSE.txt`. The Studio Office runs the build on a studio Mac, not on GitHub, and needs `dist/index.html` from it. Run `npm test` before submitting a change, and after a change to the layout or the words also `npm run check:layout` (README, "Checking the layout"): a grid column of `1fr` grows to fit its longest word and once pushed the page off the side of phones. Do not commit `dist/`.
