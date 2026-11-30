/*
 * etiquetaEstado — el texto legible de cada estado del viaje (ADR 19).
 *
 * Fuente única: la usan el chip de estado (lo que se ve) y el orden alfabético de la columna
 * "Estado" del Historial (que ordena por lo que se ve, no por el token del contrato).
 */

/** Etiqueta legible por estado del contrato. Sin entrada = se muestra el token crudo. */
const ETIQUETA_POR_ESTADO: Readonly<Record<string, string>> = {
  SOLICITADO: 'Solicitado',
  APROBADO: 'Aprobado',
  RECHAZADO_POR_AI27: 'Rechazado por AI27',
  RECHAZADO_POR_CLIENTE: 'Rechazado',
  ASIGNADO: 'Asignado',
  APTO_PARA_SALIDA: 'Apto para salida',
  EN_EMBARQUE: 'En embarque',
  PATRULLA_EN_CAMINO: 'Patrulla en camino',
  EN_TRANSITO: 'En tránsito',
  EN_DESTINO: 'En destino',
  EN_DESCARGA: 'En descarga',
  CERRADO: 'Cerrado',
  CANCELADO: 'Cancelado',
};

export function etiquetaDeEstado(estado: string): string {
  return ETIQUETA_POR_ESTADO[estado] ?? estado;
}
