/*
 * El chip de estado de un viaje.
 *
 * Los estados son los del contrato generado (`@ai27-tech/contracts/estados`, ADR 19):
 * unión cerrada de 13 valores. El chip mapea cada estado a la señal táctica del
 * `Badge` de `@ai27-tech/ui`.
 *
 * Las condiciones superpuestas (incidencia, sin señal) NO viajan en `ViajeResumen`
 * del contrato; se reconcilian en el detalle del viaje (`ViajeSeguimiento.incidencias`)
 * en su propio paso. Por eso este chip pinta solo el estado.
 */

import { Badge, type BadgeVariant } from '@ai27-tech/ui';
import type { EstadoViaje } from '@/lib/contracts';
import { etiquetaDeEstado } from './etiquetaEstado';

interface EstadoViajeChipProps {
  readonly estado: EstadoViaje;
}

/**
 * Estado -> señal táctica del `Badge`:
 *   en marcha (tránsito/embarque/destino/descarga/patrulla) -> secure
 *   solicitado/aprobado/asignado/apto                        -> escort (informativo)
 *   cerrado                                                  -> escort
 *   cancelado/rechazado                                      -> alert (rojo)
 *   otro                                                     -> neutral
 */
function variantForEstado(estado: EstadoViaje): BadgeVariant {
  switch (estado) {
    case 'EN_TRANSITO':
    case 'EN_EMBARQUE':
    case 'EN_DESTINO':
    case 'EN_DESCARGA':
    case 'PATRULLA_EN_CAMINO':
      return 'secure';
    case 'SOLICITADO':
    case 'APROBADO':
    case 'ASIGNADO':
    case 'APTO_PARA_SALIDA':
    case 'CERRADO':
      return 'escort';
    case 'CANCELADO':
    case 'RECHAZADO_POR_AI27':
    case 'RECHAZADO_POR_CLIENTE':
      return 'alert';
    default:
      return 'neutral';
  }
}

export function EstadoViajeChip({ estado }: EstadoViajeChipProps) {
  return (
    <Badge variant={variantForEstado(estado)} dot pill>
      {etiquetaDeEstado(estado)}
    </Badge>
  );
}
