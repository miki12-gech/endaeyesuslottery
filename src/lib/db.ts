import { neon } from '@neondatabase/serverless';

export const sql = neon(process.env.DATABASE_URL!, {
  fetchOptions: { cache: 'no-store' },
});

export function normalizeEthiopianPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, '');
  let normalized = digits;

  if (normalized.startsWith('+251')) {
    normalized = '0' + normalized.slice(4);
  } else if (normalized.startsWith('251')) {
    normalized = '0' + normalized.slice(3);
  } else if (/^[79]\d{8}$/.test(normalized)) {
    normalized = '0' + normalized;
  }

  return /^0[79]\d{8}$/.test(normalized) ? normalized : null;
}

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function getActiveTelegramChatId(): Promise<string> {
  try {
    const rows = await sql`SELECT telegram_admin_chat_id FROM site_settings WHERE id = 1`;
    const dbChatId = String(rows[0]?.telegram_admin_chat_id || '').trim();
    if (dbChatId) return dbChatId;
  } catch {
    // fallback to env
  }
  return String(process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
}
