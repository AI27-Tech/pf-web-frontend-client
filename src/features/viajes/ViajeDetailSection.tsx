/*
 * Detalle del viaje para el cliente: vista curada (DEC-006). Origen, destinos, tracto y fecha del
 * servicio salen de `ViajeSeguimiento`. El tracto ya viene resuelto por `operacion` (DEC-167 #6).
 */

import type { ReactNode } from 'react';
import { CircleCheck } from 'lucide-react';
import {
  Alert,
  Badge,
  Breadcrumb,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  EmptyState,
  Inline,
  PageHeader,
  Section,
  Skeleton,
  Stack,
  Timeline,
  type DescriptionListItem,
} from '@ai27-tech/ui';
import { ConversacionLateral } from '@/features/conversacion/ConversacionLateral';
import { useBreadcrumbLinks } from '@/app/shell/useBreadcrumbLinks';
import type {
  EmergenciaCliente,
  EstadoViaje,
  IncidenciaCurada,
  ViajeSeguimiento,
} from '@/lib/contracts';
import { formatDateTime } from '@/lib/utils';
import { ActivarEmergenciaAccion } from './ActivarEmergenciaAccion';
import { CancelarServicioAccion } from './CancelarServicioAccion';
import {
  CLASE_CONTENEDOR_DETALLE,
  CLASE_REJILLA_DETALLE,
  CLASE_SECCION_INCIDENCIAS,
  RECORRIDO_VERTICAL_BAJO_PX,
} from './detalleLayout';
import { EstadoViajeChip } from './EstadoViajeChip';
import { recorridoDelViaje, type ClavePaso } from './pasosViaje';
import { textoOSinDato, textoTracto } from './historial/formatoCeldas';
import { useEmergencias } from './useEmergencias';
import { revelar, revelarPropio } from '@/lib/revelar';

const ALTO_RECORRIDO = '7.625rem';
const ALTO_INCIDENCIA = '4.25rem';
const RADIO_TARJETA = { borderRadius: 'var(--ui-radius-lg)' } as const;

function IncidenciaItem({ incidencia }: { readonly incidencia: IncidenciaCurada }) {
  const enAtencion = incidencia.estado === 'en_atencion';
  return (
    <Alert variant={enAtencion ? 'warning' : 'success'} title={incidencia.categoria}>
      <Stack gap={1}>
        <Inline gap={2} align="center">
          <Badge variant={enAtencion ? 'warning' : 'secure'} pill>
            {enAtencion ? 'En atención' : 'Resuelta'}
          </Badge>
          <span>{formatDateTime(incidencia.marca_tiempo)}</span>
        </Inline>
        {incidencia.impacto_eta !== undefined && incidencia.impacto_eta !== null && (
          <span>Impacto en el ETA: {incidencia.impacto_eta}</span>
        )}
      </Stack>
    </Alert>
  );
}

/** Para el cliente, `abierta` y `en_atencion` son lo mismo (ADR 21 §6). */
function EmergenciaItem({ caso }: { readonly caso: EmergenciaCliente }) {
  const enAtencion = caso.estado !== 'resuelta';
  return (
    <Alert variant={enAtencion ? 'danger' : 'success'} title="Emergencia" blink={enAtencion}>
      <Inline gap={2} align="center">
        <Badge variant={enAtencion ? 'alert' : 'secure'} pill>
          {enAtencion ? 'En atención' : 'Resuelta'}
        </Badge>
        <span>{formatDateTime(caso.activada_en)}</span>
      </Inline>
    </Alert>
  );
}

function ValorDestinos({ destinos }: { readonly destinos: ViajeSeguimiento['destinos'] }) {
  if (destinos === undefined || destinos.length === 0) return textoOSinDato(undefined);
  return (
    <Stack as="ul" gap={1}>
      {destinos.map((destino, i) => (
        <li key={`${destino.nombre}-${i}`}>
          <span>{destino.nombre}</span>
          {typeof destino.fecha_cita === 'string' && (
            <span className="text-on-surface-variant block">
              Cita: {formatDateTime(destino.fecha_cita)}
            </span>
          )}
        </li>
      ))}
    </Stack>
  );
}

function masRecientePrimero(a: EmergenciaCliente, b: EmergenciaCliente): number {
  return Date.parse(b.activada_en) - Date.parse(a.activada_en);
}

type ViajeDetailSectionProps = {
  readonly estadoHistorial?: ClavePaso | undefined;
  readonly conversacion?: ReactNode;
} & (
  | { readonly viaje: ViajeSeguimiento; readonly cargando?: false }
  | {
      readonly viajeId: string;
      readonly cargando: true;
    }
);

