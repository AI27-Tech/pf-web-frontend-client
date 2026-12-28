import { PageHeader, Stack } from '@ai27-tech/ui';
import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';
import type { ViajeResumen } from '@/lib/contracts';
import type { ClavePaso } from '@/features/viajes/pasosViaje';
import { resumirCotizacionesPorRevisar } from './cotizacionesPorRevisar';
import { HistorialStats } from './HistorialStats';
import { HistorialViajesTable } from './HistorialViajesTable';
import { CLASE_RESUMEN } from './resumenVisible';
import { useIncidenciasActuales } from './useIncidenciasActuales';

export function HistorialViajesSection({
  viajes,
  estado,
  cargando = false,
}: {
  readonly viajes: readonly FilaHistorial[];
  readonly estado?: ClavePaso | undefined;
  readonly cargando?: boolean;
}) {
  const soloViajes = viajes.filter((fila): fila is ViajeResumen => !esSolicitud(fila));
  const actuales = useIncidenciasActuales(soloViajes);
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
              cotizaciones={
                enCarga
                  ? { estado: 'cargando' }
                  : { estado: 'listo', ...resumirCotizacionesPorRevisar(viajes) }
              }
              cargando={enCarga}
            />
          </div>
        )}
        <HistorialViajesTable viajes={viajes} estado={estado} cargando={enCarga} />
      </Stack>
    </Stack>
  );
}
