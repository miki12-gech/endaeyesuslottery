'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Share2, Trophy, ShieldCheck } from 'lucide-react';
import { Ticket } from '@/lib/types';
import { dict, Lang } from '@/lib/i18n';
import { formatEthiopianDate } from '@/lib/ethiopian-date';
import { parsePrizeImages, splitPrizeSpecs } from '@/lib/prizes';

interface ETicketCardProps {
  ticket: Ticket;
  orgName: string;
  lang: Lang;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src || src.includes('share.google')) {
      resolve(null);
      return;
    }
    const resolvedSrc = src.startsWith('https://')
      ? `/api/image-proxy?url=${encodeURIComponent(src)}`
      : src;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolvedSrc;
  });
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

export default function ETicketCard({ ticket, orgName, lang }: ETicketCardProps) {
  const t = dict[lang];
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [brokenImgs, setBrokenImgs] = useState<Record<number, boolean>>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const prizes = ticket.prizes || [];
  const mainPrize = prizes[0] || null;
  const subPrizes = prizes.slice(1, 5);
  const priceText = ticket.ticket_price ? `${ticket.ticket_price} ብር ብቻ` : '150 ብር ብቻ';
  const lotteryTitle = ticket.lottery_title || 'የምስራች ሎቶሪ';

  const verifyUrl = (() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://endaeyesus.vercel.app';
    const qs = new URLSearchParams({ q: ticket.ticket_code });
    if (ticket.qr_sig) qs.set('sig', ticket.qr_sig);
    return `${base}/verify?${qs.toString()}`;
  })();

  useEffect(() => {
    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#1A1A1A', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [verifyUrl]);

  const drawDateFormatted = formatEthiopianDate(ticket.draw_date, false);
  const mainBullets = mainPrize
    ? [mainPrize.title, ...splitPrizeSpecs(mainPrize.description)].slice(0, 5)
    : [];

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = canvasRef.current || document.createElement('canvas');
      const W = 1400;
      const H = 520;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Crisp White Ticket Paper Background (matching public/ticket.jpg)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Subtle outer paper border
      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, W - 2, H - 2);

      // 2. Top Perforation Strip (dark/white alternating dashes matching ticket.jpg)
      ctx.fillStyle = '#333333';
      for (let x = 0; x < W; x += 48) {
        ctx.fillRect(x, 0, 26, 12);
      }

      // Subtle warm beige corner leaf accents matching ticket.jpg edges
      ctx.save();
      ctx.fillStyle = 'rgba(210, 175, 130, 0.28)';
      ctx.beginPath();
      ctx.ellipse(24, 95, 16, 44, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(26, 170, 14, 38, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W - 22, H - 90, 18, 48, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W - 30, H - 170, 14, 36, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Vertical Crimson Dashed Divider Line between Left Stub and Main Ticket
      ctx.fillStyle = '#B84A4A';
      for (let y = 32; y < H - 22; y += 22) {
        ctx.fillRect(496, y, 8, 12);
      }

      // ================= LEFT STUB (x = 40 .. 475) =================
      const stubCenterX = 258;

      // Price in warm gold-ochre with dark brown offset shadow
      ctx.textAlign = 'center';
      ctx.font = '900 30px "Noto Sans Ethiopic", sans-serif';
      ctx.fillStyle = '#7A431D';
      ctx.fillText(`ዋጋ : ${priceText}`, stubCenterX + 1.5, 96.5);
      ctx.fillStyle = '#E2A84B';
      ctx.fillText(`ዋጋ : ${priceText}`, stubCenterX, 95);

      // Unique Ticket Code on Stub (Red, underlined)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9E2A2B';
      ctx.font = '900 32px "Noto Sans Ethiopic", sans-serif';
      const stubCodeLabel = `ቁጥር ፥  ${ticket.ticket_code}`;
      ctx.fillText(stubCodeLabel, 108, 168);
      const codeWidthStub = ctx.measureText(ticket.ticket_code).width;
      ctx.fillRect(216, 176, Math.max(130, codeWidthStub + 16), 3.5);

      // Full Name line
      ctx.fillStyle = '#1E1E1E';
      ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ስም', 48, 248);
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(155, 252);
      ctx.lineTo(455, 252);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(ticket.buyer_name.slice(0, 24), 162, 245);

      // Phone line
      ctx.fillStyle = '#1E1E1E';
      ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ስልክ ቁጥር', 48, 318);
      ctx.beginPath();
      ctx.moveTo(155, 322);
      ctx.lineTo(455, 322);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(ticket.phone, 164, 315);

      // Bottom-left purpose lines
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E1E1E';
      ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ገቢው ለግቢ ጉባኤ', stubCenterX, 405);
      ctx.fillText('መንፈሳዊ አገልግሎት የሚውል ይሆናል!', stubCenterX, 440);

      // ================= RIGHT MAIN TICKET BODY (x = 530 .. 1370) =================
      const mainCenterX = 950;

      // Org Name
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E1E1E';
      ctx.font = '900 24px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(orgName, mainCenterX, 68);

      // Big Lottery Title (gold-ochre with dark brown offset shadow)
      ctx.font = '900 58px "Noto Sans Ethiopic", sans-serif';
      ctx.fillStyle = '#7A431D';
      ctx.fillText(lotteryTitle.slice(0, 26), mainCenterX + 3, 141);
      ctx.fillStyle = '#E2A84B';
      ctx.fillText(lotteryTitle.slice(0, 26), mainCenterX, 138);

      // 1st Prize (Laptop) on Center-Left
      if (mainPrize) {
        const mainImgs = parsePrizeImages(mainPrize.image_url);
        const mainImg = mainImgs[0] ? await loadImage(mainImgs[0]) : null;
        if (mainImg) {
          drawImageContain(ctx, mainImg, 548, 178, 250, 195);
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E1E1E';
        ctx.font = '900 22px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(mainPrize.rank_label || '1ኛ ዕጣ', 673, 402);

        // Specs with ♥ bullets in Center-Middle
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1E1E1E';
        ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
        mainBullets.forEach((line, idx) => {
          ctx.fillText(`♥ ${line.slice(0, 22)}`, 818, 225 + idx * 36);
        });
      }

      // 2nd-5th Prizes 2x2 Grid on Right
      for (let i = 0; i < subPrizes.length; i++) {
        const sp = subPrizes[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 1120 + col * 124;
        const by = 166 + row * 122;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx, by, 108, 86, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = i === 1 ? '#B84A4A' : '#E5E7EB';
        ctx.lineWidth = i === 1 ? 2.5 : 1.5;
        ctx.stroke();

        const spUrls = parsePrizeImages(sp.image_url).slice(0, 2);
        const loadedImgs = (await Promise.all(spUrls.map((u) => loadImage(u)))).filter(
          (img): img is HTMLImageElement => Boolean(img)
        );
        if (loadedImgs.length >= 2) {
          drawImageContain(ctx, loadedImgs[0], bx + 4, by + 6, 56, 74);
          drawImageContain(ctx, loadedImgs[1], bx + 48, by + 6, 56, 74);
        } else if (loadedImgs.length === 1) {
          drawImageContain(ctx, loadedImgs[0], bx + 6, by + 6, 96, 74);
        }
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E1E1E';
        ctx.font = '900 17px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(sp.rank_label, bx + 54, by + 107);
      }

      // Bottom-Left of Main Body: Unique Ticket Code (crimson underlined)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9E2A2B';
      ctx.font = '900 32px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(`ቁጥር ፥  ${ticket.ticket_code}`, 540, 470);
      const codeWidthMain = ctx.measureText(ticket.ticket_code).width;
      ctx.fillRect(648, 478, Math.max(130, codeWidthMain + 16), 3.5);

      // Bottom-Center: Draw Date
      if (drawDateFormatted) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E1E1E';
        ctx.font = '900 22px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`${drawDateFormatted} ይወጣል /`, 1020, 468);
      }

      // Bottom-Right: Unique Anti-Fake QR Stamp
      if (qrDataUrl) {
        const qrImg = await loadImage(qrDataUrl);
        if (qrImg) {
          ctx.save();
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#9E2A2B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(1262, 404, 102, 102, 10);
          ctx.fill();
          ctx.stroke();
          ctx.drawImage(qrImg, 1268, 410, 90, 90);
          ctx.restore();
        }
      }

      const link = document.createElement('a');
      link.download = `ticket-${ticket.ticket_code}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const shareText = `እኔ ለ${orgName} (${lotteryTitle}) ሎተሪ ተሳትፌያለሁ! (ትኬት: ${ticket.ticket_code})`;
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    if (navigator.share) {
      try {
        await navigator.share({ title: orgName, text: shareText, url: shareUrl });
        return;
      } catch {
        // fallback below
      }
    }
    const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
    window.open(tgUrl, '_blank');
  };

  return (
    <div className="space-y-3">
      {/* Official White Paper Ticket Card Identical to public/ticket.jpg */}
      <div className="rounded-2xl overflow-hidden bg-white text-[#1E1E1E] border border-slate-300 shadow-xl">
        {/* Top Perforation Bar matching ticket.jpg */}
        <div
          aria-hidden="true"
          className="h-2.5 w-full"
          style={{
            background:
              'repeating-linear-gradient(90deg, #333333 0px, #333333 16px, #FFFFFF 16px, #FFFFFF 28px)',
          }}
        />

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* LEFT STUB (matches left stub of ticket.jpg) */}
          <div className="md:col-span-4 p-4 sm:p-6 flex flex-col justify-between gap-4 border-b-2 md:border-b-0 md:border-r-[3px] border-dashed border-[#B84A4A] bg-white">
            <div className="space-y-3">
              <div
                className="text-center text-lg sm:text-xl font-black text-[#E2A84B]"
                style={{ textShadow: '1.5px 1.5px 0px #7A431D' }}
              >
                ዋጋ : {priceText}
              </div>

              <div className="text-center text-xl sm:text-2xl font-black text-[#9E2A2B]">
                <span>ቁጥር ፥ </span>
                <span className="border-b-2 border-[#9E2A2B] pb-0.5 font-mono">{ticket.ticket_code}</span>
              </div>

              <div className="space-y-2.5 pt-2 text-xs sm:text-sm font-bold text-[#1E1E1E]">
                <div className="flex items-end gap-2">
                  <span className="shrink-0">ሙሉ ስም</span>
                  <span className="flex-1 border-b border-slate-400 pb-0.5 truncate text-slate-900">
                    {ticket.buyer_name}
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <span className="shrink-0">ስልክ ቁጥር</span>
                  <span className="flex-1 border-b border-slate-400 pb-0.5 font-mono truncate text-slate-900">
                    {ticket.phone}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-center text-xs sm:text-sm font-extrabold text-[#1E1E1E] leading-snug pt-2">
              ሙሉ ገቢው ለግቢ ጉባኤ
              <br />
              መንፈሳዊ አገልግሎት የሚውል ይሆናል!
            </div>
          </div>

          {/* RIGHT MAIN TICKET BODY (matches main body of ticket.jpg) */}
          <div className="md:col-span-8 p-4 sm:p-6 flex flex-col justify-between gap-4 bg-white">
            {/* Org & Title */}
            <div className="text-center space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-[#1E1E1E]">{orgName}</div>
              <h4
                className="text-2xl sm:text-4xl font-black text-[#E2A84B] tracking-tight"
                style={{ textShadow: '2px 2px 0px #7A431D' }}
              >
                {lotteryTitle}
              </h4>
            </div>

            {/* Prizes Area (1st left, specs middle, 2nd-5th 2x2 grid right) */}
            {prizes.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-center">
                {/* 1st Prize */}
                {mainPrize && (() => {
                  const mainImgs = parsePrizeImages(mainPrize.image_url);
                  const mainSrc = mainImgs[0];
                  return (
                    <div className="sm:col-span-7 flex flex-col xs:flex-row sm:flex-row items-center gap-3">
                      <div className="w-28 sm:w-32 shrink-0 text-center space-y-1">
                        <div className="h-24 rounded-xl bg-white flex items-center justify-center overflow-hidden">
                          {mainSrc && !brokenImgs[mainPrize.id] ? (
                            <img
                              src={mainSrc}
                              alt={mainPrize.title}
                              onError={() => setBrokenImgs((p) => ({ ...p, [mainPrize.id]: true }))}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Trophy className="w-10 h-10 text-[#9E2A2B]" />
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-black text-[#1E1E1E]">
                          {mainPrize.rank_label}
                        </div>
                      </div>

                      <div className="text-xs sm:text-sm space-y-1 text-[#1E1E1E] font-bold min-w-0">
                        {mainBullets.map((line, i) => (
                          <div key={i} className="truncate">
                            ♥ {line}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* 2nd-5th Prizes 2x2 Grid */}
                {subPrizes.length > 0 && (
                  <div className="sm:col-span-5 grid grid-cols-2 gap-2">
                    {subPrizes.map((sp, idx) => {
                      const spImgs = parsePrizeImages(sp.image_url);
                      return (
                        <div key={sp.id} className="text-center space-y-0.5">
                          <div
                            className={`h-16 rounded-xl bg-white overflow-hidden flex items-center justify-center p-1 gap-0.5 ${
                              idx === 1 ? 'border-2 border-[#B84A4A]' : 'border border-slate-200'
                            }`}
                          >
                            {spImgs.length >= 2 && !brokenImgs[sp.id] ? (
                              <>
                                <img
                                  src={spImgs[0]}
                                  alt={`${sp.title} 1`}
                                  onError={() => setBrokenImgs((p) => ({ ...p, [sp.id]: true }))}
                                  className="w-1/2 h-full object-contain"
                                />
                                <img
                                  src={spImgs[1]}
                                  alt={`${sp.title} 2`}
                                  onError={() => setBrokenImgs((p) => ({ ...p, [sp.id]: true }))}
                                  className="w-1/2 h-full object-contain"
                                />
                              </>
                            ) : spImgs[0] && !brokenImgs[sp.id] ? (
                              <img
                                src={spImgs[0]}
                                alt={sp.title}
                                onError={() => setBrokenImgs((p) => ({ ...p, [sp.id]: true }))}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-[10px] font-bold text-[#9E2A2B] px-1 truncate">{sp.title}</span>
                            )}
                          </div>
                          <div className="text-[11px] font-black text-[#1E1E1E]">{sp.rank_label}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Bottom Row: Ticket Code (bottom-left) + Draw Date (bottom-center) + Unique QR Stamp (bottom-right) */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="text-lg sm:text-xl font-black text-[#9E2A2B]">
                  <span>ቁጥር ፥ </span>
                  <span className="border-b-2 border-[#9E2A2B] pb-0.5 font-mono">{ticket.ticket_code}</span>
                </div>
                {drawDateFormatted && (
                  <div className="text-xs sm:text-sm font-black text-[#1E1E1E]">
                    {drawDateFormatted} ይወጣል /
                  </div>
                )}
              </div>

              {/* Unique Anti-Fake QR Stamp in the Bottom-Right */}
              <div className="flex flex-col items-center gap-1 ml-auto">
                <div className="p-1.5 rounded-xl bg-white border-2 border-[#9E2A2B] shadow-xs">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt={`QR ${ticket.ticket_code}`} className="w-20 h-20 sm:w-22 sm:h-22" />
                  ) : (
                    <div className="w-20 h-20 bg-slate-100 animate-pulse rounded" />
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#9E2A2B]">
                  <ShieldCheck className="w-3 h-3" />
                  ማህተም • QR
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
        <button
          onClick={handleDownloadPng}
          disabled={downloading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white font-bold text-xs shadow transition"
        >
          <Download className="w-4 h-4" />
          {t.downloadTicket}
        </button>
        <button
          onClick={handleShare}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 rounded-xl bg-white border border-[#C98A2C] text-[#1E1E1E] font-bold text-xs hover:bg-[#FAF5EB] transition"
        >
          <Share2 className="w-3.5 h-3.5 text-[#9E2A2B]" />
          {t.shareTicket}
        </button>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
