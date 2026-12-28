/*
 * Las dos respuestas del cliente a una solicitud: rechazar la cotización y cancelar la solicitud.
 * Son acciones distintas con estados finales distintos (E10-HU-036, E1-HU-002).
 *
 * La respuesta del servidor es la solicitud ya actualizada: se escribe en la caché y la pantalla
 * cambia de estado sin otra lectura. Ante un `409` (la solicitud cambió mientras se decidía) se
 * relee para mostrar el estado real.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelarSolicitud, rechazarCotizacion } from '@/lib/api/solicitudes';
import { isApiError } from '@/lib/api/errors';
import type { Solicitud } from '@/lib/contracts';
import { solicitudQueryKey } from './useSolicitud';

export type AccionSolicitud = 'rechazar' | 'cancelar';

export interface RespuestaSolicitud {
  readonly accion: AccionSolicitud;
  readonly motivo?: string | undefined;
}

export function useResponderSolicitud(solicitudId: string) {
  const queryClient = useQueryClient();
  const clave = solicitudQueryKey(solicitudId);
  return useMutation({
    mutationFn: ({ accion, motivo }: RespuestaSolicitud): Promise<Solicitud> =>
      accion === 'rechazar'
        ? rechazarCotizacion(solicitudId, motivo)
        : cancelarSolicitud(solicitudId, motivo),
    onSuccess: (solicitud) => {
      queryClient.setQueryData(clave, solicitud);
    },
    onError: (error) => {
      if (isApiError(error) && error.kind === 'conflicto') {
        void queryClient.invalidateQueries({ queryKey: clave });
      }
    },
  });
}
