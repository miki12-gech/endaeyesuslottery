import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { sql } from '@/lib/db';
import VerifySection from '@/components/VerifySection';

export const dynamic = 'force-dynamic';

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: { q?: string; sig?: string };
}) {
  let orgName = 'እንዳ ኢየሱስ ግቢ ጉባኤ';
  try {
    const rows = await sql`SELECT org_name FROM site_settings WHERE id = 1`;
    if (rows[0]?.org_name) orgName = String(rows[0].org_name);
  } catch {
    // default
  }

  return (
    <div className="min-h-screen bg-white py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#111111] hover:text-[#9E2A2B] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          ወደ ዋናው ገጽ ተመለስ
        </Link>
        <VerifySection
          orgName={orgName}
          lang="am"
          initialQuery={searchParams.q || ''}
          initialSig={searchParams.sig || ''}
        />
      </div>
    </div>
  );
}
