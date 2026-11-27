/*
 * montoAsegurado — cifra de la tarjeta "Monto asegurado" del Historial.
 */

import type { ViajeResumen } from '@/lib/contracts';
import { pasoDelViaje } from '@/features/viajes/pasosViaje';

export interface ResumenMontoAsegurado {
  readonly valor: string;
  readonly detalle: string;
}

const SIN_DATOS: ResumenMontoAsegurado = { valor: '—', detalle: 'Sin datos de monto' };

function formatearMonto(monto: number, moneda: string): string {
  try {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: moneda,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(monto);
  } catch {
    // Código de moneda inválido.
    return `${monto} ${moneda}`;
  }
}

export function resumirMontoAsegurado(viajes: readonly ViajeResumen[]): ResumenMontoAsegurado {
  const porMoneda = new Map<string, number>();
  let viajesConMonto = 0;

  for (const viaje of viajes) {
    if (viaje.monto_asegurado === undefined || pasoDelViaje(viaje.estado) === null) continue;
    const monto = Number(viaje.monto_asegurado.monto);
    if (!Number.isFinite(monto)) continue;
    porMoneda.set(
      viaje.monto_asegurado.moneda,
      (porMoneda.get(viaje.monto_asegurado.moneda) ?? 0) + monto,
    );
    viajesConMonto += 1;
  }

  if (viajesConMonto === 0) return SIN_DATOS;

  const valor = [...porMoneda].map(([moneda, total]) => formatearMonto(total, moneda)).join(' + ');
  return {
    valor,
    detalle: `En ${viajesConMonto} ${viajesConMonto === 1 ? 'viaje' : 'viajes'}`,
  };
}
