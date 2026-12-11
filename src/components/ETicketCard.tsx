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
      width: 200,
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
      const H = 500;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Matte Warm Cream Paper Background (matching physical ticket)
      ctx.fillStyle = '#EAE6DD';
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle Golden Floral/Petal Corner Accents (top-left & bottom-right)
      ctx.save();
      ctx.fillStyle = 'rgba(186, 148, 86, 0.38)';
      const drawPetals = (cx: number, cy: number, flip: number) => {
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(
            cx + flip * (i * 14),
            cy + flip * (i * 26),
            34,
            13,
            -0.45 + i * 0.22,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      };
      drawPetals(14, 34, 1);
      drawPetals(W - 14, H - 34, -1);
      ctx.restore();

      // 3. Vertical Dotted Burgundy Divider (at x = 450)
      const divX = 450;
      ctx.save();
      ctx.fillStyle = '#7E2B2B';
      for (let y = 16; y < H - 14; y += 22) {
        ctx.fillRect(divX - 5, y, 10, 12);
      }
      ctx.restore();

      // ================= LEFT STUB =================
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(30, 20, 10, 0.28)';
      ctx.font = 'bold 30px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(`ዋጋ : ${priceText}`, 227, 74);
      ctx.fillStyle = '#C29A45';
      ctx.fillText(`ዋጋ : ${priceText}`, 225, 72);

      // Stub Ticket Code
      ctx.fillStyle = '#7E2B2B';
      ctx.font = 'bold 34px "Noto Sans Ethiopic", monospace';
      const stubCodeText = `ቁጥር ፥ ${ticket.ticket_code}`;
      ctx.fillText(stubCodeText, 225, 146);
      const stubCodeWidth = Math.min(340, ctx.measureText(stubCodeText).width);
      ctx.fillRect(225 - stubCodeWidth / 2, 155, stubCodeWidth, 3);

      // Buyer Name line
      ctx.textAlign = 'left';
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ስም', 42, 226);
      ctx.font = 'bold 22px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(ticket.buyer_name.slice(0, 24), 150, 224);
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(144, 234);
      ctx.lineTo(410, 234);
      ctx.stroke();

      // Phone line
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ስልክ ቁጥር', 42, 294);
      ctx.font = 'bold 22px monospace';
      ctx.fillText(ticket.phone, 154, 292);
      ctx.beginPath();
      ctx.moveTo(148, 302);
      ctx.lineTo(410, 302);
      ctx.stroke();

      // Mission Footer on Stub
      ctx.textAlign = 'center';
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 19px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ሙሉ ገቢው ለግቢ ጉባኤ', 225, 378);
      ctx.fillText('መንፈሳዊ አገልግሎት የሚውል ይሆናል!', 225, 412);

      // ================= RIGHT MAIN BODY =================
      const rightCenterX = 865;

      // Org Name
      ctx.textAlign = 'center';
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 22px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(orgName, rightCenterX, 46);

      // Big Bold Gold Dynamic Lottery Title with Dark Drop Shadow
      const titleDisplay = lotteryTitle.slice(0, 30);
      ctx.font = '900 50px "Noto Sans Ethiopic", sans-serif';
      ctx.fillStyle = '#3D2712';
      ctx.fillText(titleDisplay, rightCenterX + 3, 110);
      ctx.fillStyle = '#C29A45';
      ctx.fillText(titleDisplay, rightCenterX, 107);

      // Main Prize (1st Prize) on Left of Right Panel
      if (mainPrize) {
        const mainImg = await loadImage(mainPrize.image_url);
        if (mainImg) {
          drawImageContain(ctx, mainImg, 475, 140, 215, 175);
        } else {
          ctx.fillStyle = '#C29A45';
          ctx.font = 'bold 48px sans-serif';
          ctx.fillText('🏆', 582, 235);
        }

        // 1st prize label below image
        ctx.fillStyle = '#18181B';
        ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(mainPrize.rank_label || '1ኛ ዕጣ', 582, 344);

        // Bulleted Specs / Description in Middle
        ctx.textAlign = 'left';
        ctx.fillStyle = '#18181B';
        ctx.font = 'bold 21px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`♥ ${mainPrize.title.slice(0, 22)}`, 706, 176);

        if (mainPrize.description) {
          ctx.font = 'bold 18px "Noto Sans Ethiopic", sans-serif';
          const parts = mainPrize.description
            .split(/[,•\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 4);
          parts.forEach((line, idx) => {
            ctx.fillText(`♥ ${line.slice(0, 24)}`, 706, 212 + idx * 32);
          });
        }
      }

      // 2nd-5th Prizes 2x2 Grid on Right (clean rounded tiles)
      for (let i = 0; i < subPrizes.length; i++) {
        const sp = subPrizes[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 995 + col * 130;
        const by = 132 + row * 124;

        const spImg = await loadImage(sp.image_url);
        if (spImg) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(bx, by, 114, 90, 12);
          ctx.clip();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bx, by, 114, 90);
          drawImageContain(ctx, spImg, bx + 2, by + 2, 110, 86);
          ctx.restore();
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bx, by, 114, 90);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 13px "Noto Sans Ethiopic", sans-serif';
          ctx.fillText(sp.title.slice(0, 12), bx + 57, by + 50);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#18181B';
        ctx.font = 'bold 16px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(sp.rank_label, bx + 57, by + 111);
      }

      // Bottom Row: Ticket Code + Draw Date + Compact QR
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7E2B2B';
      ctx.font = 'bold 34px "Noto Sans Ethiopic", monospace';
      const mainCodeText = `ቁጥር ፥ ${ticket.ticket_code}`;
      ctx.fillText(mainCodeText, 485, 446);
      const mainCodeW = Math.min(340, ctx.measureText(mainCodeText).width);
      ctx.fillRect(485, 456, mainCodeW, 3);

      if (drawDateFormatted) {
        ctx.fillStyle = '#18181B';
        ctx.font = 'italic bold 21px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`${drawDateFormatted} ይወጣል /`, 795, 446);
      }

      if (qrDataUrl) {
        const qrImg = await loadImage(qrDataUrl);
        if (qrImg) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(1162, 392, 92, 92);
          ctx.drawImage(qrImg, 1166, 396, 84, 84);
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
      {/* Physical-Ticket Exact Layout */}
      <div className="rounded-xl overflow-hidden bg-[#EAE6DD] text-zinc-900 border border-[#C29A45]/40 shadow-xl relative">
        {/* Corner petal accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-20 h-24 opacity-30 bg-gradient-to-br from-[#C29A45] to-transparent rounded-br-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-20 h-24 opacity-30 bg-gradient-to-tl from-[#C29A45] to-transparent rounded-tl-full"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 relative z-10">
          {/* LEFT STUB */}
          <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-4 border-b-4 lg:border-b-0 lg:border-r-4 border-dotted border-[#7E2B2B]">
            <div className="text-center space-y-2">
              <div
                className="text-lg sm:text-xl font-extrabold text-[#C29A45]"
                style={{ textShadow: '1px 1px 0px rgba(30,20,10,0.22)' }}
              >
                ዋጋ : {priceText}
              </div>
              <div className="inline-block text-xl sm:text-2xl font-extrabold font-mono text-[#7E2B2B] border-b-2 border-[#7E2B2B] pb-0.5">
                ቁጥር ፥ {ticket.ticket_code}
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-zinc-900 shrink-0">ሙሉ ስም</span>
                <span className="flex-1 border-b border-zinc-400 font-bold text-zinc-900 pb-0.5 truncate">
                  {ticket.buyer_name}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-zinc-900 shrink-0">ስልክ ቁጥር</span>
                <span className="flex-1 border-b border-zinc-400 font-mono font-bold text-zinc-900 pb-0.5">
                  {ticket.phone}
                </span>
              </div>
            </div>

            <p className="text-center text-xs font-bold text-zinc-900 leading-relaxed pt-1">
              ሙሉ ገቢው ለግቢ ጉባኤ መንፈሳዊ አገልግሎት የሚውል ይሆናል!
            </p>
          </div>

          {/* RIGHT MAIN BODY */}
          <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
            {/* Org & Dynamic Gold Lottery Title */}
            <div className="text-center space-y-0.5">
              <div className="text-xs sm:text-sm font-bold text-zinc-900">{orgName}</div>
              <h4
                className="text-2xl sm:text-4xl font-black text-[#C29A45] tracking-tight"
                style={{ textShadow: '2px 2px 0px #3D2712' }}
              >
                {lotteryTitle}
              </h4>
            </div>

            {/* Prizes Showcase */}
            {prizes.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                {mainPrize && (
                  <div className="sm:col-span-7 flex items-center gap-3">
                    <div className="w-28 sm:w-36 shrink-0 text-center space-y-1">
                      <div className="h-24 sm:h-28 flex items-center justify-center overflow-hidden">
                        {mainPrize.image_url && !mainPrize.image_url.includes('share.google') && !brokenImgs[mainPrize.id] ? (
                          <img
                            src={mainPrize.image_url}
                            alt={mainPrize.title}
                            onError={() => setBrokenImgs((p) => ({ ...p, [mainPrize.id]: true }))}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Trophy className="w-12 h-12 text-[#C29A45]" />
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-zinc-900">{mainPrize.rank_label}</div>
                    </div>

                    <div className="text-xs sm:text-sm space-y-1 text-zinc-900 font-bold min-w-0">
                      <div className="font-extrabold truncate">♥ {mainPrize.title}</div>
                      {mainPrize.description &&
                        mainPrize.description
                          .split(/[,•\n]+/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 4)
                          .map((line, i) => (
                            <div key={i} className="truncate">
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
                        <div className="h-14 rounded-lg bg-white/80 overflow-hidden flex items-center justify-center shadow-sm">
                          {sp.image_url && !sp.image_url.includes('share.google') && !brokenImgs[sp.id] ? (
                            <img
                              src={sp.image_url}
                              alt={sp.title}
                              onError={() => setBrokenImgs((p) => ({ ...p, [sp.id]: true }))}
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-zinc-800 px-1 truncate">{sp.title}</span>
                          )}
                        </div>
                        <div className="text-[11px] font-extrabold text-zinc-900">{sp.rank_label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bottom Row: Code + Ethiopian Draw Date + QR */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-lg sm:text-xl font-extrabold font-mono text-[#7E2B2B] border-b-2 border-[#7E2B2B] pb-0.5">
                ቁጥር ፥ {ticket.ticket_code}
              </div>

              {drawDateFormatted && (
                <div className="text-xs sm:text-sm font-extrabold text-zinc-900 italic">
                  {drawDateFormatted} ይወጣል /
                </div>
              )}

              <div className="bg-white p-1 rounded border border-[#C29A45]/60 shadow-sm">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QR ${ticket.ticket_code}`} className="w-14 h-14" />
                ) : (
                  <div className="w-14 h-14 bg-zinc-100 animate-pulse rounded" />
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
