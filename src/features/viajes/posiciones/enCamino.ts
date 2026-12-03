/*
 * ¿El viaje está «En camino»? Es el hito en que el cliente ve la posición de la escolta
 * (DEC-159 #16.12).
 *
 * El contrato no trae un token «en camino»: `hito.estado` es el estado del viaje (ADR 19).
 * Se usan los cuatro estados en que el backend entrega posiciones (`listarPosiciones`:
 * EN_EMBARQUE, EN_TRANSITO, EN_DESTINO, EN_DESCARGA). PATRULLA_EN_CAMINO queda fuera: la
 * escolta aún no sale. TODO(PM): confirmar que estos estados son el hito «En camino».
 */
const ESTADOS_EN_CAMINO: ReadonlySet<string> = new Set([
  'EN_EMBARQUE',
  'EN_TRANSITO',
  'EN_DESTINO',
  'EN_DESCARGA',
]);

export function estaEnCamino(estado: string | undefined): boolean {
  return estado !== undefined && ESTADOS_EN_CAMINO.has(estado);
}
