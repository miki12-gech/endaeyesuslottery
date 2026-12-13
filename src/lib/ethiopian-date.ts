const ETHIOPIC_MONTHS = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜ',
];

function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function formatEthiopianDate(input: string | Date | undefined | null, includeTime = false): string {
  if (!input) return '';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return '';

  // Normalize to East Africa Time (UTC+3) so server and client match
  const eat = new Date(d.getTime() + 3 * 3600 * 1000);
  const jdn = gregorianToJdn(eat.getUTCFullYear(), eat.getUTCMonth() + 1, eat.getUTCDate());
  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;

  const monthName = ETHIOPIC_MONTHS[month - 1] || '';
  const base = `${monthName} ${day}, ${year} ዓ.ም`;

  if (!includeTime) return base;

  const eatHour = eat.getUTCHours();
  const ethHour = ((eatHour - 6 + 12) % 12) || 12;
  const period =
    eatHour >= 6 && eatHour < 12
      ? 'ጠዋት'
      : eatHour >= 12 && eatHour < 18
      ? 'ቀን'
      : eatHour >= 18
      ? 'ማታ'
      : 'ሌሊት';

  const hh = String(ethHour).padStart(2, '0');
  const mm = String(eat.getUTCMinutes()).padStart(2, '0');
  return `${base} • ${period} ${hh}:${mm}`;
}
