import type { Metadata } from 'next';
import {
  Noto_Sans_Ethiopic,
  Noto_Serif_Ethiopic,
  Abyssinica_SIL,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';

const notoEthiopic = Noto_Sans_Ethiopic({
  subsets: ['ethiopic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-ethiopic',
  display: 'swap',
});

const notoSerifEthiopic = Noto_Serif_Ethiopic({
  subsets: ['ethiopic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-ethiopic-serif',
  display: 'swap',
});

const abyssinicaSil = Abyssinica_SIL({
  subsets: ['ethiopic'],
  weight: '400',
  variable: '--font-abyssinica',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-latin',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'እንዳ ኢየሱስ ግቢ ጉባኤ — የበረከት ሎተሪ',
  description: 'በበረከት ይሳተፉ — የእንዳ ኢየሱስ ግቢ ጉባኤ ኦፊሴላዊ የዲጂታል ሎተሪ እና ትኬት ማረጋገጫ ገጽ',
  icons: {
    icon: '/logo.jpg',
    apple: '/logo.jpg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="am"
      className={`${notoEthiopic.variable} ${notoSerifEthiopic.variable} ${abyssinicaSil.variable} ${plusJakarta.variable}`}
    >
      <body className="font-sans antialiased bg-parchment text-navy min-h-screen flex flex-col">
        <div className="tilet-bar w-full" />
        {children}
      </body>
    </html>
  );
}
