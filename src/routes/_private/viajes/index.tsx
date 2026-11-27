import { createFileRoute } from '@tanstack/react-router';
import { listViajes } from '@/lib/api/viajes';
import { HistorialViajesSection } from '@/features/viajes/historial/HistorialViajesSection';
import { ErrorState } from '@/components/ui/ErrorState';
import { validarFiltroEstado } from '@/features/viajes/filtroEstado';

/*
 * Search params de la ruta. La pestaña activa del historial (`?estado=en-transito`) es el
 * unico que vive en la URL. Un `estado` invalido o ausente = "Todos", siguiendo el patron
 * de `login.tsx`: la ruta valida su propio search param y descarta lo que no reconoce. La
 * validacion se comparte con el detalle, que lo conserva para poder volver.
 *
 * El loader trae SIEMPRE la lista completa y no depende del search param: las pestañas
 * agrupan y cuentan en el cliente (ver `viajesPorPaso.ts`), asi que cambiar de pestaña no
 * vuelve a pedir datos.
 */
export const Route = createFileRoute('/_private/viajes/')({
  validateSearch: validarFiltroEstado,
  loader: () => listViajes(),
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
