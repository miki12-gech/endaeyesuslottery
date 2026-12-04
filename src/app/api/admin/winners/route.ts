import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { escapeHtml, getActiveTelegramChatId, sql } from '@/lib/db';
import { callTelegramApi } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

// GET ?lotteryId=X picks a random verified ticket not yet in winners + returns eligible pool for transparent live draw!
export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const lotteryId = Number(req.nextUrl.searchParams.get('lotteryId'));
  if (!lotteryId) return NextResponse.json({ error: 'Invalid lotteryId' }, { status: 400 });

  const eligible = await sql`
    SELECT ticket_code, buyer_name, phone
    FROM tickets
    WHERE lottery_id = ${lotteryId}
      AND ticket_code NOT IN (SELECT ticket_code FROM lottery_winners WHERE lottery_id = ${lotteryId})
    ORDER BY id ASC
  `;

  if (eligible.length === 0) {
    return NextResponse.json({ error: 'ለዚህ ሎተሪ የተሸጠ (ያልወጣ) ትኬት የለም።' }, { status: 404 });
  }

  const winnerIndex = crypto.randomInt(0, eligible.length);
  const picked = eligible[winnerIndex];
  const pool = eligible.slice(0, 200).map((t) => ({
    ticket_code: String(t.ticket_code),
    buyer_name: String(t.buyer_name),
  }));

  return NextResponse.json({
    picked,
    pool,
    totalEligible: eligible.length,
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const lotteryId = Number(body.lottery_id);
  const rankLabel = String(body.rank_label || '').trim();
  const prizeTitle = String(body.prize_title || '').trim();
  const ticketCode = String(body.ticket_code || '').trim().toUpperCase();
  let winnerName = String(body.winner_name || '').trim();

  if (!lotteryId || !rankLabel || !prizeTitle || !ticketCode) {
    return NextResponse.json({ error: 'ሁሉንም አስፈላጊ መረጃዎች ይሙሉ።' }, { status: 400 });
  }

  // Auto-lookup buyer name if blank
  let winnerPhone = '';
  const found = await sql`SELECT buyer_name, phone FROM tickets WHERE UPPER(ticket_code) = ${ticketCode} LIMIT 1`;
  if (found[0]) {
    if (!winnerName) winnerName = String(found[0].buyer_name);
    winnerPhone = String(found[0].phone || '');
  }

  const rows = await sql`
    INSERT INTO lottery_winners (lottery_id, rank_label, prize_title, ticket_code, winner_name)
    VALUES (${lotteryId}, ${rankLabel}, ${prizeTitle}, ${ticketCode}, ${winnerName})
    RETURNING *
  `;

  // Send Telegram "Congratulations!" announcement to configured admin/group chat
  let telegramNotified = false;
  const chatId = await getActiveTelegramChatId();
  if (chatId) {
    const lotteryRows = await sql`SELECT title FROM lotteries WHERE id = ${lotteryId} LIMIT 1`;
    const lotteryTitle = String(lotteryRows[0]?.title || 'የግቢ ጉባኤ ሎተሪ');
    const maskedPhone = winnerPhone.length >= 6
      ? `${winnerPhone.slice(0, 4)}****${winnerPhone.slice(-2)}`
      : winnerPhone;

    const message = [
      `🎉🏆 <b>እንኳን ደስ አለዎት! (Congratulations!)</b>`,
      ``,
      `📌 <b>ሎተሪ:</b> ${escapeHtml(lotteryTitle)}`,
      `🥇 <b>ደረጃ:</b> ${escapeHtml(rankLabel)}`,
      `🎁 <b>ሽልማት:</b> ${escapeHtml(prizeTitle)}`,
      `🎫 <b>አሸናፊ ቁጥር:</b> <code>${escapeHtml(ticketCode)}</code>`,
      `👤 <b>አሸናፊ:</b> ${escapeHtml(winnerName || 'ተሳታፊ')}${maskedPhone ? ` (<code>${escapeHtml(maskedPhone)}</code>)` : ''}`,
      ``,
      `✨ እግዚአብሔር ይባርክዎት! ሽልማትዎን ለመቀበል ከግቢ ጉባኤው ኮሚቴ ጋር ይገናኙ።`,
    ].join('\n');

    const tgRes = await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML',
    });
    telegramNotified = Boolean(tgRes?.ok);
  }

  return NextResponse.json({ winner: rows[0], telegramNotified });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  await sql`DELETE FROM lottery_winners WHERE id = ${id}`;
  return NextResponse.json({ success: true });
}
