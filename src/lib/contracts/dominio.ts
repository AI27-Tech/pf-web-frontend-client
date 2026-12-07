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
  /*
   * PROVISIONAL, BRECHA CONTRACTUAL (propuesta de UI). Los tres campos siguientes NO están
   * en `ViajeResumen` de `bff` (tracer.46): el listado de la audiencia Cliente trae solo
   * `{ id, estado, origen }`. Son opcionales para que la UI los pinte cuando existan y muestre
   * "—" cuando no. Los nombres imitan los del contrato en otras superficies (`destinos`,
   * `Tracto`, `fecha_hora_servicio`).
   * Se eliminan o se ajustan cuando el contrato defina la forma real.
   */
  readonly destino?: string | undefined;
  readonly tracto?: TractoResumen | undefined;
  readonly fecha_hora_servicio?: string | undefined;
}

/** PROVISIONAL (ver `ViajeResumen`): subconjunto del `Tracto` del contrato. */
export interface TractoResumen {
  readonly placas?: string | undefined;
  readonly economico?: string | undefined;
}

/*
 * PROVISIONAL, BRECHA DE VERSIÓN: la entidad Solicitud (V2, ADR 38, DEC-148) NO existe en el
 * contrato que el portal tiene fijado (`@ai27-tech/contracts` tracer.37); aparece en `bff` desde
 * tracer.53 (`listarSolicitudes`, `GET /solicitudes?estado=&cursor=`). Los tipos de abajo son el
 * SUBCONJUNTO de `Solicitud` que usa el Historial (tarjeta «Cotizaciones por revisar»), con los
 * nombres del contrato. Se reemplazan por `components['schemas']['Solicitud']` al subir el contrato.
 */

/** Estado de la solicitud (`EstadoSolicitud`, tracer.53). */
export type EstadoSolicitud =
  | 'SOLICITADO'
  | 'COTIZADO'
  | 'PAGADO'
  | 'APROBADO'
  | 'RECHAZADO_POR_AI27'
  | 'RECHAZADO_POR_CLIENTE'
  | 'CANCELADO_POR_CLIENTE'
  | 'VENCIDA';

/** PROVISIONAL (ver arriba): subconjunto de `Cotizacion`. */
export interface CotizacionSolicitud {
  /** Decimal en texto (`Monto` del contrato). */
  readonly monto: string;
  readonly moneda: string;
  /**
   * Último día de vigencia, `YYYY-MM-DD` en `America/Mexico_City` (15 días desde la entrega). La
   * solicitud pasa a `VENCIDA` un día después.
   */
  readonly vigente_hasta: string;
}

/** PROVISIONAL (ver arriba): subconjunto de `Solicitud`. */
export interface SolicitudResumen {
  readonly id: string;
  readonly estado: EstadoSolicitud;
  /** Cotización vigente; `null` mientras no se ha cotizado. */
  readonly cotizacion: CotizacionSolicitud | null;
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
 * Entrada de creación de un viaje, en la forma del contrato `bff` (CrearViajeEntrada):
 * `{ origen, destinos:[{nombre, numero_envio?}], cliente_id?, fecha_hora_servicio?,
 * tipo_servicio? }`. El estado inicial lo fija el servidor (SOLICITADO), no el cliente.
 *
 * El asistente rico de 4 pasos (que capturaba ~20 campos: contactos, accesos, carga,
 * documentación) se desconectó a src/_desconectado/solicitud/ porque el contrato no los
 * modela. La pantalla activa es el formulario mínimo NuevaSolicitudForm.
 * Ver docs/decisiones/2026-recorte-al-contrato-bff.md.
 */
export type CrearViajeEntrada = components['schemas']['CrearViajeEntrada'];

/**
 * Entrada de una transición de estado pedida por el cliente (E9-T7, AI27-26):
 * `{ a_estado, causa? }`, espejo de `TransicionEntrada` de `operacion`. El cliente solo
 * puede llevar SU viaje a `CANCELADO` o `RECHAZADO_POR_CLIENTE` (DEC-005/DEC-111).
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

// Catálogo de tipos de servicio para el selector del alta (E9-T4): `codigo` se manda en
// `tipo_servicio`, `etiqueta` se muestra. Paginado por cursor.
export type TipoServicioCliente = components['schemas']['TipoServicioCliente'];
export type PaginaTiposServicio = components['schemas']['PaginaTiposServicio'];
