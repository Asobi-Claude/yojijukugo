# 四字熟語を深く読むアプリ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 四字熟語を成り立ちまで読めるスマホ向け静的アプリと、別AI（Antigravity上のGemini）が並行して語を足せるデータ基盤を作る。

**Architecture:** `data/words/*.json`（1語1ファイル）をNodeのビルドスクリプトが検証・集約し、`src/` の素のHTML/CSS/JSアプリと合わせて `dist/` に出す。アプリはハッシュルーティングの静的PWA。復習記録は localStorage。

**Tech Stack:** HTML/CSS/vanilla JS（ES modules）、Node v26（`node:test`、ビルドスクリプト）、Service Worker、GitHub Pages。フレームワークなし、npm依存なし。

**Spec:** `docs/superpowers/specs/2026-12-05-yojijukugo-app-design.md`（画面の見た目は公開済みキャンバス「四字熟語 UI案」の A-Home / A-Detail が基準）

## Global Constraints

- スマホ縦画面、片手操作。タップ領域は44px以上。
- サーバーを持たない静的アプリ。フレームワーク・npm依存を使わない。Node v26。
- `word` はちょうど4文字（々も1文字、コードポイントで数える）。`reading` はひらがなのみ。
- `status` は `draft` か `reviewed`。アプリに出すのは `reviewed` のみ。`reviewed` は `refs` 1つ以上が必要。
- `origin` は2段落以上、`usage.examples` は1つ以上。`themes` は `data/themes.json` の名前のみ。
- `id` は半角英小文字とハイフン。`data/words/<id>.json` のファイル名と一致。
- 出典が漢籍にない語は `source: null`。原文が確認できなければ `source.original: null` とし `uncertain` に理由を書く。
- 復習は読了から1日、3日、7日、21日後。記録は端末内のみ。JSON書き出しを付ける。
- 圏外で読める。フォントは同梱する。
- 配色は紙 `#F5F4EF`、藍 `#23395B`、文字 `#1B1D22`、補助文字 `#5B5F68`、罫線 `#D9D6CC`。見出しは Shippori Mincho、本文UIは Zen Kaku Gothic New。

## Review Focus

1. 確認済みの語が0件のとき、ホームが空の案内を出して落ちない（今日の一語を選べない場合）。
2. localStorage が使えない、または中身が壊れているとき、読む機能は動き、記録だけが空から始まる。
3. 異体字・々・サロゲートペアを含む `word` を、文字数で誤判定しない。
4. 語を足してビルドし直したあと、オフライン用キャッシュが古いまま残らない。
5. 存在しない語IDのURL（`#/word/xxx`）を開くと、「見つかりません」とホームへのリンクが出る。

---

## ファイル構成

```
data/themes.json                     テーマ名の配列
data/words/*.json                    1語1ファイル
data/assignments/gemini-1.txt        収集担当への割り当て表
scripts/lib/validate.mjs             validateWord, countChars
scripts/lib/build.mjs                buildData
scripts/validate.mjs                 検証CLI
scripts/build.mjs                    ビルドCLI（dist/生成）
scripts/serve.mjs                    ローカル確認用サーバー
src/index.html, src/styles.css, src/app.js, src/router.js
src/screens/{home,detail,search,log}.js
src/lib/{daily,review,store}.js
src/sw.js, src/manifest.webmanifest, src/fonts/
tests/*.test.mjs
HANDOFF.md                           Gemini向け指示書
```

---

### Task 1: 検証基盤と見本データ

**Files:**
- Create: `data/themes.json`（`["学びと努力","人間関係","戦いと勝負","判断と心構え"]`）、`data/words/onko-chishin.json`、`scripts/lib/validate.mjs`、`scripts/validate.mjs`、`tests/validate.test.mjs`、`package.json`（`"type":"module"`、`scripts.test`、`scripts.validate`、`scripts.build`）、`.gitignore`（`dist/`、`node_modules/`）
- Modify: `C:\Users\Hiraku\projects\INDEX.md`（Active表に1行追記: 四字熟語アプリ / sandbox / 場所 / Node・素のJS / Git あり / 2026-12-05 / 概要）

**Interfaces:**
- Produces: `countChars(s: string): number`（`Array.from(s).length`）、`validateWord(word: object, ctx: { themes: string[], filename: string }): string[]`（エラー文の配列。空なら妥当）。CLI `node scripts/validate.mjs` は全語を検証し、エラーがあれば一覧を出して終了コード1。`--status` で `draft`/`reviewed` の件数を出す。

