import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';
import { approveOrderAtomic, rejectOrderAtomic } from '@/lib/order-actions';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest, context: { params: { id: string } }) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const orderId = Number(context.params.id);
  if (!orderId) return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 });

  const body = await req.json();
  const action = String(body.action || '');

  if (action === 'approve') {
    const result = await approveOrderAtomic(orderId, 'Admin Panel');
    if (result.alreadyProcessed) {
      return NextResponse.json({ error: 'ይህ ትዕዛዝ ቀድሞውኑ ተስተናግዷል።' }, { status: 409 });
    }
    return NextResponse.json({ success: true, codes: result.codes });
  }

  if (action === 'reject') {
    const result = await rejectOrderAtomic(orderId, 'Admin Panel');
    if (result.alreadyProcessed) {
      return NextResponse.json({ error: 'ይህ ትዕዛዝ ቀድሞውኑ ተስተናግዷል።' }, { status: 409 });
    }
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}

export async function DELETE(_req: NextRequest, context: { params: { id: string } }) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const orderId = Number(context.params.id);
  if (!orderId) return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 });

  await sql`DELETE FROM orders WHERE id = ${orderId}`;
  return NextResponse.json({ success: true });
}
