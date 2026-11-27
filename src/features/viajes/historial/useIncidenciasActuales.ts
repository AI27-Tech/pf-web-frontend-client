/*
 * useIncidenciasActuales — cuántas incidencias y emergencias hay abiertas hoy en la cuenta.
 *
 * Qué se cuenta:
 *   - Incidencias: las curadas en `en_atencion` (las `resuelta` son historia).
 *   - Emergencias: los casos `abierta` o `en_atencion` (la `resuelta` no cuenta, igual que en
 *     `emergencia_activa` del contrato).
 */
import { useQueries } from '@tanstack/react-query';
import { esTerminal } from '@/lib/contracts';
import type { ViajeResumen } from '@/lib/contracts';
import { consultaEmergencias, consultaIncidencias } from './useIndicadorViaje';

export interface IncidenciasListas {
  readonly estado: 'listo';
  readonly incidencias: number;
  readonly emergencias: number;
  /** Alguna lectura falló. */
  readonly incompleto: boolean;
}

export type IncidenciasActuales = { readonly estado: 'cargando' } | IncidenciasListas;

export function useIncidenciasActuales(viajes: readonly ViajeResumen[]): IncidenciasActuales {
  const vigentes = viajes.filter((viaje) => !esTerminal(viaje.estado));

  const seguimientos = useQueries({
    queries: vigentes.map((viaje) => consultaIncidencias(viaje.id)),
  });
  const emergencias = useQueries({
    queries: vigentes.map((viaje) => consultaEmergencias(viaje.id)),
  });

  if (seguimientos.some((q) => q.isPending) || emergencias.some((q) => q.isPending)) {
    return { estado: 'cargando' };
  }

  const incidencias = seguimientos.reduce(
    (total, q) =>
      total + (q.data?.incidencias.filter((i) => i.estado === 'en_atencion').length ?? 0),
    0,
  );
  const casos = emergencias.reduce(
    (total, q) => total + (q.data?.casos.filter((c) => c.estado !== 'resuelta').length ?? 0),
    0,
  );

  return {
    estado: 'listo',
    incidencias,
    emergencias: casos,
    incompleto: seguimientos.some((q) => q.isError) || emergencias.some((q) => q.isError),
  };
}
