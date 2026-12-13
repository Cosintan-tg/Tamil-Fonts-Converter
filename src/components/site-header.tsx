import Image from 'next/image';
import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';
import { Item, ItemTitle } from '@/components/ui/item';
import NavigationSearch from '@/features/converter/components/navigation-search';
import { cn } from '@/lib/utils';

export default function SiteHeader() {
  return (
    <header
      className="sticky top-0 z-40 shrink-0 border-b border-border bg-card"
    >
      <div
        className="mx-auto flex w-full max-w-6xl items-center justify-between
          gap-3 px-4 py-2 sm:px-6"
      >
        <Item
          className="min-h-11 w-auto shrink-0 gap-2 px-2 sm:px-3"
          size="xs"
          render={<Link href="/" aria-label="Tamil Fonts Converter home" />}
        >
          <Image
            src="/favicon/favicon-32x32.png"
            alt=""
            width={24}
            height={24}
            className="size-6 shrink-0"
            loading="eager"
            unoptimized
          />
          <ItemTitle className="hidden text-base sm:flex">
            Tamil Fonts Converter
          </ItemTitle>
        </Item>
        <Link
          href="/ocr"
          prefetch={false}
          aria-label="Tamil OCR"
          className={cn(buttonVariants({ variant: 'ghost' }), 'min-h-11')}
        >
          OCR
        </Link>
        <NavigationSearch />
      </div>
    </header>
  );
}