- [ ] **Step 1: 失敗するテストを書く** `tests/validate.test.mjs`。次の各ケースが `validateWord` の戻り値に対して成り立つことを確認する。
  - 見本の妥当な語 → `[]`
  - `word: "五十歩百歩"` → 「4文字」を含むエラー
  - `word: "虎視眈々"` → エラーなし（々は1文字）
  - `reading: "オンコチシン"` → 「ひらがな」を含むエラー
  - `themes: ["存在しない"]` → テーマのエラー
  - `origin` が1段落 → エラー
  - `status: "reviewed"` かつ `refs: []` → エラー
  - `id` がファイル名と不一致 → エラー
  - `source: null` かつ妥当な他項目 → エラーなし
  - `source.original: null` で `uncertain` が空 → エラー（理由が必要）
  - `status` が `draft`/`reviewed` 以外 → エラー
- [ ] **Step 2: 失敗を確認する** Run: `node --test tests/validate.test.mjs` Expected: FAIL（`validate.mjs` が未定義）
- [ ] **Step 3: `scripts/lib/validate.mjs` に `countChars` と `validateWord` を実装する** 各ルールは Global Constraints の通り。1ルール1メッセージ。
- [ ] **Step 4: 見本 `data/words/onko-chishin.json` を作る** 設計書第8節のJSONをそのまま基にする。`status` は `reviewed`。`refs` は実在するURLを、取得して確認したものだけ入れる（論語の為政篇を載せる信頼できる公開資料）。確認できなければ `status` を `draft` にしてその旨を最終報告に書く。
- [ ] **Step 5: `scripts/validate.mjs`（CLI）を実装する** `data/words/*.json` を読み、パースできないファイルは「JSON構文エラー」として報告する。
- [ ] **Step 6: テストとCLIが通ることを確認する** Run: `node --test tests/ && node scripts/validate.mjs --status` Expected: テスト全PASS、CLIは `reviewed: 1 / draft: 0`（または見本を draft にした場合は逆）で終了コード0
- [ ] **Step 7: INDEX.md に行を追記し、コミットする** `git add -A && git commit -m "feat: add word schema validator and sample word"`

---

### Task 2: Gemini向け引き継ぎ（早く並行収集を始める）

**Files:**
- Create: `HANDOFF.md`、`data/assignments/gemini-1.txt`
- Test: `tests/assignments.test.mjs`

**Interfaces:**
- Consumes: Task 1 の `validateWord`、`node scripts/validate.mjs`
- Produces: 割り当て表の形式は1行1語、`<id>\t<word>\t<reading>`。`HANDOFF.md` は、Geminiがこれだけを読んで作業できる指示書。

- [ ] **Step 1: 失敗するテストを書く** `tests/assignments.test.mjs`。割り当て表の全行が3列、`id` が重複なし、`word` が4文字、`reading` がひらがなのみ、`onko-chishin` を含まないことを確認する。
- [ ] **Step 2: 失敗を確認する** Run: `node --test tests/assignments.test.mjs` Expected: FAIL（ファイルがない）
- [ ] **Step 3: 割り当て表 `data/assignments/gemini-1.txt` を作る** 次の36語（`id` は読みのローマ字をハイフン区切り）。四面楚歌 しめんそか、臥薪嘗胆 がしんしょうたん、朝三暮四 ちょうさんぼし、画竜点睛 がりょうてんせい、呉越同舟 ごえつどうしゅう、虎視眈々 こしたんたん、傍若無人 ぼうじゃくぶじん、切磋琢磨 せっさたくま、杯盤狼藉 はいばんろうぜき、酒池肉林 しゅちにくりん、疑心暗鬼 ぎしんあんき、守株待兎 しゅしゅたいと、森羅万象 しんらばんしょう、一期一会 いちごいちえ、以心伝心 いしんでんしん、五里霧中 ごりむちゅう、大器晩成 たいきばんせい、陰徳陽報 いんとくようほう、天衣無縫 てんいむほう、捲土重来 けんどちょうらい、玉石混淆 ぎょくせきこんこう、曲学阿世 きょくがくあせい、快刀乱麻 かいとうらんま、内憂外患 ないゆうがいかん、朝令暮改 ちょうれいぼかい、風林火山 ふうりんかざん、一網打尽 いちもうだじん、臨機応変 りんきおうへん、温厚篤実 おんこうとくじつ、栄枯盛衰 えいこせいすい、青天白日 せいてんはくじつ、群雄割拠 ぐんゆうかっきょ、比翼連理 ひよくれんり、不言実行 ふげんじっこう、唇歯輔車 しんしほしゃ、一刀両断 いっとうりょうだん。計36語（テストで行数36を確認する）。
- [ ] **Step 4: テストが通ることを確認する** Run: `node --test tests/assignments.test.mjs` Expected: PASS
- [ ] **Step 5: `HANDOFF.md` を書く** 含める内容は、(a) 目的と読み手像、(b) データ仕様と見本（`onko-chishin.json` への参照）、(c) 収集ルール（設計書第8節の正確さルールを一言一句、禁止事項を先頭に）、(d) 担当は割り当て表の語のみ、(e) 出力先は `data/words/<id>.json`、`status` は常に `draft`、(f) 完了前に `node scripts/validate.mjs` を実行して0エラーにすること、(g) 確認できなかった項目を `uncertain` に書く書き方の例、(h) 作業の進め方（5語ごとに検証を回す）。
- [ ] **Step 6: コミットする** `git add -A && git commit -m "docs: add handoff and word assignments for data collection"`

