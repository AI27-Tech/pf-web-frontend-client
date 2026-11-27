import type { CSSProperties } from 'react';
import { cx } from '@/lib/utils';

export function Skeleton({
  className,
  style,
}: {
  readonly className?: string;
  readonly style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className={cx('bg-shimmer animate-shimmer motion-reduce:animate-none', className)}
      style={style}
    />
  );
}
