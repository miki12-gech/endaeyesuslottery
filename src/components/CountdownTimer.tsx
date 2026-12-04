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
    return <div className="h-20" />;
  }

  if (timeLeft.done) {
    return (
      <div className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gold/20 border border-gold/50 text-gold-light font-bold text-base">
        🎉 {t.drawPassed}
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
    <div>
      <p className="text-xs uppercase tracking-widest text-gold-light/90 font-semibold mb-3">
        {t.countdownTitle}
      </p>
      <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-md mx-auto">
        {boxes.map((b) => (
          <div
            key={b.label}
            className="bg-white/10 backdrop-blur-md border border-gold/30 rounded-2xl py-3 px-2 text-center shadow-lg"
          >
            <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
              {String(b.val).padStart(2, '0')}
            </div>
            <div className="text-[11px] sm:text-xs text-gold-light font-medium mt-0.5">{b.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
