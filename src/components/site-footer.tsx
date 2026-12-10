import { Item, ItemTitle } from '@/components/ui/item';

export default function SiteFooter() {
  return (
    <footer
      className="mx-auto mt-auto flex w-full max-w-6xl flex-wrap items-center
        justify-between gap-2 border-t px-4 py-2 text-sm text-muted-foreground
        sm:px-6"
    >
      <span>© {new Date().getFullYear()} Tamil Fonts Converter</span>
      <Item
        className="w-fit text-primary"
        size="xs"
        render={<a href="https://senkanthal.org" />}
      >
        <ItemTitle className="text-base">Senkanthal.org</ItemTitle>
      </Item>
    </footer>
  );
}
