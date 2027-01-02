# ポートフォリオサイト

個人ポートフォリオサイト（[p-jihyo.jp](https://p-jihyo.jp)）です。Astro を使用して構築されており、多言語対応（日本語・英語）とダークモード対応を備えています。**クライアント JS はゼロバンドル**で、テーマ切替とアニメーション用のインラインスクリプト数 KB のみを配信します。

## 技術スタック

- **Framework**: [Astro](https://astro.build/) 7（静的出力）
- **Language**: TypeScript 6
- **Styling**: Tailwind CSS 4（`@tailwindcss/vite` 経由）
- **Internationalization**: `src/pages/[locale]/` の動的ルート + `getStaticPaths()`
- **Content**: Astro Content Collections（`glob` ローダー）。Markdown の変換は unified（`@astrojs/markdown-remark`）
- **Code blocks**: [Expressive Code](https://expressive-code.com/)
- **Icons**: [astro-icon](https://www.astroicon.dev/) + Iconify（`heroicons`, `fa6-brands`）。ビルド時にインライン展開
- **Fonts**: [Fontsource](https://fontsource.org/) Geist / Geist Mono（self-host）
- **Linting/Formatting**: [Biome](https://biomejs.dev/) 2
- **E2E testing**: [Playwright](https://playwright.dev/)
- **Hosting**: Cloudflare Workers（静的アセット配信）

## 機能

- 🌐 多言語対応（日本語・英語）
- 🌓 ダークモード対応（読み込み時のちらつきなし）
- 📱 レスポンシブデザイン（折りたたみ端末にも対応）
- 🪐 惑星のように回るトップページのアイコン（ドラッグ / スワイプで回転）
- 📝 ブログ機能（リンクカード、目次、コードブロックのシンタックスハイライト）
- 👤 プロフィールページ
- 🏢 履歴書ページ
- ⚡ クライアント JS バンドルゼロ

## パフォーマンス

Lighthouse / PageSpeed Insights 向けに最適化しています:

- **レンダリングブロッキング CSS なし** — 全 CSS を各ページの `<head>` にインライン化（`astro.config.mjs` の `build.inlineStylesheets: "always"`）
- **フォントの preload** — Geist / Geist Mono を使うページだけが、必要なサブセットのみを `Base.astro` の `head` スロット経由で preload（HTML → CSS → フォントのリクエストチェーンを回避）
- **アセット最適化** — 背景のノイズテクスチャはパレット PNG（約 15KB）、トップページのアイコンは表示サイズに合わせた WebP（約 14KB）
- **SEO** — 全ページにロケール別の `<meta name="description">` （`messages/` の `site.description`）、canonical、`hreflang` を出力。ビルド時に sitemap を生成し、トップページには構造化データ（JSON-LD の `Person`）を含む

## セットアップ

### 必要な環境

- Node.js と pnpm。バージョンは `mise.toml` で固定（[mise](https://mise.jdx.dev/) の `mise install` で両方インストール可能）
- npm/yarn は使用不可（`engines` でブロック済み）

### インストール

1. リポジトリをクローン

```bash
git clone <repository-url>
cd portfolio
```

2. 依存関係をインストール

```bash
pnpm install
```

3. 開発サーバーを起動

```bash
pnpm dev
```

ブラウザで [http://localhost:4321](http://localhost:4321) を開いて確認できます。

スマホで確認するときは、同じ Wi-Fi につないで、起動時に `Network` として表示される URL を開きます(`pnpm dev` と `pnpm preview` はどちらも LAN に公開されます)。

## 開発コマンド

```bash
# 開発サーバーを起動
pnpm dev

# 型チェック + プロダクションビルド（dist/ に出力）
pnpm build

# ビルド済みの dist/ をローカル配信
pnpm preview

# リントチェック
pnpm lint

# リントチェックと自動修正
pnpm lint:fix

# コードフォーマット
pnpm format

# E2E テスト(Playwright。ビルドと dist/ の配信は自動)
pnpm test:e2e
```

`pnpm build` はブログのリンクカードを作るためにリンク先の情報を取得するので、ネットワーク接続が必要です。

## プロジェクト構造

```
portfolio/
├── src/
│   ├── pages/
│   │   ├── [locale]/           # 多言語対応のルーティング（getStaticPaths）
│   │   │   ├── blog/
│   │   │   │   ├── index.astro # ブログ一覧
│   │   │   │   └── [slug].astro# ブログ詳細
│   │   │   ├── experience.astro# 履歴書ページ
│   │   │   ├── profile.astro   # プロフィールページ
│   │   │   └── index.astro     # ホームページ
│   │   ├── index.astro         # / (日本語のトップページ)
│   │   └── 404.astro
│   ├── layouts/
│   │   └── Base.astro          # html/head/body、テーマスクリプト、head スロット、Header、Footer
│   ├── components/
│   │   ├── Home.astro          # / と /[locale] で共有するトップページの中身
│   │   ├── Header.astro        # ナビ、テーマ切替、言語切替
│   │   ├── Footer.astro
│   │   ├── Tilt.astro          # 3D ホバーエフェクト
│   │   ├── TypingText.astro    # タイピングアニメーション
│   │   ├── TableOfContents.astro # ブログ記事の目次
│   │   └── AboutCard.astro
│   ├── i18n/
│   │   └── ui.ts               # ロケール定義、型付き文言、ヘルパー
│   ├── styles/
│   │   └── global.css          # Tailwind エントリ + カスタム CSS
│   ├── content/blog/{locale}/{year}/{slug}.md
│   └── content.config.ts       # ブログのコンテンツコレクション
├── e2e/                        # Playwright E2E テスト
├── messages/                   # 翻訳ファイル
│   ├── en.json                 # 英語翻訳
│   └── ja.json                 # 日本語翻訳
├── public/                     # 静的ファイル
├── docs/README_jp.md
├── astro.config.mjs
├── playwright.config.ts
├── renovate.json5              # 依存関係の自動更新
├── wrangler.jsonc              # Cloudflare Workers 設定
├── biome.json                  # Biome設定
├── mise.toml                   # mise設定（Node.js / pnpm のバージョン管理）
└── package.json                # 依存関係とスクリプト
```

## ブログ記事の追加

`src/content/blog/{locale}/{year}/{slug}.md` に Markdown ファイルを追加し、frontmatter に `title`・`date`・`excerpt` を書きます。一覧カードのサムネイルを変えたいときは `thumbnail` に絵文字か `public/` 配下の画像パス(例: `/blog/foo.webp`)を指定します(省略時は 📝)。記事の URL は `/{locale}/blog/{slug}` です。

- URL だけの段落はリンクカードになります（箇条書きの中は対象外）
- 外部リンクは自動で別タブで開きます

## CI / デプロイ

- PR は `develop` に向けます。CI でリント、型チェック、ビルド、デプロイの dry run、E2E テストを実行します
- `develop` に push されると Cloudflare Workers にデプロイされます
- 依存関係は [Renovate](https://docs.renovatebot.com/) で更新します。メジャー以外の更新は CI が通ると自動でマージされます

## 多言語対応

- 対応言語: 日本語（`ja`）、英語（`en`）
- 翻訳ファイル: `messages/ja.json`、`messages/en.json`
- URL構造: `/{locale}/...`（例: `/ja/profile`、`/en/profile`）
- `/` は日本語のトップページを表示します（リダイレクトせず、URL は `/` のまま。`src/pages/index.astro`）。`/ja` は `public/_redirects` で `/` にリダイレクトされます（308）

新しい翻訳キーを追加する場合は、`messages/ja.json` と `messages/en.json` の両方に追加し、`src/i18n/ui.ts` の `Messages` インターフェースも更新してください。
