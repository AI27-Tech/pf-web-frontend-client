/*
 * HistorialSkeleton: el estado de carga del Historial de Viajes.
 */
import { Skeleton } from '@/components/ui/Skeleton';
import { StatGridSkeleton } from '@/components/ui/StatCard';

export function HistorialSkeleton() {
  return (
    <div role="status" aria-label="Cargando historial de viajes" className="flex flex-col gap-6">
      <StatGridSkeleton count={4} />
      <div className="flex flex-col gap-4">
        <div className="border-outline-variant flex gap-8 border-b px-1 py-3">
          {[20, 24, 24, 24, 24].map((ancho, i) => (
            <Skeleton key={i} className="h-5 rounded-full" style={{ width: `${ancho * 4}px` }} />
          ))}
        </div>
        <Skeleton className="h-[36rem] rounded-2xl" />
      </div>
    </div>
  );
}
