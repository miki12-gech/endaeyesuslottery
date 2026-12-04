import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, context: { params: { id: string } }) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const orderId = Number(context.params.id);
  const rows = await sql`
    SELECT telegram_file_id, receipt_fallback_data FROM orders WHERE id = ${orderId}
  `;
  const row = rows[0];
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Serve fallback data URL if stored directly in DB
  if (row.receipt_fallback_data) {
    const dataUrl = String(row.receipt_fallback_data);
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      const buffer = Buffer.from(match[2], 'base64');
      return new NextResponse(buffer, {
        headers: { 'Content-Type': match[1], 'Cache-Control': 'private, max-age=300' },
      });
    }
  }

  // Otherwise proxy securely from Telegram Bot API
  if (row.telegram_file_id && process.env.TELEGRAM_BOT_TOKEN) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const infoRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(String(row.telegram_file_id))}`
    );
    const info = await infoRes.json();
    const filePath = info?.result?.file_path;
    if (filePath) {
      const imgRes = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`);
      if (imgRes.ok) {
        const arrayBuf = await imgRes.arrayBuffer();
        const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
        return new NextResponse(Buffer.from(arrayBuf), {
          headers: { 'Content-Type': contentType, 'Cache-Control': 'private, max-age=300' },
        });
      }
    }
  }

  return NextResponse.json({ error: 'Receipt image unavailable' }, { status: 404 });
}
