'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Ticket,
  Trophy,
  Landmark,
  HelpCircle,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  Dices,
  Send,
  X,
} from 'lucide-react';
import { FaqItem, Lottery, Order, PaymentAccount, Prize, SiteSettings, ThemeConfig } from '@/lib/types';
import { DEFAULT_THEME, THEME_PRESETS, normalizeThemeConfig } from '@/lib/theme';
import { formatEthiopianDate } from '@/lib/ethiopian-date';
import { parsePrizeImages } from '@/lib/prizes';

type Tab = 'overview' | 'orders' | 'lotteries' | 'accounts' | 'faqs' | 'settings';

interface DashboardData {
  settings: SiteSettings;
  lotteries: Lottery[];
  accounts: PaymentAccount[];
  orders: Order[];
  faqs: FaqItem[];
  stats: {
    totalRevenue: number;
    totalTicketsSold: number;
    pendingOrders: number;
    activeLotteries: number;
  };
}

function toDatetimeLocal(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string>('');
  const [toast, setToast] = useState<string>('');

  // Orders filters & modals
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [orderLotteryFilter, setOrderLotteryFilter] = useState<string>('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [receiptOrderId, setReceiptOrderId] = useState<number | null>(null);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [offlineForm, setOfflineForm] = useState({
    lottery_id: '',
    buyer_name: '',
    phone: '',
    ticket_count: 1,
    payment_method: 'በአካል / ጥሬ ገንዘብ',
  });

  // Lottery form modal
  const [showLotteryModal, setShowLotteryModal] = useState(false);
  const [savingLottery, setSavingLottery] = useState(false);
  const [editingLottery, setEditingLottery] = useState<Lottery | null>(null);
  const [lotteryForm, setLotteryForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    ticket_prefix: '',
    start_number: '',
    end_number: '',
    ticket_price: 100,
    target_tickets: 5000,
    draw_date: toDatetimeLocal(new Date(Date.now() + 30 * 86400000).toISOString()),
    draw_location: 'እንዳ ኢየሱስ ግቢ ጉባኤ አዳራሽ',
    livestream_url: '',
    status: 'ACTIVE' as Lottery['status'],
    is_featured: true,
  });

  // Prize inline form per selected lottery
  const [manageLotteryId, setManageLotteryId] = useState<number | null>(null);
  const [prizeForm, setPrizeForm] = useState({
    id: 0,
    rank_label: '1ኛ ዕጣ',
    title: '',
    description: '',
    winner_count: 1,
    image_url: '',
    sort_order: 1,
  });

  // Winner inline form
  const [winnerForm, setWinnerForm] = useState({
    rank_label: '1ኛ ዕጣ',
    prize_title: '',
    ticket_code: '',
    winner_name: '',
  });

  // 60-second Transparent Live Draw Modal state
  const [liveDraw, setLiveDraw] = useState<{
    open: boolean;
    phase: 'spinning' | 'revealed';
    secondsLeft: number;
    totalEligible: number;
    pool: { ticket_code: string; buyer_name: string }[];
    picked: { ticket_code: string; buyer_name: string } | null;
    displayTicket: { ticket_code: string; buyer_name: string } | null;
    rankLabel: string;
    prizeTitle: string;
    telegramSent: boolean | null;
    publishing: boolean;
  }>({
    open: false,
    phase: 'spinning',
    secondsLeft: 60,
    totalEligible: 0,
    pool: [],
    picked: null,
    displayTicket: null,
    rankLabel: '',
    prizeTitle: '',
    telegramSent: null,
    publishing: false,
  });

  // Payment Account form
  const [accountForm, setAccountForm] = useState({
    id: 0,
    provider_name: '',
    account_type: 'BANK' as PaymentAccount['account_type'],
    account_number: '',
    account_holder: 'እንዳ ኢየሱስ ግቢ ጉባኤ',
    instructions: '',
    is_active: true,
    sort_order: 1,
  });

  // FAQ form
  const [faqForm, setFaqForm] = useState({
    id: 0,
    question: '',
    answer: '',
    sort_order: 1,
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SiteSettings & { new_password?: string }>({
    id: 1,
    org_name: '',
    org_subtitle: '',
    hero_tagline: '',
    about_text: '',
    support_phone_1: '',
    support_phone_2: '',
    telegram_channel_url: '',
    telegram_support_username: '',
    telegram_admin_chat_id: '',
    location_text: '',
    theme_config: DEFAULT_THEME,
    new_password: '',
  });
  const [webhookBaseUrl, setWebhookBaseUrl] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/dashboard');
      if (res.status === 401) {
        setRedirecting(true);
        router.replace('/admin/login');
        return;
      }
      const json = await res.json();
      if (!res.ok || !Array.isArray(json.orders) || !Array.isArray(json.lotteries)) {
        setError(json?.error || 'የአድሚን መረጃውን መጫን አልተቻለም። እባክዎ ኢንተርኔትዎን ያረጋግጡና እንደገና ይሞክሩ።');
        return;
      }
      const dashboardData = json as DashboardData;
      setData(dashboardData);
      if (dashboardData.settings) {
        setSettingsForm({
          ...dashboardData.settings,
          theme_config: normalizeThemeConfig(dashboardData.settings.theme_config),
          new_password: '',
        });
      }
      if (dashboardData.lotteries.length > 0) {
        setOfflineForm((prev) => ({
          ...prev,
          lottery_id: prev.lottery_id || String(dashboardData.lotteries[0].id),
        }));
      }
    } catch {
      setError('ከሰርቨር ጋር መገናኘት አልተቻለም። እባክዎ እንደገና ይሞክሩ።');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    if (typeof window !== 'undefined') {
      setWebhookBaseUrl(window.location.origin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' });
    router.push('/admin/login');
  };

  // ================= ORDER ACTIONS =================
  const handleOrderAction = async (orderId: number, action: 'approve' | 'reject') => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(`⚠️ ${json.error || 'ስህተት ተፈጥሯል'}`);
      return;
    }
    showToast(
      action === 'approve'
        ? `✅ ጸድቋል! ትኬት ቁጥር: ${(json.codes || []).join(', ')}`
        : '❌ ትዕዛዙ ውድቅ ተደርጓል።'
    );
    fetchDashboard();
  };

  const handleDeleteOrder = async (orderId: number) => {
    if (!confirm('ይህን ትዕዛዝ እና ትኬቶቹን በቋሚነት መሰረዝ ይፈልጋሉ?')) return;
    await fetch(`/api/admin/orders/${orderId}`, { method: 'DELETE' });
    showToast('🗑️ ትዕዛዙ ተሰርዟል።');
    fetchDashboard();
  };

  const handleCreateOfflineOrder = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(offlineForm),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(`⚠️ ${json.error}`);
      return;
    }
    showToast(`✅ ተመዝግቧል! ትኬቶች: ${(json.codes || []).join(', ')}`);
    setShowOfflineModal(false);
    setOfflineForm((p) => ({ ...p, buyer_name: '', phone: '', ticket_count: 1 }));
    fetchDashboard();
  };

  // ================= LOTTERY CRUD =================
  const openCreateLottery = () => {
    setEditingLottery(null);
    setLotteryForm({
      title: '',
      subtitle: '',
      description: '',
      ticket_prefix: '',
      start_number: '',
      end_number: '',
      ticket_price: 100,
      target_tickets: 5000,
      draw_date: toDatetimeLocal(new Date(Date.now() + 30 * 86400000).toISOString()),
      draw_location: data?.settings?.location_text || 'እንዳ ኢየሱስ ግቢ ጉባኤ',
      livestream_url: '',
      status: 'ACTIVE',
      is_featured: true,
    });
    setShowLotteryModal(true);
  };

  const openEditLottery = (lot: Lottery) => {
    setEditingLottery(lot);
    setLotteryForm({
      title: lot.title,
      subtitle: lot.subtitle || '',
      description: lot.description || '',
      ticket_prefix: lot.ticket_prefix || '',
      start_number: lot.start_number !== null && lot.start_number !== undefined ? String(lot.start_number) : '',
      end_number: lot.end_number !== null && lot.end_number !== undefined ? String(lot.end_number) : '',
      ticket_price: lot.ticket_price,
      target_tickets: lot.target_tickets,
      draw_date: toDatetimeLocal(lot.draw_date),
      draw_location: lot.draw_location || '',
      livestream_url: lot.livestream_url || '',
      status: lot.status,
      is_featured: lot.is_featured,
    });
    setShowLotteryModal(true);
  };

  const handleSaveLottery = async (e: FormEvent) => {
    e.preventDefault();
    if (savingLottery) return;
    setSavingLottery(true);
    try {
      const method = editingLottery ? 'PUT' : 'POST';
      const payload = editingLottery ? { ...lotteryForm, id: editingLottery.id } : lotteryForm;
      const res = await fetch('/api/admin/lotteries', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(`⚠️ ${json.error}`);
        return;
      }
      showToast(editingLottery ? '✅ ሎተሪው ተስተካክሏል!' : '✅ አዲስ ሎተሪ ተፈጥሯል!');
      setShowLotteryModal(false);
      fetchDashboard();
    } finally {
      setSavingLottery(false);
    }
  };

  const handleDeleteLottery = async (lot: Lottery) => {
    if (
      !confirm(
        `"${lot.title}" ሎተሪን እና ሁሉንም ሽልማቶቹን፣ ትዕዛዞቹን እና ትኬቶቹን በቋሚነት መደምሰስ እርግጠኛ ነዎት?`
      )
    )
      return;
    await fetch(`/api/admin/lotteries?id=${lot.id}`, { method: 'DELETE' });
    showToast('🗑️ ሎተሪው ተደምስሷል።');
    if (manageLotteryId === lot.id) setManageLotteryId(null);
    fetchDashboard();
  };

  // ================= PRIZES CRUD =================
  const handlePrizeImageFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        setPrizeForm((prev) => ({ ...prev, image_url: compressed }));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSavePrize = async (e: FormEvent) => {
    e.preventDefault();
    if (!manageLotteryId) return;
    const method = prizeForm.id ? 'PUT' : 'POST';
    const res = await fetch('/api/admin/prizes', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...prizeForm, lottery_id: manageLotteryId }),
    });
    if (res.ok) {
      showToast(prizeForm.id ? '✅ ሽልማቱ ተስተካክሏል።' : '✅ ሽልማቱ ተጨምሯል።');
      setPrizeForm({ id: 0, rank_label: '', title: '', description: '', winner_count: 1, image_url: '', sort_order: 1 });
      fetchDashboard();
    }
  };

  const handleDeletePrize = async (id: number) => {
    if (!confirm('ሽልማቱን መሰረዝ ይፈልጋሉ?')) return;
    await fetch(`/api/admin/prizes?id=${id}`, { method: 'DELETE' });
    showToast('🗑️ ሽልማቱ ተሰርዟል።');
    fetchDashboard();
  };

  // ================= WINNERS CRUD & 60s ANIMATED RANDOM DRAW =================
  const handlePickRandomWinner = async () => {
    if (!manageLotteryId) return;
    const res = await fetch(`/api/admin/winners?lotteryId=${manageLotteryId}`);
    const json = await res.json();
    if (!res.ok) {
      showToast(`⚠️ ${json.error}`);
      return;
    }

    const currentLottery = data?.lotteries.find((l) => l.id === manageLotteryId);
    const defaultPrize = currentLottery?.prizes?.[0];
    const rankLabel = winnerForm.rank_label.trim() || defaultPrize?.rank_label || '1ኛ ዕጣ';
    const prizeTitle = winnerForm.prize_title.trim() || defaultPrize?.title || 'ልዩ ሽልማት';

    const pool: { ticket_code: string; buyer_name: string }[] = json.pool || [json.picked];

    setLiveDraw({
      open: true,
      phase: 'spinning',
      secondsLeft: 60,
      totalEligible: Number(json.totalEligible || pool.length),
      pool,
      picked: json.picked,
      displayTicket: pool[0] || json.picked,
      rankLabel,
      prizeTitle,
      telegramSent: null,
      publishing: false,
    });
  };

  // 1-second countdown timer for Live Draw
  useEffect(() => {
    if (!liveDraw.open || liveDraw.phase !== 'spinning') return;

    if (liveDraw.secondsLeft <= 0 && liveDraw.picked) {
      const winner = liveDraw.picked;
      setLiveDraw((prev) => ({
        ...prev,
        phase: 'revealed',
        displayTicket: winner,
        publishing: true,
      }));
      setWinnerForm((p) => ({
        ...p,
        rank_label: liveDraw.rankLabel,
        prize_title: liveDraw.prizeTitle,
        ticket_code: winner.ticket_code,
        winner_name: winner.buyer_name,
      }));

      // Auto-publish winner & send Telegram Congratulations!
      if (manageLotteryId) {
        fetch('/api/admin/winners', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lottery_id: manageLotteryId,
            rank_label: liveDraw.rankLabel,
            prize_title: liveDraw.prizeTitle,
            ticket_code: winner.ticket_code,
            winner_name: winner.buyer_name,
          }),
        })
          .then((r) => r.json())
          .then((resJson) => {
            setLiveDraw((prev) => ({
              ...prev,
              publishing: false,
              telegramSent: Boolean(resJson?.telegramNotified),
            }));
            showToast(
              resJson?.telegramNotified
                ? `🏆 አሸናፊው (${winner.ticket_code}) ወጥቶ ወደ ቴሌግራም ተልኳል!`
                : `🏆 አሸናፊው (${winner.ticket_code}) ወጥቶ በዌብሳይቱ ላይ ተለጥፏል!`
            );
            fetchDashboard();
          })
          .catch(() => {
            setLiveDraw((prev) => ({ ...prev, publishing: false, telegramSent: false }));
          });
      }
      return;
    }

    const timer = setTimeout(() => {
      setLiveDraw((prev) => ({ ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) }));
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveDraw.open, liveDraw.phase, liveDraw.secondsLeft]);

  // Slot-machine spinning ticket animation (slows down in final 15s)
  useEffect(() => {
    if (!liveDraw.open || liveDraw.phase !== 'spinning' || liveDraw.pool.length === 0) return;
    const speedMs = liveDraw.secondsLeft <= 5 ? 260 : liveDraw.secondsLeft <= 15 ? 140 : 75;
    const spinner = setInterval(() => {
      setLiveDraw((prev) => {
        if (prev.pool.length === 0) return prev;
        const randIdx = Math.floor(Math.random() * prev.pool.length);
        return { ...prev, displayTicket: prev.pool[randIdx] };
      });
    }, speedMs);
    return () => clearInterval(spinner);
  }, [liveDraw.open, liveDraw.phase, liveDraw.secondsLeft, liveDraw.pool.length]);

  const handleAddWinner = async (e: FormEvent) => {
    e.preventDefault();
    if (!manageLotteryId) return;
    const res = await fetch('/api/admin/winners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...winnerForm, lottery_id: manageLotteryId }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(
        json?.telegramNotified
          ? '🏆 አሸናፊው በዌብሳይቱ ላይ ተለጥፎ ወደ ቴሌግራም ተልኳል!'
          : '🏆 አሸናፊው በዌብሳይቱ ላይ ተለጥፏል!'
      );
      setWinnerForm({ rank_label: '', prize_title: '', ticket_code: '', winner_name: '' });
      fetchDashboard();
    }
  };

  const handleDeleteWinner = async (id: number) => {
    await fetch(`/api/admin/winners?id=${id}`, { method: 'DELETE' });
    showToast('🗑️ አሸናፊው ተሰርዟል።');
    fetchDashboard();
  };

  // ================= ACCOUNTS CRUD =================
  const handleSaveAccount = async (e: FormEvent) => {
    e.preventDefault();
    const method = accountForm.id ? 'PUT' : 'POST';
    const res = await fetch('/api/admin/accounts', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(accountForm),
    });
    if (res.ok) {
      showToast(accountForm.id ? '✅ አካውንቱ ተስተካክሏል!' : '✅ አዲስ የክፍያ አካውንት ተጨምሯል!');
      setAccountForm({
        id: 0,
        provider_name: '',
        account_type: 'BANK',
        account_number: '',
        account_holder: data?.settings?.org_name || 'እንዳ ኢየሱስ ግቢ ጉባኤ',
        instructions: '',
        is_active: true,
        sort_order: (data?.accounts.length || 0) + 1,
      });
      fetchDashboard();
    }
  };

  const handleDeleteAccount = async (id: number) => {
    if (!confirm('ይህን የክፍያ አካውንት መሰረዝ ይፈልጋሉ?')) return;
    await fetch(`/api/admin/accounts?id=${id}`, { method: 'DELETE' });
    showToast('🗑️ አካውንቱ ተሰርዟል።');
    fetchDashboard();
  };

  // ================= FAQS CRUD =================
  const handleSaveFaq = async (e: FormEvent) => {
    e.preventDefault();
    const method = faqForm.id ? 'PUT' : 'POST';
    const res = await fetch('/api/admin/faqs', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(faqForm),
    });
    if (res.ok) {
      showToast('✅ ጥያቄው ተቀምጧል!');
      setFaqForm({ id: 0, question: '', answer: '', sort_order: (data?.faqs.length || 0) + 1 });
      fetchDashboard();
    }
  };

  const handleDeleteFaq = async (id: number) => {
    await fetch(`/api/admin/faqs?id=${id}`, { method: 'DELETE' });
    showToast('🗑️ ተሰርዟል።');
    fetchDashboard();
  };

  // ================= SETTINGS & WEBHOOK =================
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      showToast('✅ ሁሉም ቅንብሮች በተሳካ ሁኔታ ተቀምጠዋል!');
      setSettingsForm((p) => ({ ...p, new_password: '' }));
      fetchDashboard();
    }
  };

  const handleRegisterWebhook = async () => {
    const res = await fetch('/api/admin/telegram-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseUrl: webhookBaseUrl }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(`⚠️ ${json.error}`);
      return;
    }
    showToast(`✅ Telegram Webhook ተገናኝቷል: ${json.webhookUrl}`);
  };

  if (loading || redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-parchment text-navy font-bold">
        በመጫን ላይ...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-parchment p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-red-200 p-6 text-center space-y-4">
          <p className="text-red-600 font-bold">{error || 'መረጃውን መጫን አልተቻለም።'}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={fetchDashboard}
              className="px-4 py-2 rounded-xl bg-navy text-white font-semibold hover:opacity-90 transition"
            >
              እንደገና ሞክር
            </button>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition"
            >
              ወደ ዋናው ገጽ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredOrders = (data.orders || []).filter((o) => {
    if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
    if (orderLotteryFilter !== 'ALL' && String(o.lottery_id) !== orderLotteryFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      const hit =
        o.buyer_name.toLowerCase().includes(q) ||
        o.phone.includes(q) ||
        (o.transaction_ref || '').toLowerCase().includes(q) ||
        (o.ticket_codes || []).some((c) => c.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  const managedLottery = data.lotteries.find((l) => l.id === manageLotteryId) || null;

  const navItems: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'ዳሽቦርድ', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'orders',
      label: 'ትዕዛዞች',
      icon: <Ticket className="w-4 h-4" />,
      badge: data.stats.pendingOrders > 0 ? data.stats.pendingOrders : undefined,
    },
    { id: 'lotteries', label: 'ሎተሪዎች እና ሽልማቶች', icon: <Trophy className="w-4 h-4" /> },
    { id: 'accounts', label: 'ባንክ እና ቴሌብር', icon: <Landmark className="w-4 h-4" /> },
    { id: 'faqs', label: 'ጥያቄዎች (FAQ)', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'settings', label: 'ቅንብሮች እና ቴሌግራም', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Admin Header */}
      <header className="bg-navy text-white border-b border-gold/30 sticky top-0 z-30 shadow">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white p-0.5 border border-gold/70 shadow overflow-hidden shrink-0">
              <img src="/logo.jpg" alt={data.settings.org_name} className="w-full h-full object-contain rounded-full" />
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base">{data.settings.org_name}</div>
              <div className="text-[11px] text-gold-light">የአድሚን ማስተዳደሪያ (Admin CMS)</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDashboard}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gold/20 border border-gold/40 text-gold-light text-xs font-bold hover:bg-gold hover:text-navy transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ዋናውን ገጽ እይ</span>
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/20 text-red-200 hover:bg-red-600 hover:text-white text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ውጣ</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-navy-dark/90 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                  tab === item.id
                    ? 'bg-gold text-navy shadow'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.icon}
                {item.label}
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-navy text-white border border-gold px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-bold max-w-md">
          {toast}
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 py-8 flex-1 space-y-6">
        {/* ================= TAB 1: OVERVIEW ================= */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">ጠቅላላ የተሰበሰበ ገቢ</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
                  {data.stats.totalRevenue.toLocaleString()} <span className="text-sm font-semibold">ብር</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">የተሸጡ ትኬቶች</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
                  {data.stats.totalTicketsSold.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-200 bg-amber-50/40">
                <div className="text-xs font-semibold text-amber-800">ማረጋገጫ የሚጠብቁ (Pending)</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1">
                  {data.stats.pendingOrders}
                </div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">ንቁ ሎተሪዎች</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-burgundy mt-1">
                  {data.stats.activeLotteries}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-navy text-lg">የሎተሪዎች አፈጻጸም</h2>
                <button
                  onClick={() => {
                    setTab('lotteries');
                    openCreateLottery();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-light"
                >
                  <Plus className="w-4 h-4" />
                  አዲስ ሎተሪ ፍጠር
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                    <tr>
                      <th className="p-3">የሎተሪ ስም</th>
                      <th className="p-3">ሁኔታ</th>
                      <th className="p-3">ዋጋ</th>
                      <th className="p-3">የተሸጠ / ግብ</th>
                      <th className="p-3">ገቢ</th>
                      <th className="p-3">CSV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.lotteries.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-navy">{l.title}</td>
                        <td className="p-3">
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-navy">
                            {l.status}
                          </span>
                        </td>
                        <td className="p-3">{l.ticket_price} ብር</td>
                        <td className="p-3 font-semibold">
                          {l.sold_count || 0} / {l.target_tickets}
                        </td>
                        <td className="p-3 font-bold text-emerald-700">
                          {(l.revenue || 0).toLocaleString()} ብር
                        </td>
                        <td className="p-3">
                          <a
                            href={`/api/admin/export?lotteryId=${l.id}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-navy underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Excel/CSV
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: ORDERS & APPROVALS ================= */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="በስም፣ ስልክ፣ ትኬት ቁጥር ፈልግ..."
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm w-56 outline-none focus:border-navy"
                />
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="ALL">ሁሉም ሁኔታዎች</option>
                  <option value="PENDING">PENDING (የሚጠብቁ)</option>
                  <option value="APPROVED">APPROVED (የጸደቁ)</option>
                  <option value="REJECTED">REJECTED (ውድቅ)</option>
                </select>
                <select
                  value={orderLotteryFilter}
                  onChange={(e) => setOrderLotteryFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="ALL">ሁሉም ሎተሪዎች</option>
                  {data.lotteries.map((l) => (
                    <option key={l.id} value={String(l.id)}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowOfflineModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-light"
                >
                  <Plus className="w-4 h-4" />
                  የወረቀት ትኬት መዝግብ
                </button>
                <a
                  href={`/api/admin/export${orderLotteryFilter !== 'ALL' ? `?lotteryId=${orderLotteryFilter}` : ''}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                >
                  <Download className="w-4 h-4" />
                  CSV አውርድ
                </a>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">ገዢ እና ስልክ</th>
                      <th className="p-3">ሎተሪ</th>
                      <th className="p-3">ብዛት / ብር</th>
                      <th className="p-3">ክፍያ / Ref</th>
                      <th className="p-3">ሁኔታ / ቁጥሮች</th>
                      <th className="p-3 text-right">እርምጃዎች</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => {
                      const smsBody = `ሰላም ${o.buyer_name}፣ ለ${data.settings.org_name} ሎተሪ የገዙት ትኬት ቁጥር (${(o.ticket_codes || []).join(', ')}) ተረጋግጧል!`;
                      return (
                        <tr key={o.id} className="hover:bg-slate-50/70">
                          <td className="p-3 font-mono text-xs text-slate-500">#{o.id}</td>
                          <td className="p-3">
                            <div className="font-bold text-navy">{o.buyer_name}</div>
                            <div className="font-mono text-xs text-slate-500">{o.phone}</div>
                          </td>
                          <td className="p-3 text-xs max-w-[180px] truncate">{o.lottery_title}</td>
                          <td className="p-3">
                            <div className="font-bold">{o.ticket_count} ትኬት</div>
                            <div className="text-xs text-emerald-700 font-semibold">
                              {o.total_amount.toLocaleString()} ብር
                            </div>
                          </td>
                          <td className="p-3 text-xs">
                            <div className="font-semibold">{o.payment_method}</div>
                            {o.transaction_ref && (
                              <div className="font-mono text-slate-500">{o.transaction_ref}</div>
                            )}
                            {o.has_receipt && (
                              <button
                                onClick={() => setReceiptOrderId(o.id)}
                                className="mt-1 inline-flex items-center gap-1 text-navy font-bold underline"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                ደረሰኝ እይ
                              </button>
                            )}
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                o.status === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : o.status === 'REJECTED'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {o.status}
                            </span>
                            {o.ticket_codes && o.ticket_codes.length > 0 && (
                              <div className="font-mono text-xs text-navy font-bold mt-1">
                                {o.ticket_codes.join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                            {o.status === 'PENDING' && (
                              <>
                                <button
                                  onClick={() => handleOrderAction(o.id, 'approve')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  አጽድቅ
                                </button>
                                <button
                                  onClick={() => handleOrderAction(o.id, 'reject')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  ውድቅ
                                </button>
                              </>
                            )}
                            {o.status === 'APPROVED' && (
                              <a
                                href={`sms:${o.phone}?body=${encodeURIComponent(smsBody)}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                                title="በስልክ SMS ላክ"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                SMS
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteOrder(o.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          ምንም ትዕዛዝ አልተገኘም።
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: LOTTERIES, PRIZES & WINNERS ================= */}
        {tab === 'lotteries' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-navy">ሁሉም ሎተሪዎች (ፍጠር፣ ሰይም፣ አስተካክል፣ ደምስስ)</h2>
              <button
                onClick={openCreateLottery}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy hover:bg-navy-light text-white text-sm font-bold shadow"
              >
                <Plus className="w-4 h-4" />
                አዲስ ሎተሪ ፍጠር
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.lotteries.map((lot) => (
                <div
                  key={lot.id}
                  className={`bg-white rounded-2xl p-5 shadow-sm border-2 space-y-4 ${
                    lot.is_featured ? 'border-gold' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            lot.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : lot.status === 'COMPLETED'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {lot.status}
                        </span>
                        {lot.is_featured && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-gold/25 text-navy">
                            ★ ዋና (Featured)
                          </span>
                        )}
                        <span className="font-mono text-xs text-slate-500">
                          Prefix: {lot.ticket_prefix || 'የለም'}
                          {lot.start_number !== null && lot.start_number !== undefined
                            ? ` (${lot.start_number}-${lot.end_number ?? '∞'})`
                            : ''}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-navy mt-1.5">{lot.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{lot.subtitle}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-parchment rounded-xl p-3 text-xs">
                    <div>
                      <div className="text-slate-500">ዋጋ</div>
                      <div className="font-extrabold text-navy">{lot.ticket_price} ብር</div>
                    </div>
                    <div>
                      <div className="text-slate-500">የተሸጠ / ግብ</div>
                      <div className="font-extrabold text-emerald-700">
                        {lot.sold_count || 0} / {lot.target_tickets}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">ሽልማቶች</div>
                      <div className="font-extrabold text-burgundy">{lot.prizes?.length || 0}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      onClick={() => openEditLottery(lot)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy text-xs font-bold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      አስተካክል / ሰይም
                    </button>
                    <button
                      onClick={() => setManageLotteryId(manageLotteryId === lot.id ? null : lot.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold/25 hover:bg-gold/40 text-navy text-xs font-bold"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      ሽልማቶች እና አሸናፊዎች
                    </button>
                    <button
                      onClick={() => handleDeleteLottery(lot)}
                      className="ml-auto inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ደምስስ
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Prize & Winner Manager Drawer for selected lottery */}
            {managedLottery && (
              <div className="bg-white rounded-3xl p-6 shadow-md border-2 border-navy/20 space-y-8">
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <div className="text-xs font-bold text-gold-dark uppercase">የሎተሪ ዝርዝር ማስተዳደሪያ</div>
                    <h3 className="text-xl font-extrabold text-navy">{managedLottery.title}</h3>
                  </div>
                  <button
                    onClick={() => setManageLotteryId(null)}
                    className="p-2 rounded-xl hover:bg-slate-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* PRIZES */}
                  <div className="space-y-4">
                    <h4 className="font-extrabold text-navy flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-gold-dark" />
                      ሽልማቶች ({managedLottery.prizes?.length || 0})
                    </h4>

                    <div className="space-y-2.5">
                      {(managedLottery.prizes || []).map((p: Prize) => {
                        const imgs = parsePrizeImages(p.image_url);
                        return (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-xl bg-parchment border border-slate-200 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {imgs.length > 0 ? (
                              <div className="w-14 h-14 rounded-xl border bg-white shrink-0 overflow-hidden flex items-center justify-center p-1 gap-0.5">
                                {imgs.slice(0, 2).map((src, i) => (
                                  <img
                                    key={src + i}
                                    src={src}
                                    alt={p.title}
                                    className={`${imgs.length >= 2 ? 'w-1/2' : 'w-full'} h-full object-contain`}
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ))}
                              </div>
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-navy/10 border border-navy/15 flex items-center justify-center text-navy/50 shrink-0">
                                <Trophy className="w-6 h-6" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-burgundy">
                                {p.rank_label} ({p.winner_count} አሸናፊ)
                              </div>
                              <div className="font-bold text-navy text-sm truncate">{p.title}</div>
                              {p.description && <div className="text-xs text-slate-500 truncate">{p.description}</div>}
                              {p.image_url?.includes('share.google') && (
                                <div className="text-[11px] text-red-600 font-semibold">
                                  ⚠️ share.google ሊንክ አይሰራም — Edit አድርገው «📷 ፎቶ ይምረጡ» ይጠቀሙ
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() =>
                                setPrizeForm({
                                  id: p.id,
                                  rank_label: p.rank_label,
                                  title: p.title,
                                  description: p.description,
                                  winner_count: p.winner_count,
                                  image_url: p.image_url,
                                  sort_order: p.sort_order,
                                })
                              }
                              className="p-1.5 text-navy hover:bg-white rounded-lg"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePrize(p.id)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        );
                      })}
                    </div>

                    <form onSubmit={handleSavePrize} className="p-4 rounded-2xl bg-slate-50 border space-y-3">
                      <div className="text-xs font-extrabold text-navy">
                        {prizeForm.id ? 'ሽልማት አስተካክል' : '+ አዲስ ሽልማት ጨምር'}
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          placeholder="ደረጃ (ለምሳሌ: 1ኛ ዕጣ)"
                          value={prizeForm.rank_label}
                          onChange={(e) => setPrizeForm({ ...prizeForm, rank_label: e.target.value })}
                          className="px-3 py-2 rounded-lg border text-sm bg-white"
                        />
                        <input
                          type="number"
                          min={1}
                          placeholder="የአሸናፊ ብዛት"
                          value={prizeForm.winner_count}
                          onChange={(e) => setPrizeForm({ ...prizeForm, winner_count: Number(e.target.value) || 1 })}
                          className="px-3 py-2 rounded-lg border text-sm bg-white"
                        />
                      </div>
                      <input
                        required
                        placeholder="የሽልማቱ ስም (ለምሳሌ: ዘመናዊ ላፕቶፕ)"
                        value={prizeForm.title}
                        onChange={(e) => setPrizeForm({ ...prizeForm, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                      />
                      <input
                        placeholder="አጭር መግለጫ"
                        value={prizeForm.description}
                        onChange={(e) => setPrizeForm({ ...prizeForm, description: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                      />
                      <div className="space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            placeholder="የምስል ሊንክ (Image URL - አማራጭ)"
                            value={prizeForm.image_url}
                            onChange={(e) => setPrizeForm({ ...prizeForm, image_url: e.target.value })}
                            className="flex-1 px-3 py-2 rounded-lg border text-sm bg-white"
                          />
                          <label className="px-3 py-2 rounded-lg border border-navy/30 bg-white hover:bg-slate-100 text-xs font-bold text-navy cursor-pointer flex items-center justify-center shrink-0">
                            📷 ፎቶ ይምረጡ
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handlePrizeImageFile(e.target.files?.[0])}
                            />
                          </label>
                        </div>
                        {prizeForm.image_url.includes('share.google') && (
                          <p className="text-xs text-red-600 font-semibold">
                            ⚠️ የ share.google ሊንክ የድረ-ገጽ ሊንክ እንጂ የፎቶ ሊንክ አይደለም! ከላይ «📷 ፎቶ ይምረጡ» በመጫን ፎቶውን በቀጥታ ያስገቡ።
                          </p>
                        )}
                        {parsePrizeImages(prizeForm.image_url).length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {parsePrizeImages(prizeForm.image_url).map((src, i) => (
                              <img
                                key={src + i}
                                src={src}
                                alt="Preview"
                                className="h-24 w-32 object-contain rounded-lg border bg-white p-1"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold"
                        >
                          {prizeForm.id ? 'አስቀምጥ' : 'ሽልማት ጨምር'}
                        </button>
                        {prizeForm.id !== 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPrizeForm({ id: 0, rank_label: '', title: '', description: '', winner_count: 1, image_url: '', sort_order: 1 })
                            }
                            className="px-3 py-2 rounded-xl bg-slate-200 text-xs font-bold"
                          >
                            ሰርዝ
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {/* WINNERS & DIGITAL RANDOM DRAW */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-navy">🎉 አሸናፊዎች እና ዕጣ አውጪ</h4>
                      <button
                        type="button"
                        onClick={handlePickRandomWinner}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-light text-white text-xs font-extrabold shadow-lg transition hover:scale-[1.02]"
                      >
                        <Dices className="w-4 h-4" />
                        ዕጣው ይውጣ (60 ሰከንድ)
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {(managedLottery.winners || []).map((w) => (
                        <div
                          key={w.id}
                          className="p-3.5 rounded-xl bg-amber-50 border border-gold/50 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-extrabold text-navy">
                              🏆 {w.rank_label} — {w.prize_title}
                            </div>
                            <div className="font-mono font-extrabold text-burgundy text-base">
                              {w.ticket_code} <span className="font-sans text-xs text-slate-600">({w.winner_name})</span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteWinner(w.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddWinner} className="p-4 rounded-2xl bg-slate-50 border space-y-3">
                      <div className="text-xs font-extrabold text-navy">+ አሸናፊ ቁጥር ለጥፍ</div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          placeholder="ደረጃ (1ኛ ዕጣ)"
                          value={winnerForm.rank_label}
                          onChange={(e) => setWinnerForm({ ...winnerForm, rank_label: e.target.value })}
                          className="px-3 py-2 rounded-lg border text-sm bg-white"
                        />
                        <input
                          required
                          placeholder="ሽልማት"
                          value={winnerForm.prize_title}
                          onChange={(e) => setWinnerForm({ ...winnerForm, prize_title: e.target.value })}
                          className="px-3 py-2 rounded-lg border text-sm bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          placeholder="አሸናፊ ትኬት ቁጥር (EE26-1001)"
                          value={winnerForm.ticket_code}
                          onChange={(e) => setWinnerForm({ ...winnerForm, ticket_code: e.target.value })}
                          className="px-3 py-2 rounded-lg border text-sm bg-white font-mono"
                        />
                        <input
                          placeholder="የአሸናፊ ስም (ባዶ ቢሆን ከDB ይወስዳል)"
                          value={winnerForm.winner_name}
                          onChange={(e) => setWinnerForm({ ...winnerForm, winner_name: e.target.value })}
                          className="px-3 py-2 rounded-lg border text-sm bg-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                      >
                        አሸናፊውን በዌብሳይት ለጥፍ
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 4: PAYMENT ACCOUNTS (CBE, TELEBIRR, ETC.) ================= */}
        {tab === 'accounts' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xl font-extrabold text-navy">የባንክ እና የቴሌብር አካውንቶች</h2>
              {data.accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-navy">{acc.provider_name}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {acc.account_type}
                      </span>
                      {!acc.is_active && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                          ተደብቋል
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-lg font-extrabold text-burgundy mt-1">
                      {acc.account_number}
                    </div>
                    <div className="text-xs text-slate-600">ባለቤት: {acc.account_holder}</div>
                    {acc.instructions && <div className="text-xs text-slate-500 mt-1">{acc.instructions}</div>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setAccountForm(acc)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteAccount(acc.id)}
                      className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSaveAccount}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4 h-fit"
            >
              <h3 className="font-extrabold text-navy">
                {accountForm.id ? 'አካውንት አስተካክል' : '+ አዲስ ባንክ / ቴሌብር ጨምር'}
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የባንክ / አገልግሎት ስም *</label>
                <input
                  required
                  placeholder="ለምሳሌ: ንግድ ባንክ (CBE) ወይም ቴሌብር"
                  value={accountForm.provider_name}
                  onChange={(e) => setAccountForm({ ...accountForm, provider_name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ዓይነት</label>
                <select
                  value={accountForm.account_type}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      account_type: e.target.value as PaymentAccount['account_type'],
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border text-sm bg-white"
                >
                  <option value="BANK">ባንክ (Bank)</option>
                  <option value="TELEBIRR">ቴሌብር (Telebirr)</option>
                  <option value="MOBILE_MONEY">ሌላ ሞባይል ገንዘብ (CBE Birr / M-Pesa)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የአካውንት / የቴሌብር ቁጥር *</label>
                <input
                  required
                  placeholder="1000... ወይም 09..."
                  value={accountForm.account_number}
                  onChange={(e) => setAccountForm({ ...accountForm, account_number: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የአካውንቱ ባለቤት ስም *</label>
                <input
                  required
                  value={accountForm.account_holder}
                  onChange={(e) => setAccountForm({ ...accountForm, account_holder: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ተጨማሪ ማሳሰቢያ (አማራጭ)</label>
                <input
                  value={accountForm.instructions}
                  onChange={(e) => setAccountForm({ ...accountForm, instructions: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                <input
                  type="checkbox"
                  checked={accountForm.is_active}
                  onChange={(e) => setAccountForm({ ...accountForm, is_active: e.target.checked })}
                />
                በዋናው ዌብሳይት ላይ ይታይ (Active)
              </label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-navy text-white text-sm font-bold"
                >
                  {accountForm.id ? 'ለውጡን አስቀምጥ' : 'አካውንት ጨምር'}
                </button>
                {accountForm.id !== 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAccountForm({
                        id: 0,
                        provider_name: '',
                        account_type: 'BANK',
                        account_number: '',
                        account_holder: data.settings.org_name,
                        instructions: '',
                        is_active: true,
                        sort_order: 1,
                      })
                    }
                    className="px-4 py-2.5 rounded-xl bg-slate-200 text-sm font-bold"
                  >
                    ሰርዝ
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ================= TAB 5: FAQS ================= */}
        {tab === 'faqs' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xl font-extrabold text-navy">ተደጋጋሚ ጥያቄዎች (FAQ)</h2>
              {data.faqs.map((f) => (
                <div key={f.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex justify-between gap-4">
                  <div>
                    <div className="font-bold text-navy">{f.question}</div>
                    <p className="text-sm text-slate-600 mt-1">{f.answer}</p>
                  </div>
                  <div className="flex items-start gap-1">
                    <button
                      onClick={() => setFaqForm({ id: f.id, question: f.question, answer: f.answer, sort_order: f.sort_order })}
                      className="p-2 rounded-lg bg-slate-100 text-navy"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteFaq(f.id)}
                      className="p-2 rounded-lg bg-red-50 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSaveFaq} className="bg-white rounded-2xl p-6 shadow-sm border space-y-4 h-fit">
              <h3 className="font-extrabold text-navy">{faqForm.id ? 'ጥያቄ አስተካክል' : '+ አዲስ ጥያቄ ጨምር'}</h3>
              <input
                required
                placeholder="ጥያቄው"
                value={faqForm.question}
                onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="መልሱ"
                value={faqForm.answer}
                onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border text-sm"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-navy text-white text-sm font-bold">
                አስቀምጥ
              </button>
            </form>
          </div>
        )}

        {/* ================= TAB 6: SITE SETTINGS & TELEGRAM ================= */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5"
            >
              <h2 className="text-xl font-extrabold text-navy">የድረ-ገጽ፣ ስልክ እና ቴሌግራም ቅንብሮች</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">የድርጅቱ / ግቢ ጉባኤው ስም</label>
                  <input
                    value={settingsForm.org_name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, org_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">ንዑስ ርዕስ (Subtitle)</label>
                  <input
                    value={settingsForm.org_subtitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, org_subtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">ዋና መፈክር (Hero Tagline)</label>
                  <input
                    value={settingsForm.hero_tagline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, hero_tagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">ስለ ግቢ ጉባኤው / ዓላማ</label>
                  <textarea
                    rows={3}
                    value={settingsForm.about_text}
                    onChange={(e) => setSettingsForm({ ...settingsForm, about_text: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">የኮሚቴ ስልክ 1</label>
                  <input
                    value={settingsForm.support_phone_1}
                    onChange={(e) => setSettingsForm({ ...settingsForm, support_phone_1: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">የኮሚቴ ስልክ 2 (አማራጭ)</label>
                  <input
                    value={settingsForm.support_phone_2}
                    onChange={(e) => setSettingsForm({ ...settingsForm, support_phone_2: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">የቴሌግራም ቻናል ሊንክ</label>
                  <input
                    value={settingsForm.telegram_channel_url}
                    onChange={(e) => setSettingsForm({ ...settingsForm, telegram_channel_url: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">አድራሻ (Location)</label>
                  <input
                    value={settingsForm.location_text}
                    onChange={(e) => setSettingsForm({ ...settingsForm, location_text: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>
                <div className="sm:col-span-2 p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2">
                  <label className="block text-xs font-extrabold text-sky-900">
                    የኮሚቴው ቴሌግራም ግሩፕ Chat ID (ደረሰኞች የሚላኩበት)
                  </label>
                  <input
                    placeholder="-100XXXXXXXXXX"
                    value={settingsForm.telegram_admin_chat_id}
                    onChange={(e) => setSettingsForm({ ...settingsForm, telegram_admin_chat_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm font-mono"
                  />
                  <p className="text-[11px] text-sky-800">
                    @endaeyesuslottery_bot ን ወደ ኮሚቴው Private Group ጨምረው Admin ያድርጉትና ግሩፑ ውስጥ <code>/chatid</code> ብለው ሲጽፉ Chat ID ውን ይነግርዎታል።
                  </p>
                </div>

                <div className="sm:col-span-2 p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                  <label className="block text-xs font-extrabold text-amber-900">
                    የአድሚን የይለፍ ቃል ቀይር (መቀየር ካልፈለጉ ባዶ ይተዉት)
                  </label>
                  <input
                    type="password"
                    placeholder="ቢያንስ 6 ፊደል አዲስ የይለፍ ቃል"
                    value={settingsForm.new_password || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, new_password: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm"
                  />
                </div>
              </div>

              {/* UI/UX Theme, Colors & Ethiopic Typography */}
              {(() => {
                const tc: ThemeConfig = normalizeThemeConfig(settingsForm.theme_config);
                const updateTheme = (patch: Partial<ThemeConfig>) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    theme_config: { ...normalizeThemeConfig(prev.theme_config), ...patch },
                  }));
                const previewFont =
                  tc.ethiopicFont === 'abyssinica'
                    ? 'var(--font-abyssinica)'
                    : tc.ethiopicFont === 'noto-serif'
                    ? 'var(--font-ethiopic-serif)'
                    : 'var(--font-ethiopic)';

                return (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-navy">🎨 የድረ-ገጹ ገጽታ፣ ቀለም እና ፊደል (UI/UX & Font)</div>
                        <div className="text-xs text-slate-500">የአማርኛ/ትግርኛ ፊደል ዓይነት፣ ክብደት፣ መጠን እና ቀለሞችን ያስተካክሉ</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateTheme(DEFAULT_THEME)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 shrink-0"
                      >
                        ወደ ነባሪ መልስ (Default)
                      </button>
                    </div>

                    {/* Presets */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">ዝግጁ ገጽታዎች (Theme Presets)</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(Object.keys(THEME_PRESETS) as Array<keyof typeof THEME_PRESETS>).map((key) => {
                          const preset = THEME_PRESETS[key];
                          const active = tc.preset === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => updateTheme({ preset: key, ...preset.colors })}
                              className={`p-2 rounded-xl border text-left transition ${
                                active ? 'border-navy ring-2 ring-navy/20 bg-white' : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-1 mb-1">
                                <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: preset.colors.primaryColor }} />
                                <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: preset.colors.accentColor }} />
                                <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: preset.colors.secondaryColor }} />
                              </div>
                              <div className="text-[11px] font-bold text-navy truncate">{preset.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Colors */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {(
                        [
                          ['primaryColor', 'ዋና ቀለም'],
                          ['accentColor', 'የወርቅ/አክሰንት'],
                          ['secondaryColor', 'ሁለተኛ ቀለም'],
                          ['bgColor', 'የገጽ ጀርባ'],
                          ['textColor', 'የጽሑፍ ቀለም'],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field} className="block text-[11px] font-bold text-slate-600">
                          {label}
                          <div className="mt-1 flex items-center gap-1.5 bg-white border rounded-lg p-1">
                            <input
                              type="color"
                              value={tc[field]}
                              onChange={(e) => updateTheme({ preset: 'custom', [field]: e.target.value })}
                              className="w-7 h-7 rounded cursor-pointer border-0 p-0"
                            />
                            <span className="text-[10px] font-mono text-slate-500">{tc[field]}</span>
                          </div>
                        </label>
                      ))}
                    </div>

                    {/* Typography Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">የፊደል ዓይነት (Amharic / Tigrigna Font)</label>
                        <select
                          value={tc.ethiopicFont}
                          onChange={(e) => updateTheme({ ethiopicFont: e.target.value as ThemeConfig['ethiopicFont'] })}
                          className="w-full px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="noto-sans">Noto Sans Ethiopic (ዘመናዊ — ነባሪ)</option>
                          <option value="abyssinica">Abyssinica SIL (ባህላዊ የግዕዝ መጽሐፍ)</option>
                          <option value="noto-serif">Noto Serif Ethiopic (ኦፊሴላዊ ሴሪፍ)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">የርዕስ ውፍረት (Boldness)</label>
                        <select
                          value={tc.headingWeight}
                          onChange={(e) => updateTheme({ headingWeight: e.target.value as ThemeConfig['headingWeight'] })}
                          className="w-full px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="normal">መደበኛ (Normal)</option>
                          <option value="semibold">መካከለኛ (SemiBold)</option>
                          <option value="bold">ወፍራም (Bold)</option>
                          <option value="extrabold">በጣም ወፍራም (ExtraBold — ነባሪ)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">የጽሑፍ መጠን (Text Size)</label>
                        <select
                          value={tc.fontSizeScale}
                          onChange={(e) => updateTheme({ fontSizeScale: e.target.value as ThemeConfig['fontSizeScale'] })}
                          className="w-full px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="sm">ትንሽ (Small)</option>
                          <option value="md">መካከለኛ (Medium — ነባሪ)</option>
                          <option value="lg">ትልቅ (Large)</option>
                        </select>
                      </div>
                    </div>

                    {/* Live Preview */}
                    <div
                      className="rounded-xl p-4 border"
                      style={{
                        backgroundColor: tc.bgColor,
                        color: tc.textColor,
                        fontFamily: `${previewFont}, sans-serif`,
                        fontSize: tc.fontSizeScale === 'sm' ? '14px' : tc.fontSizeScale === 'lg' ? '18px' : '16px',
                      }}
                    >
                      <div className="text-[11px] uppercase tracking-wider opacity-70 mb-1">ቅድመ-ዕይታ (Live Preview)</div>
                      <div
                        style={{
                          fontWeight:
                            tc.headingWeight === 'normal'
                              ? 400
                              : tc.headingWeight === 'semibold'
                              ? 600
                              : tc.headingWeight === 'bold'
                              ? 700
                              : 800,
                        }}
                        className="text-lg"
                      >
                        እንዳ ኢየሱስ ግቢ ጉባኤ — በበረከት ይሳተፉ!
                      </div>
                      <div className="mt-2 inline-block px-3 py-1 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: tc.primaryColor }}>
                        የትኬት መግዣ ቁልፍ
                      </div>
                    </div>
                  </div>
                );
              })()}

              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-navy hover:bg-navy-light text-white font-bold text-sm shadow"
              >
                ሁሉንም ቅንብሮች አስቀምጥ
              </button>
            </form>

            {/* 1-Click Telegram Webhook Setup Card */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4 h-fit">
              <h3 className="font-extrabold text-navy flex items-center gap-2">
                <Send className="w-5 h-5 text-sky-600" />
                Telegram Bot Webhook ማገናኛ
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                ዌብሳይቱን ወደ <strong>Vercel</strong> ከሰቀሉ በኋላ፣ በቴሌግራም ግሩፕ ላይ ያሉት «✅ አጽድቅ / ❌ ውድቅ» ቁልፎች እንዲሰሩ የVercel ሊንክዎን እዚህ አስገብተው አንድ ጊዜ ይጫኑ፦
              </p>
              <input
                value={webhookBaseUrl}
                onChange={(e) => setWebhookBaseUrl(e.target.value)}
                placeholder="https://your-site.vercel.app"
                className="w-full px-3 py-2.5 rounded-xl border text-sm font-mono"
              />
              <button
                type="button"
                onClick={handleRegisterWebhook}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm"
              >
                Webhook አገናኝ
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ================= MODAL: CREATE / EDIT LOTTERY ================= */}
      {showLotteryModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveLottery}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-extrabold text-navy">
                {editingLottery ? 'ሎተሪ አስተካክል' : 'አዲስ ሎተሪ ፍጠር'}
              </h3>
              <button type="button" onClick={() => setShowLotteryModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">የሎተሪው ርዕስ (ስም) *</label>
                <input
                  required
                  value={lotteryForm.title}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, title: e.target.value })}
                  placeholder="ለምሳሌ: የ2019 ዓ.ም ዓመታዊ የበረከት ሎተሪ"
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">አጭር መፈክር (Subtitle)</label>
                <input
                  value={lotteryForm.subtitle}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">የሎተሪው ዓላማ እና ዝርዝር</label>
                <textarea
                  rows={3}
                  value={lotteryForm.description}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  የትኬት ኮድ ቅድመ-ቅጥያ (Prefix — አማራጭ)
                </label>
                <input
                  value={lotteryForm.ticket_prefix}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, ticket_prefix: e.target.value })}
                  placeholder="ባዶ ከሆነ ቁጥር ብቻ (1000, 1001...)"
                  className="w-full px-3.5 py-2.5 rounded-xl border font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  የመጀመሪያ ትኬት ቁጥር (Start — አማራጭ)
                </label>
                <input
                  type="number"
                  min={0}
                  value={lotteryForm.start_number}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, start_number: e.target.value })}
                  placeholder="ለምሳሌ: 1000"
                  className="w-full px-3.5 py-2.5 rounded-xl border font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  የመጨረሻ ትኬት ቁጥር (End — አማራጭ)
                </label>
                <input
                  type="number"
                  min={0}
                  value={lotteryForm.end_number}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, end_number: e.target.value })}
                  placeholder="ለምሳሌ: 1500"
                  className="w-full px-3.5 py-2.5 rounded-xl border font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የአንድ ትኬት ዋጋ (ብር) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={lotteryForm.ticket_price}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, ticket_price: Number(e.target.value) || 1 })}
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የታቀደ የትኬት ግብ *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={lotteryForm.target_tickets}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, target_tickets: Number(e.target.value) || 1 })}
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ዕጣው የሚወጣበት ቀን እና ሰዓት *</label>
                <input
                  type="datetime-local"
                  required
                  value={lotteryForm.draw_date}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, draw_date: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
                {lotteryForm.draw_date && (
                  <div className="text-[11px] font-bold text-gold-dark mt-1">
                    📅 የኢትዮጵያ ቀን: {formatEthiopianDate(lotteryForm.draw_date, true)}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የዕጣ አወጣጥ ቦታ</label>
                <input
                  value={lotteryForm.draw_location}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, draw_location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">የቀጥታ ስርጭት ሊንክ (Live URL)</label>
                <input
                  value={lotteryForm.livestream_url}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, livestream_url: e.target.value })}
                  placeholder="https://youtube.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ሁኔታ (Status)</label>
                <select
                  value={lotteryForm.status}
                  onChange={(e) => setLotteryForm({ ...lotteryForm, status: e.target.value as Lottery['status'] })}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-white"
                >
                  <option value="ACTIVE">ACTIVE (ለሽያጭ ክፍት)</option>
                  <option value="DRAFT">DRAFT (ረቂቅ / የተደበቀ)</option>
                  <option value="COMPLETED">COMPLETED (ተጠናቋል / ውጤት ይታያል)</option>
                  <option value="ARCHIVED">ARCHIVED (የተቀመጠ)</option>
                </select>
              </div>
              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 font-bold text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lotteryForm.is_featured}
                    onChange={(e) => setLotteryForm({ ...lotteryForm, is_featured: e.target.checked })}
                  />
                  ዋና ሎተሪ አድርግ (Featured)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setShowLotteryModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-200 text-sm font-bold"
              >
                ሰርዝ
              </button>
              {/* UI/UX Theme, Colors & Ethiopic Typography */}
              {(() => {
                const tc: ThemeConfig = normalizeThemeConfig(settingsForm.theme_config);
                const updateTheme = (patch: Partial<ThemeConfig>) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    theme_config: { ...normalizeThemeConfig(prev.theme_config), ...patch },
                  }));
                const previewFont =
                  tc.ethiopicFont === 'abyssinica'
                    ? 'var(--font-abyssinica)'
                    : tc.ethiopicFont === 'noto-serif'
                    ? 'var(--font-ethiopic-serif)'
                    : 'var(--font-ethiopic)';

                return (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-navy">🎨 የድረ-ገጹ ገጽታ፣ ቀለም እና ፊደል (UI/UX & Font)</div>
                        <div className="text-xs text-slate-500">የአማርኛ/ትግርኛ ፊደል ዓይነት፣ ክብደት፣ መጠን እና ቀለሞችን ያስተካክሉ</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateTheme(DEFAULT_THEME)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 shrink-0"
                      >
                        ወደ ነባሪ መልስ (Default)
                      </button>
                    </div>

                    {/* Presets */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">ዝግጁ ገጽታዎች (Theme Presets)</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(Object.keys(THEME_PRESETS) as Array<keyof typeof THEME_PRESETS>).map((key) => {
                          const preset = THEME_PRESETS[key];
                          const active = tc.preset === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => updateTheme({ preset: key, ...preset.colors })}
                              className={`p-2 rounded-xl border text-left transition ${
                                active ? 'border-navy ring-2 ring-navy/20 bg-white' : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-1 mb-1">
                                <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: preset.colors.primaryColor }} />
                                <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: preset.colors.accentColor }} />
                                <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: preset.colors.secondaryColor }} />
                              </div>
                              <div className="text-[11px] font-bold text-navy truncate">{preset.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Colors */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {(
                        [
                          ['primaryColor', 'ዋና ቀለም'],
                          ['accentColor', 'የወርቅ/አክሰንት'],
                          ['secondaryColor', 'ሁለተኛ ቀለም'],
                          ['bgColor', 'የገጽ ጀርባ'],
                          ['textColor', 'የጽሑፍ ቀለም'],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field} className="block text-[11px] font-bold text-slate-600">
                          {label}
                          <div className="mt-1 flex items-center gap-1.5 bg-white border rounded-lg p-1">
                            <input
                              type="color"
                              value={tc[field]}
                              onChange={(e) => updateTheme({ preset: 'custom', [field]: e.target.value })}
                              className="w-7 h-7 rounded cursor-pointer border-0 p-0"
                            />
                            <span className="text-[10px] font-mono text-slate-500">{tc[field]}</span>
                          </div>
                        </label>
                      ))}
                    </div>

                    {/* Typography Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">የፊደል ዓይነት (Amharic / Tigrigna Font)</label>
                        <select
                          value={tc.ethiopicFont}
                          onChange={(e) => updateTheme({ ethiopicFont: e.target.value as ThemeConfig['ethiopicFont'] })}
                          className="w-full px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="noto-sans">Noto Sans Ethiopic (ዘመናዊ — ነባሪ)</option>
                          <option value="abyssinica">Abyssinica SIL (ባህላዊ የግዕዝ መጽሐፍ)</option>
                          <option value="noto-serif">Noto Serif Ethiopic (ኦፊሴላዊ ሴሪፍ)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">የርዕስ ውፍረት (Boldness)</label>
                        <select
                          value={tc.headingWeight}
                          onChange={(e) => updateTheme({ headingWeight: e.target.value as ThemeConfig['headingWeight'] })}
                          className="w-full px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="normal">መደበኛ (Normal)</option>
                          <option value="semibold">መካከለኛ (SemiBold)</option>
                          <option value="bold">ወፍራም (Bold)</option>
                          <option value="extrabold">በጣም ወፍራም (ExtraBold — ነባሪ)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">የጽሑፍ መጠን (Text Size)</label>
                        <select
                          value={tc.fontSizeScale}
                          onChange={(e) => updateTheme({ fontSizeScale: e.target.value as ThemeConfig['fontSizeScale'] })}
                          className="w-full px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="sm">ትንሽ (Small)</option>
                          <option value="md">መካከለኛ (Medium — ነባሪ)</option>
                          <option value="lg">ትልቅ (Large)</option>
                        </select>
                      </div>
                    </div>

                    {/* Live Preview */}
                    <div
                      className="rounded-xl p-4 border"
                      style={{
                        backgroundColor: tc.bgColor,
                        color: tc.textColor,
                        fontFamily: `${previewFont}, sans-serif`,
                        fontSize: tc.fontSizeScale === 'sm' ? '14px' : tc.fontSizeScale === 'lg' ? '18px' : '16px',
                      }}
                    >
                      <div className="text-[11px] uppercase tracking-wider opacity-70 mb-1">ቅድመ-ዕይታ (Live Preview)</div>
                      <div
                        style={{
                          fontWeight:
                            tc.headingWeight === 'normal'
                              ? 400
                              : tc.headingWeight === 'semibold'
                              ? 600
                              : tc.headingWeight === 'bold'
                              ? 700
                              : 800,
                        }}
                        className="text-lg"
                      >
                        እንዳ ኢየሱስ ግቢ ጉባኤ — በበረከት ይሳተፉ!
                      </div>
                      <div className="mt-2 inline-block px-3 py-1 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: tc.primaryColor }}>
                        የትኬት መግዣ ቁልፍ
                      </div>
                    </div>
                  </div>
                );
              })()}

              <button
                type="submit"
                disabled={savingLottery}
                className="px-6 py-2.5 rounded-xl bg-navy text-white text-sm font-bold disabled:opacity-50"
              >
                {savingLottery ? 'በማስቀመጥ ላይ...' : 'አስቀምጥ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= MODAL: OFFLINE PAPER TICKET ENTRY ================= */}
      {showOfflineModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateOfflineOrder} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-navy">የወረቀት / በአካል ትኬት መመዝገቢያ</h3>
              <button type="button" onClick={() => setShowOfflineModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <select
              required
              value={offlineForm.lottery_id}
              onChange={(e) => setOfflineForm({ ...offlineForm, lottery_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white"
            >
              {data.lotteries.map((l) => (
                <option key={l.id} value={String(l.id)}>
                  {l.title} ({l.ticket_price} ብር)
                </option>
              ))}
            </select>
            <input
              required
              placeholder="የገዢው ሙሉ ስም"
              value={offlineForm.buyer_name}
              onChange={(e) => setOfflineForm({ ...offlineForm, buyer_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
            />
            <input
              required
              placeholder="ስልክ ቁጥር (09...)"
              value={offlineForm.phone}
              onChange={(e) => setOfflineForm({ ...offlineForm, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
            />
            <input
              type="number"
              min={1}
              max={200}
              value={offlineForm.ticket_count}
              onChange={(e) => setOfflineForm({ ...offlineForm, ticket_count: Number(e.target.value) || 1 })}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-navy text-white font-bold text-sm">
              መዝግብ እና ትኬት ቁጥር አውጣ
            </button>
          </form>
        </div>
      )}

      {/* ================= MODAL: RECEIPT IMAGE VIEWER ================= */}
      {receiptOrderId && (
        <div
          onClick={() => setReceiptOrderId(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy text-sm">የክፍያ ደረሰኝ (Order #{receiptOrderId})</span>
              <button onClick={() => setReceiptOrderId(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={`/api/admin/orders/${receiptOrderId}/receipt`}
              alt="Payment Receipt"
              className="w-full max-h-[70vh] object-contain rounded-xl bg-slate-100"
            />
          </div>
        </div>
      )}

      {/* ================= MODAL: 60-SECOND TRANSPARENT LIVE DRAW ================= */}
      {liveDraw.open && (
        <div className="fixed inset-0 z-50 bg-navy-dark/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-navy to-navy-dark border-2 border-gold/60 rounded-3xl max-w-xl w-full p-6 sm:p-8 text-white shadow-2xl space-y-6 text-center relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-gold-light text-xs font-extrabold">
                🎲 ግልጽ የዲጂታል ዕጣ ማውጫ
              </span>
              <button
                type="button"
                onClick={() => setLiveDraw((prev) => ({ ...prev, open: false }))}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200"
                title="ዝጋ"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-bold text-gold-light">
                {liveDraw.rankLabel} — {liveDraw.prizeTitle}
              </div>
              <div className="text-xs text-slate-300">
                ጠቅላላ በዕጣው የተካተቱ ትኬቶች: <strong className="text-white">{liveDraw.totalEligible}</strong>
              </div>
            </div>

            {/* Countdown Circle & Progress */}
            {liveDraw.phase === 'spinning' ? (
              <div className="space-y-3">
                <div className="mx-auto w-24 h-24 rounded-full border-4 border-gold flex flex-col items-center justify-center bg-navy-dark/80 shadow-lg animate-pulse">
                  <span className="text-3xl font-black text-gold-light font-mono leading-none">
                    {liveDraw.secondsLeft}
                  </span>
                  <span className="text-[10px] text-slate-300 uppercase tracking-wider">ሰከንድ</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
                  <div
                    className="h-full gold-shimmer transition-all duration-1000 ease-linear"
                    style={{ width: `${((60 - liveDraw.secondsLeft) / 60) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full gold-shimmer text-navy text-sm font-black shadow-lg">
                🏆 እንኳን ደስ አለዎት! አሸናፊው ተለይቷል!
              </div>
            )}

            {/* Spinning Ticket Reel */}
            <div
              className={`rounded-2xl p-6 border-2 transition-all duration-500 ${
                liveDraw.phase === 'revealed'
                  ? 'bg-gradient-to-br from-amber-50 to-white text-navy border-gold animate-glow-gold scale-[1.02]'
                  : 'bg-white/10 border-white/20 text-white'
              }`}
            >
              <div className="text-xs uppercase tracking-widest opacity-75 mb-2">
                {liveDraw.phase === 'spinning' ? 'በመሽከርከር ላይ...' : 'አሸናፊ ትኬት ቁጥር'}
              </div>
              <div
                className={`font-mono font-black tracking-wider ${
                  liveDraw.phase === 'revealed' ? 'text-4xl sm:text-5xl text-burgundy' : 'text-3xl sm:text-4xl text-gold-light'
                }`}
              >
                {liveDraw.displayTicket?.ticket_code || '---'}
              </div>
              <div
                className={`mt-2 text-lg font-bold ${
                  liveDraw.phase === 'revealed' ? 'text-navy' : 'text-slate-200'
                }`}
              >
                {liveDraw.displayTicket?.buyer_name || ''}
              </div>
            </div>

            {liveDraw.phase === 'revealed' && (
              <div className="space-y-3 pt-1">
                <div className="text-xs text-slate-200">
                  {liveDraw.publishing
                    ? '⏳ ውጤቱን በማስቀመጥ እና ወደ ቴሌግራም በመላክ ላይ...'
                    : liveDraw.telegramSent
                    ? '✅ አሸናፊው በዌብሳይቱ ላይ ተለጥፏል፤ የእንኳን ደስ አለዎት መልእክትም ወደ ቴሌግራም ተልኳል!'
                    : '✅ አሸናፊው በዌብሳይቱ ላይ ተለጥፏል! (የቴሌግራም መልእክት ለመላክ በቅንብሮች ውስጥ Telegram Chat ID ያስገቡ)'}
                </div>
                <button
                  type="button"
                  onClick={() => setLiveDraw((prev) => ({ ...prev, open: false }))}
                  className="px-8 py-3 rounded-xl gold-shimmer text-navy font-extrabold text-sm shadow-lg"
                >
                  ጨርስ እና ዝጋ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
