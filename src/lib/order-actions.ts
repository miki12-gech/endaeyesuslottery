import { sql, escapeHtml, getActiveTelegramChatId } from './db';
import { callTelegramApi } from './telegram';

export async function issueTicketsForOrder(params: {
  lotteryId: number;
  orderId: number;
  buyerName: string;
  phone: string;
  ticketCount: number;
}): Promise<{ ok: true; codes: string[]; lotteryTitle: string } | { ok: false; error: string }> {
  const { lotteryId, orderId, buyerName, phone, ticketCount } = params;

  const lotteryRows = await sql`
    SELECT title, ticket_prefix, start_number, end_number
    FROM lotteries
    WHERE id = ${lotteryId}
  `;
  const lottery = lotteryRows[0];
  if (!lottery) {
    return { ok: false, error: 'ሎተሪው አልተገኘም።' };
  }

  const lotteryTitle = String(lottery.title || 'ሎተሪ');
  const cleanPrefix = String(lottery.ticket_prefix || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const codePrefix = cleanPrefix ? `${cleanPrefix}-` : '';

  if (lottery.start_number !== null && lottery.start_number !== undefined) {
    const reserved = await sql`
      UPDATE lotteries
      SET next_number = COALESCE(next_number, start_number) + ${ticketCount}
      WHERE id = ${lotteryId}
        AND (end_number IS NULL OR COALESCE(next_number, start_number) + ${ticketCount} - 1 <= end_number)
      RETURNING (next_number - ${ticketCount}) AS first_num
    `;

    if (reserved.length === 0) {
      return { ok: false, error: 'የዚህ ሎተሪ የትኬት ቁጥር ገደብ (Range) አልቋል።' };
    }

    const firstNum = Number(reserved[0].first_num);
    const tickets = await sql`
      INSERT INTO tickets (lottery_id, order_id, ticket_code, buyer_name, phone)
      SELECT
        ${lotteryId},
        ${orderId},
        ${codePrefix} || (${firstNum} + s)::text,
        ${buyerName},
        ${phone}
      FROM generate_series(0, ${ticketCount - 1}) AS s
      RETURNING ticket_code
    `;
    return { ok: true, codes: tickets.map((t) => String(t.ticket_code)), lotteryTitle };
  }

  const tickets = await sql`
    INSERT INTO tickets (lottery_id, order_id, ticket_code, buyer_name, phone)
    SELECT
      ${lotteryId},
      ${orderId},
      ${codePrefix} || nextval('ticket_code_seq')::text,
      ${buyerName},
      ${phone}
    FROM generate_series(1, ${ticketCount})
    RETURNING ticket_code
  `;

  return { ok: true, codes: tickets.map((t) => String(t.ticket_code)), lotteryTitle };
}

export async function approveOrderAtomic(orderId: number, reviewerName: string) {
  const updated = await sql`
    UPDATE orders
    SET status = 'APPROVED', reviewed_by = ${reviewerName}, reviewed_at = NOW()
    WHERE id = ${orderId} AND status = 'PENDING'
    RETURNING id, lottery_id, buyer_name, phone, ticket_count, total_amount, telegram_message_id
  `;

  if (updated.length === 0) {
    return { ok: false, alreadyProcessed: true, codes: [] as string[] };
  }

  const order = updated[0];

  const issued = await issueTicketsForOrder({
    lotteryId: Number(order.lottery_id),
    orderId: Number(order.id),
    buyerName: String(order.buyer_name),
    phone: String(order.phone),
    ticketCount: Number(order.ticket_count),
  });

  if (!issued.ok) {
    // Revert order back to PENDING if ticket range was exhausted
    await sql`
      UPDATE orders SET status = 'PENDING', reviewed_by = NULL, reviewed_at = NULL WHERE id = ${orderId}
    `;
    return { ok: false, alreadyProcessed: false, error: issued.error, codes: [] as string[] };
  }

  const { codes, lotteryTitle } = issued;

  // Sync Telegram group message if it exists
  if (order.telegram_message_id) {
    const chatId = await getActiveTelegramChatId();
    if (chatId) {
      const newCaption = [
        `✅ <b>ጸድቋል! (Order #${order.id})</b>`,
        `🏆 ${escapeHtml(lotteryTitle)}`,
        `👤 ${escapeHtml(order.buyer_name)} | 📞 <code>${order.phone}</code>`,
        `💰 ${Number(order.total_amount).toLocaleString()} ብር (${order.ticket_count} ትኬት)`,
        `🎫 <b>የዕጣ ቁጥሮች:</b> <code>${codes.join(', ')}</code>`,
        `👮 <b>ያጸደቀው:</b> ${escapeHtml(reviewerName)}`,
      ].join('\n');

      await callTelegramApi('editMessageCaption', {
        chat_id: chatId,
        message_id: Number(order.telegram_message_id),
        caption: newCaption,
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] },
      });
    }
  }

  return { ok: true, alreadyProcessed: false, codes, order };
}

export async function rejectOrderAtomic(orderId: number, reviewerName: string) {
  const updated = await sql`
    UPDATE orders
    SET status = 'REJECTED', reviewed_by = ${reviewerName}, reviewed_at = NOW()
    WHERE id = ${orderId} AND status = 'PENDING'
    RETURNING id, lottery_id, buyer_name, phone, telegram_message_id
  `;

  if (updated.length === 0) {
    return { ok: false, alreadyProcessed: true };
  }

  const order = updated[0];

  if (order.telegram_message_id) {
    const chatId = await getActiveTelegramChatId();
    if (chatId) {
      const newCaption = [
        `❌ <b>ውድቅ ተደርጓል (Order #${order.id})</b>`,
        `👤 ${escapeHtml(order.buyer_name)} | 📞 <code>${order.phone}</code>`,
        `👮 <b>የመለሰው:</b> ${escapeHtml(reviewerName)}`,
      ].join('\n');

      await callTelegramApi('editMessageCaption', {
        chat_id: chatId,
        message_id: Number(order.telegram_message_id),
        caption: newCaption,
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] },
      });
    }
  }

  return { ok: true, alreadyProcessed: false, order };
}
