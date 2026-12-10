import './globals.css';

import type { Metadata } from 'next';
import { Geist } from 'next/font/google';

import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: {
    default: 'Tamil Fonts Converter',
    template: '%s | Tamil Fonts Converter',
  },
  description:
    'Tamil Fonts Converter is a web application that allows users to easily convert Tamil text between various fonts and encodings.',
  applicationName: 'Tamil Fonts Converter',
  keywords: [
    'Tamil Fonts Converter',
    'Tamil Font Converter',
    'Tamil Text Converter',
    'Font Conversion',
    'Tamil Fonts',
    'Unicode Tamil',
    'Tamil Typing',
    'Online Tamil Converter',
    'Tamil Language Tools',
    'Tamil Text Encoding',
    'Tamil Font Tools',
    'Tamil Unicode Converter',
    'Tamil Font Encoder',
    'Tamil Text Tools',
    'Tamil Language Converter',
    'Tamil Font Utility',
    'Tamil Script Converter',
    'Tamil Font Translator',
  ],
  authors: [{ name: 'Senkanthal', url: 'https://senkanthal.org' }],
  creator: 'Senkanthal',
  publisher: 'Senkanthal',

  openGraph: {
    title: 'Tamil Fonts Converter',
    description:
      'Tamil Fonts Converter is a web application that allows users to easily convert Tamil text between various fonts and encodings.',
    url: 'https://tfc.senkanthal.org',
    siteName: 'Tamil Fonts Converter',
    images: [
      {
        url: 'https://tfc.senkanthal.org/images/og.png',
        width: 1200,
        height: 630,
        alt: 'Tamil Fonts Converter',
      },
    ],
    locale: 'en',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Tamil Fonts Converter',
    description:
      'Tamil Fonts Converter is a web application that allows users to easily convert Tamil text between various fonts and encodings.',
    images: ['https://tfc.senkanthal.org/images/og.png'],
    creator: '@sivothayan',
  },

  alternates: {
    canonical: 'https://tfc.senkanthal.org',
    languages: {
      en: 'https://tfc.senkanthal.org',
      ta: 'https://tfc.senkanthal.org',
    },
  },

  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },

  appleWebApp: {
    capable: true,
    title: 'Tamil Fonts Converter',
    statusBarStyle: 'default',
  },

  manifest: '/favicon/site.webmanifest',

  icons: {
    icon: [
      { url: '/favicon/favicon.ico', type: 'image/x-icon' },
      { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      {
        url: '/favicon/favicon-16x16.webp',
        sizes: '16x16',
        type: 'image/webp',
      },
      { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      {
        url: '/favicon/favicon-32x32.webp',
        sizes: '32x32',
        type: 'image/webp',
      },
      { url: '/favicon/favicon-42x42.png', sizes: '42x42', type: 'image/png' },
      {
        url: '/favicon/favicon-42x42.webp',
        sizes: '42x42',
        type: 'image/webp',
      },
      { url: '/favicon/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      {
        url: '/favicon/favicon-48x48.webp',
        sizes: '48x48',
        type: 'image/webp',
      },
      {
        url: '/favicon/favicon-256x256.png',
        sizes: '256x256',
        type: 'image/png',
      },
    ],
    apple: [
      { url: '/favicon/apple-touch-icon-57x57.png', sizes: '57x57' },
      { url: '/favicon/apple-touch-icon-60x60.png', sizes: '60x60' },
      { url: '/favicon/apple-touch-icon-76x76.png', sizes: '76x76' },
      { url: '/favicon/apple-touch-icon-114x114.png', sizes: '114x114' },
      { url: '/favicon/apple-touch-icon-120x120.png', sizes: '120x120' },
      { url: '/favicon/apple-touch-icon-152x152.png', sizes: '152x152' },
      { url: '/favicon/apple-touch-icon-167x167.png', sizes: '167x167' },
      { url: '/favicon/apple-touch-icon-180x180.png', sizes: '180x180' },
      { url: '/favicon/apple-touch-icon-1024x1024.png', sizes: '1024x1024' },
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/favicon/logo-symbol-icon.svg',
        color: '#020617',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
