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
    <div className="min-h-screen bg-navy hero-pattern flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-gold/40 overflow-hidden">
        <div className="tilet-bar" />
        <div className="p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-full bg-white p-1 border-2 border-gold shadow-lg overflow-hidden">
              <img src="/logo.jpg" alt="እንዳ ኢየሱስ ግቢ ጉባኤ" className="w-full h-full object-contain rounded-full" />
            </div>
            <h1 className="text-2xl font-extrabold text-navy">የአድሚን መግቢያ</h1>
            <p className="text-xs text-slate-500">እንዳ ኢየሱስ ግቢ ጉባኤ — የሎተሪ ማስተዳደሪያ ገጽ</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">የአድሚን የይለፍ ቃል (Password)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 focus:border-navy focus:ring-2 focus:ring-navy/15 outline-none text-sm"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-navy hover:bg-navy-light text-white font-bold text-sm shadow-lg transition disabled:opacity-60"
            >
              {loading ? 'በመግባት ላይ...' : 'ግባ (Login)'}
            </button>
          </form>

          <div className="text-center pt-2">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy">
              <ArrowLeft className="w-3.5 h-3.5" />
              ወደ ዋናው ዌብሳይት ተመለስ
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
