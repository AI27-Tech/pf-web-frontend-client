/*
 * HistorialStats: las tarjetas de resumen del Historial de Viajes.
 */

import { Package, Radar, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { ViajeResumen } from '@/lib/contracts';
import { StatCard, StatGrid } from '@/components/ui/StatCard';
import type { IncidenciasListas } from './useIncidenciasActuales';
import { resumirMontoAsegurado } from './montoAsegurado';
import { contarPorPaso } from './viajesPorPaso';

function plural(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

const ESCALON_MS = 90;

export function HistorialStats({
  viajes,
  actuales,
}: {
  readonly viajes: readonly ViajeResumen[];
  readonly actuales: IncidenciasListas;
}) {
  const conteo = contarPorPaso(viajes);
  const monto = resumirMontoAsegurado(viajes);
  const desglose = [
    plural(actuales.incidencias, 'incidencia', 'incidencias'),
    plural(actuales.emergencias, 'emergencia', 'emergencias'),
    ...(actuales.incompleto ? [''] : []),
  ].join(' · ');

  return (
    <StatGrid aria-label="Resumen de tus viajes">
      <StatCard
        tone="brand"
        icon={<Radar />}
        label="Monitoreos activos"
        value={conteo.porClave['en-transito']}
        revealDelay={0}
      />
      <StatCard
        tone="brand"
        icon={<Package />}
        label="Viajes totales"
        value={viajes.length}
        revealDelay={ESCALON_MS}
      />
      <StatCard
        tone="success"
        icon={<ShieldCheck />}
        label="Monto asegurado"
        value={monto.valor}
        detail={monto.detalle}
        size="lg"
        revealDelay={ESCALON_MS * 2}
      />
      <StatCard
        tone="alert"
        icon={<TriangleAlert />}
        label="Incidencias actuales"
        value={actuales.incidencias + actuales.emergencias}
        detail={desglose}
        revealDelay={ESCALON_MS * 3}
      />
    </StatGrid>
  );
}
