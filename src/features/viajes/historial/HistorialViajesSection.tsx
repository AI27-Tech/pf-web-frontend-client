/*
 * HistorialViajesSection: la `*Section` del Historial de Viajes.
 *
 * Presentacional: recibe las filas (solicitudes y viajes) por props y NO llama a la API. El fetch lo hace el
 * `loader` de la ruta, que es la frontera. Aqui solo hay composicion: encabezado y el
 * listado (filtros, tabla y paginacion).
 *
 */

import { PageHeader, Stack } from '@ai27-tech/ui';
import type { FiltroEstado } from '@/lib/contracts';
import type { FilaHistorial } from '@/lib/api/historial';
import { HistorialViajesTable } from './HistorialViajesTable';

export function HistorialViajesSection({
  viajes,
  estado,
  cargando = false,
}: {
  readonly viajes: readonly FilaHistorial[];
  /** Estado seleccionado hoy, leido del search param de la ruta. */
  readonly estado?: FiltroEstado | undefined;
  readonly cargando?: boolean;
}) {
  return (
    <Stack gap={6}>
      <PageHeader
        title="Historial de Viajes"
        description="Consulta los registros detallados de todas las operaciones logísticas y reportes de seguridad asociados."
      />
      <HistorialViajesTable viajes={viajes} estado={estado} cargando={cargando} />
    </Stack>
  );
}
