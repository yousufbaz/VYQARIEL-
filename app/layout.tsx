import type { Metadata } from 'next';
import {
  Amiri,
  Cormorant_Garamond,
  IBM_Plex_Sans_Arabic,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/providers/AppProvider';
import { ErrorBoundary } from '@/components/providers/ErrorBoundary';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { getSiteUrl } from '@/lib/constants';

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'VYQARIEL — معرض المقتنيات الشخصية المنتقاة',
    template: '%s | VYQARIEL',
  },
  description:
    'معرض شخصي فاخر يعرض مجموعة منتقاة من الساعات الميكانيكية والهواتف والسيارات بتفاصيل موثّقة وتواصل مباشر.',
  openGraph: {
    title: 'VYQARIEL — معرض المقتنيات الشخصية المنتقاة',
    description:
      'معرض شخصي فاخر يعرض مجموعة منتقاة من الساعات الميكانيكية والهواتف والسيارات بتفاصيل موثّقة وتواصل مباشر.',
    type: 'website',
    siteName: 'VYQARIEL',
    locale: 'ar_EG',
    alternateLocale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VYQARIEL — معرض المقتنيات الشخصية المنتقاة',
    description:
      'معرض شخصي فاخر يعرض مجموعة منتقاة من الساعات الميكانيكية والهواتف والسيارات بتفاصيل موثّقة وتواصل مباشر.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Store',
  name: 'VYQARIEL',
  description:
    'معرض شخصي فاخر للمقتنيات المنتقاة من الساعات والهواتف والسيارات.',
  telephone: '+201035042017',
  url: siteUrl,
};

const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem('vyqariel_theme');
    if (t === 'light') {
      document.documentElement.dataset.theme = 'light';
    } else {
      document.documentElement.dataset.theme = 'dark';
    }
    var l = localStorage.getItem('vyqariel_locale');
    if (l === 'en') {
      document.documentElement.lang = 'en';
      document.documentElement.dir = 'ltr';
    } else {
      document.documentElement.lang = 'ar';
      document.documentElement.dir = 'rtl';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="dark"
      suppressHydrationWarning
      className={`${amiri.variable} ${plexArabic.variable} ${cormorant.variable} ${jakarta.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen flex flex-col">
        <ErrorBoundary>
          <AppProvider>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </AppProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
