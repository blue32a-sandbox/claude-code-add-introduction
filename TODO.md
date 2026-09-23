# 実行計画 TODO

AIチャットWebアプリケーションの構築手順です。

---

## Phase 1: プロジェクトセットアップ

- [x] Next.jsプロジェクトを作成する（App Router、TypeScript、TailwindCSS）
- [x] 依存パッケージをインストールする
  - [x] `hono`
  - [x] `@mastra/core` / `@ai-sdk/anthropic`（Mastra v1はAI SDKプロバイダーを使用）
  - [x] `prisma` `@prisma/client`
- [x] `.env.local` を作成し、環境変数を設定する
  - [x] `ANTHROPIC_API_KEY`
  - [x] `MONGODB_URL`
- [x] `.gitignore` に `.env.local` が含まれていることを確認する（`.env*` で対応済み）

---

## Phase 2: データベースセットアップ

- [x] `prisma/schema.prisma` を作成する（MongoDB provider）
  - [x] `Session` モデルを定義する
  - [x] `Message` モデルを定義する
- [x] Prismaクライアントを生成する（`npx prisma generate`）
- [x] `src/lib/prisma.ts` にPrismaクライアントシングルトンを実装する

---

## Phase 3: Mastraエージェントセットアップ

- [x] `src/mastra/index.ts` にMastraインスタンスを作成する
- [x] `src/mastra/agents/chat.ts` にチャットエージェントを定義する
  - [x] モデルに `claude-sonnet-4-6` を指定する
  - [x] 日本語で応答するシステムプロンプトを設定する

---

## Phase 4: APIルート実装（Hono）

- [x] `src/app/api/[[...route]]/route.ts` にHonoをNext.jsルートハンドラとしてマウントする
- [x] `src/api/chat.ts` にチャットAPIのルートハンドラを実装する
  - [x] `POST /api/chat/session` — 新規セッションを作成する
  - [x] `POST /api/chat/message` — メッセージを送信してAI応答を返す
    - [x] セッションのメッセージ履歴をMongoDBから取得する
    - [x] Mastraエージェントにメッセージ履歴を渡して応答を生成する
    - [x] ユーザーメッセージとAI応答をMongoDBに保存する
  - [x] `GET /api/chat/session/:id/messages` — セッションのメッセージ履歴を取得する

---

## Phase 5: フロントエンド実装

- [x] `src/components/chat/MessageBubble.tsx` を実装する
  - [x] ユーザーメッセージは右寄せ、AIメッセージは左寄せ
  - [x] グレー系カラースキームで吹き出しスタイルを実装する
- [x] `src/components/chat/ChatWindow.tsx` を実装する
  - [x] メッセージ一覧をスクロール表示する
  - [x] 新メッセージ追加時に最下部へ自動スクロールする
- [x] `src/components/chat/MessageInput.tsx` を実装する
  - [x] テキスト入力欄と送信ボタンを実装する
  - [x] Enterキーで送信できるようにする
  - [x] 送信中はボタンを無効化する
- [x] `src/app/page.tsx` にメインチャットページを実装する
  - [x] ページ表示時に新規セッションを作成する
  - [x] チャットウィンドウと入力欄を組み合わせる
  - [x] アプリタイトルバーを追加する
  - [x] レスポンシブレイアウトを適用する

---

## Phase 6: 結合テスト・動作確認

- [x] 開発サーバーを起動して動作確認する（`npm run dev`）
- [x] メッセージ送受信の基本フローを確認する
- [x] セッション・メッセージがMongoDBに保存されることを確認する
- [x] モバイル表示を確認する

---

## Phase 7: デプロイ準備（Cloud Run）

- [x] `next.config.ts` に `output: "standalone"` を設定する
- [x] `Dockerfile` を作成する（Next.js standaloneモード）
- [x] `.dockerignore` を作成する
- [x] Google Cloud プロジェクトを設定する（`ai-chat-by-claude-509509`）
- [x] Secret Manager に `ANTHROPIC_API_KEY`・`MONGODB_URL` を登録する
  - [x] Cloud Run実行サービスアカウントに `roles/secretmanager.secretAccessor` を付与する
