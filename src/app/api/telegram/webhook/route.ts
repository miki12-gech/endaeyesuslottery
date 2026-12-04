import { NextRequest, NextResponse } from 'next/server';
import { getActiveTelegramChatId } from '@/lib/db';
import { callTelegramApi } from '@/lib/telegram';
import { approveOrderAtomic, rejectOrderAtomic } from '@/lib/order-actions';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token');
  if (process.env.TELEGRAM_WEBHOOK_SECRET && secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const update = await req.json();

    // Support /chatid helper command so committee can easily discover their group Chat ID!
    if (update.message?.text?.trim().startsWith('/chatid')) {
      const chatId = update.message.chat?.id;
      await callTelegramApi('sendMessage', {
        chat_id: chatId,
        text: `🆔 የዚህ ግሩፕ Chat ID: <code>${chatId}</code>\n\nይህን ቁጥር ወደ Admin ገጽ -> ቅንብሮች (Settings) ያስገቡት።`,
        parse_mode: 'HTML',
      });
      return NextResponse.json({ ok: true });
    }

    const cq = update.callback_query;
    if (!cq?.data || !cq?.message) {
      return NextResponse.json({ ok: true });
    }

    const allowedChatId = await getActiveTelegramChatId();
    if (allowedChatId && String(cq.message.chat.id) !== String(allowedChatId)) {
      return NextResponse.json({ ok: true });
    }

    const [action, rawOrderId] = String(cq.data).split(':');
    const orderId = Number(rawOrderId);
    const adminName = cq.from?.username
      ? `@${cq.from.username}`
      : cq.from?.first_name || 'Telegram Admin';

    if (!orderId || !['approve', 'reject'].includes(action)) {
      await callTelegramApi('answerCallbackQuery', { callback_query_id: cq.id });
      return NextResponse.json({ ok: true });
    }

    if (action === 'approve') {
      const result = await approveOrderAtomic(orderId, adminName);
      if (result.alreadyProcessed) {
        await callTelegramApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'ይህ ትዕዛዝ ቀድሞውኑ ተስተናግዷል።',
          show_alert: true,
        });
      } else {
        await callTelegramApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: `ጸድቋል! ቁጥሮች: ${result.codes.join(', ')}`,
        });
      }
    } else if (action === 'reject') {
      const result = await rejectOrderAtomic(orderId, adminName);
      await callTelegramApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: result.alreadyProcessed ? 'ይህ ትዕዛዝ ቀድሞውኑ ተስተናግዷል።' : 'ትዕዛዙ ውድቅ ተደርጓል።',
        show_alert: result.alreadyProcessed,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Telegram webhook error:', error);
    return NextResponse.json({ ok: true });
  }
}
