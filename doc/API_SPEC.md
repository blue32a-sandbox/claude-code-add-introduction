# 営業日報システム API仕様書

## 1. 共通仕様

### 1.1 基本

| 項目       | 内容                                        |
| ---------- | ------------------------------------------- |
| ベースURL  | `/api`                                      |
| 形式       | JSON（`Content-Type: application/json`）    |
| 文字コード | UTF-8                                       |
| 日付       | `YYYY-MM-DD`（例：`2026-12-06`）            |
| 時刻       | `HH:mm`（例：`14:30`）                      |
| 日時       | ISO 8601（例：`2026-12-06T18:30:00+09:00`） |
| 命名       | JSONのキーは snake_case                     |

### 1.2 認証

- `POST /api/auth/login` で取得したトークンを、以降のリクエストのヘッダーに付ける。
  ```
  Authorization: Bearer <token>
  ```
- ログイン以外のAPIはすべて認証が必要。トークンがない・無効な場合は `401` を返す。

**パスワードの保存**

- 平文のパスワードは保存しない。`SALES_STAFF.password_hash` に Argon2id のハッシュを保存する。
- Node.js 組み込みの `crypto.argon2`（`argon2id`）を使い、依存パッケージは増やさない。
  - パラメータ：メモリ 19 MiB（`memory: 19456`）、`passes: 2`、`parallelism: 1`、salt は16バイトの乱数、ハッシュ長は32バイト。
  - 保存形式は PHC 形式の文字列（例：`$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>`、salt と hash は Base64（パディングなし））。照合は保存した文字列のパラメータで計算し直し、`crypto.timingSafeEqual` で比べる。
- どの API のレスポンスにも `password`・`password_hash` を含めない（T-S-10）。

### 1.3 ロール

| ロール   | 値        | 説明                                         |
| -------- | --------- | -------------------------------------------- |
| メンバー | `member`  | 日報を作成する営業                           |
| 上長     | `manager` | 部下の日報の閲覧・コメント、マスタ管理を行う |

### 1.4 ステータスコード

| コード | 意味                                           |
| ------ | ---------------------------------------------- |
| 200    | 成功                                           |
| 201    | 作成成功                                       |
| 204    | 成功（レスポンス本文なし）                     |
| 400    | 入力エラー                                     |
| 401    | 未認証                                         |
| 403    | 権限なし                                       |
| 404    | 対象が存在しない（または閲覧権限がない）       |
| 409    | 重複（同じ日の日報、メールアドレスの重複など） |
| 500    | サーバーエラー                                 |

### 1.5 エラーレスポンス

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容に誤りがあります",
    "details": [
      { "field": "visits[0].customer_id", "message": "顧客を選択してください" }
    ]
  }
}
```

| code               | ステータス |
| ------------------ | ---------- |
| `VALIDATION_ERROR` | 400        |
| `UNAUTHORIZED`     | 401        |
| `FORBIDDEN`        | 403        |
| `NOT_FOUND`        | 404        |
| `CONFLICT`         | 409        |
| `INTERNAL_ERROR`   | 500        |

### 1.6 一覧APIのページング

一覧APIは共通で `page`（初期値1）と `per_page`（初期値20、最大100）を受け取り、次の形で返す。

```json
{
  "items": [ ... ],
  "pagination": { "page": 1, "per_page": 20, "total": 45 }
}
```

---

## 2. API一覧

| No   | メソッド | パス                                  | 概要                       | 利用ロール        | 対応画面                       |
| ---- | -------- | ------------------------------------- | -------------------------- | ----------------- | ------------------------------ |
| A-01 | POST     | `/api/auth/login`                     | ログイン                   | 全員（未認証）    | SCR-01                         |
| A-02 | POST     | `/api/auth/logout`                    | ログアウト                 | 全員              | 共通ヘッダー                   |
| A-03 | GET      | `/api/auth/me`                        | ログインユーザー情報の取得 | 全員              | 共通ヘッダー                   |
| R-01 | GET      | `/api/reports`                        | 日報一覧の取得             | 全員              | SCR-02                         |
| R-02 | POST     | `/api/reports`                        | 日報の作成                 | member            | SCR-03                         |
| R-03 | GET      | `/api/reports/{report_id}`            | 日報詳細の取得             | 全員              | SCR-03, SCR-04                 |
| R-04 | PUT      | `/api/reports/{report_id}`            | 日報の更新                 | member（作成者）  | SCR-03                         |
| C-01 | POST     | `/api/reports/{report_id}/comments`   | コメントの投稿             | manager           | SCR-04                         |
| C-02 | PUT      | `/api/comments/{comment_id}`          | コメントの更新             | manager（投稿者） | SCR-04                         |
| C-03 | DELETE   | `/api/comments/{comment_id}`          | コメントの削除             | manager（投稿者） | SCR-04                         |
| K-01 | GET      | `/api/customers`                      | 顧客一覧の取得             | 全員              | SCR-03, SCR-05                 |
| K-02 | POST     | `/api/customers`                      | 顧客の登録                 | manager           | SCR-07                         |
| K-03 | GET      | `/api/customers/{customer_id}`        | 顧客詳細の取得             | 全員              | SCR-06, SCR-07                 |
| K-04 | PUT      | `/api/customers/{customer_id}`        | 顧客の更新                 | manager           | SCR-07                         |
| K-05 | DELETE   | `/api/customers/{customer_id}`        | 顧客の削除（論理削除）     | manager           | SCR-07                         |
| K-06 | GET      | `/api/customers/{customer_id}/visits` | 顧客への訪問履歴の取得     | 全員              | SCR-06                         |
| S-01 | GET      | `/api/sales-staff`                    | 営業一覧の取得             | 全員              | SCR-02, SCR-05, SCR-07, SCR-08 |
| S-02 | POST     | `/api/sales-staff`                    | 営業の登録                 | manager           | SCR-09                         |
| S-03 | GET      | `/api/sales-staff/{sales_id}`         | 営業詳細の取得             | manager           | SCR-09                         |
| S-04 | PUT      | `/api/sales-staff/{sales_id}`         | 営業の更新                 | manager           | SCR-09                         |
| S-05 | DELETE   | `/api/sales-staff/{sales_id}`         | 営業の削除（論理削除）     | manager           | SCR-09                         |

---

## 3. 認証API

### A-01 ログイン `POST /api/auth/login`

**リクエスト**

```json
{
  "email": "tanaka@example.com",
  "password": "password123"
}
```

| 項目     | 型     | 必須 | 備考       |
| -------- | ------ | ---- | ---------- |
| email    | string | ○    | メール形式 |
| password | string | ○    |            |

**レスポンス 200**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "sales_id": 2,
    "name": "田中 太郎",
    "email": "tanaka@example.com",
    "role": "member",
    "manager_id": 1
  }
}
```

