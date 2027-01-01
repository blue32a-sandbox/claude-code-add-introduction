# 営業日報システム デプロイ用 Makefile
#
# デプロイ・初期セットアップのコマンドをまとめて記録しておくためのファイル。
# make は必須ではなく、各ターゲットのコマンドを（変数を値に置き換えて）直接実行してよい。
# GitHub Actions（.github/workflows/ci-cd.yml）も make を使わず同じコマンドを直接実行している。
# コマンドを変更するときは、ワークフローの方もそろえること。
#
# make がある環境では、変数をコマンドラインで上書きできる（例：make deploy REGION=us-central1）

PROJECT_ID   ?= daily-report-by-claude
REGION       ?= asia-northeast1
SERVICE_NAME ?= daily-report

# 本番のリビジョン名の末尾（GitHub Actions では run-<実行番号>-<試行回数>）
REVISION_SUFFIX := manual-$(shell date +%Y%m%d%H%M%S)
# プレビューの対象の Pull Request 番号（例：make deploy-preview PR=48）
PR ?=

# GitHub Actions から認証するための設定（Workload Identity Federation）
GITHUB_REPO  ?= blue32a-sandbox/claude-code-add-introduction
WIF_POOL     ?= github
WIF_PROVIDER ?= github-actions
DEPLOYER_SA_NAME ?= github-deployer
DEPLOYER_SA  := $(DEPLOYER_SA_NAME)@$(PROJECT_ID).iam.gserviceaccount.com

GCLOUD := gcloud --project=$(PROJECT_ID)

.DEFAULT_GOAL := help

.PHONY: help
help: ## コマンド一覧を表示する
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-16s %s\n", $$1, $$2}'

# ------------------------------------------------------------
# CI
# ------------------------------------------------------------

.PHONY: ci
ci: ## lint・フォーマットの確認・型チェック・テスト・ビルドをまとめて実行する
	npm run lint
	npm run format:check
	npm run typecheck
	npm run test:run
	npm run build

# ------------------------------------------------------------
# デプロイ
# ------------------------------------------------------------

.PHONY: deploy
deploy: ## ソースから Cloud Run にデプロイし、本番の通信をそのリビジョンに切り替える
	$(GCLOUD) run deploy $(SERVICE_NAME) \
		--source=. \
		--region=$(REGION) \
		--revision-suffix=$(REVISION_SUFFIX) \
		--quiet
	@# --to-latest はプレビューのリビジョンを選ぶことがあるため使わない
	$(GCLOUD) run services update-traffic $(SERVICE_NAME) \
		--region=$(REGION) \
		--to-revisions=$(SERVICE_NAME)-$(REVISION_SUFFIX)=100 \
		--quiet

.PHONY: deploy-preview
deploy-preview: ## プレビューをデプロイする（本番の通信は変えない。PR=<番号> が必要）
	$(if $(PR),,$(error PR=<番号> を指定してください))
	$(GCLOUD) run deploy $(SERVICE_NAME) \
		--source=. \
		--region=$(REGION) \
		--no-traffic \
		--tag=pr-$(PR) \
		--quiet

.PHONY: remove-preview
remove-preview: ## プレビューのタグを外す（リビジョンは残る。PR=<番号> が必要）
	$(if $(PR),,$(error PR=<番号> を指定してください))
	$(GCLOUD) run services update-traffic $(SERVICE_NAME) \
		--region=$(REGION) \
		--remove-tags=pr-$(PR) \
		--quiet

.PHONY: url
url: ## デプロイ済みサービスの URL を表示する
	@$(GCLOUD) run services describe $(SERVICE_NAME) \
		--region=$(REGION) \
		--format='value(status.url)'

.PHONY: allow-public
allow-public: ## サービスを未認証で公開する（初回デプロイ後に1回だけ実行）
	$(GCLOUD) run services add-iam-policy-binding $(SERVICE_NAME) \
		--region=$(REGION) \
		--member=allUsers \
		--role=roles/run.invoker

