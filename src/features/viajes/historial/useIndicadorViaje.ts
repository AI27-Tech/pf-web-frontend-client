/*
 * Indicador de alerta de un viaje en el Historial. BRECHA B3: el listado no lo trae, así que se
 * leen el seguimiento y las emergencias de cada fila. La emergencia gana sobre la incidencia
 * (pendiente de validar con Product Management) y un fallo de lectura da `desconocido`, nunca
 * «sin alertas».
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
