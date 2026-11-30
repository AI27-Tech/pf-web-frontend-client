/*
 * NuevaSolicitudSkeleton: el estado de carga de "Solicitar nuevo servicio".
 */
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

/** Una etiqueta y su campo. */
function CampoSkeleton({ etiqueta }: { readonly etiqueta: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Skeleton className={`h-3.5 rounded-full ${etiqueta}`} />
      <Skeleton className="h-12 rounded-lg" />
    </div>
  );
}

function SeccionSkeleton({
  titulo,
  children,
}: {
  readonly titulo: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className={`-mb-0.5 h-5 rounded-full ${titulo}`} />
      {children}
    </div>
  );
}

function FilaDoble({
  izquierda,
  derecha,
}: {
  readonly izquierda: string;
  readonly derecha: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <CampoSkeleton etiqueta={izquierda} />
      <CampoSkeleton etiqueta={derecha} />
    </div>
  );
}

export function NuevaSolicitudSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando el formulario de solicitud"
      className="grid w-full items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      {/* Tarjeta del formulario */}
      <div className="bg-surface border-outline-variant flex flex-col gap-10 rounded-lg border p-6">
        <SeccionSkeleton titulo="w-14">
          <CampoSkeleton etiqueta="w-16" />
          <CampoSkeleton etiqueta="w-28" />
        </SeccionSkeleton>

        <SeccionSkeleton titulo="w-20">
          <FilaDoble izquierda="w-32" derecha="w-28" />
          <Skeleton className="h-5 w-52 rounded-full" />
        </SeccionSkeleton>

        <SeccionSkeleton titulo="w-24">
          <FilaDoble izquierda="w-36" derecha="w-32" />
        </SeccionSkeleton>
      </div>

      {/* Resumen y botón de envío */}
      <div className="flex flex-col gap-4">
        <div className="bg-surface border-outline-variant flex flex-col rounded-lg border">
          <div className="border-outline-variant flex flex-col gap-2 border-b p-6">
            <Skeleton className="h-5 w-44 rounded-full" />
            <Skeleton className="h-3.5 w-full rounded-full" />
            <Skeleton className="h-3.5 w-3/4 rounded-full" />
          </div>
          <div className="flex flex-col gap-6 p-6">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="size-[22px] shrink-0 rounded-full" />
                <Skeleton className="h-4 w-28 rounded-full" />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-x-4 gap-y-6">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-3 w-20 rounded-full" />
                  <Skeleton className="h-4 w-14 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <Skeleton className="h-9 rounded-md" />
      </div>
    </div>
  );
}
