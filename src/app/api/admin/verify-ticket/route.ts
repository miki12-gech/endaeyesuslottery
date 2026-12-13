import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated, signTicketStamp, verifyTicketStamp } from '@/lib/auth';
import { normalizeEthiopianPhone, sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

function parseQrInput(rawQ: string, rawSig: string): { query: string; sig: string } {
  const trimmedQ = rawQ.trim();
  let query = trimmedQ;
  let sig = rawSig.trim();

  if (trimmedQ.includes('?')) {
    try {
      const parsed = new URL(trimmedQ.startsWith('http') ? trimmedQ : `https://local.test/${trimmedQ.replace(/^\/+/, '')}`);
      const urlQ = parsed.searchParams.get('q');
      const urlSig = parsed.searchParams.get('sig');
      if (urlQ) query = urlQ.trim();
      if (urlSig && !sig) sig = urlSig.trim();
    } catch {
      // keep raw string
    }
  }

  return { query, sig };
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const rawQ = req.nextUrl.searchParams.get('q') || '';
    const rawSig = req.nextUrl.searchParams.get('sig') || '';
    const { query, sig } = parseQrInput(rawQ, rawSig);

    if (!query) {
      return NextResponse.json({ tickets: [], parsedQuery: '', hasSig: Boolean(sig) });
    }

    const normalizedPhone = normalizeEthiopianPhone(query);
    const upperCode = query.toUpperCase();

    const [ticketsRows, prizesRows, winnersRows] = await Promise.all([
      normalizedPhone
        ? sql`
            SELECT t.id, t.lottery_id, t.order_id, t.ticket_code, t.buyer_name, t.phone, t.created_at,
                   l.title AS lottery_title, l.ticket_price, l.draw_date, l.draw_location,
                   o.status AS order_status, o.payment_method, o.transaction_ref,
                   o.source AS order_source, o.reviewed_by, o.total_amount, o.ticket_count
            FROM tickets t
            JOIN lotteries l ON l.id = t.lottery_id
            JOIN orders o ON o.id = t.order_id
            WHERE t.phone = ${normalizedPhone}
            ORDER BY t.id DESC
            LIMIT 50
          `
        : sql`
            SELECT t.id, t.lottery_id, t.order_id, t.ticket_code, t.buyer_name, t.phone, t.created_at,
                   l.title AS lottery_title, l.ticket_price, l.draw_date, l.draw_location,
                   o.status AS order_status, o.payment_method, o.transaction_ref,
                   o.source AS order_source, o.reviewed_by, o.total_amount, o.ticket_count
            FROM tickets t
            JOIN lotteries l ON l.id = t.lottery_id
            JOIN orders o ON o.id = t.order_id
            WHERE UPPER(t.ticket_code) = ${upperCode}
            ORDER BY t.id DESC
          `,
      sql`SELECT * FROM prizes ORDER BY sort_order ASC, id ASC`,
      sql`SELECT lottery_id, rank_label, prize_title, UPPER(ticket_code) AS ticket_code FROM lottery_winners`,
    ]);

    const tickets = ticketsRows.map((t) => {
      const lid = Number(t.lottery_id);
      const code = String(t.ticket_code);
      const phone = String(t.phone);
      const winMatch = winnersRows.find(
        (w) => Number(w.lottery_id) === lid && String(w.ticket_code) === code.toUpperCase()
      );

      return {
        id: Number(t.id),
        lottery_id: lid,
        order_id: Number(t.order_id),
        ticket_code: code,
        buyer_name: String(t.buyer_name),
        phone,
        created_at: String(t.created_at),
        lottery_title: String(t.lottery_title),
        ticket_price: Number(t.ticket_price || 0),
        draw_date: String(t.draw_date),
        draw_location: String(t.draw_location || ''),
        order_status: String(t.order_status),
        payment_method: String(t.payment_method || ''),
        transaction_ref: t.transaction_ref ? String(t.transaction_ref) : null,
        order_source: String(t.order_source || 'ONLINE'),
        reviewed_by: t.reviewed_by ? String(t.reviewed_by) : null,
        total_amount: Number(t.total_amount || 0),
        ticket_count: Number(t.ticket_count || 1),
        qr_sig: signTicketStamp(lid, code, phone),
        stamp_valid: sig ? verifyTicketStamp(lid, code, phone, sig) : null,
        winner: winMatch
          ? { rank_label: String(winMatch.rank_label), prize_title: String(winMatch.prize_title) }
          : null,
        prizes: prizesRows
          .filter((p) => Number(p.lottery_id) === lid)
          .map((p) => ({
            ...p,
            id: Number(p.id),
            lottery_id: Number(p.lottery_id),
            winner_count: Number(p.winner_count),
          })),
      };
    });

    return NextResponse.json({
      tickets,
      parsedQuery: query,
      hasSig: Boolean(sig),
    });
  } catch (error) {
    console.error('GET /api/admin/verify-ticket error:', error);
    return NextResponse.json({ error: 'ትኬቱን ማረጋገጥ አልተቻለም።' }, { status: 500 });
  }
}
