import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    if (!title) return NextResponse.json({ error: 'የሎተሪ ስም ያስፈልጋል።' }, { status: 400 });

    const subtitle = String(body.subtitle || '').trim();
    const description = String(body.description || '').trim();
    const ticketPrefix = String(body.ticket_prefix ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const startNumber =
      body.start_number !== '' && body.start_number !== null && body.start_number !== undefined
        ? Math.max(0, Math.floor(Number(body.start_number)))
        : null;
    const endNumber =
      body.end_number !== '' && body.end_number !== null && body.end_number !== undefined
        ? Math.max(0, Math.floor(Number(body.end_number)))
        : null;
    if (startNumber !== null && endNumber !== null && endNumber < startNumber) {
      return NextResponse.json({ error: 'የመጨረሻ ቁጥር ከመጀመሪያው ቁጥር ማነስ የለበትም።' }, { status: 400 });
    }
    const ticketPrice = Math.max(1, Number(body.ticket_price || 100));
    const targetTickets = Math.max(1, Number(body.target_tickets || 1000));
    const drawDate = body.draw_date ? new Date(body.draw_date).toISOString() : new Date(Date.now() + 30 * 86400000).toISOString();
    const drawLocation = String(body.draw_location || '').trim();
    const livestreamUrl = String(body.livestream_url || '').trim();
    const status = ['ACTIVE', 'DRAFT', 'COMPLETED', 'ARCHIVED'].includes(body.status) ? body.status : 'ACTIVE';
    const isFeatured = Boolean(body.is_featured);

    if (isFeatured) {
      await sql`UPDATE lotteries SET is_featured = FALSE`;
    }

    const rows = await sql`
      INSERT INTO lotteries (
        title, subtitle, description, ticket_prefix, start_number, end_number, next_number,
        ticket_price, target_tickets, draw_date, draw_location, livestream_url, status, is_featured
      )
      VALUES (
        ${title}, ${subtitle}, ${description}, ${ticketPrefix}, ${startNumber}, ${endNumber}, ${startNumber},
        ${ticketPrice}, ${targetTickets}, ${drawDate}, ${drawLocation}, ${livestreamUrl}, ${status}, ${isFeatured}
      )
      RETURNING *
    `;

    return NextResponse.json({ lottery: rows[0] });
  } catch (error) {
    console.error('POST /api/admin/lotteries error:', error);
    return NextResponse.json({ error: 'ሎተሪ መፍጠር አልተቻለም።' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) return NextResponse.json({ error: 'Invalid lottery ID' }, { status: 400 });

    const title = String(body.title || '').trim();
    if (!title) return NextResponse.json({ error: 'የሎተሪ ስም ያስፈልጋል።' }, { status: 400 });

    const subtitle = String(body.subtitle || '').trim();
    const description = String(body.description || '').trim();
    const ticketPrefix = String(body.ticket_prefix ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const startNumber =
      body.start_number !== '' && body.start_number !== null && body.start_number !== undefined
        ? Math.max(0, Math.floor(Number(body.start_number)))
        : null;
    const endNumber =
      body.end_number !== '' && body.end_number !== null && body.end_number !== undefined
        ? Math.max(0, Math.floor(Number(body.end_number)))
        : null;
    if (startNumber !== null && endNumber !== null && endNumber < startNumber) {
      return NextResponse.json({ error: 'የመጨረሻ ቁጥር ከመጀመሪያው ቁጥር ማነስ የለበትም።' }, { status: 400 });
    }
    const ticketPrice = Math.max(1, Number(body.ticket_price || 100));
    const targetTickets = Math.max(1, Number(body.target_tickets || 1000));
    const drawDate = body.draw_date ? new Date(body.draw_date).toISOString() : new Date().toISOString();
    const drawLocation = String(body.draw_location || '').trim();
    const livestreamUrl = String(body.livestream_url || '').trim();
    const status = ['ACTIVE', 'DRAFT', 'COMPLETED', 'ARCHIVED'].includes(body.status) ? body.status : 'ACTIVE';
    const isFeatured = Boolean(body.is_featured);

    if (isFeatured) {
      await sql`UPDATE lotteries SET is_featured = FALSE WHERE id <> ${id}`;
    }

    const rows = await sql`
      UPDATE lotteries
      SET title = ${title},
          subtitle = ${subtitle},
          description = ${description},
          ticket_prefix = ${ticketPrefix},
          start_number = ${startNumber},
          end_number = ${endNumber},
          next_number = CASE
            WHEN next_number IS NULL THEN ${startNumber}
            ELSE next_number
          END,
          ticket_price = ${ticketPrice},
          target_tickets = ${targetTickets},
          draw_date = ${drawDate},
          draw_location = ${drawLocation},
          livestream_url = ${livestreamUrl},
          status = ${status},
          is_featured = ${isFeatured},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    return NextResponse.json({ lottery: rows[0] });
  } catch (error) {
    console.error('PUT /api/admin/lotteries error:', error);
    return NextResponse.json({ error: 'ሎተሪውን ማስተካከል አልተቻለም።' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number(req.nextUrl.searchParams.get('id'));
    if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

    await sql`DELETE FROM lotteries WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/admin/lotteries error:', error);
    return NextResponse.json({ error: 'ሎተሪውን መሰረዝ አልተቻለም።' }, { status: 500 });
  }
}
