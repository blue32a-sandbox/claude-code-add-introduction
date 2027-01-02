# 営業日報システム 要件定義書

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

本書は要件の要点をまとめたものである。各節の詳細は `doc/` 配下の対応するドキュメントを参照すること。仕様に迷ったら必ず詳細ドキュメントを確認する。

Next.js に関する注意（`next dev` が自動で生成・更新する。手で編集しない）：@AGENTS.md

## 1. システム概要

営業（メンバー）が日々の顧客訪問を日報として記録し、上長が確認・コメントするWebアプリケーション。

### 1.1 利用者（ロール）

| ロール   | 値        | 説明                                         |
| -------- | --------- | -------------------------------------------- |
| メンバー | `member`  | 日報を作成する営業                           |
| 上長     | `manager` | 部下の日報の閲覧・コメント、マスタ管理を行う |

- 階層は member / manager の2段階のみ。member は `manager_id` で上長を1人持つ。

### 1.2 非機能要件

- PC・スマートフォンのブラウザで利用できること（外出先での日報入力を想定）。

---

## 2. 機能要件

### 2.1 機能一覧

| 機能                 | 概要                                                   | 利用ロール       |
| -------------------- | ------------------------------------------------------ | ---------------- |
| ログイン・ログアウト | メールアドレス＋パスワードで認証する                   | 全員             |
| 日報の作成・編集     | 訪問記録・Problem・Plan を入力し、下書き保存・提出する | member           |
| 日報の閲覧           | 日報の一覧・詳細を表示する                             | member / manager |
| コメント             | 部下の提出済み日報にコメントを投稿・編集・削除する     | manager          |
| 顧客の閲覧           | 顧客の一覧・検索、訪問履歴を表示する                   | member / manager |
| 顧客マスタ管理       | 顧客を登録・編集・削除する                             | manager          |
| 営業マスタ管理       | 営業を一覧・登録・編集・削除する                       | manager          |

### 2.2 業務ルール

**日報**

- 日報は **1人1日1件**。同じ営業・同じ日の日報がある場合はエラー（`409`）。
- 日報の内容は、訪問記録（複数行・並べ替え可）、Problem（今の課題・相談）、Plan（明日やること）。
- ステータスは `draft`（下書き）/ `submitted`（提出済）。
  - 下書き保存は報告日のみ必須。提出時は訪問記録が1件以上必要で、各行の顧客・訪問内容が必須。
  - 提出時に提出日時（`submitted_at`）を記録する。
  - 提出済みを下書きに戻すことはできない。
  - 提出済みでも作成者は編集できる（履歴は残さず上書き）。編集しても既存のコメントは残る。

**閲覧範囲**

- member は自分の日報のみ見られる（下書き含む）。
- manager は部下の **提出済み** 日報のみ見られる。
- 顧客の訪問履歴は全営業分を表示するが、日報詳細へは閲覧権限がある場合のみ遷移できる。

**コメント**

- 日報全体に対するコメントで、投稿できるのは日報作成者の上長のみ。返信機能はない。
- 下書きの日報にはコメントできない。編集・削除は投稿者本人のみ。
- コメントの削除は **物理削除**（元に戻せない）。

**マスタ**

- 顧客・営業の削除は **論理削除**（`is_active = false`）。過去の日報からは引き続き参照できる。
- 無効な営業はログインできない。無効な顧客は日報の訪問先に選べない。
- 部下がいる manager は削除できず、member へ変更もできない。自分自身は削除できない。

---

## 3. データ構造

> 詳細：[@doc/ER_DIAGRAM.md](doc/ER_DIAGRAM.md)

| テーブル       | 内容                     | 主なカラム                                                                                             |
| -------------- | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `SALES_STAFF`  | 営業（ログインユーザー） | `sales_id`, `name`, `email`, `password_hash`, `department`, `role`, `manager_id`, `is_active`          |
| `CUSTOMER`     | 顧客                     | `customer_id`, `customer_name`, `contact_person`, `address`, `phone`, `assigned_sales_id`, `is_active` |
| `DAILY_REPORT` | 日報                     | `report_id`, `sales_id`, `report_date`, `problem`, `plan`, `status`, `submitted_at`                    |
| `VISIT_RECORD` | 訪問記録（日報の明細）   | `visit_id`, `report_id`, `customer_id`, `visit_time`, `content`, `sort_order`                          |
| `COMMENT`      | 上長のコメント           | `comment_id`, `report_id`, `commenter_id`, `content`                                                   |

