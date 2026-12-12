import { conversionHref } from '@/features/converter/lib/font-routes';
import { priorityConversions } from '@/features/converter/lib/priority-conversions';

export const siteName = 'Tamil Fonts Converter';
export const socialCardSize = { width: 1200, height: 630 };

const defaultCard = {
  fileName: 'default.png',
  pagePath: '/',
  heading: ['Tamil Fonts', 'Converter'],
  alt: siteName,
};

export const socialCards = [
  defaultCard,
  ...priorityConversions.map(({ from, to }) => ({
    fileName: `${from.toLowerCase()}-to-${to.toLowerCase()}.png`,
    pagePath: conversionHref(from, to),
    heading: [from, `to ${to}`],
    alt: `${from} to ${to} | ${siteName}`,
  })),
];

export function socialCardForPage(path: string) {
  return socialCards.find(({ pagePath }) => pagePath === path) ?? defaultCard;
}
