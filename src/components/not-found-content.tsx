import Link from 'next/link';

import RouteError from '@/components/route-error';
import { Item, ItemTitle } from '@/components/ui/item';

export default function NotFoundContent() {
  return (
    <RouteError
      errorHeading="Page not found"
      errorDescription="This page or conversion pair could not be found."
    >
      <Item
        className="w-fit"
        size="xs"
        variant="outline"
        render={<Link href="/" />}
      >
        <ItemTitle>All encodings</ItemTitle>
      </Item>
    </RouteError>
  );
}
