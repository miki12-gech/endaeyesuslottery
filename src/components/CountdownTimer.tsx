'use client';

import { useEffect, useState } from 'react';
import { dict, Lang } from '@/lib/i18n';

export default function CountdownTimer({ targetDate, lang }: { targetDate: string; lang: Lang }) {
  const t = dict[lang];
  const [timeLeft, setTimeLeft] = useState<{ d: number; h: number; m: number; s: number; done: boolean } | null>(null);

  useEffect(() => {
    const update = () => {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0, done: true });
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setTimeLeft({ d, h, m, s, done: false });
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  if (!timeLeft) {
    return <div className="h-[88px]" />;
  }

  if (timeLeft.done) {
    return (
      <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FAF5EB] border border-[#C98A2C] text-[#9E2A2B] font-bold text-sm sm:text-base">
        {t.drawPassed}
      </div>
    );
  }

  const boxes = [
    { val: timeLeft.d, label: t.days },
    { val: timeLeft.h, label: t.hours },
    { val: timeLeft.m, label: t.minutes },
    { val: timeLeft.s, label: t.seconds },
  ];

  return (
    <div className="max-w-sm sm:max-w-md mx-auto rounded-2xl border-2 border-[#C98A2C]/55 bg-white shadow-sm overflow-hidden">
      <div className="bg-[#FAF5EB] border-b border-[#C98A2C]/30 px-3 py-1.5 text-center text-[11px] font-extrabold tracking-wide text-[#8A5410]">
        {t.countdownTitle}
      </div>
      <div className="grid grid-cols-4 divide-x divide-[#C98A2C]/25 py-3 px-1">
        {boxes.map((b) => (
          <div key={b.label} className="text-center px-1">
            <div className="text-xl sm:text-3xl font-black text-[#9E2A2B] tabular-nums leading-none">
              {String(b.val).padStart(2, '0')}
            </div>
            <div className="text-[11px] sm:text-xs text-slate-700 font-bold mt-1">{b.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
