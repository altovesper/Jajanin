# Jajanin: model data (ERD)

Postgres. Konvensi: kunci UUID v7, buku besar tambah-saja (saldo selalu turunan), status lewat enum dan tabel event, Row-Level Security per organisasi. Dirancang multi-sekolah (`school_id`) walau demo memakai satu sekolah. Tabel bertanda *(fase 2)* untuk peran orang tua dari hasil riset; `guardian_links` belum dibuat di skema.

Skema Drizzle: `packages/db/src/schema.ts`; RLS, pemicu, dan tampilan: `packages/db/migrations/0001_rls_and_ledger_guards.sql`.

## 1. Diagram

```mermaid
erDiagram
    schools ||--o{ users : has
    schools ||--o{ booths : has
    schools ||--o{ break_slots : defines
    schools ||--o{ delivery_points : defines
    users ||--o{ user_roles : holds

    booths ||--o{ booth_members : staffed_by
    users ||--o{ booth_members : works_at
    booths ||--o{ menu_items : sells
    booths ||--o{ booth_slot_capacities : limits
    break_slots ||--o{ booth_slot_capacities : for

    users ||--o{ checkouts : places
    checkouts ||--|{ orders : splits_into
    booths ||--o{ orders : receives
    break_slots ||--o{ orders : scheduled_in
    delivery_points |o--o{ orders : delivered_to
    orders ||--|{ order_items : contains
    menu_items ||--o{ order_items : snapshot_of
    orders ||--o{ order_events : history
    orders ||--o| deliveries : delivered_by

    users ||--o| driver_profiles : is
    users ||--o{ driver_applications : submits
    driver_profiles ||--o{ deliveries : performs

    wallets ||--o{ ledger_entries : posts
    ledger_transactions ||--|{ ledger_entries : balances
    users ||--o{ topup_requests : requests
    topup_requests |o--o| ledger_transactions : settles

    users ||--o{ guardian_links : "guardian (fase 2)"
    users ||--o{ notifications : receives

    schools {
        uuid id PK
        text name
        text slug UK
        int coin_value_idr "1 koin = Rp1.000 di mock"
        jsonb settings "komisi, batas isi ulang"
    }
    users {
        uuid id PK
        uuid school_id FK
        text name
        text identifier "NIS atau NIP"
        text class_or_title "X-1, Guru BK"
        text avatar_url
        enum status "active, suspended"
    }
    user_roles {
        uuid user_id FK
        enum role "buyer, booth_staff, driver, admin, guardian"
    }
    booths {
        uuid id PK
        uuid school_id FK
        text name
        enum kind "food, drink"
        text icon "ikon Lucide, sama di web dan mobile"
        text tagline
        text location
        text photo_url
        time opens_at
        time closes_at
        enum status "pending, active, paused, suspended"
    }
    booth_members {
        uuid booth_id FK
        uuid user_id FK
        enum role "owner, staff"
    }
    menu_items {
        uuid id PK
        uuid booth_id FK
        text name
        text description
        int price_coins
        text photo_url
        text_array allergens "kacang, susu, telur, seafood"
        text_array tags "pedas, best seller"
        int daily_stock "null = tak terbatas"
        bool is_available
    }
    break_slots {
        uuid id PK
        uuid school_id FK
        text name "Istirahat 1"
        time starts_at
        time ends_at
        int order_cutoff_minutes
    }
    booth_slot_capacities {
        uuid booth_id FK
        uuid break_slot_id FK
        int max_orders
    }
    delivery_points {
        uuid id PK
        uuid school_id FK
        text name "Kelas X-1"
        text zone "Gedung A lt 2"
        int sort_order
    }
    checkouts {
        uuid id PK
        uuid buyer_id FK
        int total_coins
        timestamptz created_at
    }
    orders {
        uuid id PK
        uuid school_id FK
        uuid checkout_id FK
        uuid booth_id FK
        uuid buyer_id FK
        uuid break_slot_id FK
        date service_date
        enum fulfillment "pickup, delivery"
        uuid delivery_point_id FK
        text pickup_code "4 karakter"
        enum status "lihat mesin status"
        int subtotal_coins
        int delivery_fee_coins
        uuid hold_transaction_id FK
        timestamptz created_at
    }
    order_items {
        uuid id PK
        uuid order_id FK
        uuid menu_item_id FK
        text name_snapshot
        int price_snapshot
        int qty
        text note
    }
    order_events {
        uuid id PK
        uuid order_id FK
        enum from_status
        enum to_status
        uuid actor_id FK
        text reason
        timestamptz at
    }
    driver_applications {
        uuid id PK
        uuid user_id FK
        jsonb available_slots
        text photo_url
        enum status "submitted, approved, rejected"
        uuid reviewed_by FK
        text reject_reason
        timestamptz reviewed_at
    }
    driver_profiles {
        uuid user_id PK
        bool is_online
        timestamptz last_seen_at
        int completed_count
    }
    deliveries {
        uuid id PK
        uuid order_id UK
        uuid driver_id FK
        enum status "assigned, picked_up, arrived, delivered, cancelled"
        text handover_code
        int commission_coins
        timestamptz assigned_at
        timestamptz delivered_at
    }
    wallets {
        uuid id PK
        uuid school_id FK
        enum owner_type "user, booth, school_escrow, school_cash"
        uuid owner_id
    }
    ledger_transactions {
        uuid id PK
        enum kind "topup, order_hold, order_settle, order_refund, reversal"
        text ref_type
        uuid ref_id
        uuid created_by FK
        timestamptz created_at
    }
    ledger_entries {
        uuid id PK
        uuid transaction_id FK
        uuid wallet_id FK
        int amount_coins "bertanda, jumlah per transaksi = 0"
        timestamptz created_at
    }
    topup_requests {
        uuid id PK
        uuid user_id FK
        int amount_coins
        text reference_code UK
        text proof_url
        enum status "awaiting_payment, pending_review, approved, rejected, expired"
        uuid reviewed_by FK
        text reject_reason
        uuid transaction_id FK
    }
    guardian_links {
        uuid guardian_id FK
        uuid student_id FK
        int daily_limit_coins
        text_array blocked_tags
    }
    notifications {
        uuid id PK
        uuid user_id FK
        text type
        jsonb payload
        timestamptz read_at
    }
```

