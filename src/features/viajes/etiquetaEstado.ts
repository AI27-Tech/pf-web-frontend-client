/*
 * Textos de los estados del viaje y de la solicitud. Los de la solicitud son una propuesta
 * pendiente de validar con Product Management (DEC-148 #33 solo fija los tokens).
 */
import type { EstadoSolicitud } from '@/lib/contracts';

const ETIQUETA_POR_ESTADO_VIAJE: Readonly<Record<string, string>> = {
  APROBADO: 'Aprobado',
  ASIGNADO: 'Asignado',
  APTO_PARA_SALIDA: 'Apto para salida',
  EN_EMBARQUE: 'En embarque',
  PATRULLA_EN_CAMINO: 'Patrulla en camino',
  EN_TRANSITO: 'En tránsito',
  EN_DESTINO: 'En destino',
  EN_DESCARGA: 'En descarga',
  CERRADO: 'Cerrado',
  CANCELADO_POR_CLIENTE: 'Cancelado',
};

const ETIQUETA_POR_ESTADO_SOLICITUD: Readonly<Record<EstadoSolicitud, string>> = {
  SOLICITADO: 'Solicitado',
  COTIZADO: 'Cotizado',
  PAGADO: 'Pagado',
  APROBADO: 'Aprobado',
  RECHAZADO_POR_AI27: 'Rechazado por AI27',
  RECHAZADO_POR_CLIENTE: 'Cotización rechazada',
  CANCELADO_POR_CLIENTE: 'Cancelado',
  VENCIDA: 'Vencida',
};

export function etiquetaDeEstado(estado: string): string {
  return ETIQUETA_POR_ESTADO_VIAJE[estado] ?? estado;
}

export function etiquetaDeSolicitud(estado: EstadoSolicitud): string {
  return ETIQUETA_POR_ESTADO_SOLICITUD[estado];
}
