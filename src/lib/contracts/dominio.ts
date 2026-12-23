/*
 * PROVISIONAL — se reemplaza por generacion desde contracts/. Ver README.
 *
 * Tipos de dominio de audiencia cliente. Los sustantivos conservan su forma
 * canonica en espanol (viaje, bitacora, conversacion) porque son el lenguaje
 * ubicuo de docs/arquitectura/ y de contracts/: traducirlos rompe la
 * correspondencia con los tipos generados que van a sustituir a este archivo.
 */

import type { components } from '@ai27-tech/contracts/openapi/bff';

import type { EstadoViaje } from './estados';

/**
 * Resumen de un viaje, en la forma que el contrato `bff` define (ViajeResumen):
 * exactamente `{ id, estado, origen }`. Nada más viaja en el listado.
 *
 * Los campos que el portal asumía antes (folio, destino, origenSitio, unidad,
 * reporteSeguridad, solicitadoEn) NO están en el contrato: se retiraron. Cuando el
 * contrato los publique, el encargado del repo los reincorpora aquí y en la tabla.
 * Ver docs/decisiones/2026-recorte-al-contrato-bff.md.
 */
export interface ViajeResumen {
  readonly id: string;
  readonly estado: EstadoViaje;
  readonly origen: string;
  // PROVISIONAL, brecha B1: el contrato (tracer.54) aún no publica estos tres campos.
  readonly destino?: string | undefined;
  readonly tracto?: TractoResumen | undefined;
  readonly fecha_hora_servicio?: string | undefined;
}

export interface TractoResumen {
  readonly placas?: string | undefined;
  readonly economico?: string | undefined;
}

/*
 * NOTA (recorte al contrato): `UnidadAsignada` y `ReporteSeguridad` se retiraron
 * del historial porque el contrato `ViajeResumen` no los define. `ViajeDetalle`,
 * `CondicionActiva`, bitácora y el asistente de solicitud se reconcilian contra el
 * contrato en sus propios pasos (detalle sobre `ViajeSeguimiento`). Hasta entonces,
 * los tipos de abajo se conservan autónomos para que esas pantallas sigan
 * compilando; se tocan en su paso.
 */

/**
 * Detalle/seguimiento de un viaje, en la forma del contrato `bff` (ViajeSeguimiento):
 * hito de progreso, ETA estimado con marca de obsolescencia e incidencias curadas.
 *
 * El contrato NO expone folio, origen, destino ni "condiciones activas" en esta
 * superficie: el cliente ve la vista curada (DEC-006), no el detalle interno. La
 * incidencia curada trae categoría + estado + marca de tiempo, nunca el tipo interno.
 */
export type ViajeSeguimiento = components['schemas']['ViajeSeguimiento'];
export type HitoCliente = components['schemas']['HitoCliente'];
export type IncidenciaCurada = components['schemas']['IncidenciaCurada'];

/*
 * NOTA (recorte al contrato): `CondicionActiva` y `EntradaBitacora` se desconectaron
 * del barrel. El contrato bff no define esas superficies para el cliente. Sus tipos
 * locales viven en src/_desconectado/panel/tipos.ts y src/_desconectado/bitacora/.
 */

/**
 * Entrada de creación de una solicitud, en la forma del contrato `bff`
 * (CrearSolicitudEntrada, tracer.45+): `{ origen, destinos:[{nombre, numero_envio?, ...}],
 * fecha_hora_servicio?, tipo_servicio?, tracto? }`. La organización la fija el token, no el
 * cuerpo (el contrato declara `additionalProperties: false`).
 *
 * El cliente ya no crea viajes: crea una solicitud (E1-HU-001, ADR 38). El viaje nace al
 * aprobarse, con el mismo id (DEC-148 #3). `crearViaje` es solo de Operación y a un Cliente
 * le responde `403`.
 *
 * El asistente rico de 4 pasos (que capturaba ~20 campos: contactos, accesos, carga,
 * documentación) se desconectó a src/_desconectado/solicitud/ porque el contrato no los
 * modela. La pantalla activa es el formulario mínimo NuevaSolicitudForm.
 * Ver docs/decisiones/2026-recorte-al-contrato-bff.md.
 */
export type CrearSolicitudEntrada = components['schemas']['CrearSolicitudEntrada'];

/**
 * Solicitud tal como la devuelve el `bff` (ADR 38): estado de la solicitud, cotización y
 * pago vigentes, marca de penalización y avisos. Su `id` es también el del viaje que nace
 * al aprobarse.
 */
export type Solicitud = components['schemas']['Solicitud'];
/** Cotización vigente de una solicitud. */
export type Cotizacion = components['schemas']['Cotizacion'];
/** Cuerpo de `rechazarCotizacion` y `cancelarSolicitud`. */
export type AccionClienteEntrada = components['schemas']['AccionClienteEntrada'];

/**
 * Entrada de una transición de estado pedida por el cliente (E9-T7, AI27-26):
 * `{ a_estado, causa? }`, espejo de `TransicionEntrada` de `operacion`. El cliente solo
 * puede llevar SU viaje a `CANCELADO_POR_CLIENTE` (DEC-005/DEC-111, DEC-148 #14).
 */
export type TransicionEntrada = components['schemas']['TransicionEntrada'];

/*
 * Las formas vienen del contrato generado (`tracer.20`).
 */
export type EmergenciaCliente = components['schemas']['EmergenciaCliente'];
export type EmergenciasCliente = components['schemas']['EmergenciasCliente'];
export type ActivarEmergenciaClienteEntrada =
  components['schemas']['ActivarEmergenciaClienteEntrada'];
export type NotaEmergenciaClienteEntrada = components['schemas']['NotaEmergenciaClienteEntrada'];

// Conversación del viaje para la audiencia Cliente (E9-T8 / E3-HU-014).
export type ConversacionCliente = components['schemas']['ConversacionCliente'];
export type MensajeCliente = components['schemas']['MensajeCliente'];
export type PaginaMensajesCliente = components['schemas']['PaginaMensajesCliente'];
export type EnviarMensajeClienteEntrada = components['schemas']['EnviarMensajeClienteEntrada'];