**エラー**

- `401`：メールアドレスまたはパスワードが正しくない、または無効（`is_active = false`）な営業。

### A-02 ログアウト `POST /api/auth/logout`

トークンを無効にする。**レスポンス 204**

### A-03 ログインユーザー情報 `GET /api/auth/me`

**レスポンス 200**：A-01 の `user` と同じ形。

---

## 4. 日報API

### R-01 日報一覧 `GET /api/reports`

**クエリパラメータ**

| 項目            | 型   | 必須 | 備考                                                    |
| --------------- | ---- | ---- | ------------------------------------------------------- |
| date_from       | date |      | 報告日の開始                                            |
| date_to         | date |      | 報告日の終了                                            |
| sales_id        | int  |      | managerのみ指定可。自分の部下以外を指定した場合は `403` |
| page / per_page | int  |      | 1.6 参照                                                |

**取得範囲**

- member：自分の日報（下書き含む）。
- manager：部下の**提出済み**日報のみ。

**レスポンス 200**

```json
{
  "items": [
    {
      "report_id": 10,
      "report_date": "2026-12-06",
      "sales_staff": { "sales_id": 2, "name": "田中 太郎" },
      "status": "submitted",
      "visit_count": 3,
      "comment_count": 1,
      "submitted_at": "2026-12-06T18:30:00+09:00"
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 1 }
}
```

- `status`：`draft`（下書き）/ `submitted`（提出済）
- 並び順：報告日の降順。

### R-02 日報作成 `POST /api/reports`

**リクエスト**

```json
{
  "report_date": "2026-12-06",
  "status": "submitted",
  "problem": "A社の見積もりで価格調整が必要。相談したい。",
  "plan": "B社へ提案書を送付する。",
  "visits": [
    {
      "customer_id": 5,
      "visit_time": "10:00",
      "content": "新製品の紹介。来月に再訪問の約束。"
    },
    {
      "customer_id": 8,
      "visit_time": null,
      "content": "見積もりの説明。"
    }
  ]
}
```

| 項目                 | 型     | 必須 | 備考                                         |
| -------------------- | ------ | ---- | -------------------------------------------- |
| report_date          | date   | ○    | 同じ営業・同じ日の日報が既にある場合は `409` |
| status               | string | ○    | `draft` / `submitted`                        |
| problem              | string |      |                                              |
| plan                 | string |      |                                              |
| visits               | array  |      | `submitted` の場合は1件以上必須              |
| visits[].customer_id | int    | ○    | 有効な顧客であること                         |
| visits[].visit_time  | string |      | `HH:mm`                                      |
| visits[].content     | string | ○    |                                              |

