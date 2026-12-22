/*
 * Avisos de la solicitud para el cliente (DEC-148 #53 a #57, #69).
 *
 * `Solicitud.avisos` lo calcula el servidor a partir del estado y la hora: no se guardan ni se
 * marcan como leídos, y desaparecen cuando dejan de cumplirse. Es un `string[]` abierto, no un
 * enum: se ignora lo que el portal no conoce (p. ej. `nueva` y `cancelacion_con_penalizacion`
 * son de personal interno).
 *
 * PROPUESTA (pendiente de Producto): los títulos y textos de abajo. Producto aún no define el
 * texto exacto de los avisos.
 */
import type { Solicitud } from '@/lib/contracts';
import { formatoDia } from './formatoCotizacion';

export interface AvisoSolicitud {
  readonly clave: 'rechazo_de_ai27' | 'por_vencer' | 'cotizacion_nueva';
  readonly variante: 'info' | 'warning' | 'danger';
  readonly titulo: string;
  readonly texto?: string;
}

/** Del más urgente al menos: es el orden en que se muestran. */
export function avisosDeSolicitud(solicitud: Solicitud): AvisoSolicitud[] {
  const avisos: AvisoSolicitud[] = [];

  // El motivo es un dato del rechazo, no del aviso: se muestra aunque el aviso no venga.
  if (solicitud.estado === 'RECHAZADO_POR_AI27' || solicitud.avisos.includes('rechazo_de_ai27')) {
    avisos.push({
      clave: 'rechazo_de_ai27',
      variante: 'danger',
      titulo: 'Se ha rechazado tu solicitud',
      ...(solicitud.motivo_rechazo ? { texto: `Motivo: ${solicitud.motivo_rechazo}` } : {}),
    });
  }

  if (solicitud.avisos.includes('por_vencer')) {
    const vigenteHasta = solicitud.cotizacion?.vigente_hasta;
    avisos.push({
      clave: 'por_vencer',
      variante: 'warning',
      titulo: 'Tu cotización está por vencer',
      ...(vigenteHasta !== undefined
        ? { texto: `Puedes responderla hasta el ${formatoDia(vigenteHasta)}.` }
        : {}),
    });
  }

  if (solicitud.avisos.includes('cotizacion_nueva')) {
    avisos.push({
      clave: 'cotizacion_nueva',
      variante: 'info',
      titulo: 'Tienes una cotización nueva',
      texto: 'Revisa el monto y la vigencia.',
    });
  }

  return avisos;
}
