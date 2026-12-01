/*
 * ViajeDetalle: el detalle del viaje, todo junto.
 *
 * Mientras falte alguna lectura (resumen del listado, emergencias o conversación) pinta el
 * esqueleto COMPLETO y, cuando llegan todas, la pantalla entera de una vez, con su entrada
 * escalonada. Así no hay bloques cargados al lado de otros todavía en barras. Ver `useDetalleListo`.
 */
import type { ReactNode } from 'react';
import type { ViajeSeguimiento } from '@/lib/contracts';
import type { ClavePaso } from './pasosViaje';
import { useDetalleListo } from './useDetalleListo';
import { ViajeDetailPendiente } from './ViajeDetailPendiente';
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
  const listo = useDetalleListo(viaje.id, conversacion !== undefined);

  if (!listo) return <ViajeDetailPendiente viajeId={viaje.id} estadoHistorial={estadoHistorial} />;

  return (
    <ViajeDetailSection
      viaje={viaje}
      estadoHistorial={estadoHistorial}
      conversacion={conversacion}
    />
  );
}