- `visits` の配列の順番を `sort_order` として保存する。
- `status` が `submitted` の場合、`submitted_at` に現在日時を記録する。
- 作成者はログインユーザー。managerが呼んだ場合は `403`。

**レスポンス 201**：R-03 と同じ形。

### R-03 日報詳細 `GET /api/reports/{report_id}`

**閲覧できる人**

- 作成者本人。
- 作成者の上長（提出済みの場合のみ）。
- それ以外は `404`。

**レスポンス 200**

```json
{
  "report_id": 10,
  "report_date": "2026-12-06",
  "sales_staff": { "sales_id": 2, "name": "田中 太郎" },
  "status": "submitted",
  "problem": "A社の見積もりで価格調整が必要。相談したい。",
  "plan": "B社へ提案書を送付する。",
  "submitted_at": "2026-12-06T18:30:00+09:00",
  "visits": [
    {
      "visit_id": 101,
      "customer": { "customer_id": 5, "customer_name": "株式会社A" },
      "visit_time": "10:00",
      "content": "新製品の紹介。来月に再訪問の約束。",
      "sort_order": 1
    }
  ],
  "comments": [
    {
      "comment_id": 50,
      "commenter": { "sales_id": 1, "name": "佐藤 花子" },
      "content": "価格の件、明日相談しましょう。",
      "created_at": "2026-12-06T19:00:00+09:00",
      "updated_at": "2026-12-06T19:00:00+09:00"
    }
  ],
  "created_at": "2026-12-06T18:00:00+09:00",
  "updated_at": "2026-12-06T18:30:00+09:00"
}
```

- `visits` は `sort_order` 順、`comments` は古い順。

### R-04 日報更新 `PUT /api/reports/{report_id}`

**リクエスト**：R-02 と同じ形。

- 作成者本人のみ更新可。それ以外は `403`。
- `visits` は送られた内容で**全件置き換え**る（追加・削除・並べ替えを1回で反映）。
- 提出済みの日報も更新可。履歴は残さず上書きする。
- 提出済みの日報を `draft` に戻すことはできない（`400`）。
- `draft` から `submitted` に変わった場合、`submitted_at` に現在日時を記録する。
- `report_date` を変更して他の日報と重複する場合は `409`。

**レスポンス 200**：R-03 と同じ形。

---

## 5. コメントAPI

### C-01 コメント投稿 `POST /api/reports/{report_id}/comments`

**リクエスト**

```json
{ "content": "価格の件、明日相談しましょう。" }
```

| 項目    | 型     | 必須 | 備考 |
| ------- | ------ | ---- | ---- |
| content | string | ○    |      |

- 日報作成者の上長のみ投稿可。それ以外は `403`。
- 下書きの日報には投稿不可（`404`）。

**レスポンス 201**：R-03 の `comments[]` の1件と同じ形。

### C-02 コメント更新 `PUT /api/comments/{comment_id}`

**リクエスト**：C-01 と同じ。投稿者本人のみ更新可（それ以外は `403`）。

- 存在しない（削除済みを含む）コメントを指定した場合は `404`。

**レスポンス 200**：R-03 の `comments[]` の1件と同じ形。

### C-03 コメント削除 `DELETE /api/comments/{comment_id}`

投稿者本人のみ削除可（それ以外は `403`）。**レスポンス 204**

- **物理削除**（行を削除する）。削除したコメントは元に戻せない。R-03 の `comments` と R-01 の `comment_count` にも含まれなくなる。
- 存在しない（削除済みを含む）コメントを指定した場合は `404`。

---

## 6. 顧客API

### K-01 顧客一覧 `GET /api/customers`

**クエリパラメータ**

| 項目              | 型     | 必須 | 備考             |
| ----------------- | ------ | ---- | ---------------- |
| name              | string |      | 顧客名の部分一致 |
| assigned_sales_id | int    |      | 担当営業         |
| page / per_page   | int    |      | 1.6 参照         |

- 有効（`is_active = true`）な顧客のみ返す。

**レスポンス 200**

```json
{
  "items": [
    {
      "customer_id": 5,
      "customer_name": "株式会社A",
      "contact_person": "山田 一郎",
      "phone": "03-1234-5678",
      "assigned_sales": { "sales_id": 2, "name": "田中 太郎" },
      "last_visit_date": "2026-12-06"
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 1 }
}
```

- `last_visit_date`：提出済み日報の訪問記録のうち最新の報告日。訪問がなければ `null`。

### K-02 顧客登録 `POST /api/customers`（manager）

**リクエスト**

```json
{
  "customer_name": "株式会社A",
  "contact_person": "山田 一郎",
  "address": "東京都千代田区1-1-1",
  "phone": "03-1234-5678",
  "assigned_sales_id": 2
}
```

