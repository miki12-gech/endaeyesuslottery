'use client';

import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { dict, Lang } from '@/lib/i18n';

interface NavbarProps {
  orgName: string;
  lang: Lang;
  setLang: (l: Lang) => void;
}

export default function Navbar({ orgName, lang, setLang }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const t = dict[lang];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 text-[#1E1E1E] shadow-xs">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-full bg-white p-0.5 border border-[#C98A2C]/60 shadow-sm overflow-hidden group-hover:scale-105 transition shrink-0">
            <img src="/logo.jpg" alt={orgName} className="w-full h-full object-contain rounded-full" />
          </div>
          <div className="leading-tight">
            <div className="font-extrabold text-sm sm:text-base tracking-tight text-[#1E1E1E]">{orgName}</div>
            <div className="text-[11px] text-[#9E2A2B] font-bold hidden sm:block">ኦፊሴላዊ የዲጂታል ሎተሪ</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-700">
          <a href="#prizes" className="hover:text-[#9E2A2B] transition">{t.navPrizes}</a>
          <a href="#buy" className="hover:text-[#9E2A2B] transition">{t.navBuy}</a>
          <a href="#verify" className="hover:text-[#9E2A2B] transition">{t.navVerify}</a>
          <a href="#faq" className="hover:text-[#9E2A2B] transition">{t.navFaq}</a>
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-xs">
            {(['am', 'ti', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                className={`px-2 py-1 rounded-md font-bold transition ${
                  lang === code ? 'bg-[#9E2A2B] text-white shadow-xs' : 'text-slate-600 hover:text-[#1E1E1E]'
                }`}
              >
                {code === 'am' ? 'አማ' : code === 'ti' ? 'ትግ' : 'EN'}
              </button>
            ))}
          </div>

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t border-slate-200 px-4 py-3 flex flex-col gap-3 text-sm font-bold">
          <a href="#prizes" onClick={() => setOpen(false)} className="py-1.5 text-slate-700 hover:text-[#9E2A2B]">{t.navPrizes}</a>
          <a href="#buy" onClick={() => setOpen(false)} className="py-1.5 text-slate-700 hover:text-[#9E2A2B]">{t.navBuy}</a>
          <a href="#verify" onClick={() => setOpen(false)} className="py-1.5 text-slate-700 hover:text-[#9E2A2B]">{t.navVerify}</a>
          <a href="#faq" onClick={() => setOpen(false)} className="py-1.5 text-slate-700 hover:text-[#9E2A2B]">{t.navFaq}</a>
        </div>
      )}
    </header>
  );
}
