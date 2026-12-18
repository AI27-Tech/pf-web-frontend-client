import { createFileRoute } from '@tanstack/react-router';
import { PageHeader, Stack } from '@ai27-tech/ui';
import { NuevaSolicitudForm } from '@/features/viajes/NuevaSolicitudForm';

export const Route = createFileRoute('/_private/viajes/new')({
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
      <NuevaSolicitudForm cargando />
    </Stack>
  );
}