- 全テーブルに `created_at` / `updated_at` を持つ。
- `SALES_STAFF.manager_id` は自己参照（上長の営業ID）。
- `SALES_STAFF.password_hash` は Argon2id（Node.js 組み込みの `crypto.argon2`）のハッシュ。平文のパスワードは保存せず、どの API のレスポンスにも `password`・`password_hash` を含めない（詳細は API_SPEC.md「1.2 認証」）。
- `DAILY_REPORT` は `(sales_id, report_date)` に一意制約。
- `VISIT_RECORD.visit_time` は任意。表示順は `sort_order`。

---

## 4. 画面設計

> 詳細：[@doc/SCREEN_DEFINITION.md](doc/SCREEN_DEFINITION.md)

| 画面ID | 画面名               | 利用ロール       | 概要                                                          |
| ------ | -------------------- | ---------------- | ------------------------------------------------------------- |
| SCR-01 | ログイン             | 全員             | メールアドレスとパスワードでログインする                      |
| SCR-02 | 日報一覧             | member / manager | memberは自分の日報、managerは部下の日報を一覧する             |
| SCR-03 | 日報作成・編集       | member           | 訪問記録・Problem・Planを入力し、下書き保存・提出する         |
| SCR-04 | 日報詳細             | member / manager | 日報の内容とコメントを表示する。managerはコメントを投稿できる |
| SCR-05 | 顧客一覧             | member / manager | 顧客を検索・一覧する                                          |
| SCR-06 | 顧客詳細（訪問履歴） | member / manager | 顧客情報と、その顧客への訪問履歴を表示する                    |
| SCR-07 | 顧客登録・編集       | manager          | 顧客マスタを登録・編集・削除する                              |
| SCR-08 | 営業一覧             | manager          | 営業マスタを一覧する                                          |
| SCR-09 | 営業登録・編集       | manager          | 営業マスタを登録・編集・削除する                              |

**共通仕様**

- SCR-01以外の全画面にヘッダー（システム名・メニュー・ログインユーザー名・ログアウト）を表示する。「営業一覧」メニューは manager のみ。
- 未ログインで SCR-01 以外にアクセスした場合は SCR-01 へリダイレクトする。
- 権限のない画面・データにアクセスした場合は SCR-02 へ戻し、エラーメッセージを表示する。
- 日報一覧の期間の初期値は当月1日〜今日。「新規作成」で今日の日報が既にある場合はその編集画面を開く。

---

## 5. API仕様

> 詳細：[@doc/API_SPEC.md](doc/API_SPEC.md)

### 5.1 共通仕様

- ベースURL `/api`、JSON（UTF-8）、キーは snake_case。
- 日付 `YYYY-MM-DD`、時刻 `HH:mm`、日時 ISO 8601。
- 認証：`POST /api/auth/login` で取得したトークンを `Authorization: Bearer <token>` で送る。ログイン以外は認証必須（未認証は `401`）。
- 一覧APIは `page`（初期1）/ `per_page`（初期20、最大100）でページングし、`{ items, pagination }` を返す。
- エラーは `{ "error": { "code", "message", "details" } }` 形式。

| ステータス | code               | 意味                                     |
| ---------- | ------------------ | ---------------------------------------- |
| 400        | `VALIDATION_ERROR` | 入力エラー                               |
| 401        | `UNAUTHORIZED`     | 未認証                                   |
| 403        | `FORBIDDEN`        | 権限なし                                 |
| 404        | `NOT_FOUND`        | 対象が存在しない（または閲覧権限がない） |
| 409        | `CONFLICT`         | 重複（同じ日の日報、メールアドレスなど） |
| 500        | `INTERNAL_ERROR`   | サーバーエラー                           |

### 5.2 API一覧