## 2. Mesin status pesanan

```mermaid
stateDiagram-v2
    [*] --> paid: bayar (koin ditahan)
    paid --> accepted: booth terima
    paid --> rejected: booth tolak
    paid --> expired: lewat batas slot
    paid --> cancelled: pembeli batal (sebelum diterima)
    accepted --> preparing
    preparing --> ready
    ready --> completed: pickup, kode ambil cocok
    ready --> awaiting_driver: delivery
    awaiting_driver --> picked_up: driver ambil
    picked_up --> arrived
    arrived --> completed: kode serah cocok
    rejected --> [*]: koin kembali
    expired --> [*]: koin kembali
    cancelled --> [*]: koin kembali
    completed --> [*]: koin cair ke booth dan driver
```

Status `created` tidak disimpan: pesanan baru ada setelah koin berhasil ditahan, sehingga tidak ada pesanan "menggantung".

## 3. Aturan integritas

| Aturan | Cara dijaga |
|---|---|
| Saldo tidak pernah diedit | Saldo = `sum(amount_coins)` per `wallet_id`, tampilan `wallet_balances`. Tidak ada kolom saldo |
| Setiap transaksi seimbang | Pemicu: `sum(amount_coins) = 0` per `transaction_id` (double-entry) |
| Koin ditahan | Bayar: pembeli -X, `school_escrow` +X (X = subtotal + ongkir). Selesai: escrow -X, booth +subtotal, driver +ongkir. Batal: escrow -X, pembeli +X |
| Isi ulang | `school_cash` -N, pembeli +N. Saldo kas sekolah negatif = jumlah koin yang beredar, dan jumlah semua dompet selalu 0 |
| Ongkir = komisi driver | maks(2 koin, 10% subtotal dibulatkan ke atas), dibayar pembeli, dicairkan ke driver saat Selesai |
| Saldo tidak negatif | Pemicu tertunda yang sama memeriksa dompet pengguna dan booth tidak di bawah nol |
| Status tidak melompat | Pemicu `orders_transition` mencerminkan mesin status di `packages/domain` |
| Riwayat tambah-saja | `ledger_entries`, `ledger_transactions`, `order_events`, `audit_logs` tidak bisa di-UPDATE atau DELETE, bahkan oleh admin |
| Satu pesanan satu booth | `orders.booth_id` wajib; keranjang lintas booth jadi beberapa `orders` di satu `checkout` |
| Kapasitas slot | Hitung pesanan aktif per (`booth_id`, `break_slot_id`, `service_date`) dengan kunci baris di `booth_slot_capacities` |
| Harga terkunci | `order_items.price_snapshot` dan `name_snapshot` |
| Satu antar per pesanan | `deliveries.order_id` unik |
| Isolasi sekolah | RLS: `school_id = current_setting('app.school_id')` pada semua tabel bersekolah |
| Isolasi dalam sekolah | RLS tambahan: pembeli hanya melihat dompet dan pesanannya, staf booth hanya booth-nya, driver hanya tugas yang menunggu driver dan yang ia bawa, admin semuanya |

## 4. Tampilan turunan

- `wallet_balances(wallet_id, balance_coins)`
- `booth_daily_sales(booth_id, service_date, orders, gross_coins)`
- `slot_load_on(date)` (fungsi `SECURITY DEFINER`): `booth_id, break_slot_id, active_orders, max_orders` untuk indikator "hampir penuh". Pembeli butuh beban semua booth tanpa boleh melihat pesanan orang lain, jadi yang keluar hanya hitungan
- `student_daily_spend(student_id, date, spent_coins)` untuk batas harian orang tua *(fase 2)*
