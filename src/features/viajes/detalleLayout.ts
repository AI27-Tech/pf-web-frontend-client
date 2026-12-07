/*
 * detalleLayout: la rejilla del detalle del viaje, en un solo lugar.
 *
 * La usa `ViajeDetailSection`, tanto cargada como en `loading` (`cargando`): es la misma pantalla,
 * así que mide lo mismo y no cambia de forma al llegar los datos.
 */
export const CLASE_CONTENEDOR_DETALLE = '@container lg:pt-8 max-lg:pb-16';

export const CLASE_REJILLA_DETALLE =
  'grid items-start gap-4 max-sm:-mx-4 sm:@[36rem]:grid-cols-[minmax(0,1fr)_clamp(15rem,36%,22rem)]';

export const CLASE_SECCION_INCIDENCIAS = 'order-first sm:@[36rem]:order-none';

export const RECORRIDO_VERTICAL_BAJO_PX = 560;
