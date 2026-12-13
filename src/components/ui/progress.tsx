'use client';

import { Progress as ProgressPrimitive } from '@base-ui/react/progress';

import { cn } from '@/lib/utils';

function Progress({ className, ...props }: ProgressPrimitive.Root.Props) {
  return (
    <ProgressPrimitive.Root data-slot="progress" {...props}>
      <ProgressPrimitive.Track
        className={cn('h-1.5 overflow-hidden rounded-full bg-muted', className)}
      >
        <ProgressPrimitive.Indicator
          className="h-full rounded-full bg-primary
            data-[status=indeterminate]:w-full motion-safe:transition-[width]
            motion-safe:duration-150
            motion-safe:data-[status=indeterminate]:animate-pulse"
        />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}

export { Progress };
