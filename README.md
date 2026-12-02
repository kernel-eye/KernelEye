# KernelEye website

The public product site for KernelEye. It is a static Next.js site, separate from the operator console in `../frontend-next`.

## Develop

```bash
npm install
npm run dev        # http://localhost:3200
```

## Build

```bash
npm run build      # static HTML in ./out
npm start          # serve ./out on :3200
```

`./out` can be hosted on any static host (GitHub Pages, Netlify, Vercel, S3, nginx).
To host under a sub-path, such as a GitHub Pages project site, set the base path when you build:

```bash
NEXT_PUBLIC_BASE_PATH=/k8s-runtime-aware-ebpf-orchestration npm run build
```

## Where things live

| Path | Contents |
|---|---|
| `src/lib/site.ts` | Product name, tagline, repo URL, licence name, navigation |
| `src/lib/features.ts` | The five feature pages: copy, highlights, links into the docs |
| `src/content/docs/*.md` | **Documentation.** One Markdown file per page (see below) |
| `src/lib/docs.ts` | Loads, orders and renders the docs at build time |
| `src/components/docs/` | Docs layout: sidebar, "On this page", copy buttons |
| `src/components/KernelEye.tsx` | The animated Kernel Eye in the home hero (SVG) |
| `src/components/Diagrams.tsx` | All site diagrams, drawn in SVG with the theme tokens |
| `src/components/Backdrop.tsx` | Honeycomb background graphics behind heroes and the CTA |
| `src/components/Icon.tsx` | The KernelEye icon set (custom, 24 px grid, square caps) |
| `src/app/globals.css` | Design tokens and all styles |

## Writing documentation

Docs are served from this site at `/docs/`; they are not links to GitHub. Add a page by creating
`src/content/docs/<slug>.md`:

```markdown
---
title: Installing with Helm
description: One sentence shown under the title and in search.
section: Getting started   # Getting started | Concepts | Features | Operations | Reference
order: 2                   # position inside the section
---
Body in GitHub-flavoured Markdown.
```

- `introduction.md` is the page shown at `/docs/`.
- Link to other pages with `/docs/<slug>/` (links to `other-page.md` are rewritten too).
- Embed a diagram on its own line with `:::diagram NAME`, where NAME is one of
  `architecture`, `node-view`, `data-pipeline`, `routing`, `scaling-loop`, `coordination`, `spi`.
- Blockquotes render as callouts; start one with `**Warning**` for the yellow variant.
- New pages appear in the sidebar, the previous/next links and Ctrl+K search automatically.

## Design notes

- **Brand:** almond eye with a yellow (`--brand`, `#ffcf24`) hexagon pupil. Blue `--accent` marks
  KernelEye's own parts and links; yellow marks moving data and the one thing a diagram is about.
- **Icons** are drawn for this site (`Icon.tsx`), not taken from a stock library. Keep new ones on the
  24 px grid with 1.5 stroke, square caps and mitred joins, and reuse the pointy-top hexagon for pods and nodes.
- **Diagrams** use only theme tokens, so they work in light and dark mode. Don't add PNG diagrams.
- The licence name shown on the site comes from `site.license` in `src/lib/site.ts`.
