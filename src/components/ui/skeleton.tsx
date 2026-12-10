import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        `rounded-md bg-muted motion-safe:animate-shimmer
        motion-safe:bg-linear-to-r motion-safe:from-muted motion-safe:via-card
        motion-safe:to-muted motion-safe:bg-size-[200%_100%]`,
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
