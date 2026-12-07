/*
 * useCotizacionesPorRevisar — las cotizaciones que el cliente aún no resuelve, para la tarjeta
 * «Cotizaciones por revisar» del Historial.
 *
 * Una sola lectura: `GET /solicitudes?estado=COTIZADO`. El filtro lo aplica el servidor.
 *
 * Es independiente del resto del Historial: si la lectura falla (o el `bff` aún no publica
 * solicitudes), solo esa tarjeta lo dice; las demás y la tabla siguen.
 */
import { useQuery } from '@tanstack/react-query';
import { listSolicitudes } from '@/lib/api/solicitudes';
import {
  resumirCotizacionesPorRevisar,
  type ResumenCotizacionesPorRevisar,
} from './cotizacionesPorRevisar';

export type CotizacionesPorRevisar =
  | { readonly estado: 'cargando' }
  | { readonly estado: 'error' }
  | ({ readonly estado: 'listo' } & ResumenCotizacionesPorRevisar);

export function useCotizacionesPorRevisar(): CotizacionesPorRevisar {
  const consulta = useQuery({
    queryKey: ['historial', 'cotizaciones-por-revisar'],
    queryFn: ({ signal }) => listSolicitudes({ estado: 'COTIZADO' }, signal),
  });

  if (consulta.isPending) return { estado: 'cargando' };
  if (consulta.isError) return { estado: 'error' };
  return { estado: 'listo', ...resumirCotizacionesPorRevisar(consulta.data) };
}
