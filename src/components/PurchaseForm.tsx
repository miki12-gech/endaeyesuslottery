'use client';

import { useState, FormEvent } from 'react';
import { Copy, Check, Upload, Landmark, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import { Lottery, PaymentAccount } from '@/lib/types';
import { dict, Lang } from '@/lib/i18n';

interface PurchaseFormProps {
  lottery: Lottery;
  accounts: PaymentAccount[];
  lang: Lang;
  onOrderSubmitted: (phone: string) => void;
}

const PRESETS = [1, 2, 3, 5, 10];

export default function PurchaseForm({
  lottery,
  accounts,
  lang,
  onOrderSubmitted,
}: PurchaseFormProps) {
  const t = dict[lang];
  const [ticketCount, setTicketCount] = useState(1);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>(accounts[0]?.provider_name || 'ቴሌብር');
  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const totalAmount = ticketCount * lottery.ticket_price;

  const handleCopy = (acc: PaymentAccount) => {
    navigator.clipboard.writeText(acc.account_number);
    setCopiedId(acc.id);
    setSelectedMethod(acc.provider_name);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileChange = (file: File | null) => {
    setReceiptFile(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!receiptFile) {
      setError('እባክዎ የክፍያ ደረሰኝ ፎቶ (Screenshot) ያያይዙ።');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('lotteryId', String(lottery.id));
      formData.append('buyerName', buyerName);
      formData.append('phone', phone);
      formData.append('ticketCount', String(ticketCount));
      formData.append('paymentMethod', selectedMethod);
      formData.append('transactionRef', transactionRef);
      formData.append('receipt', receiptFile);

      const res = await fetch('/api/orders', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'መላክ አልተቻለም።');
        return;
      }

      setSuccessMsg(data.message);
      setBuyerName('');
      setTransactionRef('');
      setReceiptFile(null);
      setPreviewUrl(null);
      onOrderSubmitted(data.phone);
    } catch {
      setError('የኔትወርክ ችግር ተፈጥሯል። እባክዎ ደግመው ይሞክሩ።');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-lg border border-[#D99B38]/45 overflow-hidden">
      <div className="bg-[#9E2A2B] text-white px-4 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-white">{t.buyTitle}</h3>
          <p className="text-xs sm:text-sm text-white/90">{t.buySubtitle}</p>
        </div>
        <div className="bg-white/15 border border-white/35 rounded-2xl px-4 py-2 text-right">
          <div className="text-[11px] text-white/90">{t.ticketPrice}</div>
          <div className="text-lg font-extrabold text-white">
            {lottery.ticket_price.toLocaleString()} {t.birr}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-8 space-y-7">
        {/* Step 1: Ticket Count */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-[#111111]">{t.step1}</label>
          <div className="flex flex-wrap items-center gap-2.5">
            {PRESETS.map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setTicketCount(n)}
                className={`px-4 py-2.5 rounded-xl font-bold text-sm border transition ${
                  ticketCount === n
                    ? 'bg-[#111111] text-white border-[#111111] shadow-sm'
                    : 'bg-[#FAF5EB] text-[#111111] border-neutral-200 hover:border-[#D99B38]'
                }`}
              >
                {n} ትኬት
              </button>
            ))}
            <div className="flex items-center gap-2 bg-[#FAF5EB] border border-neutral-200 rounded-xl px-3 py-1.5">
              <span className="text-xs font-semibold text-neutral-600">ሌላ:</span>
              <input
                type="number"
                min={1}
                max={200}
                value={ticketCount}
                onChange={(e) => setTicketCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                className="w-16 bg-transparent font-bold text-[#111111] text-center focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-[#FAF5EB] border border-[#D99B38]/50 rounded-2xl p-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#111111]">{t.totalAmount} ({ticketCount} ትኬት)</span>
            <span className="text-2xl font-extrabold text-[#9E2A2B]">
              {totalAmount.toLocaleString()} {t.birr}
            </span>
          </div>
        </div>

        {/* Step 2: Payment Accounts with One-Tap Copy */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-[#111111]">{t.step2}</label>
          {accounts.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#FAF5EB] border border-[#D99B38] text-sm text-[#111111]">
              የክፍያ አካውንቶች ገና በAdmin አልተጨመሩም። እባክዎ ከAdmin ገጽ አካውንት ይጨምሩ።
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {accounts.map((acc) => {
                const isSelected = selectedMethod === acc.provider_name;
                return (
                  <div
                    key={acc.id}
                    onClick={() => setSelectedMethod(acc.provider_name)}
                    className={`cursor-pointer rounded-2xl p-4 border-2 transition ${
                      isSelected
                        ? 'border-[#D99B38] bg-[#FAF5EB] shadow-sm'
                        : 'border-neutral-200 hover:border-[#D99B38]/70 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#9E2A2B]/10 text-[#9E2A2B] flex items-center justify-center shrink-0">
                          {acc.account_type === 'TELEBIRR' || acc.account_type === 'MOBILE_MONEY' ? (
                            <Smartphone className="w-4 h-4" />
                          ) : (
                            <Landmark className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-[#111111]">{acc.provider_name}</div>
                          <div className="text-xs text-neutral-500">{acc.account_holder}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(acc);
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          copiedId === acc.id
                            ? 'bg-[#D99B38] text-[#111111]'
                            : 'bg-[#111111] text-white hover:bg-[#2B2B2B]'
                        }`}
                      >
                        {copiedId === acc.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedId === acc.id ? t.copied : t.copy}
                      </button>
                    </div>
                    <div className="mt-3 font-mono font-extrabold text-base text-[#111111] bg-white px-3 py-2 rounded-xl border border-neutral-200 select-all">
                      {acc.account_number}
                    </div>
                    {acc.instructions && (
                      <p className="mt-2 text-xs text-neutral-600">{acc.instructions}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 3: Buyer Details & Receipt Upload */}
        <div className="space-y-4">
          <label className="block text-sm font-bold text-[#111111]">{t.step3}</label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1.5">{t.fullName} *</label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="ለምሳሌ: አበበ ከበደ"
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 focus:border-[#9E2A2B] focus:ring-2 focus:ring-[#9E2A2B]/15 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1.5">{t.phoneLabel} *</label>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0914XXXXXX"
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 focus:border-[#9E2A2B] focus:ring-2 focus:ring-[#9E2A2B]/15 outline-none text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1.5">{t.paymentMethodLabel}</label>
              <select
                value={selectedMethod}
                onChange={(e) => setSelectedMethod(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white focus:border-[#9E2A2B] outline-none text-sm"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.provider_name}>
                    {a.provider_name}
                  </option>
                ))}
                {accounts.length === 0 && <option value="ባንክ/ቴሌብር">ባንክ / ቴሌብር</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1.5">{t.txRefLabel}</label>
              <input
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="FT24... ወይም የቴሌብር ቁጥር"
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 focus:border-[#9E2A2B] focus:ring-2 focus:ring-[#9E2A2B]/15 outline-none text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">{t.receiptUploadLabel}</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#D99B38]/70 hover:border-[#9E2A2B] rounded-2xl p-6 bg-[#FAF5EB]/70 cursor-pointer transition">
              {previewUrl ? (
                <div className="space-y-2 text-center">
                  <img
                    src={previewUrl}
                    alt="Receipt Preview"
                    className="max-h-48 mx-auto rounded-xl shadow border border-neutral-200 object-contain"
                  />
                  <span className="text-xs font-semibold text-[#9E2A2B] underline">ፎቶውን ቀይር</span>
                </div>
              ) : (
                <div className="text-center space-y-1.5">
                  <Upload className="w-8 h-8 mx-auto text-[#D99B38]" />
                  <div className="text-sm font-bold text-[#111111]">የደረሰኙን Screenshot እዚህ ይጫኑ</div>
                  <div className="text-xs text-neutral-500">PNG, JPG (ከ5MB ያልበለጠ)</div>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-[#9E2A2B] text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FAF5EB] border border-[#D99B38] text-[#111111] text-sm">
            <CheckCircle2 className="w-5 h-5 text-[#9E2A2B] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">{successMsg}</p>
              <a href="#verify" className="underline text-[#9E2A2B] font-semibold mt-1 inline-block">
                ወደ ትኬት ማረጋገጫ ሂድ ↓
              </a>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 rounded-2xl bg-[#9E2A2B] hover:bg-[#7E1F20] text-white font-extrabold text-base shadow-md disabled:opacity-60 transition"
        >
          {submitting ? t.submitting : `${t.submitOrder} (${totalAmount.toLocaleString()} ${t.birr})`}
        </button>
      </form>
    </div>
  );
}