| No   | メソッド | パス                                  | 概要                                     | 利用ロール        |
| ---- | -------- | ------------------------------------- | ---------------------------------------- | ----------------- |
| A-01 | POST     | `/api/auth/login`                     | ログイン                                 | 全員（未認証）    |
| A-02 | POST     | `/api/auth/logout`                    | ログアウト                               | 全員              |
| A-03 | GET      | `/api/auth/me`                        | ログインユーザー情報の取得               | 全員              |
| R-01 | GET      | `/api/reports`                        | 日報一覧の取得                           | 全員              |
| R-02 | POST     | `/api/reports`                        | 日報の作成                               | member            |
| R-03 | GET      | `/api/reports/{report_id}`            | 日報詳細の取得                           | 全員              |
| R-04 | PUT      | `/api/reports/{report_id}`            | 日報の更新（訪問記録は全件置き換え）     | member（作成者）  |
| C-01 | POST     | `/api/reports/{report_id}/comments`   | コメントの投稿                           | manager           |
| C-02 | PUT      | `/api/comments/{comment_id}`          | コメントの更新                           | manager（投稿者） |
| C-03 | DELETE   | `/api/comments/{comment_id}`          | コメントの削除                           | manager（投稿者） |
| K-01 | GET      | `/api/customers`                      | 顧客一覧の取得                           | 全員              |
| K-02 | POST     | `/api/customers`                      | 顧客の登録                               | manager           |
| K-03 | GET      | `/api/customers/{customer_id}`        | 顧客詳細の取得                           | 全員              |
| K-04 | PUT      | `/api/customers/{customer_id}`        | 顧客の更新                               | manager           |
| K-05 | DELETE   | `/api/customers/{customer_id}`        | 顧客の削除（論理削除）                   | manager           |
| K-06 | GET      | `/api/customers/{customer_id}/visits` | 顧客への訪問履歴の取得                   | 全員              |
| S-01 | GET      | `/api/sales-staff`                    | 営業一覧の取得（email等は manager のみ） | 全員              |
| S-02 | POST     | `/api/sales-staff`                    | 営業の登録                               | manager           |
| S-03 | GET      | `/api/sales-staff/{sales_id}`         | 営業詳細の取得                           | manager           |
| S-04 | PUT      | `/api/sales-staff/{sales_id}`         | 営業の更新                               | manager           |
| S-05 | DELETE   | `/api/sales-staff/{sales_id}`         | 営業の削除（論理削除）                   | manager           |

---

## 6. テスト仕様

> 詳細：[@doc/TEST_SPEC.md](doc/TEST_SPEC.md)

| 種類           | 対象             | 確認すること                                                     |
| -------------- | ---------------- | ---------------------------------------------------------------- |
| APIテスト      | 5章の各API       | リクエスト・レスポンス、入力チェック、権限、ステータスコード     |
| 画面テスト     | 4章の各画面      | 表示項目、入力、ボタン操作、画面遷移                             |
| シナリオテスト | 業務の一連の流れ | 日報作成〜上長のコメント〜確認、顧客の訪問履歴、営業の異動・退職 |

- テストデータ（営業 M1・M2・U1〜U4、顧客 CA・CB・CC・CX、日報 R1〜R4、コメント CM1）は詳細ドキュメントの「テストデータ」に定義されている。テスト実装時はこのデータ・記号を使う。
- 特に権限（他人・他部署・下書きへのアクセス）と論理削除後の扱いを重点的に確認する。
- Vitest では、APIテストを node、画面テストを jsdom + Testing Library で動かす（ファイルの置き方・名前は 7.1）。

---

## 7. 使用技術

**言語:** TypeScript
**実行環境:** Node.js 26（`package.json` の `engines.node` が `26.x`。Cloud Run のビルドはこの値で Node.js のバージョンを選ぶ。変えるときは `.github/workflows/ci-cd.yml` の `node-version` もそろえる）
**フレームワーク:** Next.js (App Router)
**UIコンポーネント:** shadcn/ui + Tailwind CSS
**APIスキーマ定義:** OpenAPI (Zodによる検証)
**DBスキーマ定義:** Prisma.js
**テスト:** Vitest、Testing Library（画面のテスト。DOM は jsdom）
**デプロイ:** Google Cloud Run
**Linter:** ESLint v10 + typescript-eslint（recommended）+ `eslint-config-next`（`core-web-vitals`・`typescript`）。設定は `eslint.config.js`。`eslint-config-next` は 16.4.0 以降で ESLint v10 に対応しているため v10 を使う（一部のプラグインの peerDependencies が v10 を含まず、`npm install` で警告が出るが動作する）。グローバル変数は、`src/` ではブラウザ、それ以外（設定ファイル・スクリプト・テスト）では Node.js のものを許可する
**Formatter:** Prettier（設定は `prettier.config.js`、基本は既定値。ESLint とぶつかるルールは `eslint-config-prettier` で止める。対象外のファイルは `.gitignore` と `.prettierignore` に書く）

### 7.1 コマンド

```bash
npm run dev       # 開発サーバーを起動（http://localhost:3000）
npm run build     # 本番用にビルド
npm start         # ビルド結果を起動（ポートは環境変数 PORT、Cloud Run もこれで起動する）
npm run lint      # Lint を実行
npm run lint:fix  # 自動修正できる問題を修正
npm run format    # Prettier でフォーマット
npm run format:check # フォーマットがそろっているか確認
npm test          # テストをウォッチモードで実行
npm run test:run  # テストを1回だけ実行
npm run typecheck # 型チェック（next typegen で型を生成してから tsc）
```

