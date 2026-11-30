/*
 * useIndicadoresPorViaje — el indicador (emergencia, incidencia o ninguno) de varios viajes a la
 * vez, para poder ORDENAR por la columna "Incidencias".
 *
 * La celda de cada fila ya lee el indicador de su viaje (`useIndicadorViaje`), pero solo de las
 * filas visibles. Para ordenar toda la lista hace falta el de todas, así que este hook lee las
 * mismas dos fuentes con las MISMAS claves de caché: lo que la celda ya trajo no se vuelve a
 * pedir, y la regla de qué es cada indicador es la misma (`resolverIndicador`).
 *
 * Solo consulta cuando `activo` es verdadero (el orden por Incidencias está elegido). Si no, no
 * hace ninguna petición: ordenar por otra columna no cuesta lecturas.
 */
import { useQueries } from '@tanstack/react-query';
import type { ViajeResumen } from '@/lib/contracts';
import type { IndicadorDe } from './ordenViajes';
import {
  consultaEmergencias,
  consultaIncidencias,
  resolverIndicador,
  type IndicadorViaje,
} from './useIndicadorViaje';

export function useIndicadoresPorViaje(
  viajes: readonly ViajeResumen[],
  activo: boolean,
): IndicadorDe {
  const ids = activo ? viajes.map((viaje) => viaje.id) : [];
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
