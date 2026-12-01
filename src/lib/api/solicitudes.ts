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
import type { CrearSolicitudEntrada, Solicitud } from '../contracts';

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
