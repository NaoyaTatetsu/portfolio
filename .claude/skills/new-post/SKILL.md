---
name: new-post
description: ブログ記事を日英セットで追加する。新しい記事を書く、OSS の PR を記事にする、と頼まれたときに使う。
argument-hint: "[テーマや PR の URL]"
---

# ブログ記事を日英で追加する

テーマ: $ARGUMENTS

表示の仕組み(リンクカード、目次、サムネイル)は CLAUDE.md の「ブログ」を参照。

## 1. 材料を集める

- 直近の記事を1〜2本、日英とも読み、構成とトーンを合わせる。コントリビュート記事なら `20261221` が近い
- PR の記事なら、本文・コミット・レビュー・日付を GitHub で確認してから書く
- 動機や感想など、資料から分からないことは作らない。推測で書いた箇所は、最後に「確認してほしい点」として伝える

## 2. 記事を書く

slug は日付の `YYYYMMDD`。日英で同じ slug にする(hreflang と言語切替が対応づく)。

- `src/content/blog/ja/{year}/{slug}.md`
- `src/content/blog/en/{year}/{slug}.md`

```yaml
---
title: "..."
date: "YYYY-MM-DD"
excerpt: "..."
thumbnail: "/blog/{slug}.webp"
---
```

- 日本語を先に書き、英語は直訳ではなく自然な文にする。見出しの構成は揃える
- 見出しは `##` から始め、直後に `---` を書かない
- 段落内の改行は `</br>`
- カードにしたい URL は、前後を空行で区切って単独の段落に置く
- 過去記事へのリンクは `/ja/blog/{slug}/`、`/en/blog/{slug}/` と、記事の言語に合わせる

## 3. サムネイル

`public/blog/{slug}.webp` に 1200x675 で置き、日英で共有する。GitHub の PR の OGP 画像は 1200x600 なので、上に 75px の白を足す。合う画像が無ければ `thumbnail` に絵文字を書く。

## 4. 確認

- `pnpm lint` と `pnpm build` を通す
- `dist/{ja,en}/blog/{slug}/index.html` が両方あり、リンクカードが生成されていることを確かめる
