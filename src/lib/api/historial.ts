/*
 * Historial de Viajes: solicitudes y viajes en UN solo listado (E2-HU-011 V2, DEC-148 #32).
 *
 * El contrato no tiene un endpoint unificado (DEC-148 #72): el portal pide `listarSolicitudes`
 * y `listarViajes` por separado y los une por id. Cada lista conserva su alcance, su filtro
 * por estado del servidor y su paginación; aquí solo se combinan.
 *
 * La misma fila pasa de solicitud a viaje: al aprobarse, el viaje hereda el id de la
 * solicitud (DEC-148 #3). Por eso una solicitud `APROBADO` nunca es una fila: su viaje ya
 * existe y es el que se muestra, sin duplicados. Si por alguna razón llegaran los dos con el
 * mismo id, gana el viaje.
 *
 * Las dos lecturas son obligatorias: si una falla, falla el historial. Mostrar solo los viajes
 * como si fueran todo, sin avisar que faltan las solicitudes, sería presentar como completo un
 * dato que no lo es.
 */

import type {
  EstadoSolicitud,
  EstadoViaje,
  FiltroEstado,
  Solicitud,
  TractoResumen,
  ViajeResumen,
} from '../contracts';
import { esEstadoSolicitud, esEstadoViaje } from '../contracts';
import { listSolicitudes } from './solicitudes';
import { listViajes } from './viajes';

/** Mismos nombres que los campos provisionales de `ViajeResumen`: la tabla lee igual ambas filas. */
export interface SolicitudResumen {
  readonly tipo: 'solicitud';
  readonly id: string;
  readonly estado: EstadoSolicitud;
  readonly origen: string;
  /** El último destino de la lista: el que cierra el servicio (DEC-013). */
  readonly destino?: string | undefined;
  readonly tracto?: TractoResumen | undefined;
  readonly fecha_hora_servicio?: string | undefined;
  readonly cotizacion: Solicitud['cotizacion'];
}

/** Fila del historial: un viaje (`ViajeResumen`, sin `tipo`) o una solicitud. */
export type FilaHistorial = ViajeResumen | SolicitudResumen;

export function esSolicitud(fila: FilaHistorial): fila is SolicitudResumen {
  return 'tipo' in fila && fila.tipo === 'solicitud';
}

function aSolicitudResumen(solicitud: Solicitud): SolicitudResumen {
  const tracto = solicitud.tracto ?? undefined;
  return {
    tipo: 'solicitud',
    id: solicitud.id,
    estado: solicitud.estado,
    origen: solicitud.origen,
    destino: solicitud.destinos.at(-1)?.nombre,
    tracto:
      tracto === undefined ? undefined : { placas: tracto.placas, economico: tracto.economico },
    fecha_hora_servicio: solicitud.fecha_hora_servicio ?? undefined,
    cotizacion: solicitud.cotizacion ?? null,
  };
}

/**
 * Lista las solicitudes y los viajes de la organización, solicitudes primero.
 *
 * Con filtro por `estado`: cada lista se filtra en el servidor y solo se consulta la que
 * puede tener ese estado (`EN_TRANSITO` no existe en una solicitud, ni `COTIZADO` en un
 * viaje). `APROBADO` y `CANCELADO_POR_CLIENTE` existen en las dos.
 *
 * Orden: primero las solicitudes y después los viajes, cada grupo en el orden del servidor.
 * Los dos contratos no comparten un campo de fecha común, así que no se puede intercalar por
 * antigüedad; las solicitudes van arriba porque son lo más reciente del servicio.
 */
export async function listHistorial(
  estado?: FiltroEstado,
  signal?: AbortSignal,
): Promise<readonly FilaHistorial[]> {
  const pideViajes = estado === undefined || esEstadoViaje(estado);
  // APROBADO existe en las dos listas, pero la solicitud aprobada ya es viaje y nunca es fila:
  // no hace falta pedirla.
  const pideSolicitudes =
    estado === undefined || (esEstadoSolicitud(estado) && estado !== 'APROBADO');

  const [solicitudes, viajes] = await Promise.all([
    pideSolicitudes
      ? listSolicitudes(estado !== undefined ? { estado: estado as EstadoSolicitud } : {}, signal)
      : Promise.resolve<readonly Solicitud[]>([]),
    pideViajes
      ? listViajes(estado !== undefined ? { estado: estado as EstadoViaje } : {}, signal)
      : Promise.resolve<readonly ViajeResumen[]>([]),
  ]);

  const idsDeViajes = new Set(viajes.map((viaje) => viaje.id));
  const filasDeSolicitudes = solicitudes
    // APROBADO: la solicitud ya es viaje, y el viaje es la fila.
    .filter((s) => s.estado !== 'APROBADO' && !idsDeViajes.has(s.id))
    .map(aSolicitudResumen);

  return [...filasDeSolicitudes, ...viajes];
}
