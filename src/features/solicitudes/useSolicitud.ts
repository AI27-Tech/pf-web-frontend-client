/*
 * Estado de servidor del detalle de una solicitud. Es el único dueño de esa lectura: la
 * `*Section` que lo consume es presentacional.
 *
 * Igual que el seguimiento del viaje, se lee una vez en el `loader` de la ruta (la puerta del
 * primer fallo) y después se mantiene con polling. Los avisos se calculan en el servidor a partir
 * del estado y la hora (DEC-148 #53 a #57): el polling hace que desaparezcan cuando dejan de
 * cumplirse, sin que el portal los guarde ni los marque como leídos.
 */
import { useQuery } from '@tanstack/react-query';
import { obtenerSolicitud } from '@/lib/api/solicitudes';
import { VIAJE_POLLING_INTERVAL_MS } from '@/lib/constants';
import type { Solicitud } from '@/lib/contracts';

export function solicitudQueryKey(solicitudId: string): readonly ['solicitud', string] {
  return ['solicitud', solicitudId];
}

export function useSolicitud(solicitudId: string, initialData: Solicitud) {
  return useQuery({
    queryKey: solicitudQueryKey(solicitudId),
    queryFn: ({ signal }) => obtenerSolicitud(solicitudId, signal),
    initialData,
    initialDataUpdatedAt: () => Date.now(),
    refetchInterval: VIAJE_POLLING_INTERVAL_MS,
  });
}
