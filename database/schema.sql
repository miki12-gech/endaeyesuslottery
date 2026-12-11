-- Enda Eyesus Gibi Gubae Permanent Multi-Lottery CMS Schema (PostgreSQL / Neon)

CREATE SEQUENCE IF NOT EXISTS ticket_code_seq START WITH 1001 INCREMENT BY 1;

-- 1. Global Site Settings (100% editable by Admin)
CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  org_name TEXT NOT NULL DEFAULT 'እንዳ ኢየሱስ ግቢ ጉባኤ',
  org_subtitle TEXT NOT NULL DEFAULT '',
  hero_tagline TEXT NOT NULL DEFAULT 'በበረከት ይሳተፉ — የግቢ ጉባኤውን መንፈሳዊ አገልግሎት ይደግፉ',
  about_text TEXT NOT NULL DEFAULT 'የሚሰበሰበው ገቢ ለግቢ ጉባኤው መንፈሳዊ አገልግሎት ማስፋፊያ፣ ለተማሪዎች ድጋፍ እና ለቤተ መጻሕፍት ማጠናከሪያ ይውላል።',
  support_phone_1 TEXT NOT NULL DEFAULT '0914000000',
  support_phone_2 TEXT NOT NULL DEFAULT '',
  telegram_channel_url TEXT NOT NULL DEFAULT 'https://t.me/endaeyesuslottery_bot',
  telegram_support_username TEXT NOT NULL DEFAULT 'endaeyesuslottery_bot',
  telegram_admin_chat_id TEXT NOT NULL DEFAULT '',
  location_text TEXT NOT NULL DEFAULT 'መቐለ ዩኒቨርሲቲ፣ እንዳ ኢየሱስ ካምፓስ',
  admin_password_hash TEXT,
  theme_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Lotteries (Create, Rename, Edit, Archive, Delete unlimited lotteries)
CREATE TABLE IF NOT EXISTS lotteries (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  ticket_prefix TEXT NOT NULL DEFAULT '',
  start_number INTEGER,
  end_number INTEGER,
  next_number INTEGER,
  ticket_price INTEGER NOT NULL DEFAULT 100 CHECK (ticket_price > 0),
  target_tickets INTEGER NOT NULL DEFAULT 5000 CHECK (target_tickets > 0),
  draw_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  draw_location TEXT NOT NULL DEFAULT 'እንዳ ኢየሱስ ግቢ ጉባኤ አዳራሽ',
  livestream_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DRAFT', 'COMPLETED', 'ARCHIVED')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Prizes per Lottery
CREATE TABLE IF NOT EXISTS prizes (
  id BIGSERIAL PRIMARY KEY,
  lottery_id BIGINT NOT NULL REFERENCES lotteries(id) ON DELETE CASCADE,
  rank_label TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  winner_count INTEGER NOT NULL DEFAULT 1 CHECK (winner_count > 0),
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Winners per Lottery (Published by Admin on Draw Day)
CREATE TABLE IF NOT EXISTS lottery_winners (
  id BIGSERIAL PRIMARY KEY,
  lottery_id BIGINT NOT NULL REFERENCES lotteries(id) ON DELETE CASCADE,
  rank_label TEXT NOT NULL,
  prize_title TEXT NOT NULL,
  ticket_code TEXT NOT NULL,
  winner_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Payment Accounts (CBE, Telebirr, Abyssinia, etc. managed by Admin)
CREATE TABLE IF NOT EXISTS payment_accounts (
  id BIGSERIAL PRIMARY KEY,
  provider_name TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'BANK' CHECK (account_type IN ('BANK', 'TELEBIRR', 'MOBILE_MONEY')),
  account_number TEXT NOT NULL,
  account_holder TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Orders (Online receipt submissions & offline manual entries)
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  lottery_id BIGINT NOT NULL REFERENCES lotteries(id) ON DELETE CASCADE,
  buyer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  ticket_count INTEGER NOT NULL CHECK (ticket_count > 0 AND ticket_count <= 200),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  payment_method TEXT NOT NULL,
  transaction_ref TEXT UNIQUE,
  telegram_file_id TEXT,
  telegram_message_id BIGINT,
  receipt_fallback_data TEXT,
  source TEXT NOT NULL DEFAULT 'ONLINE' CHECK (source IN ('ONLINE', 'OFFLINE_ADMIN')),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  reviewed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- 7. Approved Tickets
CREATE TABLE IF NOT EXISTS tickets (
  id BIGSERIAL PRIMARY KEY,
  lottery_id BIGINT NOT NULL REFERENCES lotteries(id) ON DELETE CASCADE,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  ticket_code TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lottery_id, ticket_code)
);

-- 8. FAQs (Managed by Admin)
CREATE TABLE IF NOT EXISTS faqs (
  id BIGSERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_lottery ON orders(lottery_id);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_tickets_lottery ON tickets(lottery_id);
CREATE INDEX IF NOT EXISTS idx_tickets_phone ON tickets(phone);
CREATE INDEX IF NOT EXISTS idx_tickets_code ON tickets(ticket_code);
CREATE INDEX IF NOT EXISTS idx_prizes_lottery ON prizes(lottery_id);
