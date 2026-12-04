import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const lotteryId = Number(body.lottery_id);
    const rankLabel = String(body.rank_label || '').trim();
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const winnerCount = Math.max(1, Number(body.winner_count || 1));
    const imageUrl = String(body.image_url || '').trim();
    const sortOrder = Number(body.sort_order || 1);

    if (!lotteryId || !rankLabel || !title) {
      return NextResponse.json({ error: 'ደረጃ እና የሽልማት ስም ያስፈልጋል።' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO prizes (lottery_id, rank_label, title, description, winner_count, image_url, sort_order)
      VALUES (${lotteryId}, ${rankLabel}, ${title}, ${description}, ${winnerCount}, ${imageUrl}, ${sortOrder})
      RETURNING *
    `;
    return NextResponse.json({ prize: rows[0] });
  } catch (error) {
    console.error('POST /api/admin/prizes error:', error);
    return NextResponse.json({ error: 'ሽልማት መጨመር አልተቻለም።' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

    const rows = await sql`
      UPDATE prizes
      SET rank_label = ${String(body.rank_label || '').trim()},
          title = ${String(body.title || '').trim()},
          description = ${String(body.description || '').trim()},
          winner_count = ${Math.max(1, Number(body.winner_count || 1))},
          image_url = ${String(body.image_url || '').trim()},
          sort_order = ${Number(body.sort_order || 1)}
      WHERE id = ${id}
      RETURNING *
    `;
    return NextResponse.json({ prize: rows[0] });
  } catch (error) {
    console.error('PUT /api/admin/prizes error:', error);
    return NextResponse.json({ error: 'ሽልማት ማስተካከል አልተቻለም።' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  await sql`DELETE FROM prizes WHERE id = ${id}`;
  return NextResponse.json({ success: true });
}