- コミット時に Husky の pre-commit フック（`.husky/pre-commit`）を実行する。失敗するとコミットされない。フックは `npm install` 時に `prepare` スクリプトで有効になる。
  - lint-staged（`lint-staged.config.js`）で、ステージしたファイルだけを Prettier でフォーマットし、ESLint で lint する。直した内容はそのままコミットに含まれる。
  - 型チェックとテストはプロジェクト全体で実行する。
- Claude Code が Edit / Write でファイルを編集すると、その都度 Prettier でフォーマットする（`.claude/settings.json` の PostToolUse フック、スクリプトは `.claude/hooks/format-on-edit.js`）。対象外のファイルは Prettier と同じく `.gitignore`・`.prettierignore` で決まる。
- アプリは Next.js（App Router）。ページ・レイアウトは `src/app/` に置く。`src/` 配下は `@/*` のパスエイリアスで import できる。現在のトップページ（`src/app/page.tsx`）は仮のもの。
- `package.json` は `"type": "module"`（`.ts` / `.js` は ESM として扱われる）。型だけを除去できる構文のみ使う（`erasableSyntaxOnly`、`enum` などは使わない）。
- `next-env.d.ts` と `.next/` は Next.js が生成するのでコミットしない。
- TypeScript の設定は `tsconfig.json`（strict、`moduleResolution: bundler`、`noEmit`、`jsx: react-jsx`、Next.js プラグイン）。`next build` が足りない設定を自動で追記することがあるので、差分が出たら内容を確認してコミットする。TypeScript 6 は `types` の既定が空のため、グローバル型は `types` に明示する（現在は `node` のみ）。

- テストは Vitest（設定は `vitest.config.ts`）。`tests/` に、`src/` と同じ構成でサブディレクトリを切って置く（例：`src/app/page.tsx` → `tests/app/page.test.tsx`）。テストでも `@/*` で import できる。
- テストの実行環境は、テストファイルの拡張子で決まる（`npm run test:run` は両方を実行する。片方だけなら `npm run test:run -- --project jsdom`）。

  | ファイル名（`.spec` も可） | 環境  | 対象                                                                                |
  | -------------------------- | ----- | ----------------------------------------------------------------------------------- |
  | `*.test.ts`                | node  | API・ロジック                                                                       |
  | `*.test.tsx`               | jsdom | 画面（React コンポーネント）。フックなど DOM が必要なテストも、JSX がなくてもこちら |

- 画面のテストは Testing Library で書く。jest-dom のマッチャー（`toBeInTheDocument` など）の読み込みと、テストごとの後片付けは `tests/setup-jsdom.ts` で行う。`describe`・`it`・`expect` は `vitest` から import する（グローバルにはしない）。
- `async` の Server Component は Vitest では描画できない（Next.js のガイドは E2E テストを勧めている）。

### 7.2 CI/CD

- 開発の基点ブランチは `daily-report`。`main` へはマージしない。Pull Request も `daily-report` に向けて作る。
- GitHub Actions（`.github/workflows/ci-cd.yml`）で実行する。
  - Pull Request と daily-report への push：lint・フォーマットの確認・型チェック・テスト・ビルド。
  - Pull Request：CI が通り、承認されたら、プレビューを Cloud Run にデプロイする。
  - daily-report への push と手動実行：CI が通り、承認されたら、Cloud Run の本番にデプロイする。
- デプロイの承認は、GitHub の Environment（`production`・`preview`）の Required reviewers で行う（Settings > Environments）。Actions の実行画面の「Review deployments」から承認する。承認しなければデプロイされない。
- プレビュー：`--no-traffic --tag=pr-<番号>` でデプロイし、`https://pr-<番号>---daily-report-fe5zg3v2oq-an.a.run.app` で開ける（URL は Pull Request の「View deployment」とジョブのサマリーに出る）。
  - 本番と同じく、URL を知っていれば誰でも開ける。フォークからの Pull Request は対象外。
  - 同じ Pull Request に push すると、古い実行は中止され、承認後にタグが新しいリビジョンに付け替わる。
  - Pull Request を閉じても、タグとリビジョンは残す（自動では片付けない）。外したいときは `remove-preview` のコマンドを使う。
