/*
 * Solicitar nuevo servicio — versión mínima apegada al contrato (E8-T3).
 *
 * El contrato `CrearViajeEntrada` acepta pocos campos; esta pantalla captura solo esos
 * y crea un viaje real. El asistente de 4 pasos se conservó en src/_desconectado/solicitud/
 * para reconectar cuando el contrato soporte sus campos.
 */

import { createFileRoute } from '@tanstack/react-router';
import { PageHeader, Stack } from '@ai27-tech/ui';
import { NuevaSolicitudForm } from '@/features/viajes/NuevaSolicitudForm';
import { NuevaSolicitudSkeleton } from '@/features/viajes/NuevaSolicitudSkeleton';

export const Route = createFileRoute('/_private/viajes/new')({
  /*
   * La pantalla no consulta nada: el tipo de servicio son dos opciones fijas (Local y
   * Foráneo) que define el propio formulario, y origen y destino tampoco dependen de un
   * catálogo (DEC-010 #1). Por eso el loader no trae datos.
   */
  loader: async () => {
    if (import.meta.env.VITE_ENABLE_MOCKS === 'true') {
      const { simularLatencia } = await import('@/mocks/latencia');
      await simularLatencia();
    }
  },
  component: NuevoViajePage,
  pendingComponent: NuevoViajePendiente,
});

const TITULO = 'Solicitar nuevo servicio';
const DESCRIPCION = 'Indica el origen, el destino y el tipo de servicio para crear una solicitud.';

function NuevoViajePage() {
  return (
    <Stack gap={6} className="mx-auto w-full max-w-6xl">
      <PageHeader title={TITULO} description={DESCRIPCION} />
      <NuevaSolicitudForm />
    </Stack>
  );
}

function NuevoViajePendiente() {
  return (
    <Stack gap={6} className="mx-auto w-full max-w-6xl">
      <PageHeader title={TITULO} description={DESCRIPCION} />
      <NuevaSolicitudSkeleton />
    </Stack>
  );
}
