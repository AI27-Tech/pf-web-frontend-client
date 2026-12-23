import type { ReactNode } from 'react';
import type { ViajeSeguimiento } from '@/lib/contracts';
import type { ClavePaso } from './pasosViaje';
import { useDetalleListo } from './useDetalleListo';
import { ViajeDetailSection } from './ViajeDetailSection';

export function ViajeDetalle({
  viaje,
  estadoHistorial,
  conversacion,
}: {
  readonly viaje: ViajeSeguimiento;
  readonly estadoHistorial?: ClavePaso | undefined;
  readonly conversacion?: ReactNode;
}) {
  const listo = useDetalleListo(viaje.id);

  if (!listo)
    return <ViajeDetailSection cargando viajeId={viaje.id} estadoHistorial={estadoHistorial} />;

  return (
    <ViajeDetailSection
      viaje={viaje}
      estadoHistorial={estadoHistorial}
      conversacion={conversacion}
    />
  );
}
