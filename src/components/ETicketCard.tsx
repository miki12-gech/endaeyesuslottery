'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Share2, CheckCircle2, Calendar } from 'lucide-react';
import { Ticket } from '@/lib/types';
import { dict, Lang } from '@/lib/i18n';

interface ETicketCardProps {
  ticket: Ticket;
  orgName: string;
  lang: Lang;
}

export default function ETicketCard({ ticket, orgName, lang }: ETicketCardProps) {
  const t = dict[lang];
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verify?q=${encodeURIComponent(ticket.ticket_code)}`
      : `https://endaeyesus.vercel.app/verify?q=${encodeURIComponent(ticket.ticket_code)}`;

  useEffect(() => {
    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#0F2342', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [verifyUrl]);

  const drawDateFormatted = ticket.draw_date
    ? new Date(ticket.draw_date).toLocaleDateString('am-ET', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = 1100;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Background gradient (Deep Royal Navy)
      const grad = ctx.createLinearGradient(0, 0, 1100, 560);
      grad.addColorStop(0, '#0B1B34');
      grad.addColorStop(0.6, '#132C54');
      grad.addColorStop(1, '#0A162B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1100, 560);

      // 2. Top & Bottom Ethiopian Gold/Burgundy decorative bands
      ctx.fillStyle = '#C9A227';
      ctx.fillRect(0, 0, 1100, 14);
      ctx.fillStyle = '#6E1423';
      ctx.fillRect(0, 14, 1100, 6);
      ctx.fillStyle = '#6E1423';
      ctx.fillRect(0, 540, 1100, 6);
      ctx.fillStyle = '#C9A227';
      ctx.fillRect(0, 546, 1100, 14);

      // 3. Double ornamental inner border
      ctx.strokeStyle = 'rgba(201, 162, 39, 0.75)';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 36, 1044, 488);
      ctx.strokeStyle = 'rgba(201, 162, 39, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(38, 46, 1024, 468);

      // 4. Right stub vertical dashed divider
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = 'rgba(229, 198, 92, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(770, 50);
      ctx.lineTo(770, 510);
      ctx.stroke();
      ctx.restore();

      // 5. Left Content: Official Logo, Org Name & Lottery Title
      let textStartX = 68;
      const logoImg = new Image();
      const logoLoaded = await new Promise<boolean>((resolve) => {
        logoImg.onload = () => resolve(true);
        logoImg.onerror = () => resolve(false);
        logoImg.src = '/logo.jpg';
      });
      if (logoLoaded) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(96, 94, 28, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#C9A227';
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(logoImg, 70, 68, 52, 52);
        ctx.restore();
        textStartX = 138;
      }

      ctx.fillStyle = '#E5C65C';
      ctx.font = 'bold 26px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(orgName, textStartX, 104);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px "Noto Sans Ethiopic", sans-serif';
      const titleText = ticket.lottery_title || 'የበረከት ሎተሪ ዲጂታል ትኬት';
      ctx.fillText(titleText.slice(0, 38), 68, 160);

      // Badge: Verified E-Ticket
      ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.fillRect(68, 182, 270, 38);
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(68, 182, 270, 38);
      ctx.fillStyle = '#6EE7B7';
      ctx.font = 'bold 18px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('✓ የተረጋገጠ ዲጂታል ትኬት', 84, 207);

      // Ticket Number Highlight Box
      ctx.fillStyle = 'rgba(201, 162, 39, 0.14)';
      ctx.fillRect(68, 245, 650, 108);
      ctx.strokeStyle = '#C9A227';
      ctx.lineWidth = 2;
      ctx.strokeRect(68, 245, 650, 108);

      ctx.fillStyle = '#E5C65C';
      ctx.font = '600 18px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('የዕጣ ትኬት ቁጥር / TICKET CODE', 92, 280);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 52px monospace';
      ctx.fillText(ticket.ticket_code, 92, 336);

      // Buyer Info
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 18px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('የባለቤቱ ስም:', 68, 405);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText(ticket.buyer_name, 205, 405);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 18px "Noto Sans Ethiopic", sans-serif';
      ctx.fillText('ስልክ ቁጥር:', 68, 448);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(ticket.phone, 205, 448);

      if (drawDateFormatted) {
        ctx.fillStyle = '#E5C65C';
        ctx.font = '500 17px "Noto Sans Ethiopic", sans-serif';
        ctx.fillText(`የዕጣ ቀን: ${drawDateFormatted}`, 68, 492);
      }

      // 6. Right Stub: QR Code
      if (qrDataUrl) {
        const img = new Image();
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.src = qrDataUrl;
        });
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(818, 128, 210, 210);
        ctx.drawImage(img, 828, 138, 190, 190);
      }

      ctx.fillStyle = '#E5C65C';
      ctx.font = 'bold 18px "Noto Sans Ethiopic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ለማረጋገጥ ስካን ያድርጉ', 923, 376);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(ticket.ticket_code, 923, 415);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '14px sans-serif';
      ctx.fillText('OFFICIAL VERIFIED E-TICKET', 923, 465);

      const link = document.createElement('a');
      link.download = `ticket-${ticket.ticket_code}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const shareText = `እኔ ለ${orgName} ሎተሪ ተሳትፌያለሁ! (ትኬት: ${ticket.ticket_code}) አንተም/አንቺም በበረከት ተሳተፉ!`;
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
    <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-navy via-[#142D56] to-navy-dark text-white border-2 border-gold/60 shadow-xl">
      <div className="tilet-bar" />
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex-1 w-full space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wider text-gold-light uppercase flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-white p-0.5 border border-gold/70 shadow overflow-hidden shrink-0">
                <img src="/logo.jpg" alt={orgName} className="w-full h-full object-contain rounded-full" />
              </span>
              {orgName}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t.statusApproved}
            </span>
          </div>

          <h4 className="text-lg font-bold text-white leading-snug">
            {ticket.lottery_title || 'የበረከት ሎተሪ'}
          </h4>

          <div className="bg-gold/15 border border-gold/50 rounded-2xl px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-gold-light">የዕጣ ቁጥር / TICKET CODE</div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono tracking-wider text-white">
                {ticket.ticket_code}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm pt-1">
            <div>
              <div className="text-[11px] text-slate-400">{t.fullName}</div>
              <div className="font-semibold text-white truncate">{ticket.buyer_name}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">ስልክ</div>
              <div className="font-mono font-semibold text-slate-100">{ticket.phone}</div>
            </div>
          </div>

          {drawDateFormatted && (
            <div className="text-xs text-gold-light/90 flex items-center gap-1.5 pt-1">
              <Calendar className="w-3.5 h-3.5" />
              {t.drawDateLabel}: {drawDateFormatted}
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 sm:border-l sm:border-dashed sm:border-gold/40 sm:pl-6 w-full sm:w-auto">
          <div className="bg-white p-2.5 rounded-2xl shadow-lg">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`QR ${ticket.ticket_code}`} className="w-32 h-32" />
            ) : (
              <div className="w-32 h-32 bg-slate-100 animate-pulse rounded-lg" />
            )}
          </div>
          <div className="flex flex-col gap-2 w-full sm:w-44">
            <button
              onClick={handleDownloadPng}
              disabled={downloading}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl gold-shimmer text-navy font-bold text-xs shadow hover:brightness-105 transition"
            >
              <Download className="w-4 h-4" />
              {t.downloadTicket}
            </button>
            <button
              onClick={handleShare}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              {t.shareTicket}
            </button>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
