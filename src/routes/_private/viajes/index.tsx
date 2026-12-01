import { createFileRoute } from '@tanstack/react-router';
import { listHistorial } from '@/lib/api/historial';
import { HistorialViajesSection } from '@/features/viajes/historial/HistorialViajesSection';
import { ErrorState } from '@/components/ui/ErrorState';
import { validarFiltroEstado } from '@/features/viajes/filtroEstado';

/*
 * Search params de la ruta. El unico filtro que el contrato `bff` (listarViajes y
 * listarSolicitudes) soporta hoy es `estado`; por eso es el unico que vive en la URL. Un `estado`
 * invalido o ausente = sin filtro (todos), siguiendo el patron de `login.tsx`:
 * la ruta valida su propio search param y descarta lo que no reconoce. La validacion
 * se comparte con el detalle y la conversacion, que lo conservan para poder volver.
 */
export const Route = createFileRoute('/_private/viajes/')({
  validateSearch: validarFiltroEstado,
  // El loader depende del search param: cuando `estado` cambia, TanStack Router
  // vuelve a ejecutar el loader con el nuevo valor y bff devuelve la pagina ya
  // filtrada. El filtrado es del SERVIDOR, no del navegador.
  loaderDeps: ({ search }) => ({ estado: search.estado }),
  // Solicitudes y viajes en un solo listado (DEC-148 #32): ver `lib/api/historial.ts`.
  loader: ({ deps }) => listHistorial(deps.estado),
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
