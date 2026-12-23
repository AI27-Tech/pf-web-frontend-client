/*
 * Indicador de todas las filas filtradas, para ordenar por «Incidencias». Usa las mismas claves
 * de caché que la celda y solo consulta con `activo`.
 */
import { useQueries } from '@tanstack/react-query';
import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';
import type { IndicadorDe } from './ordenViajes';
import {
  consultaEmergencias,
  consultaIncidencias,
  resolverIndicador,
  type IndicadorViaje,
} from './useIndicadorViaje';

export function useIndicadoresPorViaje(
  filas: readonly FilaHistorial[],
  activo: boolean,
): IndicadorDe {
  const ids = activo ? filas.filter((fila) => !esSolicitud(fila)).map((viaje) => viaje.id) : [];
  const seguimientos = useQueries({ queries: ids.map((id) => consultaIncidencias(id)) });
  const emergencias = useQueries({ queries: ids.map((id) => consultaEmergencias(id)) });

  const indicadores = new Map<string, IndicadorViaje>();
  ids.forEach((id, i) => {
    const seguimiento = seguimientos[i];
    const emergencia = emergencias[i];
    if (seguimiento === undefined || emergencia === undefined) return;
    const resultado = resolverIndicador(
      { cargando: seguimiento.isPending, error: seguimiento.isError, data: seguimiento.data },
      { cargando: emergencia.isPending, error: emergencia.isError, data: emergencia.data },
    );
    if (resultado.estado === 'listo') indicadores.set(id, resultado.indicador);
  });

  return (viajeId) => indicadores.get(viajeId) ?? null;
}
