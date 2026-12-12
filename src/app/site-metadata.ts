import type { Metadata } from 'next';

import {
  siteName,
  socialCardForPage,
  socialCardSize,
} from '@/app/social-cards';

export const siteOrigin = 'https://tfc.senkanthal.org';

export function pageMetadata(
  path: string,
  title: string,
  description: string
): Metadata {
  const { fileName, alt } = socialCardForPage(path);
  const url = new URL(`/images/social/${fileName}`, siteOrigin).href;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName,
      images: [{ url, ...socialCardSize, type: 'image/png', alt }],
      locale: 'en',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url, alt }],
      creator: '@sivothayan',
    },
  };
}
