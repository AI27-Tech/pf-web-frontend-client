/*
 * Origen, destino, tracto y fecha de un viaje. BRECHA B2: `ViajeSeguimiento` no los trae y no
 * hay lectura de un solo resumen para el Cliente, así que se buscan en el listado.
 */
import { useQuery } from '@tanstack/react-query';
import { listViajes } from '@/lib/api/viajes';
import type { ViajeResumen } from '@/lib/contracts';

export function viajeResumenQueryKey(viajeId: string): readonly ['viaje-resumen', string] {
  return ['viaje-resumen', viajeId];
}

export function useViajeResumen(viajeId: string) {
  return useQuery({
    queryKey: viajeResumenQueryKey(viajeId),
    queryFn: async ({ signal }): Promise<ViajeResumen | null> => {
      const viajes = await listViajes({}, signal);
      // Query no admite que una consulta resuelva `undefined`.
      return viajes.find((viaje) => viaje.id === viajeId) ?? null;
    },
  });
}
