# CLAUDE.md

このファイルはこのリポジトリで作業する際の Claude Code (claude.ai/code) へのガイダンスを提供します。

## プロジェクト概要

このプロジェクトではエンターテイメント目的のAIチャットWebアプリケーションを実装します。

## アプリケーション仕様

### 概要

- **目的**: エンターテイメント — 汎用的なAI会話
- **対象ユーザー**: 一般ユーザー（同時利用5〜10人程度）
- **言語**: 日本語のみ
- **認証**: なし

### 技術スタック

| レイヤー | 技術 |
|---|---|
| フレームワーク | Next.js（App Router） + Hono |
| AIエージェントフレームワーク | Mastra |
| AIモデル | Claude Sonnet 4.6（`claude-sonnet-4-6`） |
| ORM | Prisma |
| データベース | MongoDB |
| デプロイ先 | Google Cloud Run |
| スタイリング | TailwindCSS |

### アーキテクチャ

```
ブラウザ
  └─ Next.js App Router（フロントエンド）
       └─ Hono APIルート（/api/*）
            ├─ Mastraエージェント（claude-sonnet-4-6）
            └─ Prismaクライアント
                 └─ MongoDB
```

- Next.jsがフロントエンド（React）とAPIルートの両方を担当する。
- HonoはNext.jsのルートハンドラとして `src/app/api/[[...route]]/route.ts` にマウントする。
- MastraがClaudeモデルとの会話を管理する。ツール呼び出しなし、シンプルな会話のみ。
- ストリーミングは**使用しない**。レスポンスは単一のペイロードとして返す。
- セッション中の会話コンテキスト（メッセージ履歴）はメモリで管理し、PrismaでMongoDBに永続化する。

### データモデル

#### Session（セッション）

| フィールド | 型 | 説明 |
|---|---|---|
| id | String (ObjectId) | 主キー |
| createdAt | DateTime | セッション作成日時 |
| updatedAt | DateTime | 最終更新日時 |
| messages | Message[] | メッセージとのリレーション |

#### Message（メッセージ）

| フィールド | 型 | 説明 |
|---|---|---|
| id | String (ObjectId) | 主キー |
| sessionId | String | Sessionへの外部キー |
| role | String | `"user"` または `"assistant"` |
| content | String | メッセージ本文 |
| createdAt | DateTime | メッセージ作成日時 |

### UI設計

- **レイアウト**:
  - 上部: アプリタイトルバー
  - 中央: チャット履歴エリア（スクロール可能）
  - 下部: テキスト入力欄 + 送信ボタン
- **吹き出し**: ユーザーメッセージは右寄せ、AIメッセージは左寄せ
- **デザイン**: シンプルなモノクロ / グレー系カラースキーム
- **レスポンシブ**: モバイル対応レイアウト

### ディレクトリ構成

```
src/
  app/
    page.tsx                        # チャットUI（メインページ）
    api/
      [[...route]]/
        route.ts                    # Honoエントリポイント
  components/
    chat/
      ChatWindow.tsx                # チャット履歴表示
      MessageBubble.tsx             # メッセージ吹き出し
      MessageInput.tsx              # 入力欄 + 送信ボタン
  lib/
    prisma.ts                       # Prismaクライアントシングルトン
  mastra/
    index.ts                        # Mastraインスタンス
    agents/
      chat.ts                       # チャットエージェント定義
  api/
    chat.ts                         # Honoルートハンドラ
prisma/
  schema.prisma                     # Prismaスキーマ（MongoDB）
```

### 環境変数

```
ANTHROPIC_API_KEY=        # Claude APIキー
MONGODB_URL=              # MongoDB接続文字列
```

## 開発コマンド

コマンドは `Makefile` にまとめています。`make help` で一覧を確認できます。

```bash
make init         # 初期化（依存パッケージのインストール + Prismaクライアント生成）
make dev          # 開発サーバーの起動
make build        # プロダクションビルド
make deploy       # Cloud Runへのデプロイ（デプロイ対象ブランチをGitHubへpush）
make db-up        # ローカルMongoDBの起動（docker compose）
make db-down      # ローカルMongoDBの停止・削除
```

デプロイ対象ブランチ（既定: `ai-chat`）を変更する場合:

```bash
make deploy DEPLOY_BRANCH=main
```

npm スクリプトを直接実行する場合:

```bash
npm install       # 依存パッケージのインストール
npm run dev       # 開発サーバーの起動
npm run build     # プロダクションビルド
npm start         # プロダクションサーバーの起動
```

## デプロイ

- **プラットフォーム**: Google Cloud Run
- **ビルド**: Next.js standaloneモードでDockerコンテナを作成
- **設定**: `next.config.ts` に `output: "standalone"` を指定する
- 環境変数はCloud Runのシークレット機能または環境変数設定で管理する。
