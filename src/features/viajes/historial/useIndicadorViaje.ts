/*
 * useIndicadorViaje — la señal de alerta de un viaje en el Historial: emergencia, incidencia
 * o ninguna.
 *
 * BRECHA CONTRACTUAL: `ViajeResumen` del listado es `{id, estado, origen}` y no trae ninguna
 * de las dos señales. Mientras el contrato no publique un indicador en el listado, se
 * consultan las dos fuentes que ya existen, UNA POR FILA VISIBLE (a lo mucho
 * `HISTORIAL_PAGE_SIZE`):
 *   - `GET /viajes/{id}` (`ViajeSeguimiento.incidencias`).
 *   - `GET /viajes/{id}/emergencias` (`EmergenciasCliente.emergencia_activa`).
 * Son 2 lecturas por fila (hasta 20 por página). Cuando el contrato publique el indicador
 * en el listado, este hook desaparece y la columna lee el campo.
 *
 * Reglas:
 *   - EMERGENCIA gana siempre: si `emergencia_activa` es true, el indicador es rojo aunque
 *     también haya incidencias. `resuelta` no cuenta (el contrato ya la excluye del indicador).
 *   - INCIDENCIA: al menos una incidencia curada `en_atencion`. Las `resuelta` son historia.
 *     DECISIÓN DE PRESENTACIÓN PENDIENTE DE VALIDAR CON PRODUCT MANAGEMENT.
 *   - Si una fuente falla y la otra no basta para decidir, el indicador es `desconocido`:
 *     un fallo de lectura no debe pasar por "sin alertas".
 */
import { queryOptions, useQuery } from '@tanstack/react-query';
import { listEmergencias } from '@/lib/api/emergencias';
import { getViaje } from '@/lib/api/viajes';
import type { EmergenciasCliente, ViajeSeguimiento } from '@/lib/contracts';

export type IndicadorViaje = 'emergencia' | 'incidencia' | 'ninguno';

export type ResultadoIndicador =
  | { readonly estado: 'cargando' }
  | { readonly estado: 'desconocido' }
  | { readonly estado: 'listo'; readonly indicador: IndicadorViaje };

interface Fuente<T> {
  readonly cargando: boolean;
  readonly error: boolean;
  readonly data: T | undefined;
}

export function resolverIndicador(
  seguimiento: Fuente<Pick<ViajeSeguimiento, 'incidencias'>>,
  emergencias: Fuente<Pick<EmergenciasCliente, 'emergencia_activa'>>,
): ResultadoIndicador {
  if (emergencias.data?.emergencia_activa === true)
    return { estado: 'listo', indicador: 'emergencia' };
  if (seguimiento.cargando || emergencias.cargando) return { estado: 'cargando' };
  if (seguimiento.error || emergencias.error) return { estado: 'desconocido' };
  const hayIncidencia = seguimiento.data?.incidencias.some((i) => i.estado === 'en_atencion');
  return { estado: 'listo', indicador: hayIncidencia === true ? 'incidencia' : 'ninguno' };
}

export function consultaIncidencias(viajeId: string) {
  return queryOptions({
    queryKey: ['historial', 'incidencias', viajeId],
    queryFn: ({ signal }) => getViaje(viajeId, signal),
  });
}

export function consultaEmergencias(viajeId: string) {
  return queryOptions({
    queryKey: ['historial', 'emergencias', viajeId],
    queryFn: ({ signal }) => listEmergencias(viajeId, signal),
  });
}

export function useIndicadorViaje(viajeId: string): ResultadoIndicador {
  const seguimiento = useQuery(consultaIncidencias(viajeId));
  const emergencias = useQuery(consultaEmergencias(viajeId));
  return resolverIndicador(
    { cargando: seguimiento.isPending, error: seguimiento.isError, data: seguimiento.data },
    { cargando: emergencias.isPending, error: emergencias.isError, data: emergencias.data },
  );
}
