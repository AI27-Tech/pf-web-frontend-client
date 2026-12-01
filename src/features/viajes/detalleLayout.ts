/*
 * detalleLayout: la rejilla del detalle del viaje, en un solo lugar.
 *
 * La usan `ViajeDetailSection` y su esqueleto de carga (`ViajeDetailPendiente`); así los dos
 * miden lo mismo y la pantalla no cambia de forma al llegar los datos.
 */

/** Convierte al contenedor del detalle en referencia de las clases `@[36rem]:`. */
export const CLASE_CONTENEDOR_DETALLE = '@container';

export const CLASE_REJILLA_DETALLE =
  'grid items-start gap-4 @[36rem]:grid-cols-[minmax(0,1fr)_clamp(15rem,36%,22rem)]';
export const RECORRIDO_VERTICAL_BAJO_PX = 560;
