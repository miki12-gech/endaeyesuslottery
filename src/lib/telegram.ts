export async function callTelegramApi(method: string, payload: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: 'TELEGRAM_BOT_TOKEN not configured' };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error(`Telegram ${method} error:`, err);
    return { ok: false, description: 'Network error contacting Telegram' };
  }
}

export async function sendTelegramReceiptPhoto(params: {
  chatId: string;
  receiptFile: File;
  caption: string;
  orderId: number;
}) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !params.chatId) {
    return { ok: false, skipped: true };
  }

  try {
    const tgForm = new FormData();
    tgForm.append('chat_id', params.chatId);
    tgForm.append('photo', params.receiptFile, params.receiptFile.name || 'receipt.jpg');
    tgForm.append('caption', params.caption);
    tgForm.append('parse_mode', 'HTML');
    tgForm.append(
      'reply_markup',
      JSON.stringify({
        inline_keyboard: [
          [
            { text: '✅ አጽድቅ (Approve)', callback_data: `approve:${params.orderId}` },
            { text: '❌ ውድቅ አድርግ (Reject)', callback_data: `reject:${params.orderId}` },
          ],
        ],
      })
    );

    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      body: tgForm,
    });
    return await res.json();
  } catch (err) {
    console.error('Telegram sendPhoto failed:', err);
    return { ok: false };
  }
}
