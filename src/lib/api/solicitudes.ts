/*
 * Solicitudes, contra `bff` (tracer.45+, ADR 38, DEC-148).
 *
 * La solicitud es previa al viaje: el cliente la crea, AI27 la cotiza y, ya pagada, Operación
 * la aprueba y nace el viaje con el MISMO id (DEC-148 #3). Por eso el alta del cliente ya no
 * es `crearViaje`: ese endpoint es solo de Operación y a un Cliente le responde `403`.
 *
 * La organización la deriva el `bff` del token, nunca del cuerpo: el contrato declara
 * `additionalProperties: false` y un `cliente_id` en la entrada se rechaza con `400`
 * (P9, P10).
 */

import { api } from './client';
import type {
  AccionClienteEntrada,
  CrearSolicitudEntrada,
  EstadoSolicitud,
  Solicitud,
} from '../contracts';

/**
 * Crea una solicitud con la forma del contrato (`CrearSolicitudEntrada`). Nace en
 * `SOLICITADO`: el estado inicial lo fija el servidor, no el cliente. Devuelve la
 * `Solicitud` creada (`201`).
 *
 * Errores relevantes del contrato: `400` si falta origen o destino, o si la fecha y hora del
 * servicio ya pasó (DEC-148 #66, medida en `America/Mexico_City`).
 */
export async function crearSolicitud(entrada: CrearSolicitudEntrada): Promise<Solicitud> {
  return api.post<Solicitud>('/solicitudes', entrada);
}

/**
 * Filtro del listado de solicitudes. El contrato `bff` (`listarSolicitudes`) solo acepta
 * `estado` y `cursor`. El alcance (la organización) lo deriva el `bff` del token: nunca va
 * un `tenantId` en la query (P9, P10).
 */
export interface ListSolicitudesFiltro {
  readonly estado?: EstadoSolicitud;
}

/** Página de `listarSolicitudes` (`PaginaSolicitudes`). */
interface PaginaSolicitudes {
  readonly items: readonly Solicitud[];
  readonly cursor_siguiente: string | null;
}

/**
 * Lista las solicitudes de la organización del cliente (`GET /solicitudes`). Igual que
 * `listViajes`, el filtro por `estado` es del SERVIDOR y junta todas las páginas porque el
 * historial todavía no pagina contra el servidor.
 */
export async function listSolicitudes(
  filtro: ListSolicitudesFiltro = {},
  signal?: AbortSignal,
): Promise<readonly Solicitud[]> {
  const solicitudes: Solicitud[] = [];
  let cursor: string | null = null;
  do {
    const query = {
      ...(filtro.estado !== undefined ? { estado: filtro.estado } : {}),
      ...(cursor !== null ? { cursor } : {}),
    };
    const pagina: PaginaSolicitudes = await api.get<PaginaSolicitudes>('/solicitudes', {
      ...(Object.keys(query).length > 0 ? { query } : {}),
      ...(signal !== undefined ? { signal } : {}),
    });
    solicitudes.push(...pagina.items);
    cursor = pagina.cursor_siguiente;
  } while (cursor !== null);
  return solicitudes;
}

/**
 * Lee una solicitud de la organización del cliente (`GET /solicitudes/{id}`). Una solicitud de
 * otra organización responde `404`, igual que una que no existe: la pantalla las trata igual.
 */
export async function obtenerSolicitud(id: string, signal?: AbortSignal): Promise<Solicitud> {
  return api.get<Solicitud>(
    `/solicitudes/${encodeURIComponent(id)}`,
    signal !== undefined ? { signal } : {},
  );
}

/** Cuerpo de las acciones del cliente: el `motivo` es opcional y, si está vacío, no se manda. */
function cuerpoDeAccion(motivo: string | undefined): AccionClienteEntrada | undefined {
  const texto = motivo?.trim() ?? '';
  return texto === '' ? undefined : { motivo: texto };
}

/**
 * "No acepto el precio" (`POST /solicitudes/{id}/rechazo-cotizacion`). Solo en `COTIZADO` y sin
 * penalización; deja la solicitud en `RECHAZADO_POR_CLIENTE`. Devuelve la solicitud ya
 * actualizada. `409` si el estado ya no lo permite.
 */
export async function rechazarCotizacion(id: string, motivo?: string): Promise<Solicitud> {
  return api.post<Solicitud>(
    `/solicitudes/${encodeURIComponent(id)}/rechazo-cotizacion`,
    cuerpoDeAccion(motivo),
  );
}

/**
 * "Ya no lo necesito" (`POST /solicitudes/{id}/cancelacion`). En `SOLICITADO`, `COTIZADO` o
 * `PAGADO`; deja la solicitud en `CANCELADO_POR_CLIENTE`, con `marca_penalizacion` si estaba
 * `PAGADO`. Argos solo marca: no calcula el monto de la penalización.
 *
 * El contrato no documenta el `409` de esta operación, pero puede responderlo (p. ej. si la
 * solicitud ya cambió de estado): la pantalla lo trata como un conflicto, no como una falla.
 */
export async function cancelarSolicitud(id: string, motivo?: string): Promise<Solicitud> {
  return api.post<Solicitud>(
    `/solicitudes/${encodeURIComponent(id)}/cancelacion`,
    cuerpoDeAccion(motivo),
  );
}
