/*
 * pasosViaje — en qué paso del recorrido del cliente va un viaje.
 *
 * La máquina de estados del viaje (ADR 19) tiene 10 estados desde tracer.45; el cliente
 * ve un recorrido de cuatro pasos: Solicitado → Confirmado → En tránsito → Entregado.
 * Este módulo hace esa traducción. Es una función pura y es el ÚNICO lugar donde vive el
 * agrupamiento.
 *
 * DECISIÓN DE PRESENTACIÓN PENDIENTE DE VALIDAR CON PRODUCT MANAGEMENT: ninguna HU ni DEC
 * define qué estados cuentan como "Confirmado" o "Entregado", ni cómo se llama el primer
 * paso ahora que el viaje nace en APROBADO (DEC-148 #32 propone hitos nuevos, con nombres
 * pendientes de validación). Lo que sigue es una propuesta, no una regla de negocio:
 *   - Solicitado   : APROBADO (AI27 ya aprobó, aún no hay unidad). El estado `SOLICITADO`
 *                    ya no es del viaje: es de la solicitud (ADR 38).
 *   - Confirmado   : ASIGNADO y APTO_PARA_SALIDA (hay escolta reservada).
 *   - En tránsito  : EN_EMBARQUE, PATRULLA_EN_CAMINO, EN_TRANSITO, EN_DESTINO, EN_DESCARGA.
 *   - Entregado    : CERRADO.
 * CANCELADO_POR_CLIENTE no es parte del recorrido: no tiene paso (`null`) y la pantalla
 * no pinta el progreso; el estado ya lo dice la etiqueta junto al título.
 */

import type { TimelineItemData, TimelineStatus } from '@ai27-tech/ui';

export const PASOS_VIAJE = ['Solicitado', 'Confirmado', 'En tránsito', 'Entregado'] as const;

export const CLAVES_PASO = [
  'solicitado',
  'confirmado',
  'en-transito',
  'entregado',
] as const satisfies { readonly length: typeof PASOS_VIAJE.length };

export type ClavePaso = (typeof CLAVES_PASO)[number];

export function esClavePaso(valor: unknown): valor is ClavePaso {
  return typeof valor === 'string' && (CLAVES_PASO as readonly string[]).includes(valor);
}

export function pasoDeClave(clave: ClavePaso): number {
  return CLAVES_PASO.indexOf(clave);
}

/** Misma propuesta pendiente de validar que `pasoDelViaje`. */
export function pasoDeSolicitud(estado: string): number | null {
  switch (estado) {
    case 'SOLICITADO':
    case 'COTIZADO':
    case 'PAGADO':
      return 0;
    default:
      return null;
  }
}

/** Índice (en `PASOS_VIAJE`) del paso actual del viaje, o `null` si no está en el recorrido. */
export function pasoDelViaje(estado: string): number | null {
  switch (estado) {
    case 'APROBADO':
      return 0;
    case 'ASIGNADO':
    case 'APTO_PARA_SALIDA':
      return 1;
    case 'EN_EMBARQUE':
    case 'PATRULLA_EN_CAMINO':
    case 'EN_TRANSITO':
    case 'EN_DESTINO':
    case 'EN_DESCARGA':
      return 2;
    case 'CERRADO':
      return 3;
    default:
      return null;
  }
}

export type SituacionPaso = 'hecho' | 'actual' | 'pendiente';

/**
 * Situación de cada paso. El último paso, cuando se alcanza, queda `hecho` y no `actual`:
 * el recorrido terminó, no hay nada "en curso".
 */
export function situacionDePasos(paso: number): readonly SituacionPaso[] {
  const ultimo = PASOS_VIAJE.length - 1;
  return PASOS_VIAJE.map((_, indice): SituacionPaso => {
    if (indice < paso) return 'hecho';
    if (indice === paso) return paso === ultimo ? 'hecho' : 'actual';
    return 'pendiente';
  });
}

const ESTADO_EN_TIMELINE: Readonly<Record<SituacionPaso, TimelineStatus>> = {
  hecho: 'completed',
  actual: 'current',
  pendiente: 'upcoming',
};

export function recorridoDelViaje(estado: string): TimelineItemData[] | null {
  const paso = pasoDelViaje(estado);
  if (paso === null) return null;
  const situaciones = situacionDePasos(paso);
  return PASOS_VIAJE.map((nombre, indice) => ({
    id: nombre,
    title: nombre,
    status: ESTADO_EN_TIMELINE[situaciones[indice] ?? 'pendiente'],
  }));
}
