import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [settingsRows, lotteriesRows, prizesRows, winnersRows, accountsRows, faqsRows] =
      await Promise.all([
        sql`
          SELECT id, org_name, org_subtitle, hero_tagline, about_text,
                 support_phone_1, support_phone_2, telegram_channel_url,
                 telegram_support_username, location_text
          FROM site_settings
          WHERE id = 1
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

    const lotteries = lotteriesRows.map((l) => ({
      ...l,
      id: Number(l.id),
      ticket_price: Number(l.ticket_price),
      target_tickets: Number(l.target_tickets),
      sold_count: Number(l.sold_count || 0),
      prizes: prizesRows
        .filter((p) => Number(p.lottery_id) === Number(l.id))
        .map((p) => ({ ...p, id: Number(p.id), lottery_id: Number(p.lottery_id) })),
      winners: winnersRows
        .filter((w) => Number(w.lottery_id) === Number(l.id))
        .map((w) => ({ ...w, id: Number(w.id), lottery_id: Number(w.lottery_id) })),
    }));

    return NextResponse.json({
      settings: settingsRows[0] || null,
      lotteries,
      accounts: accountsRows.map((a) => ({ ...a, id: Number(a.id) })),
      faqs: faqsRows.map((f) => ({ ...f, id: Number(f.id) })),
    });
  } catch (error) {
    console.error('GET /api/public/bootstrap error:', error);
    return NextResponse.json(
      { error: 'Database not initialized yet. Run npm run db:init first.' },
      { status: 500 }
    );
  }
}
