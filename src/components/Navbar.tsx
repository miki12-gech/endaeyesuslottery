'use client';

import Link from 'next/link';
import { ShieldCheck, Menu, X } from 'lucide-react';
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
    <header className="sticky top-0 z-40 bg-navy/95 backdrop-blur border-b border-gold/25 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-full bg-white p-0.5 border border-gold/70 shadow-md overflow-hidden group-hover:scale-105 transition shrink-0">
            <img src="/logo.jpg" alt={orgName} className="w-full h-full object-contain rounded-full" />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-sm sm:text-base tracking-tight text-white">{orgName}</div>
            <div className="text-[11px] text-gold-light/90 hidden sm:block">ኦፊሴላዊ የዲጂታል ሎተሪ</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
          <a href="#prizes" className="hover:text-gold-light transition">{t.navPrizes}</a>
          <a href="#buy" className="hover:text-gold-light transition">{t.navBuy}</a>
          <a href="#verify" className="hover:text-gold-light transition">{t.navVerify}</a>
          <a href="#faq" className="hover:text-gold-light transition">{t.navFaq}</a>
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-navy-light/80 rounded-lg p-0.5 border border-gold/25 text-xs">
            {(['am', 'ti', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  lang === code ? 'bg-gold text-navy shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                {code === 'am' ? 'አማ' : code === 'ti' ? 'ትግ' : 'EN'}
              </button>
            ))}
          </div>

          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-gold/40 text-gold-light hover:bg-gold hover:text-navy transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {t.adminLink}
          </Link>

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-navy-light"
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-navy-dark border-t border-gold/20 px-4 py-3 flex flex-col gap-3 text-sm">
          <a href="#prizes" onClick={() => setOpen(false)} className="py-1.5 text-slate-200 hover:text-gold-light">{t.navPrizes}</a>
          <a href="#buy" onClick={() => setOpen(false)} className="py-1.5 text-slate-200 hover:text-gold-light">{t.navBuy}</a>
          <a href="#verify" onClick={() => setOpen(false)} className="py-1.5 text-slate-200 hover:text-gold-light">{t.navVerify}</a>
          <a href="#faq" onClick={() => setOpen(false)} className="py-1.5 text-slate-200 hover:text-gold-light">{t.navFaq}</a>
          <Link href="/admin" onClick={() => setOpen(false)} className="py-1.5 text-gold-light font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {t.adminLink}
          </Link>
        </div>
      )}
    </header>
  );
}
