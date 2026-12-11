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
  const lotteryTitle = ticket.lottery_title || 'የምስራች ሎቶሪ';

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verify?q=${encodeURIComponent(ticket.ticket_code)}`
      : `https://endaeyesus.vercel.app/verify?q=${encodeURIComponent(ticket.ticket_code)}`;

  useEffect(() => {
    QRCode.toDataURL(verifyUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#6E1B1B', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [verifyUrl]);

  const drawDateFormatted = formatEthiopianDate(ticket.draw_date, false);

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = canvasRef.current || document.createElement('canvas');
      const W = 1320;
      const H = 480;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Draw the uploaded burgundy scalloped ticket background
      const bgImg = await loadImage('/ticket-bg.jpg');
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, W, H);
      } else {
        ctx.fillStyle = '#6E1B1B';
        ctx.fillRect(0, 0, W, H);
      }

      // ================= LEFT MAIN BODY (inside scalloped border, x = 58 .. 1010) =================
      // Top Row: Logo + Org Name + Price Badge
      const logoImg = await loadImage('/logo.jpg');
      let headerX = 70;
      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(92, 66, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FDE68A';
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(logoImg, 72, 46, 40, 40);
        ctx.restore();
        headerX = 124;
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(orgName, headerX, 74);

      // Price pill on top-right of main area
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.roundRect(770, 44, 215, 38, 19);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(`ዋጋ : ${priceText}`, 877, 70);

      // Dynamic Bold White Lottery Title
      const mainCenterX = 530;
      ctx.textAlign = 'center';
      ctx.font = '900 42px "Noto Sans Ethiopic", sans-serif';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillText(lotteryTitle.slice(0, 32), mainCenterX + 2, 134);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(lotteryTitle.slice(0, 32), mainCenterX, 132);

      // Center Prizes Showcase
      if (mainPrize) {
        const mainImg = await loadImage(mainPrize.image_url);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(72, 158, 195, 148, 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        if (mainImg) {
          drawImageContain(ctx, mainImg, 78, 164, 183, 136);
        } else {
          ctx.fillStyle = '#6E1B1B';
          ctx.font = 'bold 42px sans-serif';
          ctx.fillText('🏆', 170, 244);
        }
        ctx.restore();

        // 1st prize rank label
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 19px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(mainPrize.rank_label || '1ኛ ዕጣ', 170, 330);

        // Specs / Description in Bold White
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`★ ${mainPrize.title.slice(0, 24)}`, 286, 192);

        if (mainPrize.description) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.font = 'bold 17px "Noto Sans Ethiopic", sans-serif';
          const parts = mainPrize.description
            .split(/[,•\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 4);
          parts.forEach((line, idx) => {
            ctx.fillText(`• ${line.slice(0, 25)}`, 286, 224 + idx * 28);
          });
        }
      }

      // 2nd-5th Prizes Grid (on right of main panel, x = 620 .. 995)
      for (let i = 0; i < subPrizes.length; i++) {
        const sp = subPrizes[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 635 + col * 175;
        const by = 156 + row * 98;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx, by, 155, 72, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fill();
        const spImg = await loadImage(sp.image_url);
        if (spImg) {
          drawImageContain(ctx, spImg, bx + 4, by + 4, 147, 64);
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#6E1B1B';
          ctx.font = 'bold 13px "Noto Sans Ethiopic", sans-serif';
          ctx.fillText(sp.title.slice(0, 14), bx + 77, by + 42);
        }
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 15px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(sp.rank_label, bx + 77, by + 91);
      }

      // Bottom Info Strip (Buyer Name, Phone, Ethiopian Draw Date)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 20px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(`👤 ${ticket.buyer_name.slice(0, 22)}`, 72, 396);
      ctx.font = 'bold 19px monospace';
      ctx.fillText(`📞 ${ticket.phone}`, 380, 396);

      if (drawDateFormatted) {
        ctx.font = 'bold 19px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`📅 ${drawDateFormatted} ይወጣል`, 640, 396);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.font = 'bold 15px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ገቢው ለግቢ ጉባኤ መንፈሳዊ አገልግሎት የሚውል ይሆናል!', 72, 430);

      // ================= RIGHT STUB (to right of dashed line, x = 1055 .. 1270) =================
      const stubCenterX = 1162;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ቁጥር ፥', stubCenterX, 118);

      ctx.font = '900 34px monospace';
      ctx.fillText(ticket.ticket_code, stubCenterX, 160);
      const codeW = Math.min(180, ctx.measureText(ticket.ticket_code).width);
      ctx.fillRect(stubCenterX - codeW / 2, 168, codeW, 3);

      if (qrDataUrl) {
        const qrImg = await loadImage(qrDataUrl);
        if (qrImg) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(stubCenterX - 64, 194, 128, 128, 12);
          ctx.fill();
          ctx.drawImage(qrImg, stubCenterX - 58, 200, 116, 116);
        }
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ለማረጋገጥ ስካን ያድርጉ', stubCenterX, 348);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillText('OFFICIAL E-TICKET', stubCenterX, 372);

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
      {/* Burgundy Scalloped Ticket Card */}
      <div
        className="rounded-2xl overflow-hidden text-white shadow-2xl relative bg-[#6E1B1B]"
        style={{
          backgroundImage: "url('/ticket-bg.jpg')",
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
        }}
      >
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* LEFT MAIN BODY */}
          <div className="lg:col-span-9 space-y-4 sm:pr-4">
            {/* Top Row: Logo + Org Name + Price */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-bold text-sm sm:text-base text-white drop-shadow">
                <span className="w-8 h-8 rounded-full bg-white p-0.5 border border-white/80 overflow-hidden shrink-0">
                  <img src="/logo.jpg" alt={orgName} className="w-full h-full object-contain rounded-full" />
                </span>
                <span>{orgName}</span>
              </div>
              <span className="px-3.5 py-1 rounded-full bg-white/15 border border-white/60 text-white font-extrabold text-xs sm:text-sm">
                ዋጋ : {priceText}
              </span>
            </div>

            {/* Dynamic Bold White Lottery Title */}
            <h4
              className="text-center text-2xl sm:text-4xl font-black text-white tracking-tight"
              style={{ textShadow: '0 2px 6px rgba(0,0,0,0.35)' }}
            >
              {lotteryTitle}
            </h4>

            {/* Prizes Showcase */}
            {prizes.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                {mainPrize && (
                  <div className="sm:col-span-7 flex items-center gap-3">
                    <div className="w-28 sm:w-32 shrink-0 text-center space-y-1">
                      <div className="h-24 rounded-xl bg-white/95 border-2 border-white overflow-hidden flex items-center justify-center shadow">
                        {mainPrize.image_url && !mainPrize.image_url.includes('share.google') && !brokenImgs[mainPrize.id] ? (
                          <img
                            src={mainPrize.image_url}
                            alt={mainPrize.title}
                            onError={() => setBrokenImgs((p) => ({ ...p, [mainPrize.id]: true }))}
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <Trophy className="w-10 h-10 text-[#6E1B1B]" />
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-white">{mainPrize.rank_label}</div>
                    </div>

                    <div className="text-xs sm:text-sm space-y-1 text-white font-bold min-w-0">
                      <div className="font-extrabold truncate">★ {mainPrize.title}</div>
                      {mainPrize.description &&
                        mainPrize.description
                          .split(/[,•\n]+/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 4)
                          .map((line, i) => (
                            <div key={i} className="truncate text-white/90">
                              • {line}
                            </div>
                          ))}
                    </div>
                  </div>
                )}

                {subPrizes.length > 0 && (
                  <div className="sm:col-span-5 grid grid-cols-2 gap-2">
                    {subPrizes.map((sp) => (
                      <div key={sp.id} className="text-center space-y-0.5">
                        <div className="h-14 rounded-lg bg-white/95 border border-white overflow-hidden flex items-center justify-center shadow">
                          {sp.image_url && !sp.image_url.includes('share.google') && !brokenImgs[sp.id] ? (
                            <img
                              src={sp.image_url}
                              alt={sp.title}
                              onError={() => setBrokenImgs((p) => ({ ...p, [sp.id]: true }))}
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-[#6E1B1B] px-1 truncate">{sp.title}</span>
                          )}
                        </div>
                        <div className="text-[11px] font-extrabold text-white">{sp.rank_label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Buyer & Draw Date Footer */}
            <div className="pt-2 border-t border-white/25 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white">
              <span>👤 {ticket.buyer_name}</span>
              <span className="font-mono">📞 {ticket.phone}</span>
              {drawDateFormatted && <span>📅 {drawDateFormatted} ይወጣል</span>}
            </div>
            <div className="text-[11px] font-bold text-white/85">
              ሙሉ ገቢው ለግቢ ጉባኤ መንፈሳዊ አገልግሎት የሚውል ይሆናል!
            </div>
          </div>

          {/* RIGHT STUB: Ticket Code + QR */}
          <div className="lg:col-span-3 flex flex-col items-center justify-center gap-3 text-center pt-4 lg:pt-0 border-t-2 lg:border-t-0 border-dashed border-white/50 lg:pl-2">
            <div>
              <div className="text-xs font-extrabold text-white/90">ቁጥር ፥</div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-white border-b-2 border-white pb-0.5">
                {ticket.ticket_code}
              </div>
            </div>

            <div className="bg-white p-1.5 rounded-xl shadow-lg">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR ${ticket.ticket_code}`} className="w-24 h-24" />
              ) : (
                <div className="w-24 h-24 bg-white/40 animate-pulse rounded" />
              )}
            </div>

            <div className="text-[11px] font-extrabold text-white/90">ለማረጋገጥ ስካን ያድርጉ</div>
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
