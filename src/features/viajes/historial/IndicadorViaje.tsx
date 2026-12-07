import { OctagonAlert, TriangleAlert } from 'lucide-react';
import { useIndicadorViaje } from './useIndicadorViaje';

export function IndicadorViaje({ viajeId }: { readonly viajeId: string }) {
  const resultado = useIndicadorViaje(viajeId);

  if (resultado.estado === 'cargando') return null;

  if (resultado.estado === 'desconocido') {
    return (
      <span
        role="img"
        aria-label="Incidencias no disponibles"
        title="No se pudieron consultar las incidencias"
        className="text-on-surface-variant/60"
      >
        –
      </span>
    );
  }

  if (resultado.indicador === 'emergencia') {
    return (
      <span
        role="img"
        aria-label="Emergencia activa"
        title="Emergencia activa"
        className="flex justify-center text-red-400"
      >
        <OctagonAlert aria-hidden="true" className="size-5" />
      </span>
    );
  }

  if (resultado.indicador === 'incidencia') {
    return (
      <span
        role="img"
        aria-label="Incidencia en atención"
        title="Incidencia en atención"
        className="text-warning flex justify-center"
      >
        <TriangleAlert aria-hidden="true" className="size-5" />
      </span>
    );
  }

  return null;
}
