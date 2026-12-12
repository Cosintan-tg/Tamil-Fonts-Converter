import { renderSocialCard } from '@/app/social-card-image';
import { socialCards } from '@/app/social-cards';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return socialCards.map(({ fileName }) => ({ card: fileName }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<'/images/social/[card]'>
) {
  const { card } = await params;
  const preview = socialCards.find(({ fileName }) => fileName === card);
  if (!preview) return new Response(null, { status: 404 });

  return renderSocialCard(preview.heading, preview.pagePath === '/');
}
