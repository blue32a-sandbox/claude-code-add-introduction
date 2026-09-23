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
