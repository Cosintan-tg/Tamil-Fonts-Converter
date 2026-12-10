import '@/app/globals.css';

import { Geist } from 'next/font/google';

import NotFoundContent from '@/components/not-found-content';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export { metadata } from '@/app/not-found';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export default function GlobalNotFound() {
  return (
    <html lang="en" className={geist.variable}>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <NotFoundContent />
        <SiteFooter />
      </body>
    </html>
  );
}
