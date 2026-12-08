/*
 * El chip de estado de una SOLICITUD (ADR 38), hermano de `EstadoViajeChip`.
 *
 * Los estados son los del contrato generado (`@ai27-tech/contracts/estados/solicitud`): unión
 * cerrada de 8 valores. Mientras una solicitud no se aprueba no hay viaje, así que el
 * Historial de Viajes muestra su estado aquí; al aprobarse, la misma fila pasa a ser el viaje
 * y se pinta con `EstadoViajeChip` (DEC-148 #32).
 *
 * PRESENTACIÓN PENDIENTE DE VALIDAR CON PRODUCT MANAGEMENT: DEC-148 #33 fija los nombres de
 * los estados, no los textos que ve el cliente (E2-HU-011 deja "texto para el cliente de cada
 * cierre" pendiente). Las etiquetas de abajo son una propuesta, no una regla de negocio.
 */

import { Badge, type BadgeVariant } from '@ai27-tech/ui';
import type { EstadoSolicitud } from '@/lib/contracts';

/** Etiqueta legible por estado de la solicitud. */
const labelByEstado: Readonly<Record<EstadoSolicitud, string>> = {
  SOLICITADO: 'Solicitado',
  COTIZADO: 'Cotizado',
  PAGADO: 'Pagado',
  APROBADO: 'Aprobado',
  RECHAZADO_POR_AI27: 'Rechazado por AI27',
  RECHAZADO_POR_CLIENTE: 'Cotización rechazada',
  CANCELADO_POR_CLIENTE: 'Cancelado',
  VENCIDA: 'Vencida',
};

/**
 * Estado -> señal táctica del `Badge`:
 *   en curso (solicitado/cotizado/pagado/aprobado) -> escort (informativo)
 *   rechazos y cancelación                         -> alert (rojo)
 *   vencida                                        -> neutral
 */
function variantForEstado(estado: EstadoSolicitud): BadgeVariant {
  switch (estado) {
    case 'SOLICITADO':
    case 'COTIZADO':
    case 'PAGADO':
    case 'APROBADO':
      return 'escort';
    case 'RECHAZADO_POR_AI27':
    case 'RECHAZADO_POR_CLIENTE':
    case 'CANCELADO_POR_CLIENTE':
      return 'alert';
    case 'VENCIDA':
      return 'neutral';
  }
}

export function EstadoSolicitudChip({ estado }: { readonly estado: EstadoSolicitud }) {
  return (
    <Badge variant={variantForEstado(estado)} dot pill>
      {labelByEstado[estado]}
    </Badge>
  );
}
