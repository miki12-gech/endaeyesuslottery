'use client';

import { useEffect, useState, FormEvent } from 'react';
import { Search, Clock, CheckCircle2, XCircle, Loader2, ShieldCheck, ShieldAlert } from 'lucide-react';
import { Ticket, Order } from '@/lib/types';
import { dict, Lang } from '@/lib/i18n';
import ETicketCard from './ETicketCard';

interface VerifySectionProps {
  orgName: string;
  lang: Lang;
  initialQuery?: string;
  initialSig?: string;
}

export default function VerifySection({ orgName, lang, initialQuery = '', initialSig = '' }: VerifySectionProps) {
  const t = dict[lang];
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const performSearch = async (q: string, sig = '') => {
    const clean = q.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    try {
      const qs = new URLSearchParams({ q: clean });
      if (sig) qs.set('sig', sig);
      const res = await fetch(`/api/tickets/verify?${qs.toString()}`);
      const data = await res.json();
      setTickets(data.tickets || []);
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performSearch(initialQuery, initialSig);
    }
  }, [initialQuery, initialSig]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  return (
    <div className="bg-white rounded-3xl shadow-lg border border-[#D99B38]/45 p-4 sm:p-8 space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h3 className="text-xl sm:text-2xl font-extrabold text-[#111111]">{t.verifyTitle}</h3>
        <p className="text-sm text-neutral-600">{t.verifySubtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="flex-1 px-4 py-3.5 rounded-2xl border border-neutral-300 focus:border-[#9E2A2B] focus:ring-2 focus:ring-[#9E2A2B]/15 outline-none text-sm font-mono"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3.5 rounded-2xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          {t.searchBtn}
        </button>
      </form>

      {searched && !loading && (
        <div className="space-y-6 pt-2">
          {orders.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-slate-700">የትዕዛዝ ሁኔታዎች</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-4 rounded-2xl border border-neutral-200 bg-[#FAF5EB]/70 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-[#111111]">{o.lottery_title}</div>
                      <div className="text-xs text-neutral-600">
                        {o.ticket_count} ትኬት • {Number(o.total_amount).toLocaleString()} {t.birr}
                      </div>
                    </div>
                    {o.status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-[#FAF5EB] border border-[#D99B38] text-[#111111]">
                        <Clock className="w-3.5 h-3.5 text-[#D99B38]" />
                        {t.statusPending}
                      </span>
                    )}
                    {o.status === 'APPROVED' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-[#111111] text-white">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#F3D97E]" />
                        {t.statusApproved}
                      </span>
                    )}
                    {o.status === 'REJECTED' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-[#9E2A2B] text-white">
                        <XCircle className="w-3.5 h-3.5 text-white" />
                        {t.statusRejected}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tickets.length > 0 ? (
            <div className="space-y-4">
              {tickets[0]?.stamp_valid === true && (
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#FAF5EB] border border-[#D99B38] text-[#111111] text-xs sm:text-sm font-extrabold">
                  <ShieldCheck className="w-5 h-5 text-[#9E2A2B] shrink-0" />
                  <span>ኦፊሴላዊ የQR ማህተም ተረጋግጧል — ይህ ትኬት ትክክለኛ ነው! (Verified Official Digital Stamp)</span>
                </div>
              )}
              {tickets[0]?.stamp_valid === false && (
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#9E2A2B] text-white text-xs sm:text-sm font-extrabold">
                  <ShieldAlert className="w-5 h-5 text-white shrink-0" />
                  <span>ማስጠንቀቂያ: የዚህ QR ኮድ ማህተም ትክክል አይደለም! (Invalid QR Security Stamp)</span>
                </div>
              )}
              <h4 className="text-sm font-bold text-[#111111]">
                የጸደቁ ዲጂታል ትኬቶች ({tickets.length})
              </h4>
              <div className="grid grid-cols-1 gap-5">
                {tickets.map((tk) => (
                  <ETicketCard key={tk.ticket_code} ticket={tk} orgName={orgName} lang={lang} />
                ))}
              </div>
            </div>
          ) : (
            orders.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-sm bg-parchment rounded-2xl">
                በዚህ ቁጥር የተመዘገበ ትኬት ወይም ትዕዛዝ አልተገኘም። ቁጥሩን አረጋግጠው ደግመው ይሞክሩ።
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
