import { sql } from '@/lib/db';
import { FaqItem, Lottery, PaymentAccount, SiteSettings } from '@/lib/types';
import PublicLotteryApp from '@/components/PublicLotteryApp';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  org_name: 'እንዳ ኢየሱስ ግቢ ጉባኤ',
  org_subtitle: '',
  hero_tagline: 'በበረከት ይሳተፉ — የግቢ ጉባኤውን መንፈሳዊ አገልግሎት ይደግፉ',
  about_text: 'እባክዎ መጀመሪያ በTerminal ውስጥ "npm run db:init" በማስኬድ ዳታቤዙን ያስጀምሩ።',
  support_phone_1: '',
  support_phone_2: '',
  telegram_channel_url: 'https://t.me/endaeyesuslottery_bot',
  telegram_support_username: 'endaeyesuslottery_bot',
  telegram_admin_chat_id: '',
  location_text: 'መቐለ ዩኒቨርሲቲ፣ እንዳ ኢየሱስ ካምፓስ',
};

export default async function HomePage() {
  let settings: SiteSettings = DEFAULT_SETTINGS;
  let lotteries: Lottery[] = [];
  let accounts: PaymentAccount[] = [];
  let faqs: FaqItem[] = [];
  let dbError = false;

  try {
    const [settingsRows, lotteriesRows, prizesRows, winnersRows, accountsRows, faqsRows] =
      await Promise.all([
        sql`
          SELECT id, org_name, org_subtitle, hero_tagline, about_text,
                 support_phone_1, support_phone_2, telegram_channel_url,
                 telegram_support_username, telegram_admin_chat_id, location_text, theme_config
          FROM site_settings WHERE id = 1
        `,
        sql`
          SELECT l.*,
                 COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE t.lottery_id = l.id), 0) AS sold_count
          FROM lotteries l
          WHERE l.status IN ('ACTIVE', 'COMPLETED')
          ORDER BY l.is_featured DESC, (l.status = 'ACTIVE') DESC, l.id DESC
        `,
        sql`SELECT * FROM prizes ORDER BY sort_order ASC, id ASC`,
        sql`SELECT * FROM lottery_winners ORDER BY id ASC`,
        sql`SELECT * FROM payment_accounts WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC`,
        sql`SELECT * FROM faqs WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC`,
      ]);

    if (settingsRows[0]) {
      settings = settingsRows[0] as unknown as SiteSettings;
    }

    lotteries = lotteriesRows.map((l) => ({
      ...(l as unknown as Lottery),
      id: Number(l.id),
      ticket_price: Number(l.ticket_price),
      target_tickets: Number(l.target_tickets),
      sold_count: Number(l.sold_count || 0),
      draw_date: new Date(String(l.draw_date)).toISOString(),
      prizes: prizesRows
        .filter((p) => Number(p.lottery_id) === Number(l.id))
        .map((p) => ({ ...(p as unknown as Lottery['prizes'] extends (infer U)[] | undefined ? U : never), id: Number(p.id), lottery_id: Number(p.lottery_id), winner_count: Number(p.winner_count) })),
      winners: winnersRows
        .filter((w) => Number(w.lottery_id) === Number(l.id))
        .map((w) => ({ ...(w as unknown as Lottery['winners'] extends (infer U)[] | undefined ? U : never), id: Number(w.id), lottery_id: Number(w.lottery_id) })),
    }));

    accounts = accountsRows.map((a) => ({ ...(a as unknown as PaymentAccount), id: Number(a.id) }));
    faqs = faqsRows.map((f) => ({ ...(f as unknown as FaqItem), id: Number(f.id) }));
  } catch (err) {
    console.error('HomePage DB load error:', err);
    dbError = true;
  }

  if (dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-parchment">
        <div className="max-w-lg bg-white rounded-3xl shadow-xl border border-gold/40 p-8 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-navy">ዳታቤዙ ገና አልተጀመረም</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            በAntigravity IDE Terminal ውስጥ የሚከተለውን ትዕዛዝ አንድ ጊዜ Run ያድርጉና ገጹን Refresh ያድርጉ፦
          </p>
          <pre className="bg-navy text-gold-light p-4 rounded-xl text-sm font-mono">npm run db:init</pre>
        </div>
      </div>
    );
  }

  return (
    <PublicLotteryApp
      settings={settings}
      lotteries={lotteries}
      accounts={accounts}
      faqs={faqs}
    />
  );
}
