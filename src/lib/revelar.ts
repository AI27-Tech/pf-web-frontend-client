/**
 * Entrada de `globals.css`. Se activa cuando el contenido termina de cargar: la animación empieza
 * en el momento en que aparece el atributo.
 */

/** Los hijos directos entran uno tras otro. */
export function revelar(activo = true): { readonly 'data-revelar'?: '' } {
  return activo ? { 'data-revelar': '' } : {};
}

/** El propio elemento entra. */
export function revelarPropio(activo = true): { readonly 'data-revelar-propio'?: '' } {
  return activo ? { 'data-revelar-propio': '' } : {};
}
