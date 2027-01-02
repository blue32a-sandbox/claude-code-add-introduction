# 営業日報システム ER図

```mermaid
erDiagram
    SALES_STAFF ||--o{ SALES_STAFF : "上長として管理する"
    SALES_STAFF ||--o{ CUSTOMER : "担当する"
    SALES_STAFF ||--o{ DAILY_REPORT : "作成する"
    DAILY_REPORT ||--o{ VISIT_RECORD : "含む"
    CUSTOMER ||--o{ VISIT_RECORD : "訪問される"
    DAILY_REPORT ||--o{ COMMENT : "コメントされる"
    SALES_STAFF ||--o{ COMMENT : "書く"

    SALES_STAFF {
        int sales_id PK "営業ID"
        string name "氏名"
        string email "メールアドレス（ログインID）"
        string password_hash "パスワードのハッシュ（Argon2id・PHC 形式）"
        string department "部署"
        string role "member / manager"
        int manager_id FK "上長の営業ID（memberのみ設定）"
        boolean is_active "有効フラグ（論理削除）"
        datetime created_at "作成日時"
        datetime updated_at "更新日時"
    }

    CUSTOMER {
        int customer_id PK "顧客ID"
        string customer_name "顧客名（会社名）"
        string contact_person "先方担当者名"
        string address "住所"
        string phone "電話番号"
        int assigned_sales_id FK "担当営業ID（NULL可）"
        boolean is_active "有効フラグ（論理削除）"
        datetime created_at "作成日時"
        datetime updated_at "更新日時"
    }

    DAILY_REPORT {
        int report_id PK "日報ID"
        int sales_id FK "作成者の営業ID"
        date report_date "報告日"
        text problem "今の課題・相談"
        text plan "明日やること"
        string status "下書き / 提出済"
        datetime submitted_at "提出日時"
        datetime created_at "作成日時"
        datetime updated_at "更新日時"
    }

    VISIT_RECORD {
        int visit_id PK "訪問記録ID"
        int report_id FK "日報ID"
        int customer_id FK "顧客ID"
        time visit_time "訪問時刻（任意）"
        text content "訪問内容"
        int sort_order "表示順"
        datetime created_at "作成日時"
        datetime updated_at "更新日時"
    }

    COMMENT {
        int comment_id PK "コメントID"
        int report_id FK "日報ID"
        int commenter_id FK "コメントした上長の営業ID"
        text content "コメント本文"
        datetime created_at "作成日時"
        datetime updated_at "更新日時"
    }
```

## 補足

- `DAILY_REPORT` は `(sales_id, report_date)` に一意制約を付け、1人1日1件とする。
- `SALES_STAFF.role` はメンバー（member）と上長（manager）の2階層のみ。メンバーの `manager_id` に上長を設定する。
- `SALES_STAFF.password_hash` は必須。平文のパスワードは保存しない。ハッシュ方式は API_SPEC.md「1.2 認証」のとおり。
- `COMMENT` は日報全体に対するコメント。コメントできるのは上長のみで、返信機能は持たない。
