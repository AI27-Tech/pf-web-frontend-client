import { createFileRoute } from '@tanstack/react-router';
import { getViaje } from '@/lib/api/viajes';
import { ConversacionPanel } from '@/features/conversacion/ConversacionPanel';
import { ViajeDetailPendiente } from '@/features/viajes/ViajeDetailPendiente';
import { ViajeDetalle } from '@/features/viajes/ViajeDetalle';
import { useDetalleListo } from '@/features/viajes/useDetalleListo';
import { useViajeSeguimiento } from '@/features/viajes/useViajeSeguimiento';
import { ErrorState } from '@/components/ui/ErrorState';
import { validarFiltroEstado } from '@/features/viajes/filtroEstado';

/*
 * Detalle/seguimiento del viaje (E9-T5 / AI27-24, ADR 27).
 *
 * El `loader` hace la lectura INICIAL: es la puerta del primer render. Mientras resuelve
 * se muestra el `pendingComponent`, y si ese primer fetch falla lo atrapa el
 * `errorComponent` (pantalla completa, como corresponde a "nunca llego el dato").
 */
export const Route = createFileRoute('/_private/viajes/$viajeId/')({
  validateSearch: validarFiltroEstado,
  loader: ({ params }) => getViaje(params.viajeId),
  component: ViajeDetailPage,
  pendingComponent: ViajeDetailCargando,
  errorComponent: ({ error }) => <ErrorState error={error} />,
});

function ViajeDetailPage() {
  const { viajeId } = Route.useParams();
  const { estado } = Route.useSearch();
  const { data: viaje } = useViajeSeguimiento(viajeId, Route.useLoaderData());

  return (
    <ViajeDetalle
      viaje={viaje}
      estadoHistorial={estado}
      conversacion={<ConversacionPanel key={viajeId} viajeId={viajeId} />}
    />
  );
}

function ViajeDetailCargando() {
  const { viajeId } = Route.useParams();
  const { estado } = Route.useSearch();
  // Mientras el `loader` trae el seguimiento ya se lanzan las demás lecturas (listado, emergencias
  // y conversación): así la pantalla no espera una tras otra. Son las mismas consultas que
  // espera `ViajeDetalle`, que las encuentra en caché.
  useDetalleListo(viajeId, true);
  return <ViajeDetailPendiente viajeId={viajeId} estadoHistorial={estado} />;
}
