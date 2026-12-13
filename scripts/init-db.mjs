import dotenv from 'dotenv';
import { neon } from '@neondatabase/serverless';

dotenv.config({ path: '.env.local' });

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL is missing in .env.local');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

async function init() {
  console.log('⏳ Connecting to Neon PostgreSQL and initializing schema...');

  await sql`CREATE SEQUENCE IF NOT EXISTS ticket_code_seq START WITH 1500 INCREMENT BY 1`;

  await sql`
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
    )
  `;

  await sql`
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
    )
  `;

  await sql`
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
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS lottery_winners (
      id BIGSERIAL PRIMARY KEY,
      lottery_id BIGINT NOT NULL REFERENCES lotteries(id) ON DELETE CASCADE,
      rank_label TEXT NOT NULL,
      prize_title TEXT NOT NULL,
      ticket_code TEXT NOT NULL,
      winner_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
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
    )
  `;

  await sql`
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
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS tickets (
      id BIGSERIAL PRIMARY KEY,
      lottery_id BIGINT NOT NULL REFERENCES lotteries(id) ON DELETE CASCADE,
      order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      ticket_code TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (lottery_id, ticket_code)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS faqs (
      id BIGSERIAL PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 1,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_orders_lottery ON orders(lottery_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tickets_lottery ON tickets(lottery_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tickets_phone ON tickets(phone)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tickets_code ON tickets(ticket_code)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_prizes_lottery ON prizes(lottery_id)`;

  // Seed default Site Settings if empty
  await sql`
    INSERT INTO site_settings (id) VALUES (1)
    ON CONFLICT (id) DO NOTHING
  `;

  // Seed starter Lottery if none exist
  const existingLotteries = await sql`SELECT COUNT(*)::int AS count FROM lotteries`;
  if (existingLotteries[0].count === 0) {
    const inserted = await sql`
      INSERT INTO lotteries (
        title, subtitle, description, ticket_prefix, start_number, end_number, next_number,
        ticket_price, target_tickets, draw_date, draw_location, status, is_featured
      ) VALUES (
        'የምስራች ሎቶሪ',
        'በበረከት ይሳተፉ — የግቢ ጉባኤውን አገልግሎት ያጠናክሩ',
        'ሙሉ ገቢው ለግቢ ጉባኤ መንፈሳዊ አገልግሎት የሚውል ይሆናል!',
        '',
        1500,
        NULL,
        1500,
        150,
        3000,
        '2027-01-06T17:30:00Z',
        'እንዳ ኢየሱስ ግቢ ጉባኤ',
        'ACTIVE',
        TRUE
      )
      RETURNING id
    `;
    const lotteryId = inserted[0].id;

    await sql`
      INSERT INTO prizes (lottery_id, rank_label, title, description, winner_count, image_url, sort_order) VALUES
      (${lotteryId}, '1ኛ ዕጣ', 'HP EliteBook ላፕቶፕ', '10th Generation • Intel® Core™ i7 • 16 GB RAM • 512 GB SSD', 1, '/pc.png', 1),
      (${lotteryId}, '2ኛ ዕጣ', 'የመዝሙር ክራር (ዘመናዊ የዝምሬ ክራር)', 'ጥራት ያለው የመዝሙር እና የባህል ክራር', 1, '/ክራር.png', 2),
      (${lotteryId}, '3ኛ ዕጣ', 'መዝሙረ ዳዊት እና ነጠላ', 'የግዕዝ መዝሙረ ዳዊት ከጥራት ባለው ነጠላ ጋር', 1, '/ነጠላ.png|/ዳዊት.png', 3),
      (${lotteryId}, '4ኛ ዕጣ', 'የጽልመቱ ጥላ (መጽሐፍ)', 'በወንድም እፎይ የተጻፈ መጽሐፍ', 1, '/የጽልመቱ ጥላ.png', 4),
      (${lotteryId}, '5ኛ ዕጣ', 'ቅዱስ ጳውሎስ (መጽሐፍ)', 'በዲያቆን አቤል ካሣሁን የተዘጋጀ መጽሐፍ', 1, '/ቅዱስ ጳውሎስ.png', 5)
    `;
  }

  // Seed starter Payment Accounts if none exist
  const existingAccounts = await sql`SELECT COUNT(*)::int AS count FROM payment_accounts`;
  if (existingAccounts[0].count === 0) {
    await sql`
      INSERT INTO payment_accounts (provider_name, account_type, account_number, account_holder, instructions, sort_order) VALUES
      ('የኢትዮጵያ ንግድ ባንክ (CBE)', 'BANK', '1000000000000', 'እንዳ ኢየሱስ ግቢ ጉባኤ', 'ከAdmin ገጽ ትክክለኛውን የባንክ ቁጥር ይቀይሩ', 1),
      ('ቴሌብር (Telebirr)', 'TELEBIRR', '0914000000', 'እንዳ ኢየሱስ ግቢ ጉባኤ', 'ከAdmin ገጽ ትክክለኛውን የቴሌብር ቁጥር ይቀይሩ', 2)
    `;
  }

  // Seed starter FAQs if none exist
  const existingFaqs = await sql`SELECT COUNT(*)::int AS count FROM faqs`;
  if (existingFaqs[0].count === 0) {
    await sql`
      INSERT INTO faqs (question, answer, sort_order) VALUES
      ('ትኬት እንዴት መግዛት እችላለሁ?', 'የሚፈልጉትን የትኬት ብዛት ይምረጡ፣ ከተዘረዘሩት የባንክ ወይም የቴሌብር አካውንቶች በአንዱ ገንዘቡን ይላኩ እና የደረሰኙን ፎቶ (Screenshot) በዌብሳይቱ ላይ ያስገቡ። ኮሚቴው እንዳረጋገጠ ዲጂታል ትኬትዎን ወዲያውኑ ማውረድ ይችላሉ።', 1),
      ('ትኬቴ መጽደቁን እንዴት አውቃለሁ?', 'በዌብሳይቱ ላይ "ትኬቴን አረጋግጥ" በሚለው ክፍል ስልክ ቁጥርዎን በማስገባት የትኬትዎን ሁኔታ ማየት እና የQR Code ዲጂታል ትኬትዎን ወደ ስልክዎ Download ማድረግ ይችላሉ።', 2),
      ('ዕጣው እንዴት እና መቼ ይወጣል?', 'ዕጣው በዋናው ገጽ ላይ በተጠቀሰው ቀን እና ሰዓት በግልጽ በታዛቢዎች ፊት እና በቀጥታ ስርጭት ይወጣል። አሸናፊ ቁጥሮችም በዚህ ዌብሳይት ላይ ይለጠፋሉ።', 3)
    `;
  }

  console.log('✅ Database schema and starter data initialized successfully!');
  console.log('👉 Next step: Run "npm run dev" and open http://localhost:3000/admin (Default password in .env.local: admin1234)');
}

init().catch((err) => {
  console.error('❌ Database initialization failed:', err);
  process.exit(1);
});
