# 実行計画 TODO

AIチャットWebアプリケーションの構築手順です。

---

## Phase 1: プロジェクトセットアップ

- [ ] Next.jsプロジェクトを作成する（App Router、TypeScript、TailwindCSS）
- [ ] 依存パッケージをインストールする
  - [ ] `hono` `@hono/node-server`
  - [ ] `@mastra/core` `@mastra/deployer`
  - [ ] `@anthropic-ai/sdk`
  - [ ] `prisma` `@prisma/client`
- [ ] `.env.local` を作成し、環境変数を設定する
  - [ ] `ANTHROPIC_API_KEY`
  - [ ] `MONGODB_URL`
- [ ] `.gitignore` に `.env.local` が含まれていることを確認する

---

## Phase 2: データベースセットアップ

- [ ] `prisma/schema.prisma` を作成する（MongoDB provider）
  - [ ] `Session` モデルを定義する
  - [ ] `Message` モデルを定義する
- [ ] Prismaクライアントを生成する（`npx prisma generate`）
- [ ] `src/lib/prisma.ts` にPrismaクライアントシングルトンを実装する

---

## Phase 3: Mastraエージェントセットアップ

- [ ] `src/mastra/index.ts` にMastraインスタンスを作成する
- [ ] `src/mastra/agents/chat.ts` にチャットエージェントを定義する
  - [ ] モデルに `claude-sonnet-4-6` を指定する
  - [ ] 日本語で応答するシステムプロンプトを設定する

---

## Phase 4: APIルート実装（Hono）

- [ ] `src/app/api/[[...route]]/route.ts` にHonoをNext.jsルートハンドラとしてマウントする
- [ ] `src/api/chat.ts` にチャットAPIのルートハンドラを実装する
  - [ ] `POST /api/chat/session` — 新規セッションを作成する
  - [ ] `POST /api/chat/message` — メッセージを送信してAI応答を返す
    - [ ] セッションのメッセージ履歴をMongoDBから取得する
    - [ ] Mastraエージェントにメッセージ履歴を渡して応答を生成する
    - [ ] ユーザーメッセージとAI応答をMongoDBに保存する
  - [ ] `GET /api/chat/session/:id/messages` — セッションのメッセージ履歴を取得する

---

## Phase 5: フロントエンド実装

- [ ] `src/components/chat/MessageBubble.tsx` を実装する
  - [ ] ユーザーメッセージは右寄せ、AIメッセージは左寄せ
  - [ ] グレー系カラースキームで吹き出しスタイルを実装する
- [ ] `src/components/chat/ChatWindow.tsx` を実装する
  - [ ] メッセージ一覧をスクロール表示する
  - [ ] 新メッセージ追加時に最下部へ自動スクロールする
- [ ] `src/components/chat/MessageInput.tsx` を実装する
  - [ ] テキスト入力欄と送信ボタンを実装する
  - [ ] Enterキーで送信できるようにする
  - [ ] 送信中はボタンを無効化する
- [ ] `src/app/page.tsx` にメインチャットページを実装する
  - [ ] ページ表示時に新規セッションを作成する
  - [ ] チャットウィンドウと入力欄を組み合わせる
  - [ ] アプリタイトルバーを追加する
  - [ ] レスポンシブレイアウトを適用する

---

## Phase 6: 結合テスト・動作確認

- [ ] 開発サーバーを起動して動作確認する（`npm run dev`）
- [ ] メッセージ送受信の基本フローを確認する
- [ ] セッション・メッセージがMongoDBに保存されることを確認する
- [ ] モバイル表示を確認する

---

## Phase 7: デプロイ準備（Cloud Run）

- [ ] `next.config.ts` に `output: "standalone"` を設定する
- [ ] `Dockerfile` を作成する（Next.js standaloneモード）
- [ ] `.dockerignore` を作成する
- [ ] Dockerイメージをビルドしてローカルで動作確認する
- [ ] Google Cloud プロジェクトを設定する
  - [ ] Artifact Registry リポジトリを作成する
  - [ ] DockerイメージをArtifact Registryにプッシュする
- [ ] Cloud Runサービスをデプロイする
  - [ ] 環境変数（`ANTHROPIC_API_KEY`、`MONGODB_URL`）をCloud Runに設定する
- [ ] デプロイ後の動作確認をする
