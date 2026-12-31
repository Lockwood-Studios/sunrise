# SUNRISE™ — The Future of Morning

A single-page satirical startup landing page for the world's most disruptive daily phenomenon: the sunrise.

## Overview

SUNRISE™ is a pure HTML/CSS/JS promotional site that parodies Silicon Valley startup culture. It features a scroll-linked animated hero that simulates a real sunrise, paired with absurdist tech-startup marketing copy.

## Features

- **Scroll-driven sunrise animation** — the sky transitions from deep night through dawn purple, crimson, orange, and golden yellow to morning blue as you scroll through the hero
- **Animated sun** — rises from the horizon with rays, parallax stars fade out as daylight arrives
- **7 content sections** — hero, intro stats, features grid, testimonials, spec table, pricing, and CTA
- **Scroll-reveal animations** — sections animate in as they enter the viewport
- **Responsive layout** — one column at 900px and narrower, tighter boxes on phones (480px) and the smallest phones (374px)
- **Marquee divider** — a looping horizontal text band between sections
- No framework, and nothing loaded from other sites once built

## Usage

To look at the page while editing, open `index.html` in a browser. No server required.

```
open index.html
```

## Build

The site that visitors get is built into `dist/`. It needs Node.js 20 or newer.

```
npm ci
npm run build
npm test
```

`npm run build` (`tools/build.mjs`) copies `index.html`, takes out the Google Fonts links, and adds the Inter font and its licence from the pinned `@fontsource-variable/inter` package, so the built page loads nothing from another site. It stops with an error if the page would.

The Studio Office runs these steps on a studio Mac for each commit on `main` and takes the site from `dist/`. `dist/` and `node_modules/` are not committed.

### Checking the layout

`tools/check-layout.mjs` opens the built page in a running Chromium at phone and desktop widths. It fails if the page is wider than the screen, if any text is cut off, or if a link does not land on its section.

```
npm i --no-save playwright-core
npm run check:layout -- <the browser's DevTools address>
```

Add `--shots <folder>` to keep pictures of the whole page.

## Structure

```
sunrise/
├── index.html             # The page: HTML, CSS, and JS in one file
├── package.json           # The build and test commands, and the pinned font
├── package-lock.json
└── tools/
    ├── build.mjs          # Makes dist/
    ├── build.test.mjs     # Checks what the build makes
    └── check-layout.mjs   # Checks the page in a browser, on phones and desktop
```

## Tech

- Plain HTML5, CSS3, and vanilla JavaScript
- [Inter](https://fonts.google.com/specimen/Inter), served from the site when built and via Google Fonts when `index.html` is opened directly
- `IntersectionObserver` for scroll-reveal
- `scroll` event listener for hero animation progress
