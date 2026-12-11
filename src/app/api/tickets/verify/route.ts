import { NextRequest, NextResponse } from 'next/server';
import { sql, normalizeEthiopianPhone } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams.get('q')?.trim() || '';
    if (!query) {
      return NextResponse.json({ tickets: [], orders: [] });
    }

    const normalizedPhone = normalizeEthiopianPhone(query);
    if (normalizedPhone) {
      const [ticketsRows, orders, prizesRows] = await Promise.all([
        sql`
          SELECT t.id, t.lottery_id, t.ticket_code, t.buyer_name, t.phone, t.created_at,
                 l.title AS lottery_title, l.ticket_price, l.draw_date, l.draw_location
          FROM tickets t
          JOIN lotteries l ON l.id = t.lottery_id
          WHERE t.phone = ${normalizedPhone}
          ORDER BY t.id DESC
        `,
        sql`
          SELECT o.id, o.lottery_id, o.ticket_count, o.total_amount, o.payment_method,
                 o.status, o.created_at, l.title AS lottery_title
          FROM orders o
          JOIN lotteries l ON l.id = o.lottery_id
          WHERE o.phone = ${normalizedPhone}
          ORDER BY o.id DESC
          LIMIT 20
        `,
        sql`SELECT * FROM prizes ORDER BY sort_order ASC, id ASC`,
      ]);
      const tickets = ticketsRows.map((t) => ({
        ...t,
        ticket_price: Number(t.ticket_price || 0),
        prizes: prizesRows
          .filter((p) => Number(p.lottery_id) === Number(t.lottery_id))
          .map((p) => ({ ...p, id: Number(p.id), lottery_id: Number(p.lottery_id), winner_count: Number(p.winner_count) })),
      }));
      return NextResponse.json({ tickets, orders });
    }

    const upperCode = query.toUpperCase();
    const [ticketsRows, prizesRows] = await Promise.all([
      sql`
        SELECT t.id, t.lottery_id, t.ticket_code, t.buyer_name, t.phone, t.created_at,
               l.title AS lottery_title, l.ticket_price, l.draw_date, l.draw_location
        FROM tickets t
        JOIN lotteries l ON l.id = t.lottery_id
        WHERE UPPER(t.ticket_code) = ${upperCode}
      `,
      sql`SELECT * FROM prizes ORDER BY sort_order ASC, id ASC`,
    ]);
    const tickets = ticketsRows.map((t) => ({
      ...t,
      ticket_price: Number(t.ticket_price || 0),
      prizes: prizesRows
        .filter((p) => Number(p.lottery_id) === Number(t.lottery_id))
        .map((p) => ({ ...p, id: Number(p.id), lottery_id: Number(p.lottery_id), winner_count: Number(p.winner_count) })),
    }));
    return NextResponse.json({ tickets, orders: [] });
  } catch (error) {
    console.error('GET /api/tickets/verify error:', error);
    return NextResponse.json({ error: 'መረጃውን ማምጣት አልተቻለም።' }, { status: 500 });
  }
}
