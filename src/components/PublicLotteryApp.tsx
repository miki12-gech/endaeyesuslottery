'use client';

import { useState } from 'react';
import {
  Trophy,
  Calendar,
  MapPin,
  Radio,
  Phone,
  Send,
  ChevronDown,
  Award,
  HeartHandshake,
} from 'lucide-react';
import { FaqItem, Lottery, PaymentAccount, SiteSettings } from '@/lib/types';
import { normalizeThemeConfig, hexToRgbChannels } from '@/lib/theme';
import { dict, Lang } from '@/lib/i18n';
import Navbar from './Navbar';
import CountdownTimer from './CountdownTimer';
import PurchaseForm from './PurchaseForm';
import VerifySection from './VerifySection';

interface PublicLotteryAppProps {
  settings: SiteSettings;
  lotteries: Lottery[];
  accounts: PaymentAccount[];
  faqs: FaqItem[];
}

export default function PublicLotteryApp({
  settings,
  lotteries,
  accounts,
  faqs,
}: PublicLotteryAppProps) {
  const [lang, setLang] = useState<Lang>('am');
  const [selectedLotteryId, setSelectedLotteryId] = useState<number>(lotteries[0]?.id || 0);
  const [openFaq, setOpenFaq] = useState<number | null>(faqs[0]?.id || null);
  const [recentPhone, setRecentPhone] = useState<string>('');
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  const t = dict[lang];
  const currentLottery = lotteries.find((l) => l.id === selectedLotteryId) || lotteries[0] || null;

  const theme = normalizeThemeConfig(settings.theme_config);
  const fontVar =
    theme.ethiopicFont === 'abyssinica'
      ? 'var(--font-abyssinica)'
      : theme.ethiopicFont === 'noto-serif'
      ? 'var(--font-ethiopic-serif)'
      : 'var(--font-ethiopic)';
  const scalePx = theme.fontSizeScale === 'sm' ? '14px' : theme.fontSizeScale === 'lg' ? '18px' : '16px';
  const headingWeightClass =
    theme.headingWeight === 'normal'
      ? 'font-normal'
      : theme.headingWeight === 'semibold'
      ? 'font-semibold'
      : theme.headingWeight === 'bold'
      ? 'font-bold'
      : 'font-extrabold';

  const themeStyle = {
    '--theme-primary': theme.primaryColor,
    '--theme-primary-rgb': hexToRgbChannels(theme.primaryColor, '15 35 66'),
    '--theme-accent': theme.accentColor,
    '--theme-accent-rgb': hexToRgbChannels(theme.accentColor, '201 162 39'),
    '--theme-secondary': theme.secondaryColor,
    '--theme-secondary-rgb': hexToRgbChannels(theme.secondaryColor, '110 20 35'),
    '--theme-bg': theme.bgColor,
    '--theme-bg-rgb': hexToRgbChannels(theme.bgColor, '250 247 240'),
    '--theme-text': theme.textColor,
    '--theme-font': fontVar,
    backgroundColor: theme.bgColor,
    color: theme.textColor,
    fontFamily: `${fontVar}, var(--font-latin), system-ui, sans-serif`,
    fontSize: scalePx,
  } as React.CSSProperties;

  const progressPct = currentLottery
    ? Math.min(100, Math.round(((currentLottery.sold_count || 0) / currentLottery.target_tickets) * 100))
    : 0;

  return (
    <div style={themeStyle} className="min-h-screen flex flex-col">
      <Navbar orgName={settings.org_name} lang={lang} setLang={setLang} />

      {/* HERO SECTION */}
      <section className="hero-pattern text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 py-14 sm:py-20 text-center relative z-10 space-y-7">

          {/* Multi-lottery selector if admin has more than 1 active/completed lottery */}
          {lotteries.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2">
              {lotteries.map((lot) => (
                <button
                  key={lot.id}
                  onClick={() => setSelectedLotteryId(lot.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition ${
                    currentLottery?.id === lot.id
                      ? 'bg-gold text-navy border-gold shadow'
                      : 'bg-white/10 text-slate-200 border-white/20 hover:bg-white/20'
                  }`}
                >
                  {lot.title} {lot.status === 'COMPLETED' ? '(ተጠናቋል)' : ''}
                </button>
              ))}
            </div>
          )}

          {currentLottery ? (
            <>
              <div className="space-y-3 max-w-3xl mx-auto">
                <h1 className={`text-3xl sm:text-5xl ${headingWeightClass} tracking-tight leading-tight text-white`}>
                  {currentLottery.title}
                </h1>
                <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
                  {currentLottery.subtitle || settings.hero_tagline}
                </p>
              </div>

              <CountdownTimer targetDate={currentLottery.draw_date} lang={lang} />

              {/* Progress bar */}
              <div className="max-w-lg mx-auto bg-white/10 backdrop-blur-md border border-gold/25 rounded-2xl p-4 text-left space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-200">
                    {t.ticketsSold}:{' '}
                    <strong className="text-gold-light font-extrabold">
                      {(currentLottery.sold_count || 0).toLocaleString()}
                    </strong>
                  </span>
                  <span className="text-slate-300">
                    {t.goal}: {currentLottery.target_tickets.toLocaleString()} ({progressPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-navy-dark overflow-hidden border border-white/10">
                  <div
                    className="h-full gold-shimmer rounded-full transition-all duration-700"
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                {currentLottery.status === 'ACTIVE' && (
                  <a
                    href="#buy"
                    className="px-8 py-4 rounded-2xl gold-shimmer text-navy font-extrabold text-base shadow-xl hover:scale-[1.02] transition"
                  >
                    {t.buyNow} — {currentLottery.ticket_price} {t.birr}
                  </a>
                )}
                <a
                  href="#verify"
                  className="px-7 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/25 transition"
                >
                  {t.verifyMyTicket}
                </a>
              </div>
            </>
          ) : (
            <div className="py-10 space-y-4">
              <h1 className="text-3xl sm:text-4xl font-extrabold">{settings.org_name}</h1>
              <p className="text-slate-200 max-w-xl mx-auto">{t.noActiveLottery}</p>
            </div>
          )}
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-12 space-y-16">
        {/* WINNERS BANNER (Appears automatically if admin publishes winners) */}
        {currentLottery && currentLottery.winners && currentLottery.winners.length > 0 && (
          <section className="bg-gradient-to-br from-amber-50 via-white to-amber-50/70 border-2 border-gold rounded-3xl p-6 sm:p-8 shadow-lg space-y-6">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-2 text-burgundy font-bold text-sm">
                <Award className="w-5 h-5" />
                {t.winnersTitle}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">{currentLottery.title}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentLottery.winners.map((w) => (
                <div
                  key={w.id}
                  className="bg-white rounded-2xl p-5 border border-gold/40 shadow-sm flex flex-col gap-2"
                >
                  <span className="inline-block self-start text-xs font-extrabold px-3 py-1 rounded-full bg-gold/20 text-navy">
                    🏆 {w.rank_label}
                  </span>
                  <div className="font-bold text-navy">{w.prize_title}</div>
                  <div className="font-mono text-2xl font-extrabold text-burgundy">{w.ticket_code}</div>
                  {w.winner_name && <div className="text-sm text-slate-600">አሸናፊ: {w.winner_name}</div>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PRIZES SHOWCASE */}
        {currentLottery && currentLottery.prizes && currentLottery.prizes.length > 0 && (
          <section id="prizes" className="scroll-mt-24 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-gold-dark">
                {t.prizesSubtitle}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">{t.prizesTitle}</h2>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                currentLottery.prizes.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
              } gap-6`}
            >
              {currentLottery.prizes.map((prize, idx) => {
                const showImage = Boolean(prize.image_url) && !brokenImages[prize.id];
                return (
                  <div
                    key={prize.id}
                    style={{ animationDelay: `${idx * 110}ms` }}
                    className={`group animate-fade-up rounded-3xl bg-white border overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col ${
                      idx === 0
                        ? 'border-gold ring-2 ring-gold/40 animate-glow-gold'
                        : 'border-slate-200 hover:border-gold/60'
                    }`}
                  >
                    {showImage ? (
                      <div className="relative h-48 bg-parchment overflow-hidden">
                        <img
                          src={prize.image_url}
                          alt={prize.title}
                          onError={() => setBrokenImages((prev) => ({ ...prev, [prize.id]: true }))}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-navy/35 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity duration-500" />
                      </div>
                    ) : (
                      <div
                        className={`relative h-36 flex items-center justify-center overflow-hidden ${
                          idx === 0
                            ? 'bg-gradient-to-br from-navy via-navy-light to-navy text-gold-light'
                            : idx === 1
                            ? 'bg-gradient-to-br from-burgundy via-burgundy-light to-burgundy text-gold-light'
                            : 'bg-gradient-to-br from-slate-800 via-navy to-slate-900 text-gold-light'
                        }`}
                      >
                        <Trophy className="w-14 h-14 opacity-90 animate-float-slow group-hover:scale-110 transition-transform duration-500" />
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            idx === 0
                              ? 'gold-shimmer text-navy shadow-sm'
                              : 'bg-gold/20 text-navy'
                          }`}
                        >
                          {prize.rank_label}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {prize.winner_count} {t.winnersCount}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-navy group-hover:text-burgundy transition-colors">
                        {prize.title}
                      </h3>
                      {prize.description && (
                        <p className="text-sm text-slate-600 leading-relaxed flex-1">{prize.description}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* MISSION & TRANSPARENCY */}
        {currentLottery && (
          <section className="bg-navy text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
              <div className="lg:col-span-2 space-y-4">
                <div className="inline-flex items-center gap-2 text-gold-light text-sm font-bold">
                  <HeartHandshake className="w-5 h-5" />
                  {t.missionTitle}
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">{settings.org_name}</h2>
                <p className="text-slate-200 leading-relaxed text-sm sm:text-base">
                  {currentLottery.description || settings.about_text}
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur border border-gold/30 rounded-2xl p-5 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-gold-light shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-300">{t.drawDateLabel}</div>
                    <div className="font-bold">
                      {new Date(currentLottery.draw_date).toLocaleString('am-ET', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>

                {currentLottery.draw_location && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gold-light shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-300">{t.drawPlaceLabel}</div>
                      <div className="font-bold">{currentLottery.draw_location}</div>
                    </div>
                  </div>
                )}

                {currentLottery.livestream_url && (
                  <a
                    href={currentLottery.livestream_url}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-burgundy hover:bg-burgundy-light text-white font-bold text-xs transition"
                  >
                    <Radio className="w-4 h-4 animate-pulse" />
                    {t.watchLive}
                  </a>
                )}
              </div>
            </div>
          </section>
        )}

        {/* PURCHASE FORM */}
        {currentLottery && currentLottery.status === 'ACTIVE' && (
          <section id="buy" className="scroll-mt-24">
            <PurchaseForm
              lottery={currentLottery}
              accounts={accounts}
              lang={lang}
              onOrderSubmitted={(phone) => setRecentPhone(phone)}
            />
          </section>
        )}

        {/* VERIFY & DOWNLOAD E-TICKET */}
        <section id="verify" className="scroll-mt-24">
          <VerifySection orgName={settings.org_name} lang={lang} initialQuery={recentPhone} />
        </section>

        {/* FAQ ACCORDION */}
        {faqs.length > 0 && (
          <section id="faq" className="scroll-mt-24 max-w-3xl mx-auto space-y-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy text-center">{t.faqTitle}</h2>
            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-bold text-navy text-sm sm:text-base"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-gold-dark shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-navy-dark text-slate-300 mt-16">
        <div className="tilet-bar" />
        <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2">
            <h4 className="font-extrabold text-white text-base">{settings.org_name}</h4>
            <p className="text-xs text-slate-400 leading-relaxed">{settings.about_text}</p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-gold-light">{t.contactTitle}</h4>
            {settings.support_phone_1 && (
              <a href={`tel:${settings.support_phone_1}`} className="flex items-center gap-2 hover:text-white">
                <Phone className="w-4 h-4 text-gold" />
                {settings.support_phone_1}
              </a>
            )}
            {settings.support_phone_2 && (
              <a href={`tel:${settings.support_phone_2}`} className="flex items-center gap-2 hover:text-white">
                <Phone className="w-4 h-4 text-gold" />
                {settings.support_phone_2}
              </a>
            )}
            {settings.location_text && (
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin className="w-4 h-4 text-gold shrink-0" />
                {settings.location_text}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-gold-light">ቴሌግራም</h4>
            {settings.telegram_channel_url && (
              <a
                href={settings.telegram_channel_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600/20 border border-sky-400/40 text-sky-300 hover:bg-sky-600 hover:text-white transition font-semibold text-xs"
              >
                <Send className="w-4 h-4" />
                የቴሌግራም ቻናል / ቦት ይቀላቀሉ
              </a>
            )}
            <div className="text-xs text-slate-500 pt-2">
              © {new Date().getFullYear()} {settings.org_name}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
