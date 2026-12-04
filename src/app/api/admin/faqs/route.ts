import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const question = String(body.question || '').trim();
  const answer = String(body.answer || '').trim();
  const sortOrder = Number(body.sort_order || 1);
  if (!question || !answer) {
    return NextResponse.json({ error: 'ጥያቄ እና መልስ ያስፈልጋል።' }, { status: 400 });
  }
  const rows = await sql`
    INSERT INTO faqs (question, answer, sort_order, is_active)
    VALUES (${question}, ${answer}, ${sortOrder}, TRUE)
    RETURNING *
  `;
  return NextResponse.json({ faq: rows[0] });
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const rows = await sql`
    UPDATE faqs
    SET question = ${String(body.question || '').trim()},
        answer = ${String(body.answer || '').trim()},
        sort_order = ${Number(body.sort_order || 1)},
        is_active = ${body.is_active !== false}
    WHERE id = ${id}
    RETURNING *
  `;
  return NextResponse.json({ faq: rows[0] });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  await sql`DELETE FROM faqs WHERE id = ${id}`;
  return NextResponse.json({ success: true });
}