export function ViajeDetailSection({
  estadoHistorial,
  conversacion,
  ...origen
}: ViajeDetailSectionProps) {
  const viaje = origen.cargando === true ? undefined : origen.viaje;
  const cargando = viaje === undefined;
  const viajeId = origen.cargando === true ? origen.viajeId : origen.viaje.id;
  const hito = viaje?.hito;
  const eta = viaje?.eta;
  const incidencias = viaje?.incidencias ?? [];
  const { historial } = useBreadcrumbLinks();
  const { consulta: emergencias } = useEmergencias(viajeId);
  const casos = emergencias.data?.casos ?? [];
  const casosEnAtencion = casos.filter((c) => c.estado !== 'resuelta').sort(masRecientePrimero);
  const casosResueltos = casos.filter((c) => c.estado === 'resuelta').sort(masRecientePrimero);

  const recorrido = hito === undefined ? null : recorridoDelViaje(hito.estado);

  const fechaServicio = viaje?.fecha_hora_servicio;

  const datos: DescriptionListItem[] = [
    { label: 'Origen', value: textoOSinDato(viaje?.origen) },
    { label: 'Destino', value: <ValorDestinos destinos={viaje?.destinos} /> },
    { label: 'Tracto', value: textoOSinDato(textoTracto(viaje?.tracto)) },
    {
      label: 'Fecha del servicio',
      value: textoOSinDato(
        fechaServicio === undefined || fechaServicio === null
          ? undefined
          : formatDateTime(fechaServicio),
      ),
    },
    ...(cargando || hito?.etiqueta !== undefined
      ? [{ label: 'Hito actual', value: hito?.etiqueta ?? null }]
      : []),
    {
      label: 'ETA estimado',
      value:
        eta === undefined || eta === null ? null : (
          <Inline gap={2} align="center">
            {formatDateTime(eta.valor)}
            {eta.obsoleto && (
              <Badge variant="warning" size="sm">
                Obsoleto
              </Badge>
            )}
          </Inline>
        ),
    },
  ];

  const sinNovedades = incidencias.length === 0 && casos.length === 0;
  const entradasEmergencia = [...casosEnAtencion, ...casosResueltos];

  return (
    <>
      <Stack gap={4} className={CLASE_CONTENEDOR_DETALLE}>
        <PageHeader
          breadcrumb={
            <Breadcrumb items={[historial(estadoHistorial), { label: `Viaje ${viajeId}` }]} />
          }
          // `PageHeader` no tiene ranura junto al título: el chip va dentro de él.
          title={
            <Inline gap={3} align="center" wrap>
              <span>{`Viaje ${viajeId}`}</span>
              {hito === undefined ? (
                <Badge dot pill loading loadingWidth="7.2rem" />
              ) : (
                <span className="inline-flex" {...revelarPropio()}>
                  <EstadoViajeChip estado={hito.estado as EstadoViaje} />
                </span>
              )}
            </Inline>
          }
          {...(viaje !== undefined && hito !== undefined
            ? {
                actions: (
                  <>
                    <CancelarServicioAccion viaje={viaje} />
                    <ActivarEmergenciaAccion
                      key={viaje.id}
                      viajeId={viaje.id}
                      estadoViaje={hito.estado}
                    />
                  </>
                ),
              }
            : {})}
        />

        <div
          className={CLASE_REJILLA_DETALLE}
          {...(cargando ? { role: 'status', 'aria-label': 'Cargando el detalle del viaje' } : {})}
        >
          <Section title="Seguimiento">
            <Stack gap={4}>
              {(cargando || recorrido !== null) &&
                (recorrido === null ? (
                  <Skeleton variant="rect" height={ALTO_RECORRIDO} style={RADIO_TARJETA} />
                ) : (
                  <Card variant="outlined" padding="lg" {...revelarPropio()}>
                    <CardBody>
                      <Timeline
                        aria-label="Progreso del viaje"
                        orientation="horizontal"
                        fit="fill"
                        minItemWidth="6rem"
                        stackBelow={RECORRIDO_VERTICAL_BAJO_PX}
                        items={recorrido}
                      />
                    </CardBody>
                  </Card>
                ))}
              <Card variant="outlined" padding="lg">
                <CardHeader title="Detalles" />
                <CardBody {...revelar(!cargando)}>
                  <DescriptionList
                    items={datos}
                    loading={cargando}
                    columns={2}
                    orientation="vertical"
                    emptyValue="Sin ETA"
                  />
                </CardBody>
              </Card>
            </Stack>
          </Section>

          <Section title="Incidencias" className={CLASE_SECCION_INCIDENCIAS}>
            {cargando ? (
              <Stack gap={4}>
                <Skeleton variant="rect" height={ALTO_INCIDENCIA} style={RADIO_TARJETA} />
                <Skeleton variant="rect" height={ALTO_INCIDENCIA} style={RADIO_TARJETA} />
              </Stack>
            ) : sinNovedades ? (
              <EmptyState
                {...revelarPropio()}
                size="sm"
                icon={<CircleCheck />}
                title="Sin incidencias reportadas."
              />
            ) : (
              <Stack as="ul" gap={4} {...revelar()}>
                {entradasEmergencia.map((caso) => (
                  <li key={caso.id}>
                    <EmergenciaItem caso={caso} />
                  </li>
                ))}
                {incidencias.map((incidencia, i) => (
                  <li key={`${incidencia.categoria}-${i}`}>
                    <IncidenciaItem incidencia={incidencia} />
                  </li>
                ))}
              </Stack>
            )}
          </Section>
        </div>
      </Stack>
      {!cargando && conversacion !== undefined && (
        <ConversacionLateral key={viajeId} referencia={viajeId}>
          {conversacion}
        </ConversacionLateral>
      )}
    </>
  );
}
