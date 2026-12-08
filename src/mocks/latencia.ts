import { delay } from 'msw';

export const LATENCY_MS = 900;

export function simularLatencia(): Promise<void> {
  return delay(LATENCY_MS).then(() => undefined);
}