| 項目              | 型     | 必須 | 備考                 |
| ----------------- | ------ | ---- | -------------------- |
| customer_name     | string | ○    |                      |
| contact_person    | string |      |                      |
| address           | string |      |                      |
| phone             | string |      | 数字とハイフンのみ   |
| assigned_sales_id | int    |      | 有効な営業であること |

**レスポンス 201**：K-03 と同じ形。

### K-03 顧客詳細 `GET /api/customers/{customer_id}`

**レスポンス 200**

```json
{
  "customer_id": 5,
  "customer_name": "株式会社A",
  "contact_person": "山田 一郎",
  "address": "東京都千代田区1-1-1",
  "phone": "03-1234-5678",
  "assigned_sales": { "sales_id": 2, "name": "田中 太郎" },
  "created_at": "2026-11-01T10:00:00+09:00",
  "updated_at": "2026-11-01T10:00:00+09:00"
}
```

### K-04 顧客更新 `PUT /api/customers/{customer_id}`（manager）

**リクエスト**：K-02 と同じ。**レスポンス 200**：K-03 と同じ形。

### K-05 顧客削除 `DELETE /api/customers/{customer_id}`（manager）

`is_active = false` にする（論理削除）。過去の日報からは引き続き参照できる。**レスポンス 204**

### K-06 訪問履歴 `GET /api/customers/{customer_id}/visits`

**クエリパラメータ**：`page` / `per_page`（1.6 参照）

- 提出済み日報の訪問記録のみ、報告日の降順で返す。
- 全営業の訪問を返す。

**レスポンス 200**

```json
{
  "items": [
    {
      "visit_id": 101,
      "report_id": 10,
      "report_date": "2026-12-06",
      "sales_staff": { "sales_id": 2, "name": "田中 太郎" },
      "visit_time": "10:00",
      "content": "新製品の紹介。来月に再訪問の約束。",
      "can_view_report": true
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 1 }
}
```

- `can_view_report`：ログインユーザーがその日報（R-03）を閲覧できるか。画面で日報詳細へのリンクを出すかどうかに使う。

---

## 7. 営業API

### S-01 営業一覧 `GET /api/sales-staff`

**クエリパラメータ**

| 項目            | 型     | 必須 | 備考                   |
| --------------- | ------ | ---- | ---------------------- |
| role            | string |      | `member` / `manager`   |
| manager_id      | int    |      | 指定した上長の部下のみ |
| page / per_page | int    |      | 1.6 参照               |

- 有効な営業のみ返す。
- プルダウン用に全ロールが呼べる（メールアドレスなどはmanagerにのみ返す）。

**レスポンス 200**

```json
{
  "items": [
    {
      "sales_id": 2,
      "name": "田中 太郎",
      "email": "tanaka@example.com",
      "department": "東京営業部",
      "role": "member",
      "manager": { "sales_id": 1, "name": "佐藤 花子" }
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 1 }
}
```

### S-02 営業登録 `POST /api/sales-staff`（manager）

**リクエスト**

```json
{
  "name": "田中 太郎",
  "email": "tanaka@example.com",
  "password": "password123",
  "department": "東京営業部",
  "role": "member",
  "manager_id": 1
}
```

| 項目       | 型     | 必須          | 備考                                                              |
| ---------- | ------ | ------------- | ----------------------------------------------------------------- |
| name       | string | ○             |                                                                   |
| email      | string | ○             | メール形式。重複時は `409`                                        |
| password   | string | ○             | 8文字以上                                                         |
| department | string |               |                                                                   |
| role       | string | ○             | `member` / `manager`                                              |
| manager_id | int    | memberの場合○ | role が `manager` の営業を指定。role が `manager` の場合は `null` |

**レスポンス 201**：S-03 と同じ形。

### S-03 営業詳細 `GET /api/sales-staff/{sales_id}`（manager）

**レスポンス 200**：S-01 の `items[]` の1件に `created_at`・`updated_at` を加えた形。パスワードは返さない。

### S-04 営業更新 `PUT /api/sales-staff/{sales_id}`（manager）

**リクエスト**：S-02 と同じ。ただし `password` は任意（省略時は変更しない）。

- 部下がいる manager の role を `member` に変更する場合は `400`。

**レスポンス 200**：S-03 と同じ形。

### S-05 営業削除 `DELETE /api/sales-staff/{sales_id}`（manager）

`is_active = false` にする（論理削除）。**レスポンス 204**

- 部下がいる manager は削除不可（`400`）。
- 自分自身は削除不可（`400`）。

---

## 8. 補足：ER図への影響

- `DAILY_REPORT.status` の値は、APIに合わせて `draft` / `submitted` とする。