# ------------------------------------------------------------
# 初期セットアップ（プロジェクトのオーナー権限で1回だけ実行する）
# ------------------------------------------------------------

.PHONY: setup
setup: setup-gcp setup-github ## GCP と GitHub Actions 連携の初期セットアップをまとめて行う

.PHONY: setup-gcp
setup-gcp: ## 必要な API を有効化し、ビルド用サービスアカウントに権限を付与する
	$(GCLOUD) services enable \
		run.googleapis.com \
		cloudbuild.googleapis.com \
		artifactregistry.googleapis.com \
		iam.googleapis.com \
		iamcredentials.googleapis.com \
		sts.googleapis.com
	@# ソースからのビルドは Compute Engine のデフォルトサービスアカウントで行われる
	PROJECT_NUMBER=$$($(GCLOUD) projects describe $(PROJECT_ID) --format='value(projectNumber)'); \
	$(GCLOUD) projects add-iam-policy-binding $(PROJECT_ID) \
		--member="serviceAccount:$${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
		--role=roles/run.builder \
		--condition=None

.PHONY: setup-github
setup-github: ## GitHub Actions 用の Workload Identity Federation とデプロイ用サービスアカウントを作成する
	$(GCLOUD) iam workload-identity-pools create $(WIF_POOL) \
		--location=global \
		--display-name="GitHub Actions Pool"
	$(GCLOUD) iam workload-identity-pools providers create-oidc $(WIF_PROVIDER) \
		--location=global \
		--workload-identity-pool=$(WIF_POOL) \
		--display-name="GitHub Actions Provider" \
		--attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner" \
		--attribute-condition="assertion.repository == '$(GITHUB_REPO)'" \
		--issuer-uri="https://token.actions.githubusercontent.com"
	$(GCLOUD) iam service-accounts create $(DEPLOYER_SA_NAME) \
		--display-name="GitHub Actions deployer"
	@# ソースからデプロイするために必要なロール
	$(GCLOUD) projects add-iam-policy-binding $(PROJECT_ID) \
		--member="serviceAccount:$(DEPLOYER_SA)" \
		--role=roles/run.sourceDeveloper \
		--condition=None
	$(GCLOUD) projects add-iam-policy-binding $(PROJECT_ID) \
		--member="serviceAccount:$(DEPLOYER_SA)" \
		--role=roles/serviceusage.serviceUsageConsumer \
		--condition=None
	@# Cloud Run の実行用サービスアカウント（Compute Engine のデフォルト）として動かす権限
	PROJECT_NUMBER=$$($(GCLOUD) projects describe $(PROJECT_ID) --format='value(projectNumber)'); \
	$(GCLOUD) iam service-accounts add-iam-policy-binding \
		"$${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
		--member="serviceAccount:$(DEPLOYER_SA)" \
		--role=roles/iam.serviceAccountUser
	@# このリポジトリの GitHub Actions だけがデプロイ用サービスアカウントを使えるようにする
	POOL_ID=$$($(GCLOUD) iam workload-identity-pools describe $(WIF_POOL) --location=global --format='value(name)'); \
	$(GCLOUD) iam service-accounts add-iam-policy-binding $(DEPLOYER_SA) \
		--role=roles/iam.workloadIdentityUser \
		--member="principalSet://iam.googleapis.com/$${POOL_ID}/attribute.repository/$(GITHUB_REPO)"
	@$(MAKE) --no-print-directory github-vars

.PHONY: github-vars
github-vars: ## GitHub リポジトリに設定する変数の値を表示する
	@echo ""
	@echo "GitHub リポジトリの Variables（Settings > Secrets and variables > Actions）に次を設定してください。"
	@echo "  GCP_WORKLOAD_IDENTITY_PROVIDER = $$($(GCLOUD) iam workload-identity-pools providers describe $(WIF_PROVIDER) --location=global --workload-identity-pool=$(WIF_POOL) --format='value(name)')"
	@echo "  GCP_SERVICE_ACCOUNT            = $(DEPLOYER_SA)"