- 本番の通信は、デプロイしたリビジョンを `--to-revisions=<リビジョン>=100` で明示して切り替える。**`--to-latest` は使わない**（最新のリビジョンがプレビューだと、マージ前の版が本番に出る）。
- デプロイ先：GCP プロジェクト `daily-report-by-claude`、リージョン `asia-northeast1`、サービス名 `daily-report`。
- デプロイは `gcloud run deploy --source`（Cloud Build でソースからビルド）。ビルドでは `package.json` の `gcp-build`（`npm run build`）が開発用パッケージを含めた状態で実行され、その後は本番用のパッケージだけで `npm start` が起動する。アップロード対象外のファイルは `.gcloudignore` に書く。
- GitHub Actions から GCP へは Workload Identity Federation で認証する（サービスアカウントキーは使わない）。GitHub リポジトリの Variables に `GCP_WORKLOAD_IDENTITY_PROVIDER` と `GCP_SERVICE_ACCOUNT` を設定する。

### 7.3 Makefile

- デプロイ・初期セットアップなどのコマンドは `Makefile` に**まとめて記録する**。ただし実行に make は使わず、Makefile に書かれたコマンドを直接実行する（GitHub Actions も同様）。
- コマンドを変更するときは、Makefile と `.github/workflows/ci-cd.yml` の両方をそろえる。デプロイ先の値（プロジェクト・リージョン・サービス名）も両方で同じにする。

| ターゲット       | 内容                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| `ci`             | lint・フォーマットの確認・型チェック・テスト・ビルド                                                                  |
| `deploy`         | Cloud Run にデプロイし、本番の通信をそのリビジョンに切り替える                                                        |
| `deploy-preview` | プレビューをデプロイ（`PR=<番号>` を指定。本番の通信は変えない）                                                      |
| `remove-preview` | プレビューのタグを外す（`PR=<番号>` を指定。リビジョンは残る）                                                        |
| `url`            | サービスの URL を表示                                                                                                 |
| `setup-gcp`      | API の有効化、ビルド用サービスアカウントへの権限付与（初回のみ、オーナー権限で実行）                                  |
| `setup-github`   | GitHub Actions 用の Workload Identity Federation とデプロイ用サービスアカウントの作成（初回のみ、オーナー権限で実行） |
| `github-vars`    | GitHub リポジトリに設定する Variables の値を表示                                                                      |
| `allow-public`   | サービスを未認証で公開（初回デプロイ後に1回だけ）                                                                     |

### 7.4 Git Worktree での並行作業

複数の作業を同時に進めるときは、リポジトリの中の `.claude/worktrees/<名前>` に worktree を作る（Claude Code の `--worktree` と同じ場所）。このディレクトリは Git・ESLint・Prettier・tsc・`gcloud run deploy --source` の対象から外してある。lint やテストは、それぞれの worktree の中で実行する。

1. worktree を `origin/daily-report` から作る。

   ```bash
   git fetch origin
   git worktree add --no-track -b <ブランチ> .claude/worktrees/<名前> origin/daily-report
   ```

   `claude --worktree <名前>` で作ると、既定ではリモートの既定ブランチ（`main`）が基点になる。作業を始める前に、worktree の中で切り直す。

   ```bash
   git fetch origin
   git switch --no-track -c <ブランチ> origin/daily-report
   ```

2. worktree の中で `npm ci` を実行する。**実行するまでは pre-commit フックが動かず、エラーも出ないままコミットできてしまうことがある**。`npm ci` で `.husky/_` が作られ、フックが有効になる（`npx husky install` や `npx husky init` は使わない）。
3. 開発サーバーは、ほかの worktree と重ならないポートを環境変数 `PORT` で指定して起動する（`.env` に書いても効かない）。指定しない場合は 3000 から順に空いているポートが使われるので、起動時に表示される URL を確認する。

   ```bash
   PORT=3001 npm run dev            # bash
   $env:PORT = 3001; npm run dev    # PowerShell
   ```

4. 終わったら開発サーバーを止め、**元の作業ツリー（リポジトリ直下）に移動してから**、worktree とブランチを削除する。worktree の中で実行すると、ディレクトリが消えずに残ることがある。

   ```bash
   cd <リポジトリ直下>
   git worktree remove .claude/worktrees/<名前>
   git branch -d <ブランチ>
   ```

- `core.hooksPath` は `.git/config` にあり、すべての worktree で共通。`npm ci` を実行すると `.husky/_`（それぞれの worktree の中を指す相対パス）になる。
- Next.js は worktree を認識して、その中をプロジェクトのルートとする。`turbopack.root` の設定は不要（Next.js 16.5.3 で確認）。

## 8. 未確定事項

以下は仕様間で食い違い・未決定があるため、実装時に確認すること。

| No  | 内容                                                                 | 関連         |
| --- | -------------------------------------------------------------------- | ------------ |
| 3   | ER図の `DAILY_REPORT.status` の値を `draft` / `submitted` にそろえる | 3章          |
| 4   | 削除された営業の過去の日報を上長が閲覧できるか                       | シナリオ S-3 |
