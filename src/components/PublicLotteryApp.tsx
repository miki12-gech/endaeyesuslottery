'use client';

import { useState } from 'react';
import {
  Calendar,
  MapPin,
  Radio,
  Phone,
  Send,
  ChevronDown,
  Award,
  Ticket as TicketIcon,
  Search,
} from 'lucide-react';
import { FaqItem, Lottery, PaymentAccount, SiteSettings } from '@/lib/types';
import { normalizeThemeConfig, hexToRgbChannels } from '@/lib/theme';
import { dict, Lang } from '@/lib/i18n';
import { formatEthiopianDate } from '@/lib/ethiopian-date';
import Navbar from './Navbar';
import CountdownTimer from './CountdownTimer';
import PrizesShowcase from './PrizesShowcase';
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

  return (
    <div style={themeStyle} className="min-h-screen flex flex-col bg-white overflow-x-clip">
      <Navbar orgName={settings.org_name} lang={lang} setLang={setLang} />

      {/* HERO + INTEGRATED 5 REWARDS (Diagonal White Layout matching ticket.jpg palette) */}
      {currentLottery ? (
        <PrizesShowcase
          lottery={currentLottery}
          lang={lang}
          heroSlot={
            <div className="text-center lg:text-left space-y-4">
              {lotteries.length > 1 && (
                <div className="flex flex-wrap justify-center lg:justify-start gap-2">
                  {lotteries.map((lot) => (
                    <button
                      key={lot.id}
                      onClick={() => setSelectedLotteryId(lot.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                        currentLottery.id === lot.id
                          ? 'bg-[#9E2A2B] text-white border-[#9E2A2B] shadow-xs'
                          : 'bg-white text-[#111111] border-neutral-300 hover:border-[#D99B38]'
                      }`}
                    >
                      {lot.title} {lot.status === 'COMPLETED' ? '(ተጠናቋል)' : ''}
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <h1
                  className={`text-[clamp(2.2rem,9.2vw,3.75rem)] whitespace-nowrap ${headingWeightClass} tracking-tight leading-tight text-[#D99B38]`}
                  style={{ textShadow: '2px 2px 0px #5C2E14' }}
                >
                  {currentLottery.title}
                </h1>

                <p className="text-[15px] sm:text-lg text-[#262626] leading-relaxed max-w-xl mx-auto lg:mx-0 font-semibold">
                  {currentLottery.description || currentLottery.subtitle || settings.hero_tagline}
                </p>
              </div>

              {/* Visible on large screens; on mobile/tablet moved to the always-visible bottom footer */}
              <div className="hidden lg:flex flex-wrap items-center gap-2.5 pt-1">
                {currentLottery.status === 'ACTIVE' && (
                  <a
                    href="#buy"
                    className="px-7 py-3 rounded-xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white font-extrabold text-sm shadow-sm transition text-center"
                  >
                    {t.buyNow}
                  </a>
                )}
                <a
                  href="#verify"
                  className="px-6 py-3 rounded-xl bg-white hover:bg-[#FAF5EB] text-[#111111] font-bold text-sm border border-[#D99B38] transition text-center"
                >
                  {t.verifyMyTicket}
                </a>
              </div>
            </div>
          }
        />
      ) : (
        <section className="bg-white border-b border-neutral-200 py-14 px-4 text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111111]">{settings.org_name}</h1>
          <p className="text-neutral-600 max-w-xl mx-auto">{t.noActiveLottery}</p>
        </section>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-8 sm:py-12 space-y-10 sm:space-y-14">
        {/* WINNERS BANNER (Appears automatically if admin publishes winners) */}
        {currentLottery && currentLottery.winners && currentLottery.winners.length > 0 && (
          <section className="bg-white border-2 border-[#C98A2C] rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-2 text-[#9E2A2B] font-bold text-sm">
                <Award className="w-5 h-5" />
                {t.winnersTitle}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E1E1E]">{currentLottery.title}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentLottery.winners.map((w) => (
                <div
                  key={w.id}
                  className="bg-[#FAF8F4] rounded-2xl p-5 border border-[#C98A2C]/40 shadow-xs flex flex-col gap-2"
                >
                  <span className="inline-block self-start text-xs font-extrabold px-3 py-1 rounded-full bg-[#FAF5EB] border border-[#C98A2C]/40 text-[#8A5410]">
                    🏆 {w.rank_label}
                  </span>
                  <div className="font-bold text-[#1E1E1E]">{w.prize_title}</div>
                  <div className="font-mono text-2xl font-extrabold text-[#9E2A2B]">{w.ticket_code}</div>
                  {w.winner_name && <div className="text-sm text-slate-600">አሸናፊ: {w.winner_name}</div>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* DRAW SCHEDULE & COUNTDOWN (No repeated description or org name) */}
        {currentLottery && (
          <section className="bg-white border border-[#C98A2C]/40 rounded-3xl p-5 sm:p-8 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6">
                <CountdownTimer targetDate={currentLottery.draw_date} lang={lang} />
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FAF8F4] border border-slate-200">
                  <Calendar className="w-5 h-5 text-[#9E2A2B] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-500 font-semibold">{t.drawDateLabel}</div>
                    <div className="font-extrabold text-[#1E1E1E]">
                      {formatEthiopianDate(currentLottery.draw_date, true)}
                    </div>
                  </div>
                </div>

                {currentLottery.draw_location && (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FAF8F4] border border-slate-200">
                    <MapPin className="w-5 h-5 text-[#9E2A2B] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500 font-semibold">{t.drawPlaceLabel}</div>
                      <div className="font-extrabold text-[#1E1E1E]">{currentLottery.draw_location}</div>
                    </div>
                  </div>
                )}

                {currentLottery.livestream_url && (
                  <a
                    href={currentLottery.livestream_url}
                    target="_blank"
                    rel="noreferrer"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white font-bold text-xs transition"
                  >
                    <Radio className="w-4 h-4" />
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
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111111] text-center">{t.faqTitle}</h2>
            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-sm"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-bold text-[#111111] text-sm sm:text-base"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#9E2A2B] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-sm text-neutral-700 leading-relaxed border-t border-neutral-100 pt-3">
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
      <footer className="bg-[#FAF5EB] text-[#111111] mt-12 pb-24 lg:pb-0 border-t-2 border-[#D99B38]/60">
        <div className="max-w-6xl mx-auto px-4 py-9 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2">
            <h4 className="font-extrabold text-[#111111] text-base">{settings.org_name}</h4>
            {settings.location_text && (
              <div className="flex items-center gap-2 text-xs text-neutral-700 font-medium">
                <MapPin className="w-4 h-4 text-[#9E2A2B] shrink-0" />
                {settings.location_text}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="font-extrabold text-[#9E2A2B]">{t.contactTitle}</h4>
            {settings.support_phone_1 && (
              <a href={`tel:${settings.support_phone_1}`} className="flex items-center gap-2 text-[#111111] font-semibold hover:text-[#9E2A2B]">
                <Phone className="w-4 h-4 text-[#D99B38]" />
                {settings.support_phone_1}
              </a>
            )}
            {settings.support_phone_2 && (
              <a href={`tel:${settings.support_phone_2}`} className="flex items-center gap-2 text-[#111111] font-semibold hover:text-[#9E2A2B]">
                <Phone className="w-4 h-4 text-[#D99B38]" />
                {settings.support_phone_2}
              </a>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="font-extrabold text-[#9E2A2B]">ቴሌግራም</h4>
            {settings.telegram_channel_url && (
              <a
                href={settings.telegram_channel_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white transition font-bold text-xs shadow-sm"
              >
                <Send className="w-4 h-4" />
                የቴሌግራም ቻናል / ቦት ይቀላቀሉ
              </a>
            )}
            <div className="text-xs text-neutral-600 pt-1">
              © {new Date().getFullYear()} {settings.org_name}
            </div>
          </div>
        </div>
      </footer>

      {/* ALWAYS-VISIBLE MOBILE/SMALL-SCREEN STICKY FOOTER ACTION BAR */}
      {currentLottery && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-[#D99B38]/60 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2 max-w-md mx-auto">
            {currentLottery.status === 'ACTIVE' && (
              <a
                href="#buy"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-[#9E2A2B] text-white font-extrabold text-xs shadow-sm active:scale-[0.98] transition"
              >
                <TicketIcon className="w-4 h-4 shrink-0" />
                <span>{t.buyNow}</span>
              </a>
            )}
            <a
              href="#verify"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-[#FAF5EB] border border-[#D99B38] text-[#111111] font-extrabold text-xs shadow-xs active:scale-[0.98] transition"
            >
              <Search className="w-4 h-4 text-[#9E2A2B] shrink-0" />
              <span>{t.verifyMyTicket}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
