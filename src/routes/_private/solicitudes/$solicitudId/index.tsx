import { Navigate, createFileRoute, redirect } from '@tanstack/react-router';
import { obtenerSolicitud } from '@/lib/api/solicitudes';
import { ErrorState } from '@/components/ui/ErrorState';
import { validarFiltroEstado } from '@/features/viajes/filtroEstado';
import { ConversacionPanel } from '@/features/conversacion/ConversacionPanel';
import { ResponderSolicitudAccion } from '@/features/solicitudes/ResponderSolicitudAccion';
import { SolicitudDetailSection } from '@/features/solicitudes/SolicitudDetailSection';
import { useSolicitud } from '@/features/solicitudes/useSolicitud';
/*
 * Detalle de una solicitud (E10-HU-036, DEC-148).
 *
 * Una solicitud de otra organización responde 404 y se ve igual que una inexistente: lo atrapa el
 * `errorComponent`. Una solicitud `APROBADO` ya es un viaje con el mismo id (DEC-148 #3): su
 * fila del historial es el viaje, así que aquí se redirige a su detalle.
 */
export const Route = createFileRoute('/_private/solicitudes/$solicitudId/')({
  validateSearch: validarFiltroEstado,
  loader: async ({ params }) => {
    const solicitud = await obtenerSolicitud(params.solicitudId);
    if (solicitud.estado === 'APROBADO') {
      throw redirect({ to: '/viajes/$viajeId', params: { viajeId: solicitud.id } });
    }
    return solicitud;
  },
  component: SolicitudDetailPage,
  errorComponent: ({ error }) => <ErrorState error={error} />,
});
function SolicitudDetailPage() {
  const { solicitudId } = Route.useParams();
  const { estado } = Route.useSearch();
  const { data: solicitud } = useSolicitud(solicitudId, Route.useLoaderData());
  // Si se aprueba mientras se mira, el polling lo trae como `APROBADO`: ya es un viaje.
  if (solicitud.estado === 'APROBADO') {
    return <Navigate to="/viajes/$viajeId" params={{ viajeId: solicitud.id }} replace />;
  }
  return (
    <SolicitudDetailSection
      solicitud={solicitud}
      estadoHistorial={estado}
      acciones={<ResponderSolicitudAccion solicitudId={solicitud.id} estado={solicitud.estado} />}
      conversacion={
        <ConversacionPanel key={solicitud.id} viajeId={solicitud.id} tipo="solicitud" />
      }
    />
  );
}
