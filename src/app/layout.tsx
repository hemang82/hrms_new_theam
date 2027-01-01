import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Manrope } from 'next/font/google';
import { SITE_CONFIG } from '@/config/site';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#1F7494',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: 'TRACEWAVE Admin Panel',
    template: `%s | ${SITE_CONFIG.shortName}`,
  },
  description: SITE_CONFIG.description,
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Tracewave HRMS',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/dist/images/logos/hrms_icon.png',
    apple: '/icons/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={manrope.variable} suppressHydrationWarning>
      <head>
        <link id="themeColors" rel="stylesheet" href="/dist/css/style.css" />
      </head>
      <body
        className="page-wrapper"
        id="main-wrapper"
        data-theme="blue_theme"
        data-layout="vertical"
        data-sidebartype="full"
        data-sidebar-position="fixed"
        data-header-position="fixed"
        suppressHydrationWarning
      >
        <div id="root">{children}</div>

        <Script src="/dist/libs/jquery/dist/jquery.min.js" strategy="afterInteractive" />
        <Script src="/dist/libs/simplebar/dist/simplebar.min.js" strategy="afterInteractive" />
        <Script src="/dist/libs/bootstrap/dist/js/bootstrap.bundle.min.js" strategy="afterInteractive" />
        <Script src="/dist/js/app.min.js" strategy="lazyOnload" />
        <Script src="/dist/js/app.init.js" strategy="lazyOnload" />
        <Script src="/dist/js/app-style-switcher.js" strategy="lazyOnload" />
        <Script src="/dist/js/sidebarmenu.js" strategy="lazyOnload" />
        <Script src="/dist/js/custom.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
