'use client';

import { useEffect, useRef, useState, FormEvent } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  QrCode,
  Search,
  Upload,
  ShieldCheck,
  ShieldAlert,
  Trophy,
  Loader2,
  User,
  Phone,
  CreditCard,
  Hash,
} from 'lucide-react';
import { Ticket } from '@/lib/types';
import { formatEthiopianDate } from '@/lib/ethiopian-date';
import ETicketCard from './ETicketCard';

interface AdminVerifiedTicket extends Ticket {
  order_status: string;
  payment_method: string;
  transaction_ref: string | null;
  order_source: string;
  reviewed_by: string | null;
  total_amount: number;
  ticket_count: number;
  winner: { rank_label: string; prize_title: string } | null;
}

interface AdminQrVerifierProps {
  orgName: string;
  initialQuery?: string;
  onJumpToOrder?: (ticketCode: string) => void;
}

export default function AdminQrVerifier({
  orgName,
  initialQuery = '',
  onJumpToOrder,
}: AdminQrVerifierProps) {
  const [input, setInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [hasSig, setHasSig] = useState(false);
  const [scanError, setScanError] = useState('');
  const [results, setResults] = useState<AdminVerifiedTicket[]>([]);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const verifyPayload = async (rawValue: string) => {
    const clean = rawValue.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    setScanError('');

    try {
      const qs = new URLSearchParams({ q: clean });
      const res = await fetch(`/api/admin/verify-ticket?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setScanError(data.error || 'ማረጋገጥ አልተቻለም።');
        setResults([]);
        return;
      }
      setResults(data.tickets || []);
      setHasSig(Boolean(data.hasSig));
    } catch {
      setScanError('የኔትወርክ ችግር ተፈጥሯል።');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setInput(initialQuery);
      verifyPayload(initialQuery);
    }
  }, [initialQuery]);

  const startCamera = async () => {
    setScanError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('ይህ ብራውዘር የካሜራ QR ስካነር አይደግፍም። እባክዎ የQR ፎቶ ይጫኑ ወይም ቁጥሩን ያስገቡ።');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});

        const scanFrame = () => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || !streamRef.current) return;

          if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (code?.data) {
                stopCamera();
                setInput(code.data);
                verifyPayload(code.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setScanError('ካሜራውን መክፈት አልተቻለም። የካሜራ ፈቃድ መስጠትዎን ያረጋግጡ ወይም ፎቶ ይጫኑ።');
      stopCamera();
    }
  };

  const handleImageUpload = (file: File | undefined) => {
    if (!file) return;
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        // 1. Try decoding full image
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
        const fullData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let decoded = jsQR(fullData.data, fullData.width, fullData.height, {
          inversionAttempts: 'attemptBoth',
        });

        // 2. Fallback: crop bottom-right quadrant (where E-Ticket QR stamp lives)
        if (!decoded) {
          const cropX = Math.floor(img.naturalWidth * 0.65);
          const cropY = Math.floor(img.naturalHeight * 0.45);
          const cropW = img.naturalWidth - cropX;
          const cropH = img.naturalHeight - cropY;
          if (cropW > 40 && cropH > 40) {
            canvas.width = cropW;
            canvas.height = cropH;
            ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            const cropData = ctx.getImageData(0, 0, cropW, cropH);
            decoded = jsQR(cropData.data, cropData.width, cropData.height, {
              inversionAttempts: 'attemptBoth',
            });
          }
        }

        if (!decoded?.data) {
          setScanError('በዚህ ፎቶ ውስጥ QR ኮድ ማግኘት አልተቻለም። እባክዎ የQR ኮዱን ግልጽ አድርገው ይጫኑ ወይም ቁጥሩን ይጻፉ።');
          return;
        }

        setInput(decoded.data);
        verifyPayload(decoded.data);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    verifyPayload(input);
  };

  return (
    <div className="space-y-6">
      {/* Scanner & Search Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-[#D99B38]/50 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111] flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#9E2A2B]" />
              የትኬት እና QR ማህተም ማረጋገጫ (Admin Verification)
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600">
              የደንበኛውን ዲጂታል ትኬት QR ኮድ በካሜራ ይቃኙ፣ ፎቶውን ይጫኑ ወይም የትኬት/ስልክ ቁጥሩን ያስገቡ።
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white text-xs font-extrabold shadow-sm transition"
              >
                <Camera className="w-4 h-4" />
                በካሜራ QR ስካን አድርግ
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-extrabold shadow-sm transition"
              >
                <CameraOff className="w-4 h-4" />
                ካሜራ ዝጋ
              </button>
            )}

            <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FAF5EB] hover:bg-[#F3E9D4] border border-[#D99B38] text-[#111111] text-xs font-extrabold cursor-pointer transition">
              <Upload className="w-4 h-4 text-[#9E2A2B]" />
              የQR / ትኬት ፎቶ ጫን
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleImageUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Live Camera Viewport */}
        {cameraActive && (
          <div className="rounded-2xl overflow-hidden bg-[#111111] border-2 border-[#D99B38] max-w-md mx-auto relative">
            <video ref={videoRef} playsInline muted className="w-full h-64 object-cover" />
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-44 h-44 border-2 border-[#D99B38] rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            </div>
            <div className="bg-[#111111] text-white text-center text-xs font-bold py-2">
              የትኬቱን QR ኮድ ከሳጥኑ ውስጥ ያስተካክሉ...
            </div>
          </div>
        )}

        {/* Manual / Barcode Scanner Input */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="የትኬት ቁጥር (1500)፣ ስልክ (09...) ወይም የQR ሊንክ ይለጥፉ..."
            className="flex-1 px-4 py-3 rounded-xl border border-neutral-300 focus:border-[#9E2A2B] focus:ring-2 focus:ring-[#9E2A2B]/15 outline-none text-sm font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-[#111111] hover:bg-[#2B2B2B] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            አረጋግጥ
          </button>
        </form>

        {scanError && (
          <div className="p-3.5 rounded-xl bg-[#9E2A2B] text-white text-xs sm:text-sm font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{scanError}</span>
          </div>
        )}
      </div>

      {/* Verification Results */}
      {searched && !loading && !scanError && (
        <div className="space-y-5">
          {results.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-[#9E2A2B] p-6 text-center space-y-2 shadow-sm">
              <ShieldAlert className="w-10 h-10 text-[#9E2A2B] mx-auto" />
              <div className="text-base font-extrabold text-[#9E2A2B]">
                ይህ ትኬት በሲስተሙ ውስጥ አልተመዘገበም!
              </div>
              <p className="text-xs sm:text-sm text-neutral-600">
                ተመሳሳይ ወይም ያልተመዘገበ ትኬት ሊሆን ይችላል። ቁጥሩን ደግመው ያረጋግጡ።
              </p>
            </div>
          ) : (
            results.map((tk) => (
              <div key={tk.id} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5">
                {/* Security Stamp Status Banner */}
                {tk.stamp_valid === true ? (
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#FAF5EB] border-2 border-[#D99B38] text-[#111111]">
                    <ShieldCheck className="w-6 h-6 text-[#9E2A2B] shrink-0" />
                    <div>
                      <div className="font-extrabold text-sm sm:text-base">
                        ኦፊሴላዊ የQR ማህተም ተረጋግጧል — ትክክለኛ ትኬት (Authentic Digital Stamp)
                      </div>
                      <div className="text-xs text-neutral-700 font-mono">
                        Stamp ID: {tk.qr_sig}
                      </div>
                    </div>
                  </div>
                ) : tk.stamp_valid === false ? (
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#9E2A2B] text-white">
                    <ShieldAlert className="w-6 h-6 text-white shrink-0" />
                    <div>
                      <div className="font-extrabold text-sm sm:text-base">
                        ማስጠንቀቂያ: የQR ማህተሙ ትክክል አይደለም! (Forged or Tampered QR)
                      </div>
                      <div className="text-xs text-white/90">
                        ቁጥሩ በዳታቤዝ ቢኖርም የQR ኮድ ፊርማው አይዛመድም — የገዢውን ስልክ እና መታወቂያ ያረጋግጡ።
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF5EB] border border-[#D99B38]/60 text-[#111111]">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                      <QrCode className="w-4 h-4 text-[#9E2A2B]" />
                      <span>
                        {hasSig
                          ? 'ማህተም ተረጋግጧል'
                          : 'በቁጥር/ስልክ የተፈለገ (QR ኮዱን ሲቃኙ ኦፊሴላዊ ማህተሙ ይረጋገጣል)'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-extrabold text-[#9E2A2B]">
                      Sig: {tk.qr_sig}
                    </span>
                  </div>
                )}

                {/* Winner Alert if this ticket won */}
                {tk.winner && (
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#D99B38] text-[#111111] font-extrabold text-sm">
                    <Trophy className="w-5 h-5 shrink-0" />
                    <span>
                      አሸናፊ ትኬት! — {tk.winner.rank_label}: {tk.winner.prize_title}
                    </span>
                  </div>
                )}

                {/* Admin Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#FAF5EB]/70 border border-neutral-200 space-y-1">
                    <div className="text-neutral-500 font-semibold flex items-center gap-1">
                      <Hash className="w-3.5 h-3.5 text-[#9E2A2B]" /> ቁጥር & ሁኔታ
                    </div>
                    <div className="font-mono font-black text-base text-[#9E2A2B]">{tk.ticket_code}</div>
                    <div className="font-bold text-[#111111]">
                      Order #{tk.order_id} • {tk.order_status}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EB]/70 border border-neutral-200 space-y-1">
                    <div className="text-neutral-500 font-semibold flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-[#9E2A2B]" /> ገዢ
                    </div>
                    <div className="font-extrabold text-[#111111] text-sm">{tk.buyer_name}</div>
                    <div className="text-neutral-600">{tk.order_source === 'OFFLINE_ADMIN' ? 'በአካል (Admin)' : 'ኦንላይን'}</div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EB]/70 border border-neutral-200 space-y-1">
                    <div className="text-neutral-500 font-semibold flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#9E2A2B]" /> ስልክ & ቀን
                    </div>
                    <div className="font-mono font-extrabold text-[#111111]">{tk.phone}</div>
                    <div className="text-neutral-600">{formatEthiopianDate(tk.created_at, true)}</div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EB]/70 border border-neutral-200 space-y-1">
                    <div className="text-neutral-500 font-semibold flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-[#9E2A2B]" /> ክፍያ & አጽዳቂ
                    </div>
                    <div className="font-bold text-[#111111] truncate">{tk.payment_method}</div>
                    <div className="text-neutral-600 truncate">
                      {tk.reviewed_by ? `በ: ${tk.reviewed_by}` : tk.transaction_ref || '---'}
                    </div>
                  </div>
                </div>

                {onJumpToOrder && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onJumpToOrder(tk.ticket_code)}
                      className="text-xs font-bold text-[#9E2A2B] underline hover:text-[#111111]"
                    >
                      ይህን ትዕዛዝ በትዕዛዞች ዝርዝር ውስጥ ክፈት →
                    </button>
                  </div>
                )}

                {/* Full E-Ticket Preview */}
                <ETicketCard ticket={tk} orgName={orgName} lang="am" />
              </div>
            ))
          )}
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
