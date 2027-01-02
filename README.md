# Portfolio Website

A personal portfolio website ([p-jihyo.jp](https://p-jihyo.jp)) built with Astro, featuring multilingual support (Japanese/English) and dark mode. Ships **zero JavaScript bundles** — only a few KB of inline script for the theme toggle and animations.

> 📖 [日本語版のREADMEはこちら](docs/README_jp.md)

## Tech Stack

- **Framework**: [Astro](https://astro.build/) 7 (static output)
- **Language**: TypeScript 6
- **Styling**: Tailwind CSS 4 (via `@tailwindcss/vite`)
- **Internationalization**: `src/pages/[locale]/` dynamic routes + `getStaticPaths()`
- **Content**: Astro Content Collections (`glob` loader), Markdown via unified (`@astrojs/markdown-remark`)
- **Code blocks**: [Expressive Code](https://expressive-code.com/)
- **Icons**: [astro-icon](https://www.astroicon.dev/) + Iconify (`heroicons`, `fa6-brands`), inlined at build time
- **Fonts**: [Fontsource](https://fontsource.org/) Geist / Geist Mono (self-hosted)
- **Linting/Formatting**: [Biome](https://biomejs.dev/) 2
- **E2E testing**: [Playwright](https://playwright.dev/)
- **Hosting**: Cloudflare Workers (static assets)

## Features

- 🌐 Multilingual support (Japanese/English)
- 🌓 Dark mode support (no flash on load)
- 📱 Responsive design, including foldable screens
- 🪐 Home page icons that orbit like planets and can be turned by dragging or swiping
- 📝 Blog with link cards, a table of contents, and syntax-highlighted code blocks
- 👤 Profile page
- 🏢 Experience/Resume page
- ⚡ Zero client-side JavaScript bundles

## Performance

Optimized for Lighthouse / PageSpeed Insights:

- **No render-blocking CSS** — all stylesheets are inlined into each page's `<head>` (`build.inlineStylesheets: "always"` in `astro.config.mjs`)
- **Font preloading** — pages that use Geist / Geist Mono preload only the font subset they need, via a `head` slot in `Base.astro` (avoids the HTML → CSS → font request chain)
- **Optimized assets** — the noise background texture is a palette PNG (~15KB) and the home page icon is a right-sized WebP (~14KB)
- **SEO** — every page ships a locale-aware `<meta name="description">` (see `site.description` in `messages/`), canonical URLs and `hreflang` links; a sitemap is generated at build time, and the home page includes `Person` structured data (JSON-LD)

## Setup

### Requirements

- Node.js and pnpm, at the versions pinned in `mise.toml` (`mise install` with [mise](https://mise.jdx.dev/) installs both)
- npm/yarn cannot be used (blocked via `engines`)

### Installation

1. Clone the repository

```bash
git clone <repository-url>
cd portfolio
```

2. Install dependencies

```bash
pnpm install
```

3. Start the development server

```bash
pnpm dev
```

Open [http://localhost:4321](http://localhost:4321) in your browser to view the site.

To check on a phone, connect it to the same Wi-Fi and open the `Network` URL printed at startup (`pnpm dev` and `pnpm preview` both listen on the LAN).

## Development Commands

```bash
# Start development server
pnpm dev

# Type-check and build for production (outputs to dist/)
pnpm build

# Serve the built output locally
pnpm preview

# Run linting
pnpm lint

# Run linting with auto-fix
pnpm lint:fix

# Format code
pnpm format

# Run E2E tests (Playwright — builds and serves dist/ automatically)
pnpm test:e2e
```

`pnpm build` fetches metadata from linked sites to generate the blog's link cards, so it needs network access.

## Project Structure

```
portfolio/
├── src/
│   ├── pages/
│   │   ├── [locale]/           # Multilingual routes (getStaticPaths)
│   │   │   ├── blog/
│   │   │   │   ├── index.astro # Blog list
│   │   │   │   └── [slug].astro# Blog detail
│   │   │   ├── experience.astro
│   │   │   ├── profile.astro
│   │   │   └── index.astro     # Home page
│   │   ├── index.astro         # / (Japanese home page)
│   │   └── 404.astro
│   ├── layouts/
│   │   └── Base.astro          # html/head/body, theme script, head slot, Header, Footer
│   ├── components/
│   │   ├── Home.astro          # Home page content shared by / and /[locale]
│   │   ├── Header.astro        # Nav, theme toggle, language switcher
│   │   ├── Footer.astro
│   │   ├── Tilt.astro          # 3D hover effect
│   │   ├── TypingText.astro    # Typing animation
│   │   ├── TableOfContents.astro # Blog table of contents
│   │   └── AboutCard.astro
│   ├── i18n/
│   │   └── ui.ts               # Locales, typed messages, helpers
│   ├── styles/
│   │   └── global.css          # Tailwind entry + custom CSS
│   ├── content/blog/{locale}/{year}/{slug}.md
│   └── content.config.ts       # Blog content collection
├── e2e/                        # Playwright E2E tests
├── messages/                   # Translation files
│   ├── en.json
│   └── ja.json
├── public/                     # Static assets
├── docs/README_jp.md
├── astro.config.mjs
├── playwright.config.ts
├── renovate.json5              # Dependency updates
├── wrangler.jsonc              # Cloudflare Workers config
├── biome.json
├── mise.toml
└── package.json
```

## Writing Blog Posts

Add a Markdown file at `src/content/blog/{locale}/{year}/{slug}.md` with `title`, `date`, and `excerpt` in the frontmatter. Optionally set `thumbnail` to an emoji or an image path under `public/` (e.g. `/blog/foo.webp`) for the card on the blog list; it defaults to 📝. It is served at `/{locale}/blog/{slug}`.

- A URL on its own in a paragraph becomes a link card (not inside lists)
- External links open in a new tab automatically

## CI / Deployment

- Pull requests target `develop`. CI runs lint, type check, build, a deploy dry run, and the E2E tests
- Pushing to `develop` deploys to Cloudflare Workers
- Dependencies are updated by [Renovate](https://docs.renovatebot.com/). Updates other than major versions are merged automatically once CI passes

## Internationalization

- Supported languages: Japanese (`ja`), English (`en`)
- Translation files: `messages/ja.json`, `messages/en.json`
- URL structure: `/{locale}/...` (e.g., `/ja/profile`, `/en/profile`)
- `/` shows the Japanese home page without redirecting (the URL stays `/`; see `src/pages/index.astro`). `/ja` redirects to `/` via `public/_redirects` (308)

When adding new translation keys, add them to both `messages/ja.json` and `messages/en.json`, and update the `Messages` interface in `src/i18n/ui.ts`.
