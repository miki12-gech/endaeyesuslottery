import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const providerName = String(body.provider_name || '').trim();
  const accountType = ['BANK', 'TELEBIRR', 'MOBILE_MONEY'].includes(body.account_type)
    ? body.account_type
    : 'BANK';
  const accountNumber = String(body.account_number || '').trim();
  const accountHolder = String(body.account_holder || '').trim();
  const instructions = String(body.instructions || '').trim();
  const isActive = body.is_active !== false;
  const sortOrder = Number(body.sort_order || 1);

  if (!providerName || !accountNumber || !accountHolder) {
    return NextResponse.json({ error: 'የባንክ ስም፣ አካውንት ቁጥር እና የባለቤት ስም ያስፈልጋል።' }, { status: 400 });
  }

  const rows = await sql`
    INSERT INTO payment_accounts (
      provider_name, account_type, account_number, account_holder, instructions, is_active, sort_order
    )
    VALUES (${providerName}, ${accountType}, ${accountNumber}, ${accountHolder}, ${instructions}, ${isActive}, ${sortOrder})
    RETURNING *
  `;
  return NextResponse.json({ account: rows[0] });
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const rows = await sql`
    UPDATE payment_accounts
    SET provider_name = ${String(body.provider_name || '').trim()},
        account_type = ${['BANK', 'TELEBIRR', 'MOBILE_MONEY'].includes(body.account_type) ? body.account_type : 'BANK'},
        account_number = ${String(body.account_number || '').trim()},
        account_holder = ${String(body.account_holder || '').trim()},
        instructions = ${String(body.instructions || '').trim()},
        is_active = ${Boolean(body.is_active)},
        sort_order = ${Number(body.sort_order || 1)}
    WHERE id = ${id}
    RETURNING *
  `;
  return NextResponse.json({ account: rows[0] });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  await sql`DELETE FROM payment_accounts WHERE id = ${id}`;
  return NextResponse.json({ success: true });
}
