/*
 * resumenVisible: en qué pantallas se ven las tarjetas de resumen del Historial (`HistorialStats`).
 *
 * Solo en pantalla web, desde 1024 px (`lg`), el mismo corte que separa la barra lateral expandida de
 * la columna de iconos y la burbuja de mensajes arriba de la de abajo. En tablet y teléfono se
 * ocultan (con su esqueleto) con `display: none`: no se renderizan de menos, solo no se ven. En un
 * teléfono las cuatro tarjetas medirían unos 780 px en una sola columna y empujarían la tabla fuera
 * de la pantalla.
 *
 * Para mostrarlas en todos los tamaños, cambiar la clase a `undefined`; para ocultarlas siempre,
 * a `'hidden'`.
 */

/** Clase del contenedor de las tarjetas y de su esqueleto: ocultas por debajo de 1024 px. */
export const CLASE_RESUMEN = 'max-lg:hidden';
