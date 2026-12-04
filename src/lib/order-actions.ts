import { sql, escapeHtml, getActiveTelegramChatId } from './db';
import { callTelegramApi } from './telegram';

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

  const lotteryRows = await sql`
    SELECT title, ticket_prefix FROM lotteries WHERE id = ${order.lottery_id}
  `;
  const prefix = String(lotteryRows[0]?.ticket_prefix || 'EE')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '') || 'EE';
  const lotteryTitle = String(lotteryRows[0]?.title || 'ሎተሪ');

  const tickets = await sql`
    INSERT INTO tickets (lottery_id, order_id, ticket_code, buyer_name, phone)
    SELECT
      ${order.lottery_id},
      ${order.id},
      ${prefix} || '-' || nextval('ticket_code_seq')::text,
      ${order.buyer_name},
      ${order.phone}
    FROM generate_series(1, ${order.ticket_count})
    RETURNING ticket_code
  `;

  const codes = tickets.map((t) => String(t.ticket_code));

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
