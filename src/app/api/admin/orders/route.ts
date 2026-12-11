import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql, normalizeEthiopianPhone } from '@/lib/db';
import { issueTicketsForOrder } from '@/lib/order-actions';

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

    const issued = await issueTicketsForOrder({
      lotteryId,
      orderId,
      buyerName,
      phone,
      ticketCount,
    });

    if (!issued.ok) {
      await sql`DELETE FROM orders WHERE id = ${orderId}`;
      return NextResponse.json({ error: issued.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      orderId,
      codes: issued.codes,
    });
  } catch (error) {
    console.error('POST /api/admin/orders error:', error);
    return NextResponse.json({ error: 'የወረቀት ትኬት መመዝገብ አልተቻለም።' }, { status: 500 });
  }
}
