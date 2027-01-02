# CLAUDE.md

個人ポートフォリオサイト。Astro 7 + TypeScript。日英2言語対応・ダークモード対応。Cloudflare Workers に静的配信(https://p-jihyo.jp)。

**クライアント JS はゼロバンドル**(React なし)。インタラクティブな箇所だけ Astro コンポーネント内の `<script>` にバニラ JS で書く。これは移行時の主目的なので、React やその他 UI フレームワークを持ち込まないこと。

## コマンド

パッケージマネージャーは **pnpm 固定**(engines で npm/yarn をブロック済み)。Node 24 / pnpm は mise で管理(`mise.toml`)。

```bash
pnpm dev          # 開発サーバー起動(ユーザーに確認してから起動すること)
pnpm build        # astro check + 本番ビルド(dist/ に出力)
pnpm preview      # ビルド済み dist/ をローカル配信
pnpm lint         # Biome チェック(ESLint/Prettier は不使用)
pnpm lint:fix     # Biome 自動修正
pnpm format       # Biome フォーマット
pnpm test:e2e     # Playwright E2E テスト(ビルド + preview を自動起動)
```

E2E テストは Playwright(`e2e/`)。ビルド済み `dist/` を `astro preview` のポート **4322**(開発サーバーと衝突しない)で配信してテストする。ユニットテストは導入していない。

CI では `lint-and-build` と独立した `e2e` ジョブで回す。ビルドは `playwright.config.ts` の `webServer` が自前で行うのでワークフロー側では走らせない。どちらも必須チェックにはしていない(CI が動かない PR もマージできるようにするため)。

リポジトリ直下の `*.md` と `docs/` だけの変更では、`paths-ignore` により CI もデプロイも動かない(記事の `src/content/**/*.md` は対象外で、通常どおり動く)。対象パスは `ci.yml` と `deploy.yml` で揃えること。この2ジョブを ruleset の必須チェックに戻すと、ドキュメントだけの PR がマージできなくなる。

`lint-and-build` の最後で `wrangler deploy --dry-run` を実行し、デプロイ手順(wrangler-action が実行時に `pnpm add wrangler` する)をマージ前に検証している。`wranglerVersion` は `ci.yml` と `deploy.yml` で揃えること。

## Git 運用

- ベースブランチは `develop`。PR は `develop` に向ける
- 作業は `update/*` `fix/*` などのトピックブランチで行う

### 依存更新(Renovate)

- Dependabot は廃止。Mend の Renovate GitHub App が `renovate.json5` を読んで PR を起票する(npm + GitHub Actions。深夜 JST にまとめて実行)
- patch / minor / digest は CI(`lint-and-build` と `e2e`)が全て green になった時点で Renovate が自動マージする。major はラベル `major` が付き、必ず人がレビューする
- npm パッケージは公開から1日経つまで起票しない(`minimumReleaseAge: "1 day"`)。pnpm 12 は既定で公開24時間未満の版の install を止める(`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`)ため、待たずに起票すると CI が落ち続ける
- 自動マージは GitHub ネイティブの auto-merge ではなく Renovate 自身が行う(`platformAutomerge: false`)。develop の ruleset は Renovate App を bypass actor(`pull_request` モード)に含めており、レビュー必須ルールをすり抜けられるため、ネイティブ auto-merge だと CI 完了前にマージされうる
- Node / pnpm のバージョンは `mise.toml` / `package.json` の `engines`・`packageManager` / 各ワークフローの `node-version`・pnpm `version` に分散している。Renovate はこれらを `Node.js` / `pnpm` グループとして**1つの PR にまとめて**上げるので、全箇所が同時に動く。バージョンを増やす場所を追加したときは、Renovate が拾えているか(mise マネージャの対象か等)を確認する

## アーキテクチャ

### ルーティング / i18n

- ロケールは `en` / `ja`(`src/i18n/ui.ts`)。URL はトップの `/` を除いて常にプレフィックス付き(`/en/...`, `/ja/...`)、自動検出は無効
- Astro 組み込みの i18n 機能(フォルダ分割)は使わず、`src/pages/[locale]/` の動的ルート + 各ページの `getStaticPaths()`(`localeParams()`)で解決する。ページファイルをロケールごとに複製せずに済み、ミドルウェア不要で静的出力のみに収まる
- UI 文言は `messages/{en,ja}.json`。`getMessages(locale)` で型付きオブジェクトとして取得する(`src/i18n/ui.ts` の `Messages` インターフェースが唯一の型定義。JSON にキーを足したらここも更新する)
- ルート `/` だけはプレフィックス無しで、日本語のトップを表示する(`src/pages/index.astro`。リダイレクトせず URL は `/` のまま)。中身は `src/components/Home.astro` で `/[locale]` と共有している。ページ内のリンクは `/ja/...` に向く
  - `/ja` のトップは生成せず、`public/_redirects` で `/` へ 308 する。静的アセットは `_redirects` より優先されるため、`dist/ja/index.html` を作ると効かなくなる(`[locale]/index.astro` は `homeLocaleParams()` で ja を除いている)
  - 日本語トップへの内部リンクは `localeHref()`(`src/i18n/ui.ts`)で組み立てると `/` になる。`` `/${locale}` `` と直書きしない
  - `astro.config.mjs` に `redirects` を書いてはいけない。静的出力では meta refresh の `dist/index.html` が生成されてしまう
- セキュリティヘッダーは `public/_headers`。`www` → apex のリダイレクトは Cloudflare の Redirect Rule(リポジトリ外)

### レイアウト

- `src/layouts/Base.astro` が `<html>`/`<head>`/`<body>` と Header / `<main>` / Footer を持つ。全ページがこれを使う
- Header は `fixed` で高さ 64px(`h-16`)のため、`<main>` に `pt-16` を確保している。各ページはさらに独自の `pt-*` を持つ

### SEO

- `<title>` は `Base.astro` が「ページ名 | サイト名」で組み立てる。ページからは `title` にページ名だけを渡す(サイト名は `messages/*.json` の `site.title`。日本語は「立津尚也のポートフォリオ」)
- `Base.astro` が全ページに canonical と hreflang(+ `x-default` は日本語)を出す。URL は Cloudflare の配信に合わせて末尾スラッシュ付き(`absoluteLocaleUrl()`)。片方の言語にしか無いページは `alternateLocales` で絞る(ブログ記事は `[slug].astro` が同じ slug の記事から自動で渡す)。404 は `noindex`
- sitemap は `@astrojs/sitemap` が `dist/sitemap-index.xml` に出す(404 は除外)。絶対 URL のため `astro.config.mjs` に `site` を設定している
- トップ(`Home.astro`)は schema.org の `Person` を JSON-LD で出す。名前は TypingText が JS で打つだけで HTML に残らないので、`sr-only` の `<h1>` に持たせている
- `robots.txt` はリポジトリに無く、Cloudflare の managed robots.txt(AI クローラーのブロック)が配信している

### テーマ

- `.dark` / `.light` クラスが `<html>` に付く。Tailwind の `dark:` バリアントは `global.css` の `@custom-variant dark` で連動
- `Base.astro` の `<head>` にある `is:inline` スクリプトが初回ペイント前に同期実行してクラスを確定させる。**これを外したり非同期にしたりするとダークモードで白フラッシュが出る**
- localStorage のキーは `"theme"`(値は `"light"` / `"dark"`)。next-themes 時代と同じキーなので既存訪問者の設定を引き継げる。変更しないこと
- 既定はダーク。OS 設定への追従は無効(旧 `enableSystem={false}` 相当)
- 切替ロジックは `Header.astro` の `<script>`。切替中だけ `transition:none` を差し込んでいる(旧 `disableTransitionOnChange` 相当)
- 言語切替は `<a>` によるフルナビゲーション。SPA 的に差し替えるとテーマクラスの再適用が1フレーム遅れて白が描画されるため、この形を維持すること
- 色は `global.css` の CSS 変数 `--background` / `--foreground` で定義(ライト `#ffffff` / ダーク `#18181b` = zinc-900)

### スタイリング(Tailwind CSS v4)

- 設定ファイルなし。`src/styles/global.css` の `@theme inline` で定義する CSS-first 構成。Vite プラグイン(`@tailwindcss/vite`)経由で読み込む
- `body` の既定フォントは Arial のまま。`font-sans` / `font-mono` を当てた箇所だけ Geist になる(Fontsource で self-host)
- 背景は `body` に `public/noise.png`(400x400)を 200px でタイル表示するノイズテクスチャ。ライト/ダークとも同じ画像で、背景色だけ切り替わる

### トップページの軌道と折りたたみ端末(iPhone Duo)

- バブルは画像と名前を太陽に見立てた惑星のように、斜め上から見た楕円を回る。`global.css` の `--orbit-rx`(横半径)と `--orbit-ry`(縦半径)の比が見下ろす角度になり、手前では大きく、奥では小さく薄くなる(`--orbit-depth`)。手前のバブルが名前に重ならないよう、画像と名前は軌道の中心より `--orbit-lift` だけ上に置いている
- 角度は「自動回転 `--orbit-phase`(CSS アニメーション、120秒で1周)+ 手動 `--orbit-offset`(`Home.astro` の `<script>` がドラッグ / スワイプで足す)」。押さえている間だけ自動回転を止める。つかめるのはアイコンと `.orbit-ring`(アイコンが通る楕円)で、`touch-action: pinch-zoom` によりここから始めたスワイプはページをスクロールさせない。画像と名前の上、楕円の外側からは普通にスクロールできる。`e2e/orbit.spec.ts` で検証
- 半分折った状態は `device-posture` / `viewport-segments` のメディアクエリで検出し、画像と軌道を片側の画面に寄せて折り目を避ける。Safari 27.1 ではどちらの API も機能フラグの裏で既定オフなので、有効化されるまで効かない。UA 判定はしない
- 表示サイズと折った状態は `e2e/foldable.spec.ts` で検証している(折った状態は Chromium の CDP で再現)

### アイコン

- `astro-icon` + `@iconify-json/heroicons` / `@iconify-json/fa6-brands`。ビルド時に SVG としてインライン展開されるのでランタイム JS はゼロ
- 使い方: `<Icon name="heroicons:home" class="w-5 h-5" />`
- 自前の SVG は `src/icons/` に置くと `<Icon name="ファイル名" />`(サブディレクトリは `dir/ファイル名`)で使える。今は空だが、ディレクトリが無いとビルド時に astro-icon が WARN を出すため `.gitkeep` で残している

### ブログ

- 記事は `src/content/blog/{locale}/{year}/{slug}.md`。frontmatter は title / date / excerpt と、任意の thumbnail
- 一覧(`blog/index.astro`)のカードはサムネイル・タイトル・日付だけを出す。`excerpt` は表示しない。`thumbnail` は絵文字か `/` 始まりの画像パス(`public/` 配下)で、省略時は 📝
  - カードの寸法は px で固定している。`html` の font-size が画面幅に応じて最大 20px まで拡大され、rem だと PC で大きくなりすぎるため
  - 寸法と列数は Zenn のプロフィールページに合わせている。768px 以上は3列、640px 以上は2列、それ未満は左にサムネイルを置いた横長のカード。Zenn の横長カードはサムネイルが正方形だが、16:9 の画像が収まらないため枠を 16:9(128x72)にしている
  - サムネイル画像は `public/blog/{slug}.webp` に 16:9 で置く。GitHub の PR の OGP 画像は 2:1 なので、上に白の余白を足して 1200x675 にしている
- Astro Content Collections の `glob` ローダーで読む(`src/content.config.ts`)。生成される id は `en/2025/20250901` の形なので、先頭のロケールで絞り込み、末尾を slug として扱う
- スキーマの `z` は `astro:content` からではなく `zod` から直接 import する(前者は Astro 7 で非推奨)
- 記事本文は Tailwind Typography(`prose`)で表示し、`h2` には `[slug].astro` のクラスで下線を付けている。見出しの下に `---` を書かないこと(`<hr>` は区切り線として上下に大きな余白が付き、不自然な空白になる)
- Markdown → HTML は unified(`@astrojs/markdown-remark`)。Astro 7 の既定は Sätteri だが、remark プラグインの remark-link-card-plus を使うため `astro.config.mjs` の `markdown.processor` で unified に切り替えている。プラグインは `unified({ remarkPlugins })` に渡す(`markdown.remarkPlugins` は非推奨)。GFM は既定で有効
- URL だけの段落はリンクカードになる(remark-link-card-plus)。ビルド時に OGP を取得して静的 HTML にするため、ビルド(CI・デプロイ含む)のたびにリンク先へアクセスする。見た目は `global.css` の `.remark-link-card-plus__*` で定義
  - 対象はトップレベルの段落だけ。箇条書きの項目の中の URL はカードにならない(リストの外に、前後を空行で区切って書く)
  - Zenn の `@[card](URL)` 記法には対応していない
- 記事ページは lg(1024px)以上で本文の右に目次を出す(`TableOfContents.astro`)。h2 / h3 が対象で、文字サイズは本文と同じ 16px、h2 の項目は太字。今読んでいる見出しはスクロールに合わせて `aria-current` で強調する(ページ最下部では最後の見出し)
- 外部リンクは別タブで開く(`target="_blank" rel="noopener noreferrer"`)。サイト全体のルール
  - 記事本文の Markdown リンクは `astro.config.mjs` の rehype-external-links が自動で付ける(http/https の絶対 URL だけ。`/ja/blog/...` のようなサイト内リンクは同じタブ)。リンクカードは remark-link-card-plus が元から別タブで開く
  - コンポーネントに外部リンクを書くときは `<a>` に直接 `target="_blank" rel="noopener noreferrer"` を付ける(`Footer.astro`・トップページのバブルと同じ)

## 注意点

- **コードを実装・変更した後は必ず `pnpm lint` と `pnpm build` を実行し、エラー・警告が無くなるまで修正する**(まず `pnpm lint:fix` で自動修正し、残りは手で直す)。`pnpm build` は `astro check` を含むので型チェックも兼ねる
- Biome は `.astro` のテンプレート部分を解析しないため、フロントマターの変数が「未使用」に誤検知される。`biome.json` の overrides で `.astro` のみ `noUnusedVariables` / `noUnusedImports` を無効化している。`.astro` の型チェックは `astro check` が担当する
- Biome 2.6 から Markdown も整形対象になったが、`biome.json` の `markdown.formatter.enabled: false` で無効にしている。記事の書き方(表の桁揃え・箇条書きの継続行など)を勝手に書き換えるうえ、frontmatter の `---` 直後に空行を入れるため
- 開発サーバーは勝手に起動しない(ユーザーが自分の端末で管理している)。起動が必要なら先に確認する
- 静的ホスティングのため 404 は `src/pages/404.astro` の1枚のみ。ロケール別の出し分けはできず既定ロケール(en)で表示される
- `/{locale}/contact` はページ未作成のため意図的に 404 する(トップからのリンクは残してある)
