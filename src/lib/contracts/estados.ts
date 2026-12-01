/*
 * Estados de viaje — reexportados del contrato generado.
 *
 * Los estados son "dato único" (P14, ADR 19): se generan desde el contrato
 * (`@ai27-tech/contracts/estados`), no se declaran a mano en cada servicio. Este
 * archivo solo reexporta el enum del contrato para que el resto de la app lo use
 * a través del barrel, sin importar directamente del paquete generado.
 *
 * `EstadoViaje` es una unión CERRADA de los 10 estados canónicos del viaje (tracer.45+,
 * ADR 38 y 39). Un estado inventado deja de compilar — que es justo la señal que antes
 * faltaba. Los estados previos a la aprobación (`SOLICITADO`, `COTIZADO`, `PAGADO`,
 * rechazos y vencimiento) ya no son del viaje: son de la solicitud (`EstadoSolicitud`).
 */

export {
  EstadoViaje,
  ESTADOS_VIAJE,
  esTerminal,
  puedeTransicionar,
} from '@ai27-tech/contracts/estados';

import { ESTADOS_VIAJE, type EstadoViaje } from '@ai27-tech/contracts/estados';

export function esEstadoViaje(value: unknown): value is EstadoViaje {
  return typeof value === 'string' && (ESTADOS_VIAJE as readonly string[]).includes(value);
}

/*
 * Estados de la solicitud (ADR 38, `solicitud.estados.yaml`). Son otro agregado: cuatro
 * tokens se llaman igual que en el viaje (`APROBADO`, `CANCELADO_POR_CLIENTE` y, con otro
 * significado, `SOLICITADO` y `RECHAZADO_POR_*`), pero son enums distintos. Se exportan
 * aparte para que el compilador no deje mezclar los dos.
 */
export { EstadoSolicitud, ESTADOS_SOLICITUD } from '@ai27-tech/contracts/estados/solicitud';

import { ESTADOS_SOLICITUD, type EstadoSolicitud } from '@ai27-tech/contracts/estados/solicitud';

export function esEstadoSolicitud(value: unknown): value is EstadoSolicitud {
  return typeof value === 'string' && (ESTADOS_SOLICITUD as readonly string[]).includes(value);
}

/**
 * Estado por el que se filtra el historial, que lista solicitudes y viajes juntos: de un viaje
 * o de una solicitud.
 */
export type FiltroEstado = EstadoViaje | EstadoSolicitud;

export function esFiltroEstado(value: unknown): value is FiltroEstado {
  return esEstadoViaje(value) || esEstadoSolicitud(value);
}
