'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Share2, Trophy } from 'lucide-react';
import { Ticket } from '@/lib/types';
import { dict, Lang } from '@/lib/i18n';
import { formatEthiopianDate } from '@/lib/ethiopian-date';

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
  const priceText = ticket.ticket_price ? `${ticket.ticket_price} ብር ብቻ` : 'የበረከት ትኬት';
  const lotteryTitle = ticket.lottery_title || 'የበረከት ሎተሪ';

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verify?q=${encodeURIComponent(ticket.ticket_code)}`
      : `https://endaeyesus.vercel.app/verify?q=${encodeURIComponent(ticket.ticket_code)}`;

  useEffect(() => {
    QRCode.toDataURL(verifyUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#0F2342', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [verifyUrl]);

  const drawDateFormatted = formatEthiopianDate(ticket.draw_date, false);

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = canvasRef.current || document.createElement('canvas');
      const W = 1280;
      const H = 520;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Warm Cream / Parchment Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#F3EFE6');
      bgGrad.addColorStop(0.5, '#EDE7DA');
      bgGrad.addColorStop(1, '#E7E0D0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle border
      ctx.strokeStyle = 'rgba(123, 36, 36, 0.25)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, W - 16, H - 16);

      // 2. Subtle Gold Corner Leaf/Petal Accents (top-left & bottom-right)
      ctx.save();
      ctx.fillStyle = 'rgba(196, 152, 72, 0.28)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(22 + i * 16, 40 + i * 26, 26, 11, -0.5 + i * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(W - 22 - i * 16, H - 40 - i * 26, 26, 11, -0.5 + i * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Vertical Dotted Burgundy Divider (at x = 445)
      const divX = 445;
      ctx.save();
      ctx.fillStyle = '#7B2424';
      for (let y = 18; y < H - 16; y += 22) {
        ctx.fillRect(divX - 4, y, 8, 11);
      }
      ctx.restore();

      // ================= LEFT STUB =================
      // Price Header
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.font = 'bold 30px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(`ዋጋ : ${priceText}`, 225, 76);
      ctx.fillStyle = '#C9982E';
      ctx.fillText(`ዋጋ : ${priceText}`, 223, 74);

      // Stub Ticket Code
      ctx.fillStyle = '#7B2424';
      ctx.font = 'bold 32px "Noto Sans Ethiopic", monospace';
      const stubCodeText = `ቁጥር ፥ ${ticket.ticket_code}`;
      ctx.fillText(stubCodeText, 223, 145);
      const stubCodeWidth = Math.min(340, ctx.measureText(stubCodeText).width);
      ctx.fillRect(223 - stubCodeWidth / 2, 154, stubCodeWidth, 3);

      // Buyer Name line
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ስም', 42, 224);
      ctx.font = 'bold 22px "Noto Sans Ethiopic", sans-serif';
      ctx.fillStyle = '#0F2342';
      ctx.fillText(ticket.buyer_name.slice(0, 26), 148, 222);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(142, 232);
      ctx.lineTo(408, 232);
      ctx.stroke();

      // Phone line
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ስልክ ቁጥር', 42, 294);
      ctx.font = 'bold 22px monospace';
      ctx.fillStyle = '#0F2342';
      ctx.fillText(ticket.phone, 152, 292);
      ctx.beginPath();
      ctx.moveTo(146, 302);
      ctx.lineTo(408, 302);
      ctx.stroke();

      // Mission Footer on Stub
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 18px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ገቢው ለግቢ ጉባኤ', 223, 385);
      ctx.fillText('መንፈሳዊ አገልግሎት የሚውል ይሆናል!', 223, 418);

      // ================= RIGHT MAIN BODY =================
      const rightCenterX = 855;

      // Org Name + Small Logo Badge
      const logoImg = await loadImage('/logo.jpg');
      ctx.textAlign = 'center';
      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(rightCenterX - 155, 42, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#C9982E';
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(logoImg, rightCenterX - 172, 25, 34, 34);
        ctx.restore();
      }
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 22px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(orgName, rightCenterX + 10, 50);

      // Big Gold Dynamic Lottery Title (with shadow like physical ticket)
      const titleDisplay = lotteryTitle.slice(0, 32);
      ctx.font = '900 46px "Noto Sans Ethiopic", sans-serif';
      ctx.fillStyle = 'rgba(40, 22, 5, 0.35)';
      ctx.fillText(titleDisplay, rightCenterX + 3, 114);
      ctx.fillStyle = '#C9982E';
      ctx.fillText(titleDisplay, rightCenterX, 111);

      // Main Prize Showcase (1st Prize + 2nd-5th Prizes)
      if (mainPrize) {
        const mainImg = await loadImage(mainPrize.image_url);
        if (mainImg) {
          ctx.save();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(475, 145, 195, 150);
          ctx.strokeStyle = 'rgba(201, 152, 46, 0.5)';
          ctx.lineWidth = 2;
          ctx.strokeRect(475, 145, 195, 150);
          drawImageContain(ctx, mainImg, 481, 151, 183, 138);
          ctx.restore();
        } else {
          ctx.fillStyle = '#0F2342';
          ctx.fillRect(475, 145, 195, 150);
          ctx.fillStyle = '#E5C65C';
          ctx.font = 'bold 44px sans-serif';
          ctx.fillText('🏆', 572, 232);
        }

        // 1st prize label below image
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 22px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(mainPrize.rank_label || '1ኛ ዕጣ', 572, 324);

        // Prize title & description bullets in middle
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0F2342';
        ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`♥ ${mainPrize.title.slice(0, 22)}`, 688, 182);

        if (mainPrize.description) {
          ctx.fillStyle = '#334155';
          ctx.font = '600 17px "Noto Sans Ethiopic", sans-serif';
          const parts = mainPrize.description
            .split(/[,•\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 4);
          parts.forEach((line, idx) => {
            ctx.fillText(`♥ ${line.slice(0, 24)}`, 688, 218 + idx * 30);
          });
        }
      }

      // 2nd-5th Prizes 2x2 Grid on Right
      for (let i = 0; i < subPrizes.length; i++) {
        const sp = subPrizes[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 970 + col * 135;
        const by = 142 + row * 124;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, by, 118, 92);
        ctx.strokeStyle = 'rgba(123, 36, 36, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, 118, 92);

        const spImg = await loadImage(sp.image_url);
        if (spImg) {
          drawImageContain(ctx, spImg, bx + 5, by + 5, 108, 82);
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0F2342';
          ctx.font = 'bold 14px "Noto Sans Ethiopic", sans-serif';
          ctx.fillText(sp.title.slice(0, 12), bx + 59, by + 52);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 16px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(sp.rank_label, bx + 59, by + 112);
      }

      // Bottom Row: Ticket Code + Draw Date + QR Code
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7B2424';
      ctx.font = 'bold 34px "Noto Sans Ethiopic", monospace';
      const mainCodeText = `ቁጥር ፥ ${ticket.ticket_code}`;
      ctx.fillText(mainCodeText, 475, 456);
      const mainCodeW = Math.min(340, ctx.measureText(mainCodeText).width);
      ctx.fillRect(475, 466, mainCodeW, 3);

      if (drawDateFormatted) {
        ctx.fillStyle = '#0F2342';
        ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`${drawDateFormatted} ይወጣል`, 775, 456);
      }

      if (qrDataUrl) {
        const qrImg = await loadImage(qrDataUrl);
        if (qrImg) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(1142, 396, 108, 108);
          ctx.strokeStyle = '#C9982E';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(1142, 396, 108, 108);
          ctx.drawImage(qrImg, 1147, 401, 98, 98);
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
      {/* Physical-Style Parchment Ticket Card */}
      <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#F3EFE6] via-[#EDE7DA] to-[#E6DFCE] text-slate-900 border-2 border-[#7B2424]/30 shadow-xl relative">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT STUB */}
          <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-4 border-b-4 lg:border-b-0 lg:border-r-4 border-dotted border-[#7B2424]">
            <div className="text-center space-y-2">
              <div className="text-lg sm:text-xl font-extrabold text-[#C9982E] drop-shadow-sm">
                ዋጋ : {priceText}
              </div>
              <div className="inline-block text-xl sm:text-2xl font-extrabold font-mono text-[#7B2424] border-b-2 border-[#7B2424] pb-0.5">
                ቁጥር ፥ {ticket.ticket_code}
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-slate-700 shrink-0">ሙሉ ስም</span>
                <span className="flex-1 border-b border-slate-400 font-bold text-navy pb-0.5 truncate">
                  {ticket.buyer_name}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-slate-700 shrink-0">ስልክ ቁጥር</span>
                <span className="flex-1 border-b border-slate-400 font-mono font-bold text-navy pb-0.5">
                  {ticket.phone}
                </span>
              </div>
            </div>

            <p className="text-center text-xs font-bold text-slate-700 leading-relaxed pt-1">
              ሙሉ ገቢው ለግቢ ጉባኤ መንፈሳዊ አገልግሎት የሚውል ይሆናል!
            </p>
          </div>

          {/* RIGHT MAIN BODY */}
          <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
            {/* Org & Dynamic Lottery Title */}
            <div className="text-center space-y-1">
              <div className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
                <span className="w-6 h-6 rounded-full bg-white p-0.5 border border-[#C9982E] overflow-hidden shrink-0">
                  <img src="/logo.jpg" alt={orgName} className="w-full h-full object-contain rounded-full" />
                </span>
                {orgName}
              </div>
              <h4
                className="text-2xl sm:text-3xl font-black text-[#C9982E] tracking-tight"
                style={{ textShadow: '1px 2px 0px rgba(45, 25, 5, 0.35)' }}
              >
                {lotteryTitle}
              </h4>
            </div>

            {/* Prizes Showcase */}
            {prizes.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                {mainPrize && (
                  <div className="sm:col-span-7 flex items-center gap-3">
                    <div className="w-28 sm:w-32 shrink-0 text-center space-y-1">
                      <div className="h-24 rounded-xl bg-white border border-[#C9982E]/50 overflow-hidden flex items-center justify-center shadow-sm">
                        {mainPrize.image_url && !mainPrize.image_url.includes('share.google') && !brokenImgs[mainPrize.id] ? (
                          <img
                            src={mainPrize.image_url}
                            alt={mainPrize.title}
                            onError={() => setBrokenImgs((p) => ({ ...p, [mainPrize.id]: true }))}
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <Trophy className="w-10 h-10 text-[#C9982E]" />
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-slate-800">{mainPrize.rank_label}</div>
                    </div>

                    <div className="text-xs space-y-1 text-slate-800 font-bold min-w-0">
                      <div className="text-sm font-extrabold text-navy truncate">♥ {mainPrize.title}</div>
                      {mainPrize.description &&
                        mainPrize.description
                          .split(/[,•\n]+/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 4)
                          .map((line, i) => (
                            <div key={i} className="truncate text-slate-700">
                              ♥ {line}
                            </div>
                          ))}
                    </div>
                  </div>
                )}

                {subPrizes.length > 0 && (
                  <div className="sm:col-span-5 grid grid-cols-2 gap-2">
                    {subPrizes.map((sp) => (
                      <div key={sp.id} className="text-center space-y-0.5">
                        <div className="h-14 rounded-lg bg-white border border-[#7B2424]/30 overflow-hidden flex items-center justify-center shadow-sm">
                          {sp.image_url && !sp.image_url.includes('share.google') && !brokenImgs[sp.id] ? (
                            <img
                              src={sp.image_url}
                              alt={sp.title}
                              onError={() => setBrokenImgs((p) => ({ ...p, [sp.id]: true }))}
                              className="w-full h-full object-contain p-1"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-navy px-1 truncate">{sp.title}</span>
                          )}
                        </div>
                        <div className="text-[11px] font-extrabold text-slate-800">{sp.rank_label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bottom Row: Code + Draw Date + QR */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-300/70">
              <div className="text-lg sm:text-xl font-extrabold font-mono text-[#7B2424] border-b-2 border-[#7B2424] pb-0.5">
                ቁጥር ፥ {ticket.ticket_code}
              </div>

              {drawDateFormatted && (
                <div className="text-xs sm:text-sm font-extrabold text-slate-800 italic">
                  {drawDateFormatted} ይወጣል
                </div>
              )}

              <div className="bg-white p-1 rounded-lg border border-[#C9982E] shadow-sm">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QR ${ticket.ticket_code}`} className="w-16 h-16" />
                ) : (
                  <div className="w-16 h-16 bg-slate-100 animate-pulse rounded" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 justify-end">
        <button
          onClick={handleDownloadPng}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gold-shimmer text-navy font-bold text-xs shadow hover:brightness-105 transition"
        >
          <Download className="w-4 h-4" />
          {t.downloadTicket}
        </button>
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy text-white font-semibold text-xs hover:bg-navy-light transition"
        >
          <Share2 className="w-3.5 h-3.5" />
          {t.shareTicket}
        </button>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
