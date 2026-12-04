import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const lotteryId = Number(req.nextUrl.searchParams.get('lotteryId'));
  const rows = lotteryId
    ? await sql`
        SELECT t.ticket_code, t.buyer_name, t.phone, l.title AS lottery_title, t.created_at
        FROM tickets t
        JOIN lotteries l ON l.id = t.lottery_id
        WHERE t.lottery_id = ${lotteryId}
        ORDER BY t.id ASC
      `
    : await sql`
        SELECT t.ticket_code, t.buyer_name, t.phone, l.title AS lottery_title, t.created_at
        FROM tickets t
        JOIN lotteries l ON l.id = t.lottery_id
        ORDER BY t.id ASC
      `;

  const csvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Ticket Code', 'Buyer Name', 'Phone', 'Lottery', 'Issued At'].map(csvCell).join(','),
    ...rows.map((r) =>
      [r.ticket_code, r.buyer_name, r.phone, r.lottery_title, r.created_at].map(csvCell).join(',')
    ),
  ];

  // UTF-8 BOM so Excel displays Amharic properly!
  const csvContent = '\uFEFF' + lines.join('\n');

  return new NextResponse(csvContent, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="enda-eyesus-tickets-${lotteryId || 'all'}.csv"`,
    },
  });
}