> ここでユーザーに「Antigravityに `HANDOFF.md` を渡して収集を始めてよい」と知らせる。以降のアプリ実装と並行して進む。

---

### Task 3: ビルド（集約と配信用データ）

**Files:**
- Create: `scripts/lib/build.mjs`、`scripts/build.mjs`、`tests/build.test.mjs`

**Interfaces:**
- Consumes: Task 1 の `validateWord`
- Produces: `buildData(words: Word[], themes: string[]): { words: Word[], sources: { work: string, ids: string[] }[], themes: { name: string, ids: string[] }[], daily: string[] }`。`words` は `reviewed` のみ、`id` 昇順。`daily` は `reviewed` の `id` 昇順。`sources` は `source` が `null` の語を含めない。`scripts/build.mjs` は検証に失敗したら終了コード1で `dist/` を作らず、成功時は `dist/data/words.json`、`dist/data/index.json`（`{sources,themes,daily,version}`、`version` は内容のハッシュ）を出し、`src/` を `dist/` にコピーする。

- [ ] **Step 1: 失敗するテストを書く** `tests/build.test.mjs`。`draft` の語が `words`・`daily` に入らない。`sources` の語数が正しい。`source: null` の語が `sources` に出ない。同じ入力で `daily` が同じ順序になる。語が0件でも `{words:[],sources:[],themes:[…名前のみ,ids:[]],daily:[]}` を返す。
- [ ] **Step 2: 失敗を確認する** Run: `node --test tests/build.test.mjs` Expected: FAIL
- [ ] **Step 3: `buildData` を実装する**
- [ ] **Step 4: `scripts/build.mjs` を実装する** 検証→集約→出力→コピー。`version` は `words.json` の内容のSHA-256先頭8桁。
- [ ] **Step 5: 通ることを確認する** Run: `node --test tests/ && node scripts/build.mjs && node -e "JSON.parse(require('fs').readFileSync('dist/data/index.json','utf8'))"` Expected: PASS、`dist/data/index.json` が読める
- [ ] **Step 6: コミットする** `git add -A && git commit -m "feat: add build that aggregates reviewed words"`

---

### Task 4: アプリの骨格とホーム（A案）

**Files:**
- Create: `src/index.html`、`src/styles.css`、`src/app.js`、`src/router.js`、`src/screens/home.js`、`src/lib/daily.js`、`src/fonts/`（Shippori Mincho 500/700/800、Zen Kaku Gothic New 400/500/700 の woff2 をダウンロードして同梱）、`scripts/serve.mjs`（`dist/` を配信。既定ポート8080）、`tests/daily.test.mjs`

**Interfaces:**
- Consumes: `dist/data/index.json`、`dist/data/words.json`
- Produces: `pickDaily(daily: string[], date: Date): string | null`（`daily` が空なら `null`。端末のローカル日付の通し日数で `daily[n % daily.length]`）。`router.js` は `route(): { name: 'home'|'word'|'search'|'log'|'notfound', id?: string }`（`#/`、`#/word/<id>`、`#/search`、`#/log`）と `navigate(hash: string): void`。各画面は `render(root: HTMLElement, ctx: { words: Map<string,Word>, index: object }): void`。

