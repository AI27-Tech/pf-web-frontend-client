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

import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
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

const NO_DISPONIBLE = 'Ubicación no disponible por el momento';

/** Si el chunk del mapa o Leaflet fallan, solo cae la tarjeta; el resto del seguimiento sigue. */
class LimiteMapa extends Component<{ children: ReactNode }, { fallo: boolean }> {
  override state = { fallo: false };
  static getDerivedStateFromError() {
    return { fallo: true };
  }
  override render() {
    return this.state.fallo ? (
      <EmptyState size="sm" icon={<MapPinOff />} title={NO_DISPONIBLE} />
    ) : (
      this.props.children
    );
  }
}

type Posicion = NonNullable<ViajeSeguimiento['posiciones']>[number];

export function SeguimientoPosiciones({
  estado,
  posiciones,
}: {
  readonly estado: string;
  readonly posiciones: ViajeSeguimiento['posiciones'];
}) {
  const ordenadas = useMemo(
    () =>
      (posiciones ?? [])
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
        .sort((a, b) => a.orden - b.orden),
    [posiciones],
  );
  // Reloj propio: una posición stale no cambia entre respuestas y la edad debe avanzar sola.
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const marcas = useMemo<MarcaUnidad[]>(
    () =>
      ordenadas.map((p) => ({
        orden: p.orden,
        lat: p.lat,
        lon: p.lon,
        stale: p.frescura === 'stale',
        etiqueta:
          p.frescura === 'stale'
            ? `Escolta ${p.orden} · ${etiquetaSinActualizar(p.located_at, ahora)}`
            : `Escolta ${p.orden}`,
      })),
    [ordenadas, ahora],
  );

  if (!estaEnCamino(estado)) return null;

  return (
    <Card variant="outlined" padding="lg">
      <CardHeader title="Ubicación de la escolta" />
      <CardBody>
        {ordenadas.length === 0 ? (
          <EmptyState size="sm" icon={<MapPinOff />} title={NO_DISPONIBLE} />
        ) : (
          <Stack gap={4}>
            <LimiteMapa>
              <Suspense fallback={<p>Cargando mapa…</p>}>
                <MapaPosiciones marcas={marcas} />
              </Suspense>
            </LimiteMapa>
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
