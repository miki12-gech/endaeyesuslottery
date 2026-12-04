import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { callTelegramApi } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const baseUrl = String(body.baseUrl || '').trim().replace(/\/$/, '');
  if (!baseUrl.startsWith('https://')) {
    return NextResponse.json(
      { error: 'Telegram Webhook የሚሰራው በHTTPS አድራሻ (ለምሳሌ https://your-app.vercel.app) ብቻ ነው።' },
      { status: 400 }
    );
  }

  const webhookUrl = `${baseUrl}/api/telegram/webhook`;
  const result = await callTelegramApi('setWebhook', {
    url: webhookUrl,
    secret_token: process.env.TELEGRAM_WEBHOOK_SECRET || '',
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.description || 'Webhook registration failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true, webhookUrl });
}
