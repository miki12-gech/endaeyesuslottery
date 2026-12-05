import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [settingsRows, lotteriesRows, prizesRows, winnersRows, accountsRows, ordersRows, ticketsRows, faqsRows] =
      await Promise.all([
        sql`
          SELECT id, org_name, org_subtitle, hero_tagline, about_text,
                 support_phone_1, support_phone_2, telegram_channel_url,
                 telegram_support_username, telegram_admin_chat_id, location_text, theme_config, updated_at
          FROM site_settings WHERE id = 1
        `,
        sql`
          SELECT l.*,
                 COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE t.lottery_id = l.id), 0) AS sold_count,
                 COALESCE((SELECT COUNT(*)::int FROM orders o WHERE o.lottery_id = l.id AND o.status = 'PENDING'), 0) AS pending_count,
                 COALESCE((SELECT SUM(o.total_amount)::int FROM orders o WHERE o.lottery_id = l.id AND o.status = 'APPROVED'), 0) AS revenue
          FROM lotteries l
          ORDER BY l.is_featured DESC, l.id DESC
        `,
        sql`SELECT * FROM prizes ORDER BY sort_order ASC, id ASC`,
        sql`SELECT * FROM lottery_winners ORDER BY id ASC`,
        sql`SELECT * FROM payment_accounts ORDER BY sort_order ASC, id ASC`,
        sql`
          SELECT o.id, o.lottery_id, l.title AS lottery_title, o.buyer_name, o.phone,
                 o.ticket_count, o.total_amount, o.payment_method, o.transaction_ref,
                 o.telegram_file_id, o.telegram_message_id,
                 (o.telegram_file_id IS NOT NULL OR o.receipt_fallback_data IS NOT NULL) AS has_receipt,
                 o.source, o.status, o.reviewed_by, o.created_at, o.reviewed_at
          FROM orders o
          JOIN lotteries l ON l.id = o.lottery_id
          ORDER BY o.id DESC
          LIMIT 300
        `,
        sql`SELECT order_id, ticket_code FROM tickets ORDER BY id ASC`,
        sql`SELECT * FROM faqs ORDER BY sort_order ASC, id ASC`,
      ]);

    const ticketMap = new Map<number, string[]>();
    for (const t of ticketsRows) {
      const oid = Number(t.order_id);
      const list = ticketMap.get(oid) || [];
      list.push(String(t.ticket_code));
      ticketMap.set(oid, list);
    }

    const lotteries = lotteriesRows.map((l) => ({
      ...l,
      id: Number(l.id),
      ticket_price: Number(l.ticket_price),
      target_tickets: Number(l.target_tickets),
      sold_count: Number(l.sold_count || 0),
      pending_count: Number(l.pending_count || 0),
      revenue: Number(l.revenue || 0),
      status: String(l.status),
      prizes: prizesRows
        .filter((p) => Number(p.lottery_id) === Number(l.id))
        .map((p) => ({ ...p, id: Number(p.id), lottery_id: Number(p.lottery_id) })),
      winners: winnersRows
        .filter((w) => Number(w.lottery_id) === Number(l.id))
        .map((w) => ({ ...w, id: Number(w.id), lottery_id: Number(w.lottery_id) })),
    }));

    const orders = ordersRows.map((o) => ({
      ...o,
      id: Number(o.id),
      lottery_id: Number(o.lottery_id),
      ticket_count: Number(o.ticket_count),
      total_amount: Number(o.total_amount),
      status: String(o.status),
      ticket_codes: ticketMap.get(Number(o.id)) || [],
    }));

    const stats = {
      totalRevenue: lotteries.reduce((acc, l) => acc + (l.revenue || 0), 0),
      totalTicketsSold: lotteries.reduce((acc, l) => acc + (l.sold_count || 0), 0),
      pendingOrders: orders.filter((o) => o.status === 'PENDING').length,
      activeLotteries: lotteries.filter((l) => l.status === 'ACTIVE').length,
    };

    return NextResponse.json({
      settings: settingsRows[0] || null,
      lotteries,
      accounts: accountsRows.map((a) => ({ ...a, id: Number(a.id) })),
      orders,
      faqs: faqsRows.map((f) => ({ ...f, id: Number(f.id) })),
      stats,
    });
  } catch (error) {
    console.error('GET /api/admin/dashboard error:', error);
    return NextResponse.json({ error: 'Failed to load admin data' }, { status: 500 });
  }
}
