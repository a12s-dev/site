# Varifocal Site (`varifocal.github.io`)

Static site for Varifocal Android ROMs, Linux kernels, install guides, engineering blog posts, and ROM screenshot galleries, built with **Astro**, **Starlight**, and **Material 3 Expressive** design tokens.

- **Live site:** https://varifocal.github.io/
- **Legacy URL redirect stub:** https://github.com/varifocal/varifocal (forwards `/varifocal/*` to `/*`)
- **License:** GNU AGPLv3 ([LICENSE](./LICENSE))

---

## 1. Where Every File Lives (Quick Map)

| What you want to add or edit | Exact file or folder path | Notes |
|---|---|---|
| **Blog post** | `src/content/docs/blog/<slug>.mdx` | Auto-appears on `/blog/` and in the sidebar |
| **Device install guide** | `src/content/docs/docs/<codename>/<slug>.mdx` | Add link to `src/config/sidebar.mjs` |
| **Docs landing page** | `src/content/docs/docs/index.mdx` | Entry page for `/docs/` |
| **FAQ / Support pages** | `src/content/docs/faq.mdx`, `src/content/docs/support.mdx` | Served at `/faq/` and `/support/` |
| **Device & release repos** | `src/data/devices/<codename>.json` | Auto-generates `/projects/android/<codename>/...` |
| **Device spec photo** | `public/devices/<codename>.png` | Transparent cutout rendered in `SpecStrip.astro` |
| **Sidebar navigation** | `src/config/sidebar.mjs` | Controls left sidebar links in docs and blog |
| **Site identity, nav, Disfora, Cloudinary** | `src/config/site.config.ts` | Single source of truth for global settings |
| **ROM / kernel logos** | `src/lib/brands.ts` + `src/components/ReleaseLogo.astro` | Auto-matched from release title/tag |
| **MDX components** | `src/components/mdx/` | `<Callout>`, `<DownloadCard>`, `<Kbd>`, `<Pill>`, `<SpecGrid>` |
| **Design tokens (M3 Expressive)** | `src/styles/tokens.css`, `src/styles/components.css`, `src/styles/starlight.css`, `src/styles/transitions.css` | Color roles, type scale, shapes, motion, markdown |
| **Static root files** | `public/` | Served verbatim (`public/.well-known/disfora-verify.txt`, `public/varifocal/index.html`, `public/favicon.svg`) |
| **Build & deploy workflow** | `.github/workflows/deploy.yml` | Builds and deploys to `https://varifocal.github.io/` |
| **Self-hosted fonts** | `scripts/fonts.sh` -> `src/assets/fonts/` | Google Sans Flex + subset Material Symbols Rounded |

---

## 2. Writing a Blog Post

Create a new `.mdx` file inside `src/content/docs/blog/`:

```text
src/content/docs/blog/my-post-slug.mdx
```

### Required frontmatter

```mdx
---
title: Bringing up Evolution X 12.4 on Galaxy A12
description: Notes from rebasing device trees, fixing audio, and shipping 2+ GiB mirror links.
date: 2026-12-01
author: varifocal
tags:
  - a12s
  - android
  - evox
---

{/* SPDX-License-Identifier: AGPL-3.0-or-later | Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE. */}

import { Callout, DownloadCard, Kbd, Pill, SpecGrid } from '../../../components/mdx';

Write your article here using standard Markdown or MDX components.
```

### How blog posts are wired automatically
- `/blog/` (`src/pages/blog/index.astro`) automatically lists every `.mdx` file in `src/content/docs/blog/`, sorted newest-first by `date`.
- Tag filter pills on `/blog/` are generated automatically from the `tags` array.
- The Starlight sidebar automatically lists all posts via `{ autogenerate: { directory: 'blog' } }` in `src/config/sidebar.mjs`.
- Every blog post automatically gets an **Edit & open PR** card and an isolated **Disfora** comment thread at the bottom.

---

## 3. Writing and Organizing Docs

Documentation pages live under `src/content/docs/docs/`:

```text
src/content/docs/
├── docs/
│   ├── index.mdx                      # /docs/
│   ├── a12s/
│   │   ├── before-you-flash.mdx       # /docs/a12s/before-you-flash/
│   │   ├── unlock-bootloader.mdx
│   │   ├── install-lineageos.mdx
│   │   ├── flash-kernel.mdx
│   │   ├── root-and-gsi.mdx
│   │   └── updating.mdx
│   └── marino/
│       ├── root-and-twrp.mdx
│       ├── install-gsi.mdx
│       └── troubleshooting.mdx
├── faq.mdx                            # /faq/
└── support.mdx                        # /support/
```

### Steps to add a new doc page
1. Create `src/content/docs/docs/<device>/<page>.mdx` with `title` and `description` frontmatter.
2. Add an entry in `src/config/sidebar.mjs` under the right device group:
   ```js
   { label: 'My new guide', link: '/docs/a12s/my-new-guide/' },
   ```
3. Keep the trailing slash on every internal link (`/docs/.../`).

### Available MDX components

Import custom M3 components from `src/components/mdx`:

