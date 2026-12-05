import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated, hashPassword } from '@/lib/auth';
import { sql } from '@/lib/db';
import { normalizeThemeConfig } from '@/lib/theme';

export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();

    await sql`
      INSERT INTO site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING
    `;

    const themeConfig = normalizeThemeConfig(body.theme_config);

    await sql`
      ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS theme_config JSONB NOT NULL DEFAULT '{}'::jsonb
    `;

    await sql`
      UPDATE site_settings
      SET org_name = ${String(body.org_name || 'እንዳ ኢየሱስ ግቢ ጉባኤ').trim()},
          org_subtitle = ${String(body.org_subtitle || '').trim()},
          hero_tagline = ${String(body.hero_tagline || '').trim()},
          about_text = ${String(body.about_text || '').trim()},
          support_phone_1 = ${String(body.support_phone_1 || '').trim()},
          support_phone_2 = ${String(body.support_phone_2 || '').trim()},
          telegram_channel_url = ${String(body.telegram_channel_url || '').trim()},
          telegram_support_username = ${String(body.telegram_support_username || '').trim().replace(/^@/, '')},
          telegram_admin_chat_id = ${String(body.telegram_admin_chat_id || '').trim()},
          location_text = ${String(body.location_text || '').trim()},
          theme_config = ${JSON.stringify(themeConfig)}::jsonb,
          updated_at = NOW()
      WHERE id = 1
    `;

    if (body.new_password && String(body.new_password).trim().length >= 6) {
      const hashed = hashPassword(String(body.new_password).trim());
      await sql`UPDATE site_settings SET admin_password_hash = ${hashed} WHERE id = 1`;
    }

    const updated = await sql`
      SELECT id, org_name, org_subtitle, hero_tagline, about_text,
             support_phone_1, support_phone_2, telegram_channel_url,
             telegram_support_username, telegram_admin_chat_id, location_text, theme_config
      FROM site_settings WHERE id = 1
    `;

    return NextResponse.json({ settings: updated[0] });
  } catch (error) {
    console.error('PUT /api/admin/settings error:', error);
    return NextResponse.json({ error: 'ቅንብሮችን ማስቀመጥ አልተቻለም።' }, { status: 500 });
  }
}
