/*
 * detalleLayout: la rejilla del detalle del viaje, en un solo lugar.
 *
 * La usa `ViajeDetailSection`, tanto cargada como en `loading` (`cargando`): es la misma pantalla,
 * así que mide lo mismo y no cambia de forma al llegar los datos.
 */

export const CLASE_CONTENEDOR_DETALLE = '@container pt-8';

export const CLASE_REJILLA_DETALLE =
  'grid items-start gap-4 @[36rem]:grid-cols-[minmax(0,1fr)_clamp(15rem,36%,22rem)]';

export const RECORRIDO_VERTICAL_BAJO_PX = 560;
