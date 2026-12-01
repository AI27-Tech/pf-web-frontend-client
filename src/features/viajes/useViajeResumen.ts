/*
 * useViajeResumen — el resumen de UN viaje (origen, destino, tracto, fecha del servicio), los
 * mismos datos que pinta la tabla del Historial.
 *
 * BRECHA CONTRACTUAL: el detalle (`ViajeSeguimiento`, `GET /viajes/{id}`) solo trae hito, ETA e
 * incidencias; NO trae origen, destino, tracto ni fecha. Esos datos viven en `ViajeResumen`, que
 * solo sale del LISTADO (`GET /viajes`), y el contrato no tiene un endpoint de un solo resumen
 * (`/detalle` y `/ficha` son de la audiencia interna: el cliente recibe 403). Por eso se lee el
 * listado y se busca el viaje por su id. Cuesta tanto como el Historial (todas las páginas); en
 * cuanto el contrato publique estos campos en el detalle o un resumen por id, este hook
 * desaparece y la sección «Detalles» los lee de `ViajeSeguimiento`.
 *
 * Además, hoy el listado del cliente solo publica `{id, estado, origen}`: destino, tracto y fecha
 * son PROVISIONALES (ver `ViajeResumen` en `lib/contracts/dominio.ts`) y contra un `bff` real
 * llegan vacíos, así que la sección muestra «—» en ellos. Es lo mismo que ya pasa en la tabla.
 *
 * Los datos casi no cambian durante la visita, así que no hay polling: una sola lectura (y la
 * caché de 30 s global). Si falla, la pantalla sigue funcionando y muestra «—»: no hace caer el
 * detalle por un dato secundario.
 */
import { useQuery } from '@tanstack/react-query';
import { listViajes } from '@/lib/api/viajes';
import type { ViajeResumen } from '@/lib/contracts';

/** Clave de caché del resumen de un viaje. */
export function viajeResumenQueryKey(viajeId: string): readonly ['viaje-resumen', string] {
  return ['viaje-resumen', viajeId];
}

export function useViajeResumen(viajeId: string) {
  return useQuery({
    queryKey: viajeResumenQueryKey(viajeId),
    queryFn: async ({ signal }): Promise<ViajeResumen | null> => {
      const viajes = await listViajes({}, signal);
      // `null` y no `undefined`: Query no admite que una consulta resuelva `undefined`.
      return viajes.find((viaje) => viaje.id === viajeId) ?? null;
    },
  });
}
