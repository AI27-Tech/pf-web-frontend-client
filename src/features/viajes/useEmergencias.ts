import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { activarEmergencia, listEmergencias } from '@/lib/api/emergencias';
import { VIAJE_POLLING_INTERVAL_MS } from '@/lib/constants';
import type { ActivarEmergenciaClienteEntrada } from '@/lib/contracts';

/** Clave de caché de la lista de emergencias de un viaje. Fuente única. */
export function emergenciasQueryKey(viajeId: string): readonly ['emergencias', string] {
  return ['emergencias', viajeId];
}

export function useEmergencias(viajeId: string) {
  const queryClient = useQueryClient();
  const queryKey = emergenciasQueryKey(viajeId);

  const consulta = useQuery({
    queryKey,
    queryFn: ({ signal }) => listEmergencias(viajeId, signal),
    refetchInterval: VIAJE_POLLING_INTERVAL_MS,
  });

  async function invalidar(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey });
  }

  /**
   * Activa una emergencia. Recibe el `activacion_id` ya generado por pulsación
   * intencional: la idempotencia la gobierna ese id (ver `lib/api/emergencias.ts`).
   */
  const activar = useMutation({
    mutationFn: (entrada: ActivarEmergenciaClienteEntrada) => activarEmergencia(viajeId, entrada),
    onSuccess: invalidar,
  });

  return { consulta, activar };
}
