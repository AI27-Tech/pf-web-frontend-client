/*
 * Latencia artificial del modo mock.
 */
import { delay } from 'msw';

export const LATENCY_MS = 900;

/** Espera lo mismo que tarda una respuesta del `bff` simulado. */
export function simularLatencia(): Promise<void> {
  return delay(LATENCY_MS).then(() => undefined);
}
