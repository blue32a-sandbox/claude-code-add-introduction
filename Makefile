# ============================================================
# 設定変数 — 必要に応じて上書き可能
#   make deploy DEPLOY_BRANCH=main
# ============================================================
PROJECT_ID    ?= ai-chat-by-claude-509509
DEPLOY_BRANCH ?= ai-chat

# deploy 実行時にのみ評価する（遅延評価）
CURRENT_BRANCH = $(shell git rev-parse --abbrev-ref HEAD)
UNCOMMITTED    = $(shell git status --porcelain)

.PHONY: help init dev build deploy db-up db-down

# ---- デフォルト ------------------------------------------------
help:
	@echo "使用可能なコマンド:"
	@echo "  make init      初期化（依存パッケージのインストール + Prismaクライアント生成）"
	@echo "  make dev       開発サーバーの起動"
	@echo "  make build     プロダクションビルド"
	@echo "  make deploy    Cloud Runへのデプロイ（$(DEPLOY_BRANCH) ブランチをGitHubへpush）"
	@echo "  make db-up     ローカルMongoDBをバックグラウンドで起動"
	@echo "  make db-down   ローカルMongoDBを停止・削除"

# ---- ローカル開発 -----------------------------------------------
init:
	npm install
	npx prisma generate
	$(if $(wildcard .env.local),,$(warning .env.local がありません。ANTHROPIC_API_KEY と MONGODB_URL を設定してください))

dev:
	npm run dev

build:
	npm run build

db-up:
	docker compose up -d

db-down:
	docker compose down

# ---- デプロイ --------------------------------------------------
# Cloud Run は GitHub の $(DEPLOY_BRANCH) ブランチへの push を契機に
# Cloud Build でビルド・デプロイされる（継続的デプロイ）。
deploy:
	$(if $(filter $(DEPLOY_BRANCH),$(CURRENT_BRANCH)),,$(error 現在のブランチ($(CURRENT_BRANCH))がデプロイ対象($(DEPLOY_BRANCH))と異なります))
	$(if $(UNCOMMITTED),$(warning 未コミットの変更があります。デプロイされるのはコミット済みの内容のみです))
	git push origin $(DEPLOY_BRANCH)
	@echo ビルド状況: https://console.cloud.google.com/cloud-build/builds?project=$(PROJECT_ID)
