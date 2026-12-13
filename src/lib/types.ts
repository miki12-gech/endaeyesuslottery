export interface ThemeConfig {
  preset: 'default' | 'emerald' | 'crimson' | 'midnight' | 'custom';
  primaryColor: string;
  accentColor: string;
  secondaryColor: string;
  bgColor: string;
  textColor: string;
  ethiopicFont: 'noto-sans' | 'abyssinica' | 'noto-serif';
  headingWeight: 'normal' | 'semibold' | 'bold' | 'extrabold';
  fontSizeScale: 'sm' | 'md' | 'lg';
}

export interface SiteSettings {
  id: number;
  org_name: string;
  org_subtitle: string;
  hero_tagline: string;
  about_text: string;
  support_phone_1: string;
  support_phone_2: string;
  telegram_channel_url: string;
  telegram_support_username: string;
  telegram_admin_chat_id: string;
  location_text: string;
  theme_config?: ThemeConfig;
  updated_at?: string;
}

export interface Prize {
  id: number;
  lottery_id: number;
  rank_label: string;
  title: string;
  description: string;
  winner_count: number;
  image_url: string;
  sort_order: number;
}

export interface LotteryWinner {
  id: number;
  lottery_id: number;
  rank_label: string;
  prize_title: string;
  ticket_code: string;
  winner_name: string;
  created_at?: string;
}

export interface Lottery {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  ticket_prefix: string;
  start_number?: number | null;
  end_number?: number | null;
  ticket_price: number;
  target_tickets: number;
  draw_date: string;
  draw_location: string;
  livestream_url: string;
  status: 'ACTIVE' | 'DRAFT' | 'COMPLETED' | 'ARCHIVED';
  is_featured: boolean;
  sold_count?: number;
  pending_count?: number;
  revenue?: number;
  prizes?: Prize[];
  winners?: LotteryWinner[];
  created_at?: string;
}

export interface PaymentAccount {
  id: number;
  provider_name: string;
  account_type: 'BANK' | 'TELEBIRR' | 'MOBILE_MONEY';
  account_number: string;
  account_holder: string;
  instructions: string;
  is_active: boolean;
  sort_order: number;
}

export interface Order {
  id: number;
  lottery_id: number;
  lottery_title?: string;
  buyer_name: string;
  phone: string;
  ticket_count: number;
  total_amount: number;
  payment_method: string;
  transaction_ref: string | null;
  telegram_file_id: string | null;
  telegram_message_id: number | null;
  has_receipt?: boolean;
  source: 'ONLINE' | 'OFFLINE_ADMIN';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewed_by: string | null;
  created_at: string;
  reviewed_at: string | null;
  ticket_codes?: string[];
}

export interface Ticket {
  id?: number;
  lottery_id: number;
  lottery_title?: string;
  ticket_price?: number;
  prizes?: Prize[];
  draw_date?: string;
  draw_location?: string;
  order_id?: number;
  ticket_code: string;
  buyer_name: string;
  phone: string;
  qr_sig?: string;
  stamp_valid?: boolean | null;
  created_at: string;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
}