- [ ] **Step 1: 失敗するテストを書く** `tests/daily.test.mjs`。同じ日は同じ語、翌日は次の語、末尾の翌日は先頭に戻る、空配列は `null`。
- [ ] **Step 2: 失敗を確認する** Run: `node --test tests/daily.test.mjs` Expected: FAIL
- [ ] **Step 3: `pickDaily` を実装する**
- [ ] **Step 4: ホーム画面を実装する** A-Home の構成: 見出し「四字熟語」と日付、今日の一語（縦書きの大見出し、読み、意味、出典、「成り立ちから読む」ボタン）、出典から辿る（横スクロールのチップ、語数付き）、テーマから探す、読みかけ（記録があるとき）。下部に「ホーム／さがす／記録」のタブバー。確認済みが0件のときは「まだ読める語がありません」の案内を出す。タップ領域は44px以上。
- [ ] **Step 5: ローカルで確認する** Run: `node scripts/build.mjs && node scripts/serve.mjs`、ブラウザで `http://localhost:8080` を幅390pxで開く。Expected: 見本の語が今日の一語に出る。幅320pxでも縦書き見出しとチップがはみ出さない。
- [ ] **Step 6: コミットする** `git add -A && git commit -m "feat: add app shell and home screen"`

---

### Task 5: 語の詳細

**Files:**
- Create: `src/screens/detail.js`

**Interfaces:**
- Consumes: `render(root, ctx)`（Task 4）、`route().id`
- Produces: `#/word/<id>` の画面。未存在IDは「見つかりません」とホームへのリンク。

- [ ] **Step 1: 詳細画面を実装する** A-Detail の構成: 戻る、出典の表示、大見出し（読み付き）、意味、成り立ち（`origin` の段落）、原文と読み下し（`source.original` が `null` のときは出さない）、使い方（例文、注意）、書き間違い（`usage.mistakes`）、あわせて読む（`confusables` と `related`。存在しない `related` の `id` は表示しない）、確認が取れていない点（`uncertain` があれば「諸説・要確認」として小さく表示）、「読んだ語に加える」ボタン。
- [ ] **Step 2: ローカルで確認する** Expected: 見本の語の全項目が表示される。`#/word/xxx` で「見つかりません」とホームリンクが出る。長い成り立ちでも横スクロールが出ない。
- [ ] **Step 3: コミットする** `git add -A && git commit -m "feat: add word detail screen"`

---

### Task 6: 検索

**Files:**
- Create: `src/screens/search.js`、`tests/search.test.mjs`、`src/lib/search.js`

**Interfaces:**
- Produces: `searchWords(words: Word[], query: string): Word[]`。`word`、`reading`、`source.work`、`meaning` への部分一致。ひらがな・カタカナの違いを無視し、前後の空白を無視。空のクエリは全語を返す。

- [ ] **Step 1: 失敗するテストを書く** 「おんこ」で温故知新が出る。「オンコ」でも出る。「論語」で論語出典の語が出る。空文字で全語。一致なしで空配列。
- [ ] **Step 2: 失敗を確認する** Run: `node --test tests/search.test.mjs` Expected: FAIL
- [ ] **Step 3: `searchWords` を実装する**
- [ ] **Step 4: 検索画面を実装する** 入力欄、結果リスト（語、読み、意味の一行）、結果0件の案内。
- [ ] **Step 5: 通ることを確認し、コミットする** `node --test tests/ && git add -A && git commit -m "feat: add search"`

---

### Task 7: 記録と復習

**Files:**
- Create: `src/lib/review.js`、`src/lib/store.js`、`src/screens/log.js`、`tests/review.test.mjs`、`tests/store.test.mjs`

**Interfaces:**
- Produces: `Entry = { readAt: number, stage: number, due: number | null }`（時刻はミリ秒）。`markRead(log: Record<string,Entry>, id: string, now: number): Record<string,Entry>`（初回は `stage: 0`、`due = now + 1日`。既読の語を再度読んでも `stage` と `due` を変えない）。`dueWords(log, now): string[]`（`due <= now` の `id`、`due` の古い順）。`answer(entry: Entry, remembered: boolean, now: number): Entry`（思い出せた→`stage+1`、間隔は [1,3,7,21] 日、最終段を超えたら `due: null`。思い出せない→`stage: 0`、`due = now + 1日`）。`loadLog(storage?: Storage): Record<string,Entry>`（読めない・壊れている場合は `{}`、例外を出さない）、`saveLog(log, storage?): boolean`（失敗したら `false`）、`exportLog(log): string`、`importLog(json: string): { ok: true, log: Record<string,Entry> } | { ok: false, error: string }`（形式が不正でも例外を出さない。既存の記録は呼び出し側が上書きしない）。

