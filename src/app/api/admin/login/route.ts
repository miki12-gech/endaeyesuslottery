import { NextRequest, NextResponse } from 'next/server';
import {
  verifyAdminPassword,
  setAdminSessionCookie,
  clearAdminSessionCookie,
  isAdminAuthenticated,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ authenticated: isAdminAuthenticated() });
}

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();
    if (!password || typeof password !== 'string') {
      return NextResponse.json({ error: 'እባክዎ የይለፍ ቃል ያስገቡ።' }, { status: 400 });
    }

    const valid = await verifyAdminPassword(password);
    if (!valid) {
      return NextResponse.json({ error: 'የይለፍ ቃሉ ትክክል አይደለም።' }, { status: 401 });
    }

    setAdminSessionCookie();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'ስህተት ተፈጥሯል።' }, { status: 500 });
  }
}

export async function DELETE() {
  clearAdminSessionCookie();
  return NextResponse.json({ success: true });
}