- [x] Cloud Runサービスを作成する（GitHub `ai-chat` ブランチから Cloud Build で継続的デプロイ）
  - [x] シークレットを環境変数としてCloud Runに設定する
- [x] Atlas の Network Access で Cloud Run からの接続を許可する
- [x] デプロイ後の動作確認をする

---

## Phase 8: 残タスク（不具合修正・改善）

### 優先度: 高（不具合）

- [ ] 日本語入力の変換確定（Enter）で送信されないようにする（`MessageInput.tsx` で `isComposing` を判定する）
- [ ] フロントエンドでAPIエラーを表示する（`page.tsx`）
  - [ ] セッション作成に失敗した場合、エラーを表示して再試行できるようにする（現状は入力欄が無効のまま固まる）
  - [ ] メッセージ送信に失敗した場合（`res.ok` が false・通信エラー）、エラーを表示する（現状は応答が返らず無反応）
- [ ] APIのエラーハンドリングを実装する（`src/api/chat.ts`）
  - [ ] Hono の `onError` でJSON形式のエラーレスポンスを返す
  - [ ] リクエストを検証する（`sessionId` のObjectId形式、`content` の空文字・最大文字数、不正なJSON）
  - [ ] 存在しないセッションへの送信はAI呼び出し前に404を返す（現状はAI応答の生成・保存後に `session.update` が失敗して500になり、孤立したメッセージが残る）
- [ ] メッセージ履歴の並び順を保証する（`createMany` でユーザーとAIのメッセージが同じ `createdAt` になり得るため、`id` を第2ソートキーにするか1件ずつ作成する）
- [ ] 画面の高さを固定する（`body` が `min-h-full` のため、長い会話でページ全体がスクロールし入力欄が画面外に出る。`h-dvh` 等で固定する）
- [ ] ダークモード時の配色崩れを直す（`globals.css` の `prefers-color-scheme: dark` で背景だけ黒くなり、白いヘッダー・入力欄と混在する。グレー系配色に統一する）
- [ ] `layout.tsx` の `<html lang="en">` を `lang="ja"` にする

### 優先度: 中（コスト・セキュリティ）

- [ ] AIに渡す履歴を直近N件に制限する（現状は全履歴を毎回送信し、会話が長いほどトークン費用が増える）
- [ ] 応答の最大トークン数を設定する
- [ ] IP単位のレート制限を実装する（認証なしで公開しているため、API費用の悪用対策）
- [ ] セッションIDの推測による会話の閲覧・書き込みを防ぐ（ObjectIdは推測されやすく、`GET /api/chat/session/:id/messages` で他人の会話を取得できる。ランダムなトークンを発行するか、未使用のGET APIを削除する）
- [ ] Cloud Run の最大インスタンス数と予算アラートを設定する（コンソール）

### 優先度: 低（UX・保守性）

- [ ] AI応答待ちの間、「入力中…」などのインジケーターを表示する
- [ ] 「新しい会話」ボタンを追加する
- [ ] リロード後に会話を復元する（`sessionId` を `localStorage` に保存し、`GET /api/chat/session/:id/messages` で履歴を取得する）
- [ ] 空のセッションが溜まらないようにする（現状はページ表示のたびに作成されるため、初回メッセージ送信時に作成する）
- [ ] `Message` に `@@index([sessionId, createdAt])` を追加し `npx prisma db push` する
- [ ] `session.update({ data: {} })` で `updatedAt` が更新されているか確認し、必要なら明示的に設定する
- [ ] `src/mastra/index.ts` のMastraインスタンスを経由してエージェントを取得する（現状は `chatAgent` を直接importしており、インスタンスが未使用）
- [ ] テンプレート由来の設定を整理する（パッケージ名 `nextjs-temp`、`body` の `font-family` で上書きされ効いていない Geist フォント）
- [ ] `.env.example` を追加する（`.gitignore` に `!.env.example` を追記する）
- [ ] `README.md` のブランチ一覧に `ai-chat` を追記する
- [ ] APIルートのテストを追加する（Vitest）
- [ ] `main` へマージし、Cloud Run のデプロイ対象ブランチと `Makefile` の `DEPLOY_BRANCH` を切り替える
