'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowLeft } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'መግባት አልተቻለም።');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('የኔትወርክ ችግር ተፈጥሯል።');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF5EB] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border-2 border-[#D99B38]/60 overflow-hidden">
        <div className="p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-full bg-white p-1 border-2 border-[#D99B38] shadow-sm overflow-hidden">
              <img src="/logo.jpg" alt="እንዳ ኢየሱስ ግቢ ጉባኤ" className="w-full h-full object-contain rounded-full" />
            </div>
            <h1 className="text-2xl font-black text-[#111111]">የአድሚን መግቢያ</h1>
            <p className="text-xs text-neutral-600 font-semibold">እንዳ ኢየሱስ ግቢ ጉባኤ — የሎተሪ ማስተዳደሪያ ገጽ</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">የአድሚን የይለፍ ቃል (Password)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-300 focus:border-[#9E2A2B] focus:ring-2 focus:ring-[#9E2A2B]/15 outline-none text-sm"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#9E2A2B] text-white text-xs font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white font-extrabold text-sm shadow-md transition disabled:opacity-60"
            >
              {loading ? 'በመግባት ላይ...' : 'ግባ (Login)'}
            </button>
          </form>

          <div className="text-center pt-2">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-[#9E2A2B]">
              <ArrowLeft className="w-3.5 h-3.5" />
              ወደ ዋናው ዌብሳይት ተመለስ
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
