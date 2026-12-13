'use client';

import { useState, ReactNode } from 'react';
import { Trophy, Maximize2, X, Ticket as TicketIcon, CheckCircle2, Eye } from 'lucide-react';
import { Lottery, Prize } from '@/lib/types';
import { dict, Lang } from '@/lib/i18n';
import { parsePrizeImages, splitPrizeSpecs } from '@/lib/prizes';

interface PrizesShowcaseProps {
  lottery: Lottery;
  lang: Lang;
  heroSlot?: ReactNode;
}

function PrizeVisual({
  images,
  title,
  brokenMap,
  onBroken,
  variant,
}: {
  images: string[];
  title: string;
  brokenMap: Record<string, boolean>;
  onBroken: (src: string) => void;
  variant: 'hero' | 'card' | 'modal';
}) {
  const validImages = images.filter((src) => !brokenMap[src]);

  if (validImages.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#FAF5EB] text-[#9E2A2B]">
        <Trophy className={variant === 'hero' ? 'w-14 h-14' : 'w-9 h-9'} />
      </div>
    );
  }

  // Dual-image composition (e.g. 3rd prize: ነጠላ.png + ዳዊት.png)
  if (validImages.length >= 2) {
    if (variant === 'modal') {
      return (
        <div className="grid grid-cols-2 gap-3 w-full h-full p-3 items-center">
          {validImages.slice(0, 2).map((src, i) => (
            <div
              key={src + i}
              className="h-full max-h-56 bg-white rounded-2xl border border-[#C98A2C]/35 p-2 shadow-sm flex items-center justify-center overflow-hidden"
            >
              <img
                src={src}
                alt={`${title} ${i + 1}`}
                onError={() => onBroken(src)}
                className="w-full h-full object-contain"
              />
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="relative w-full h-full flex items-center justify-center p-2.5 sm:p-3">
        <div className="w-[66%] h-[78%] -translate-x-4 sm:-translate-x-5 -translate-y-1 rounded-2xl bg-white border border-[#C98A2C]/40 shadow-md p-1.5 overflow-hidden -rotate-3 transition-transform duration-300 group-hover:-rotate-6">
          <img
            src={validImages[0]}
            alt={`${title} 1`}
            onError={() => onBroken(validImages[0])}
            className="w-full h-full object-cover rounded-xl"
          />
        </div>
        <div className="w-[52%] h-[82%] translate-x-5 sm:translate-x-6 translate-y-2 rounded-2xl bg-white border-2 border-white shadow-xl p-1 overflow-hidden rotate-3 transition-transform duration-300 group-hover:rotate-6">
          <img
            src={validImages[1]}
            alt={`${title} 2`}
            onError={() => onBroken(validImages[1])}
            className="w-full h-full object-contain rounded-lg"
          />
        </div>
      </div>
    );
  }

  return (
    <img
      src={validImages[0]}
      alt={title}
      onError={() => onBroken(validImages[0])}
      className={`w-full h-full object-contain transition-transform duration-300 ease-out ${
        variant === 'hero'
          ? 'p-3 sm:p-4 drop-shadow-[0_12px_20px_rgba(30,30,30,0.16)] group-hover:scale-105'
          : variant === 'modal'
          ? 'p-3 max-h-64'
          : 'p-2 sm:p-3 drop-shadow-[0_8px_14px_rgba(30,30,30,0.12)] group-hover:scale-105'
      }`}
    />
  );
}

export default function PrizesShowcase({ lottery, lang, heroSlot }: PrizesShowcaseProps) {
  const t = dict[lang];
  const [brokenMap, setBrokenMap] = useState<Record<string, boolean>>({});
  const [selectedPrize, setSelectedPrize] = useState<Prize | null>(null);
  const [showTicketSample, setShowTicketSample] = useState(false);

  const prizes = lottery.prizes || [];
  const grandPrize = prizes[0] || null;
  const otherPrizes = prizes.slice(1);
  const grandImages = grandPrize ? parsePrizeImages(grandPrize.image_url) : [];
  const grandSpecs = grandPrize ? splitPrizeSpecs(grandPrize.description) : [];

  const markBroken = (src: string) => {
    setBrokenMap((prev) => ({ ...prev, [src]: true }));
  };

  return (
    <section id="prizes" className="relative bg-white text-[#1E1E1E] overflow-hidden border-b border-slate-200">
      {/* Subtle diagonal geometric background accent — high contrast, never conflicts with text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: '#FAF5EB',
          clipPath: 'polygon(48% 0, 100% 0, 100% 62%, 18% 100%, 0 100%, 0 82%)',
          opacity: 0.75,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-[#D99B38] via-[#9E2A2B] to-[#D99B38]"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 py-7 sm:py-12 space-y-6 sm:space-y-8">
        {/* TOP DIAGONAL SPLIT: Left = Title + Description (+ CTAs), Right = 1st Grand Prize */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className={grandPrize ? 'lg:col-span-6' : 'lg:col-span-12'}>
            {heroSlot}
          </div>

          {grandPrize && (
            <div className="lg:col-span-6">
              <div
                onClick={() => setSelectedPrize(grandPrize)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPrize(grandPrize);
                  }
                }}
                className="group cursor-pointer relative rounded-3xl bg-white border-2 border-[#C98A2C]/65 shadow-[0_14px_34px_rgba(30,30,30,0.08)] overflow-hidden transition-all duration-300 hover:-translate-y-1 active:scale-[0.99]"
              >
                {/* Diagonal corner banner */}
                <div className="absolute -left-10 top-4 -rotate-45 bg-[#9E2A2B] text-white text-[11px] font-extrabold px-10 py-1 shadow z-10">
                  {grandPrize.rank_label}
                </div>

                <div className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 border border-slate-200 text-[#1E1E1E] text-[11px] font-bold shadow-xs">
                  <Maximize2 className="w-3 h-3 text-[#9E2A2B]" />
                  <span>{grandPrize.rank_label}</span>
                </div>

                {/* Laptop / Grand Prize Stage */}
                <div className="h-52 sm:h-64 bg-gradient-to-br from-white via-[#FFFDF9] to-[#FAF5EB] flex items-center justify-center border-b border-[#C98A2C]/25">
                  <PrizeVisual
                    images={grandImages}
                    title={grandPrize.title}
                    brokenMap={brokenMap}
                    onBroken={markBroken}
                    variant="hero"
                  />
                </div>

                {/* Grand Prize Details */}
                <div className="p-4 sm:p-5 bg-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg sm:text-xl font-black text-[#1E1E1E] group-hover:text-[#9E2A2B] transition-colors">
                      {grandPrize.title}
                    </h2>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF5EB] border border-[#C98A2C]/40 text-[#8A5410] shrink-0">
                      {grandPrize.winner_count} {t.winnersCount}
                    </span>
                  </div>

                  {grandSpecs.length > 1 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {grandSpecs.map((spec, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF5EB] border border-[#C98A2C]/30 text-[#1E1E1E] text-[11px] sm:text-xs font-bold"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#9E2A2B] shrink-0" />
                          {spec}
                        </span>
                      ))}
                    </div>
                  ) : (
                    grandPrize.description && (
                      <p className="text-xs sm:text-sm text-slate-600">{grandPrize.description}</p>
                    )
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2ND TO 5TH PRIZES — SYMMETRICAL 2x2 MOBILE / 4-COL DESKTOP */}
        {otherPrizes.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {otherPrizes.map((prize, i) => {
              const imgs = parsePrizeImages(prize.image_url);
              const isCombo = imgs.length >= 2;
              return (
                <div
                  key={prize.id}
                  onClick={() => setSelectedPrize(prize)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPrize(prize);
                    }
                  }}
                  className="group cursor-pointer rounded-2xl bg-white border border-slate-200 hover:border-[#C98A2C] shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] flex flex-col overflow-hidden"
                >
                  <div className="relative h-36 sm:h-44 bg-gradient-to-b from-[#FAF5EB]/70 to-white border-b border-slate-100 overflow-hidden flex items-center justify-center">
                    <span
                      className={`absolute top-2 left-2 z-10 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-xs ${
                        i === 0
                          ? 'bg-[#9E2A2B] text-white'
                          : 'bg-[#1E1E1E] text-[#F3D97E]'
                      }`}
                    >
                      {prize.rank_label}
                    </span>

                    {isCombo && (
                      <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-full bg-[#D99B38] text-white text-[10px] font-extrabold shadow-xs">
                        2 በ 1
                      </span>
                    )}

                    <PrizeVisual
                      images={imgs}
                      title={prize.title}
                      brokenMap={brokenMap}
                      onBroken={markBroken}
                      variant="card"
                    />
                  </div>

                  <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-1">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#1E1E1E] group-hover:text-[#9E2A2B] transition-colors leading-snug line-clamp-2">
                      {prize.title}
                    </h3>
                    {prize.description && (
                      <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">{prize.description}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Compact Ticket Sample Button (no redundant objective/price text) */}
        {prizes.length > 0 && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowTicketSample(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF5EB] hover:bg-[#F3E9D4] border border-[#C98A2C]/45 text-[#7A4B10] text-xs font-extrabold transition"
            >
              <Eye className="w-3.5 h-3.5 text-[#9E2A2B]" />
              የታተመውን ትኬት ናሙና ይመልከቱ
            </button>
          </div>
        )}
      </div>

      {/* MOBILE-FRIENDLY PRIZE DETAIL MODAL / BOTTOM SHEET */}
      {selectedPrize && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedPrize(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-[#FAF5EB]">
              <span className="px-3 py-1 rounded-full bg-[#9E2A2B] text-white text-xs font-extrabold">
                {selectedPrize.rank_label}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPrize(null)}
                className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-[#1E1E1E]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="h-56 sm:h-64 rounded-2xl bg-[#FAF5EB]/70 border border-[#C98A2C]/30 flex items-center justify-center overflow-hidden">
                <PrizeVisual
                  images={parsePrizeImages(selectedPrize.image_url)}
                  title={selectedPrize.title}
                  brokenMap={brokenMap}
                  onBroken={markBroken}
                  variant="modal"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-black text-[#1E1E1E]">{selectedPrize.title}</h3>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
                    {selectedPrize.winner_count} {t.winnersCount}
                  </span>
                </div>

                {splitPrizeSpecs(selectedPrize.description).length > 1 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {splitPrizeSpecs(selectedPrize.description).map((spec, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF5EB] border border-[#C98A2C]/35 text-[#1E1E1E] text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#9E2A2B]" />
                        {spec}
                      </span>
                    ))}
                  </div>
                ) : (
                  selectedPrize.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">{selectedPrize.description}</p>
                  )
                )}
              </div>

              {lottery.status === 'ACTIVE' && (
                <a
                  href="#buy"
                  onClick={() => setSelectedPrize(null)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#9E2A2B] text-white font-extrabold text-sm shadow-md"
                >
                  <TicketIcon className="w-4 h-4" />
                  {t.buyNow}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL PRINTED TICKET SAMPLE MODAL (ticket.jpg) */}
      {showTicketSample && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setShowTicketSample(false)}
        >
          <div
            className="w-full max-w-3xl bg-white rounded-3xl overflow-hidden shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#9E2A2B] text-white">
              <div className="font-bold text-sm sm:text-base">{lottery.title}</div>
              <button
                type="button"
                onClick={() => setShowTicketSample(false)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white"
                aria-label="Close sample"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 sm:p-5 bg-[#FAF5EB]">
              <img
                src="/ticket.jpg"
                alt="Official Printed Lottery Ticket"
                className="w-full h-auto rounded-xl border border-[#C98A2C]/40 shadow-md object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
