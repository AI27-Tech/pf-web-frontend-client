/*
 * ¿El viaje está «En camino»? Es el hito en que el cliente ve la posición de la escolta
 * (DEC-159 #16.12). Mismos estados que el hito «En camino» del `bff`
 * (`internal/tracking`): EN_TRANSITO, EN_DESTINO y EN_DESCARGA. EN_EMBARQUE es
 * «En preparación» aunque el backend ya entregue posiciones en él.
 */
const ESTADOS_EN_CAMINO: ReadonlySet<string> = new Set([
  'EN_TRANSITO',
  'EN_DESTINO',
  'EN_DESCARGA',
]);

export function estaEnCamino(estado: string | undefined): boolean {
  return estado !== undefined && ESTADOS_EN_CAMINO.has(estado);
}
