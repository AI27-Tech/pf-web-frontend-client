/*
 * HistorialStats: las tarjetas de resumen del Historial de Viajes.
 *
 * Usa la variante `gradient` de `Stat` y `StatGroup` de `@ai27-tech/ui` (desde 0.3.0-beta.3):
 * antes eran `StatCard` y `StatGrid` propios del portal (ya retirados: la librería es la fuente).
 * La entrada escalonada es del portal: la tarjeta recibe `className` y `style`.
 *
 * Cargando (`cargando`, o mientras faltan las incidencias actuales) pinta las mismas cuatro tarjetas en
 * `loading`: no hay una maqueta aparte.
 */

import type { CSSProperties } from 'react';
import { Package, Radar, ReceiptText, TriangleAlert } from 'lucide-react';
import type { ViajeResumen } from '@/lib/contracts';
import { Stat, StatGroup } from '@ai27-tech/ui';
import type { CotizacionesPorRevisar } from './useCotizacionesPorRevisar';
import type { IncidenciasListas } from './useIncidenciasActuales';
import { contarPorPaso } from './viajesPorPaso';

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

const ESCALON_MS = 90;

function entrada(indice: number): { className: string; style: { animationDelay: string } } {
  return {
    className: 'animate-reveal motion-reduce:animate-none',
    style: { animationDelay: `${indice * ESCALON_MS}ms` },
  };
}

export function HistorialStats({
  viajes,
  actuales,
  cotizaciones = { estado: 'cargando' },
  cargando = false,
}: {
  readonly viajes: readonly ViajeResumen[];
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
    ...(actuales.incompleto ? [''] : []),
  ].join(' · ');

  return (
    <StatGroup aria-label="Resumen de tus viajes">
      <Stat
        variant="gradient"
        tone="brand"
        icon={<Radar />}
        label={ETIQUETAS[0]}
        value={conteo.porClave['en-transito']}
        helpText={conteo.porClave['en-transito'] === 0 ? 'Sin viajes en curso' : 'Viajes en curso'}
        {...entrada(0)}
      />
      <Stat
        variant="gradient"
        tone="brand"
        icon={<Package />}
        label={ETIQUETAS[1]}
        value={viajes.length}
        helpText={`${plural(solicitados, 'solicitado', 'solicitados')} · ${plural(finalizados, 'finalizado', 'finalizados')}`}
        {...entrada(1)}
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
          {...entrada(2)}
        />
      )}
      <Stat
        variant="gradient"
        tone="danger"
        icon={<TriangleAlert />}
        label={ETIQUETAS[3]}
        value={actuales.incidencias + actuales.emergencias}
        helpText={desglose}
        {...entrada(3)}
      />
    </StatGroup>
  );
}
