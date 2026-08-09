# ============================================================
# 設定変数 — 必要に応じて上書き可能
#   make deploy PROJECT_ID=my-project
# ============================================================
PROJECT_ID  ?= your-gcp-project-id
REGION      ?= asia-northeast1
SERVICE     ?= ai-chat
REGISTRY    := $(REGION)-docker.pkg.dev
IMAGE       := $(REGISTRY)/$(PROJECT_ID)/$(SERVICE)/$(SERVICE):latest

.PHONY: install setup dev build \
        db-up db-down \
        docker-build docker-push deploy \
        help

# ---- デフォルト ------------------------------------------------
help:
	@echo "使用可能なコマンド:"
	@echo "  make install       依存パッケージのインストール"
	@echo "  make setup         install + Prismaクライアント生成"
	@echo "  make dev           開発サーバーの起動"
	@echo "  make build         プロダクションビルド"
	@echo "  make db-up         MongoDBをバックグラウンドで起動"
	@echo "  make db-down       MongoDBを停止・削除"
	@echo "  make docker-build  Dockerイメージのビルド"
	@echo "  make docker-push   Artifact Registryへのプッシュ"
	@echo "  make deploy        Cloud Runへのデプロイ（docker-push含む）"

# ---- ローカル開発 -----------------------------------------------
install:
	npm install

setup: install
	npx prisma generate

dev:
	npm run dev

build:
	npm run build

db-up:
	docker compose up -d mongo

db-down:
	docker compose down

# ---- デプロイ --------------------------------------------------
docker-build:
	docker build -t $(IMAGE) .

docker-push: docker-build
	docker push $(IMAGE)

deploy: docker-push
	gcloud run deploy $(SERVICE) \
		--image $(IMAGE) \
		--region $(REGION) \
		--platform managed \
		--allow-unauthenticated
	@echo ""
	@echo "デプロイ完了。環境変数を未設定の場合は以下で設定してください:"
	@echo "  gcloud run services update $(SERVICE) \\"
	@echo "    --region $(REGION) \\"
	@echo "    --set-env-vars ANTHROPIC_API_KEY=<key>,MONGODB_URL=<url>"
