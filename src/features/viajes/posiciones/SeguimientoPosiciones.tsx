/*
 * Ubicación de la escolta en el seguimiento del cliente (E2-HU-012 V2, DEC-159 #16.12).
 * MAQUETA funcional: el pulido visual es de Gonzalo.
 *
 * Solo se pinta mientras el viaje está En camino. Con posiciones: mapa (carga perezosa) y
 * una lista por escolta con hora, antigüedad, velocidad y rumbo. Sin posiciones: el aviso
 * «Ubicación no disponible por el momento», sin mapa vacío. El ETA no se toca: sigue siendo
 * el estimado de operación. Nunca se muestra placa, número ni id: el contrato no los trae.
 *
 * «En vivo»: decisión de la maqueta, se muestra una insignia «En vivo» por escolta fresca
 * para que se distinga de la stale sin leer la hora. TODO(Lead/Gonzalo): texto final.
 */

import { lazy, Suspense, useMemo } from 'react';
import { MapPinOff } from 'lucide-react';
import { Badge, Card, CardBody, CardHeader, EmptyState, Inline, Stack } from '@ai27-tech/ui';
import type { ViajeSeguimiento } from '@/lib/contracts';
import { estaEnCamino } from './enCamino';
import {
  antiguedadPosicion,
  etiquetaSinActualizar,
  formatearHoraPosicion,
  textoRumbo,
  textoVelocidad,
} from './formatoPosicion';
import type { MarcaUnidad } from './MapaPosiciones';

const MapaPosiciones = lazy(() => import('./MapaPosiciones'));

type Posicion = NonNullable<ViajeSeguimiento['posiciones']>[number];

export function SeguimientoPosiciones({
  estado,
  posiciones,
}: {
  readonly estado: string;
  readonly posiciones: ViajeSeguimiento['posiciones'];
}) {
  const ordenadas = useMemo(
    () => [...(posiciones ?? [])].sort((a, b) => a.orden - b.orden),
    [posiciones],
  );
  // Se recalcula con cada respuesta del polling; entre respuestas la edad no avanza sola.
  const ahora = useMemo(() => new Date(), [posiciones]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!estaEnCamino(estado)) return null;

  const marcas: MarcaUnidad[] = ordenadas.map((p) => ({
    orden: p.orden,
    lat: p.lat,
    lon: p.lon,
    stale: p.frescura === 'stale',
    etiqueta:
      p.frescura === 'stale'
        ? `Escolta ${p.orden} · ${etiquetaSinActualizar(p.located_at, ahora)}`
        : `Escolta ${p.orden}`,
  }));

  return (
    <Card variant="outlined" padding="lg">
      <CardHeader title="Ubicación de la escolta" />
      <CardBody>
        {ordenadas.length === 0 ? (
          <EmptyState
            size="sm"
            icon={<MapPinOff />}
            title="Ubicación no disponible por el momento"
          />
        ) : (
          <Stack gap={4}>
            <Suspense fallback={<p>Cargando mapa…</p>}>
              <MapaPosiciones marcas={marcas} />
            </Suspense>
            <Stack as="ul" gap={2} aria-label="Posición de cada escolta">
              {ordenadas.map((p) => (
                <FilaEscolta key={p.orden} posicion={p} ahora={ahora} />
              ))}
            </Stack>
          </Stack>
        )}
      </CardBody>
    </Card>
  );
}

function FilaEscolta({
  posicion: p,
  ahora,
}: {
  readonly posicion: Posicion;
  readonly ahora: Date;
}) {
  const stale = p.frescura === 'stale';
  return (
    <li>
      <Stack gap={1}>
        <Inline gap={2} align="center">
          <strong>Escolta {p.orden}</strong>
          {stale ? (
            <Badge variant="warning" size="sm">
              {etiquetaSinActualizar(p.located_at, ahora)}
            </Badge>
          ) : (
            <Badge variant="secure" size="sm">
              En vivo
            </Badge>
          )}
        </Inline>
        <span>
          {formatearHoraPosicion(p.located_at)} ({antiguedadPosicion(p.located_at, ahora)}) ·{' '}
          {textoVelocidad(p.velocidad)} · {textoRumbo(p.rumbo)}
        </span>
      </Stack>
    </li>
  );
}
