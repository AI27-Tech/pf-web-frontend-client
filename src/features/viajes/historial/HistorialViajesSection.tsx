/*
 * HistorialViajesSection: la `*Section` del Historial de Viajes.
 *
 * Presentacional: recibe los viajes por props y NO llama a la API. El fetch lo hace el
 * `loader` de la ruta, que es la frontera. Aqui solo hay composicion: encabezado y el
 * resumen (tarjetas de estadísticas) y listado (pestañas por estado, tabla y paginacion).
 *
 */

import { Stack } from '@ai27-tech/ui';
import { PageHeader } from '@/components/ui/PageHeader';
import type { ViajeResumen } from '@/lib/contracts';
import type { ClavePaso } from '@/features/viajes/pasosViaje';
import { HistorialStats } from './HistorialStats';
import { HistorialViajesTable } from './HistorialViajesTable';
import { CLASE_RESUMEN } from './resumenVisible';
import { useCotizacionesPorRevisar } from './useCotizacionesPorRevisar';
import { useIncidenciasActuales } from './useIncidenciasActuales';

export function HistorialViajesSection({
  viajes,
  estado,
  cargando = false,
}: {
  readonly viajes: readonly ViajeResumen[];
  /** Pestaña activa, leida del search param de la ruta. */
  readonly estado?: ClavePaso | undefined;
  readonly cargando?: boolean;
}) {
  const actuales = useIncidenciasActuales(viajes);
  const cotizaciones = useCotizacionesPorRevisar();
  const listas = !cargando && actuales.estado === 'listo' ? actuales : null;

  const enCarga = listas === null;

  return (
    <Stack gap={6}>
      <PageHeader
        title="Historial de Viajes"
        description="Consulta los registros detallados de todas las operaciones logísticas y reportes de seguridad asociados."
      />
      <Stack
        gap={6}
        {...(enCarga ? { role: 'status', 'aria-label': 'Cargando historial de viajes' } : {})}
      >
        {(enCarga || viajes.length > 0) && (
          <div className={CLASE_RESUMEN}>
            <HistorialStats
              viajes={viajes}
              actuales={listas ?? undefined}
              cotizaciones={cotizaciones}
              cargando={enCarga}
            />
          </div>
        )}
        <HistorialViajesTable viajes={viajes} estado={estado} cargando={enCarga} />
      </Stack>
    </Stack>
  );
}
