# 研究者のたまご — Tomohito Nishio's homepage

GitHub Pages (Jekyll) で動く個人サイトです。公開URL: https://tomohitonishio.github.io/MyHomepage/

## どこを編集すればいいか

| やりたいこと | 編集する場所 |
|---|---|
| 名前・所属・連絡先・趣味・経歴・受賞 | `_data/profile.yml` |
| 研究業績を追加 | `_data/publications.yml`（一番上に追記） |
| 論文 PDF をサイト内に置く | `files/papers/` に PDF を置き、`publications.yml` の `url` を `/files/papers/ファイル名.pdf` に |
| CV を置く | `files/cv/cv.pdf` など（リンクは `profile.yml` に `cv: /files/cv/cv.pdf` を追加して依頼） |
| ブログ記事を書く | `_posts/YYYY-MM-DD-英数字スラッグ.md` を新規作成（下記） |
| ブログの画像 | `assets/img/posts/スラッグ/` に置く |
| トップや Author の写真 | `assets/img/site/`（同じファイル名で上書きすれば差し替わる） |
| サイト名・サブタイトル | `_config.yml` |
| デザイン | `assets/css/main.css`、アニメーションは `assets/js/main.js` |
| ページの文章（日英） | `_includes/pages/home.html`, `author.html`, `research.html`（`{% if en %}` 英語 `{% else %}` 日本語 の形で両方書く） |
| ブログ一覧ページ | `blog.html` |

英語版は `/en/`（Home・Author・Research のみ）。プロフィールと業績は `_data/*.yml` の `_en` が付いた項目が英語版に表示されます。

## ブログ記事のテンプレート

`_posts/2027-01-01-new-year.md`

```markdown
---
title: "新年の抱負"
date: 2027-01-01 10:00:00 +0900
category: 日常          # 日常 / 研究 / どうでもいいこと / 旅行
read_time: 3            # 読了目安（分）
cover: /assets/img/posts/new-year/cover.jpg   # 一覧に出る画像（省略可）
---

本文を Markdown で書きます。

![]({{ site.baseurl }}/assets/img/posts/new-year/01.jpg)

<p class="caption">写真のキャプション</p>

## 見出し
```

写真はアップロード前に長辺1600px程度に縮小すると表示が速くなります（iPhone の写真は位置情報が含まれるので注意）。

## 公開の仕組み

`main` ブランチに push すると GitHub Actions 不要で自動的にビルド・公開されます（数分かかります）。
初回のみ GitHub のリポジトリ **Settings → Pages → Build and deployment** で
Source: *Deploy from a branch* / Branch: *main* / *(root)* を選んで Save してください。

## ローカルで確認（任意）

Ruby 3 以上が必要です（macOS 標準の Ruby 2.6 では動きません）。

```sh
brew install ruby       # 初回のみ
bundle install
bundle exec jekyll serve
# → http://localhost:4000/MyHomepage/
```