```mdx
import { Callout, DownloadCard, Kbd, Pill, SpecGrid } from '../../../../components/mdx';
import { Steps, Tabs, TabItem, CardGrid, LinkCard } from '@astrojs/starlight/components';
```

- **`<Callout tone="note | tip | caution | danger" title="Title">...</Callout>`**: Highlighted M3 container callout (also works with standard Starlight `:::note`, `:::tip`, `:::caution`, `:::danger` directives).
- **`<DownloadCard name="..." href="..." meta="..." note="..." brand="lineageos | evox | infinity | crdroid | penguin | muru | sukisu | twrp" />`**: Inline Material 3 download card linking to a build or guide.
- **`<Kbd>Vol Up</Kbd>`**: Hardware key or keyboard shortcut badge.
- **`<Pill>Android 17</Pill>`**: Compact inline label chip.
- **`<SpecGrid items={[{ label: 'SoC', value: 'Exynos 850' }, ...]} />`**: Balanced 2-column hardware/build spec strip.
- **`<Steps>` / `<Tabs>` / `<TabItem>`**: Starlight numbered walkthrough steps and contained M3 tabs (e.g. Heimdall vs Odin instructions).

### Markdown rendering rules
- **Headings:** Use `##` for major sections (full-width underlined with leading primary accent bar) and `###` for subsections. Do not use `#` in body content (the page title is already `<h1>`).
- **Tables:** Standard GFM Markdown tables are automatically wrapped in `.vf-table-wrap` (`src/lib/rehype-table-wrap.mjs`) so they render full-width on desktop and scroll cleanly on mobile.
- **Code blocks:** Always include a language tag (`` ```sh ``, `` ```text ``, `` ```json ``). Every block automatically renders a header bar with its language/filename and a non-overlapping copy button.

---

## 4. Adding a Device or Release Repository

Every supported device is a single JSON file in `src/data/devices/<codename>.json` (validated by `src/content.config.ts`).

### Minimal device file template

```json
{
  "name": "Galaxy A12",
  "brand": "Samsung",
  "model": "SM-A127F",
  "codename": "a12s",
  "soc": "Samsung Exynos 850 (8nm)",
  "order": 1,
  "tagline": "Native Android 17 ROMs, Linux 4.19 kernels, and recovery images.",
  "guide": "/docs/a12s/before-you-flash/",
  "source": "https://github.com/a12s-dev",
  "categories": {
    "roms": {
      "repo": "a12s-dev/android_device_samsung_a12s",
      "summary": "LineageOS 24.0 and Evolution X 12.4 (Android 17)",
      "files": []
    },
    "recoveries": {
      "summary": "Custom recoveries for Galaxy A12",
      "files": [
        {
          "name": "TWRP 3.7.x (a12s)",
          "summary": "Custom touch recovery for SM-A127F.",
          "note": "Flash in Download Mode with Heimdall or Odin alongside vbmeta.img.",
          "href": "https://example.com/twrp.tar",
          "size": "48 MB",
          "tag": "TWRP",
          "folder": "flashables",
          "kind": "tar"
        }
      ]
    },
    "kernels": {
      "repos": [
        "a12s-dev/muru",
        "a12s-dev/android_kernel_samsung_exynos850"
      ],
      "summary": "Muru (KernelSU-Next + SuSFS) and SukiSU Ultra Linux 4.19 kernels",
      "files": []
    }
  },
  "extras": []
}
```

### Multi-repo categories
- Use `"repo": "owner/name"` for a single GitHub Releases source, or `"repos": ["owner/repo-a", "owner/repo-b"]` to merge releases from multiple repositories into one category (for example Muru + Exynos850 kernels under Galaxy A12 Kernels).
- `src/lib/releases.ts` automatically fetches all published GitHub Releases at build time, parses release notes Markdown, detects brand badges (`LineageOS`, `Evolution X`, `Muru`, `SukiSU Ultra`, `TWRP`), and generates individual release pages at `/projects/android/<codename>/<category>/<tag>/`.

### Hosting 2+ GiB ROM files via `.lnk` external mirror pointers
GitHub Releases caps individual assets at 2 GiB. To publish larger ROM zips (such as Pixeldrain or SourceForge mirrors) directly from a GitHub Release:

1. Create a tiny plain-text file named `<exact-rom-filename>.zip.lnk` (or `.url`, `.link`, or `external-<filename>`), under 16 KB, containing the direct mirror URL:
   ```text
   https://pixeldrain.com/u/XXXXXXXX
   ```
2. Upload `<filename>.zip.lnk` as a GitHub Release asset alongside a sibling `SHA256SUMS*.txt` checksum file.
3. At build time, `src/lib/releases.ts`:
   - Reads the URL inside the `.lnk` file,
   - Strips `.lnk` so the download button shows the clean `.zip` filename,
   - Detects the mirror host (e.g. `pixeldrain.com`),
   - Matches the file's SHA-256 checksum automatically from `SHA256SUMS*.txt`,
   - Makes it the primary clickable download button on the release page.

### Triggering instant rebuilds when you publish a GitHub Release
The site rebuilds every 2 hours on a cron schedule (`deploy.yml`). To rebuild immediately when a release is published in another repo, send a `repository_dispatch` event of type `build-published` to `varifocal/varifocal.github.io`:

```bash
gh api -X POST repos/varifocal/varifocal.github.io/dispatches -f event_type=build-published
```

---

## 5. Image Board (`/blog/board/`)

The blog Image Board displays ROM screenshots and short device videos hosted on **Cloudinary**, paginated at **9 items per page** (`3x3` desktop grid, `2`-column mobile grid) with automatic ROM and Android version filter pills.

### File naming convention
Name media files using:

```text
<rom>-<android>-<iteration>.<ext>
```

Examples:
- `evox-17-1.png` -> **Evolution X · Android 17 #1**
- `infinity-17-1.png` -> **Project Infinity X · Android 17 #1**
- `crdroid-17-1.png` -> **crDroid · Android 17 #1**
- `penguin-17-1.png` -> **Penguin OS · Android 17 #1**
- `lineageos-17-4.png` -> **LineageOS · Android 17 #4**
- `lineageos-17-7.mp4` -> **LineageOS · Android 17 #7** (video with play badge + modal video player)
- `muru-17-1.png` -> **Muru · Android 17 #1**

Supported ROM prefixes (mapped to brand emblems in `src/lib/brands.ts`, `src/lib/cloudinary.ts`, and `src/pages/blog/board.astro`): `lineageos`, `evox`, `infinity`, `crdroid`, `penguin`, `muru`, `sukisu`, `kernelsu`, `twrp`, `magisk`, `aosp`, `oneui`, `gsi`.

### Uploading media
- Upload images/videos tagged `board` (under folder/prefix `board/`) to Cloudinary (for example with the local uploader script outside this repo, `node ~/photos/upload.mjs --deploy`).
- At build time, `src/lib/cloudinary.ts` fetches all `image` and `video` resources tagged `board` via the Cloudinary Admin API using GitHub Actions secrets (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
- **Security rule:** Never place Cloudinary API keys or secrets anywhere inside this repository or client-side JS.

---

## 6. Site Configuration, Brands, and Comments

### Global config (`src/config/site.config.ts`)
Edit `src/config/site.config.ts` to update:
- `site`: Name, tagline, description, author, email, GitHub/org URLs, license.
- `socials`: Links shown in the footer and About page.
- `sections`: Bottom navigation bar items.
- `footerPages`: Footer links.
- `quickDestinations`: Quick-jump cards in Search and 404 pages.
- `disfora`: Disfora comments loader (`scriptSrc`, `enabled`).
- `cloudinary`: Public `cloudName` and `boardTag` (read-only).

### Adding a new ROM or kernel emblem
1. Add the brand ID, label, and keyword matcher in `src/lib/brands.ts`.
2. Add its SVG mark in `src/components/ReleaseLogo.astro` (and in `BRAND_SVGS` inside `src/pages/blog/board.astro` if it appears on the Image Board).

### Disfora comments
- Loader script is injected just before `</body>` on every page in `src/layouts/Base.astro` and `src/components/starlight/PageFrame.astro`.
- Per-page comment containers live in `src/components/DisforaComments.astro`, mounted on every docs page (`EditLink.astro`), blog post, release page (`[tag].astro`), curated download page (`[slug].astro`), and the Image Board (`board.astro`).
- Domain verification is served at `public/.well-known/disfora-verify.txt` (`https://varifocal.github.io/.well-known/disfora-verify.txt`).
- Guest (no-sign-in) commenting and widget interior theme colors are managed in the Disfora project dashboard (with Cloudflare Turnstile set to **Managed** mode for hostname `varifocal.github.io`).

---

## 7. Local Development and Deployment

### Prerequisites
- Node.js 24+ and `pnpm` (or `npm`)
- Optional: `GITHUB_TOKEN` (avoids GitHub API rate limits when pulling releases/portfolio)
- Optional: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (loads Image Board media locally)

### Commands

```sh
# Install dependencies
pnpm install

# Start local dev server
GITHUB_TOKEN="$(gh auth token)" pnpm dev

# Typecheck all Astro, TypeScript, and MDX files
GITHUB_TOKEN="$(gh auth token)" pnpm run check

# Production build (outputs to dist/ + runs Pagefind search indexing)
GITHUB_TOKEN="$(gh auth token)" pnpm build

# Preview production build locally
pnpm preview
```

### GitHub Actions secrets (`varifocal/varifocal.github.io`)
Configured under **Settings -> Secrets and variables -> Actions**:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GITHUB_TOKEN` (provided automatically by GitHub Actions)

Every push to `main` runs `.github/workflows/deploy.yml`, builds with `include-hidden-files: true` (preserving `.well-known/disfora-verify.txt`), and deploys directly to `https://varifocal.github.io/`.

### Updating Material Symbols icons
The site ships a self-hosted subset of Material Symbols Rounded (`src/assets/fonts/material-symbols-rounded.woff2`). If you use a new icon name in `<Icon name="..." />`, add it alphabetically to the `icons=(...)` array in `scripts/fonts.sh` and re-run `./scripts/fonts.sh`.
