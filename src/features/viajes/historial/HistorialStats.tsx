import type { CSSProperties } from 'react';
import { Package, Radar, ReceiptText, TriangleAlert } from 'lucide-react';
import type { FilaHistorial } from '@/lib/api/historial';
import { Stat, StatGroup } from '@ai27-tech/ui';
import type { CotizacionesPorRevisar } from './cotizacionesPorRevisar';
import type { IncidenciasListas } from './useIncidenciasActuales';
import { contarPorPaso } from './viajesPorPaso';
import { revelar } from '@/lib/revelar';

function plural(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

const ETIQUETAS = [
  'Monitoreos activos',
  'Viajes totales',
  'Cotizaciones por revisar',
  'Incidencias actuales',
] as const;

const ALTO_CON_DESCRIPCION = { '--ui-gradient-card-min-height': '12.25rem' } as CSSProperties;

export function HistorialStats({
  viajes,
  actuales,
  cotizaciones = { estado: 'cargando' },
  cargando = false,
}: {
  readonly viajes: readonly FilaHistorial[];
  readonly actuales?: IncidenciasListas | undefined;
  readonly cotizaciones?: CotizacionesPorRevisar;
  readonly cargando?: boolean;
}) {
  if (cargando || actuales === undefined) {
    return (
      <StatGroup aria-label="Resumen de tus viajes">
        {ETIQUETAS.map((etiqueta) => (
          <Stat
            key={etiqueta}
            variant="gradient"
            loading
            label={etiqueta}
            value=""
            style={ALTO_CON_DESCRIPCION}
          />
        ))}
      </StatGroup>
    );
  }

  const conteo = contarPorPaso(viajes);
  const solicitados = conteo.porClave.solicitado;
  const finalizados = conteo.porClave.entregado;
  const desglose = [
    plural(actuales.incidencias, 'incidencia', 'incidencias'),
    plural(actuales.emergencias, 'emergencia', 'emergencias'),
    ...(actuales.incompleto ? ['datos parciales'] : []),
  ].join(' · ');

  return (
    <StatGroup aria-label="Resumen de tus viajes" {...revelar()}>
      <Stat
        variant="gradient"
        tone="brand"
        icon={<Radar />}
        label={ETIQUETAS[0]}
        value={conteo.porClave['en-transito']}
        helpText={conteo.porClave['en-transito'] === 0 ? 'Sin viajes en curso' : 'Viajes en curso'}
      />
      <Stat
        variant="gradient"
        tone="brand"
        icon={<Package />}
        label={ETIQUETAS[1]}
        value={viajes.length}
        helpText={`${plural(solicitados, 'solicitado', 'solicitados')} · ${plural(finalizados, 'finalizado', 'finalizados')}`}
      />
      {cotizaciones.estado === 'cargando' ? (
        <Stat
          variant="gradient"
          loading
          label={ETIQUETAS[2]}
          value=""
          style={ALTO_CON_DESCRIPCION}
        />
      ) : (
        <Stat
          variant="gradient"
          tone="warning"
          icon={<ReceiptText />}
          label={ETIQUETAS[2]}
          value={cotizaciones.estado === 'listo' ? cotizaciones.cantidad : '—'}
          helpText={cotizaciones.estado === 'listo' ? cotizaciones.detalle : 'No se pudo cargar'}
        />
      )}
      <Stat
        variant="gradient"
        tone="danger"
        icon={<TriangleAlert />}
        label={ETIQUETAS[3]}
        value={actuales.incidencias + actuales.emergencias}
        helpText={desglose}
      />
    </StatGroup>
  );
}
