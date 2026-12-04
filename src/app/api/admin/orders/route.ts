import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql, normalizeEthiopianPhone } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const lotteryId = Number(body.lottery_id);
    const buyerName = String(body.buyer_name || '').trim();
    const phone = normalizeEthiopianPhone(String(body.phone || '').trim());
    const ticketCount = Math.max(1, Math.min(200, Number(body.ticket_count || 1)));
    const paymentMethod = String(body.payment_method || 'በአካል / ጥሬ ገንዘብ').trim();

    if (!lotteryId || !buyerName || !phone) {
      return NextResponse.json({ error: 'ሎተሪ፣ ስም እና ትክክለኛ ስልክ ቁጥር ያስፈልጋል።' }, { status: 400 });
    }

    const lotteryRows = await sql`SELECT ticket_price, ticket_prefix FROM lotteries WHERE id = ${lotteryId}`;
    if (!lotteryRows[0]) {
      return NextResponse.json({ error: 'ሎተሪው አልተገኘም።' }, { status: 404 });
    }

    const totalAmount = ticketCount * Number(lotteryRows[0].ticket_price);
    const prefix =
      String(lotteryRows[0].ticket_prefix || 'EE')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '') || 'EE';

    const orderRows = await sql`
      INSERT INTO orders (
        lottery_id, buyer_name, phone, ticket_count, total_amount,
        payment_method, source, status, reviewed_by, reviewed_at
      )
      VALUES (
        ${lotteryId}, ${buyerName}, ${phone}, ${ticketCount}, ${totalAmount},
        ${paymentMethod}, 'OFFLINE_ADMIN', 'APPROVED', 'Admin Panel', NOW()
      )
      RETURNING id
    `;

    const orderId = Number(orderRows[0].id);

    const tickets = await sql`
      INSERT INTO tickets (lottery_id, order_id, ticket_code, buyer_name, phone)
      SELECT
        ${lotteryId},
        ${orderId},
        ${prefix} || '-' || nextval('ticket_code_seq')::text,
        ${buyerName},
        ${phone}
      FROM generate_series(1, ${ticketCount})
      RETURNING ticket_code
    `;

    return NextResponse.json({
      success: true,
      orderId,
      codes: tickets.map((t) => String(t.ticket_code)),
    });
  } catch (error) {
    console.error('POST /api/admin/orders error:', error);
    return NextResponse.json({ error: 'የወረቀት ትኬት መመዝገብ አልተቻለም።' }, { status: 500 });
  }
}
