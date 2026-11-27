import type { ReactNode } from 'react';
import { cx } from '@/lib/utils';
import { Skeleton } from './Skeleton';

export type StatTone = 'alert' | 'primary' | 'success' | 'brand';

const DEGRADADO: Readonly<Record<StatTone, string>> = {
  alert: 'from-stat-alert-from to-stat-alert-to',
  primary: 'from-stat-primary-from to-stat-primary-to',
  success: 'from-stat-success-from to-stat-success-to',
  brand: 'from-stat-brand-from to-stat-brand-to',
};

interface StatCardProps {
  /** Icono decorativo. */
  readonly icon: ReactNode;
  readonly label: string;
  /** Una cifra (grande) o un texto corto. */
  readonly value: number | string;
  /** Línea secundaria bajo la cifra. */
  readonly detail?: string | undefined;
  readonly tone: StatTone;
  readonly size?: 'lg' | 'md' | undefined;
  readonly revealDelay?: number | undefined;
}

export function StatCard({ icon, label, value, detail, tone, size, revealDelay }: StatCardProps) {
  const grande = (size ?? (typeof value === 'number' ? 'lg' : 'md')) === 'lg';
  return (
    <div
      data-stat-card=""
      className={cx(
        'relative isolate flex min-h-44 flex-col overflow-hidden rounded-[2rem] bg-linear-to-br p-6 text-white shadow-lg',
        DEGRADADO[tone],
        revealDelay !== undefined && 'animate-reveal motion-reduce:animate-none',
      )}
      style={revealDelay !== undefined ? { animationDelay: `${revealDelay}ms` } : undefined}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full border border-white/40 [&>svg]:size-5"
        >
          {icon}
        </span>
        <dt className="text-base leading-snug font-medium">{label}</dt>
      </div>
      <dd className="mt-auto pt-6">
        <span
          className={cx(
            'block font-light tabular-nums',
            grande ? 'text-5xl leading-none' : 'text-2xl leading-tight',
          )}
        >
          {value}
        </span>
        {detail !== undefined && detail !== '' && (
          <>
            {' '}
            <span className="mt-2 block min-h-5 text-sm text-white/90">{detail}</span>
          </>
        )}
      </dd>
    </div>
  );
}

const CLASE_REJILLA = 'grid grid-cols-1 gap-4 @xl:grid-cols-2 @[67rem]:grid-cols-4';

export function StatGrid({
  'aria-label': ariaLabel,
  children,
}: {
  readonly 'aria-label': string;
  readonly children: ReactNode;
}) {
  return (
    <div className="@container">
      <dl aria-label={ariaLabel} className={CLASE_REJILLA}>
        {children}
      </dl>
    </div>
  );
}

export function StatGridSkeleton({ count }: { readonly count: number }) {
  return (
    <div className="@container">
      <div className={CLASE_REJILLA}>
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} className="min-h-44 rounded-[2rem]" />
        ))}
      </div>
    </div>
  );
}
