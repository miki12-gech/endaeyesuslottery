import crypto from 'crypto';
import { cookies } from 'next/headers';
import { sql } from './db';

const COOKIE_NAME = 'ee_admin_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || process.env.TELEGRAM_WEBHOOK_SECRET || 'enda_eyesus_fallback_secret';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyHashedPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function verifyAdminPassword(inputPassword: string): Promise<boolean> {
  try {
    const rows = await sql`SELECT admin_password_hash FROM site_settings WHERE id = 1`;
    const storedHash = rows[0]?.admin_password_hash as string | null | undefined;
    if (storedHash) {
      return verifyHashedPassword(inputPassword, storedHash);
    }
  } catch {
    // fallback to env password
  }

  const envPassword = process.env.ADMIN_PASSWORD || 'admin1234';
  const a = Buffer.from(inputPassword);
  const b = Buffer.from(envPassword);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `admin:${exp}`;
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const [role, expStr] = payload.split(':');
  if (role !== 'admin') return false;
  const exp = Number(expStr);
  if (!exp || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function setAdminSessionCookie(): void {
  const token = createSessionToken();
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearAdminSessionCookie(): void {
  cookies().delete(COOKIE_NAME);
}

export function isAdminAuthenticated(): boolean {
  const token = cookies().get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

/**
 * Generates a tamper-proof HMAC-SHA256 stamp for a digital ticket's QR code
 * so forged or edited ticket URLs cannot pass QR verification.
 */
export function signTicketStamp(lotteryId: number, ticketCode: string, phone: string): string {
  const payload = `ticket:${lotteryId}:${ticketCode.trim().toUpperCase()}:${phone.trim()}`;
  return crypto
    .createHmac('sha256', getAuthSecret())
    .update(payload)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
}

export function verifyTicketStamp(
  lotteryId: number,
  ticketCode: string,
  phone: string,
  sig: string | null | undefined
): boolean {
  if (!sig) return false;
  const expected = signTicketStamp(lotteryId, ticketCode, phone);
  const a = Buffer.from(sig.trim().toUpperCase());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
