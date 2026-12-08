import { createFileRoute } from '@tanstack/react-router';
import { listHistorial } from '@/lib/api/historial';
import { HistorialViajesSection } from '@/features/viajes/historial/HistorialViajesSection';
import { ErrorState } from '@/components/ui/ErrorState';
import { validarFiltroEstado } from '@/features/viajes/filtroEstado';

/*
 * Trae el listado completo: las pestañas agrupan y cuentan en el cliente, así que cambiar de
 * pestaña no vuelve a pedir datos.
 */
export const Route = createFileRoute('/_private/viajes/')({
  validateSearch: validarFiltroEstado,
  loader: () => listHistorial(),
  component: ViajesPage,
  pendingComponent: ViajesPendiente,
  errorComponent: ({ error }) => <ErrorState error={error} />,
});

function ViajesPage() {
  const viajes = Route.useLoaderData();
  const { estado } = Route.useSearch();

  return <HistorialViajesSection viajes={viajes} estado={estado} />;
}

function ViajesPendiente() {
  const { estado } = Route.useSearch();
  return <HistorialViajesSection viajes={[]} estado={estado} cargando />;
}
