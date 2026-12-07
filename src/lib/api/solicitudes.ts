/*
 * Solicitudes, contra `bff` (V2, ADR 38, DEC-148). Audiencia Cliente.
 *
 * BRECHA DE VERSIÓN: `listarSolicitudes` existe en el contrato desde tracer.53; el portal
 * tiene fijado tracer.37 y por eso la forma de la respuesta es el tipo PROVISIONAL
 * `SolicitudResumen` (ver `lib/contracts/dominio.ts`). El alcance de tenant lo deriva `bff`
 * del token: aquí nunca se manda un `tenantId` (P9, P10).
 */

import { api } from './client';
import type { EstadoSolicitud, SolicitudResumen } from '../contracts';

/** Filtro del listado: el contrato solo acepta `estado` y `cursor`. */
export interface ListSolicitudesFiltro {
  readonly estado?: EstadoSolicitud;
}

/** Página de `listarSolicitudes` (`PaginaSolicitudes`). */
interface PaginaSolicitudes {
  readonly items: readonly SolicitudResumen[];
  readonly cursor_siguiente: string | null;
}

export async function listSolicitudes(
  filtro: ListSolicitudesFiltro = {},
  signal?: AbortSignal,
): Promise<readonly SolicitudResumen[]> {
  // Igual que `listViajes`: junta todas las páginas porque el Historial no pagina contra el servidor.
  const solicitudes: SolicitudResumen[] = [];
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