- [ ] **Step 1: 失敗するテストを書く** `review.test.mjs`: 初回の `due` が1日後。再読で変わらない。1→3→7→21日の順に進む。21日の段の後で `due: null`。思い出せないと `stage: 0`。`dueWords` が古い順。`store.test.mjs`: 壊れたJSONで `{}`。`storage` が例外を投げても `{}` と `false`。`exportLog`→`importLog` の往復で同じ。不正なJSONの取り込みで `ok: false`。
- [ ] **Step 2: 失敗を確認する** Run: `node --test tests/review.test.mjs tests/store.test.mjs` Expected: FAIL
- [ ] **Step 3: `review.js`、`store.js` を実装する** 純粋関数にして、時刻と `Storage` は引数で受け取る。
- [ ] **Step 4: 「読んだ語に加える」を詳細画面につなぐ** 押すと `markRead`→`saveLog`。保存に失敗したら「この端末では記録を保存できません」を小さく表示する。
- [ ] **Step 5: 記録画面を実装する** 復習する語（期限が来た語）、読んだ語の一覧、JSON書き出しと取り込み。復習は、語の見出しと「成り立ちを思い出してください」を出し、「答えを見る」で成り立ちを表示、「思い出せた」「もう一度」を選ぶ。
- [ ] **Step 6: 通ることを確認し、コミットする** `node --test tests/ && git add -A && git commit -m "feat: add reading log and spaced review"`

---

### Task 8: オフライン対応と公開

**Files:**
- Create: `src/sw.js`、`src/manifest.webmanifest`、`.github/workflows/pages.yml`
- Modify: `src/index.html`（manifest、Service Worker登録）、`scripts/build.mjs`（`sw.js` にキャッシュ名とファイル一覧を埋め込む）

**Interfaces:**
- Consumes: `dist/data/index.json` の `version`
- Produces: キャッシュ名 `yoji-<version>`。新しい版の起動時に古いキャッシュを削除。マニフェストは `name: 四字熟語`、`display: standalone`、`theme_color: #23395B`、`background_color: #F5F4EF`、192pxと512pxのアイコン（藍地に「四」の文字）。

- [ ] **Step 1: Service Worker を実装する** 初回に画面・フォント・データを事前キャッシュし、以降はキャッシュ優先で配信する。`activate` で `yoji-` 接頭辞かつ現行以外のキャッシュを削除する。
- [ ] **Step 2: ビルドでキャッシュ名と一覧を埋め込む** `version` が変わるとキャッシュ名が変わること。
- [ ] **Step 3: マニフェストとアイコンを作る**
- [ ] **Step 4: GitHub Actions を書く** `main` への push で `node scripts/build.mjs` を実行し、`dist/` をGitHub Pagesに公開する。
- [ ] **Step 5: オフライン動作を確認する** Run: `node scripts/build.mjs && node scripts/serve.mjs`、ブラウザで開いたあと開発者ツールで「オフライン」にして再読み込み。Expected: ホームと詳細が表示される。語を1つ足してビルドし直したとき、再読み込みで新しい語が出る（古いキャッシュが残らない）。
- [ ] **Step 6: コミットする** `git add -A && git commit -m "feat: add offline support and pages deploy"`

---

### Task 9: 仕上げの確認

- [ ] **Step 1: 全体確認** Run: `node --test tests/ && node scripts/validate.mjs --status && node scripts/build.mjs` Expected: すべて成功。
- [ ] **Step 2: スマホ実機相当の確認** 幅390pxと320pxで、ホーム、詳細、さがす、記録を順に開き、横スクロール、はみ出し、タップ領域44px未満がないことを確認する。
- [ ] **Step 3: INDEX.md と `HANDOFF.md` を更新する** 状態と次の一手を書く。
- [ ] **Step 4: コミットする** `git add -A && git commit -m "chore: final verification and docs"`

---

## Self-Review

- **設計書の対応**: 目的・ゴール（Task 4〜7）、データ仕様と検証（Task 1）、収集・引き継ぎ（Task 2）、ビルドと語の追加（Task 3）、復習と記録・書き出し（Task 7）、オフラインと公開（Task 8）。アンチゴール「誤りが混ざったまま確認済みで表示」は、`reviewed` のみ表示（Task 3）と確認の流れ（設計書第9節）で対応。品質確認（第9節の人の確認）は実装外の運用で、`HANDOFF.md` と設計書に記載。
- **型の整合**: `Word`、`Entry`、`render(root, ctx)`、`validateWord`、`buildData` の名前と型は、使う各タスクのInterfacesと一致。
- **比率**: 設計書より長いが、コード本体は書かず、署名・テスト・確認コマンドに絞った。
