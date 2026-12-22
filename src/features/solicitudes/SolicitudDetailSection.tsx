/*
 * Detalle de una solicitud para el cliente (E10-HU-036, DEC-148). Muestra lo que la solicitud
 * tiene hasta que se aprueba; al aprobarse nace el viaje con el mismo id y el detalle pasa a ser
 * el del viaje.
 *
 * `cotizacion: null` significa "sin cotizar" para el cliente. No hay operador (nombre y
 * teléfono): el contrato no lo trae.
 */
import type { ReactNode } from 'react';
import { FileText } from 'lucide-react';
import {
  Alert,
  Breadcrumb,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  EmptyState,
  Inline,
  PageHeader,
  Section,
  Stack,
  type DescriptionListItem,
} from '@ai27-tech/ui';
import { useBreadcrumbLinks } from '@/app/shell/useBreadcrumbLinks';
import { ConversacionLateral } from '@/features/conversacion/ConversacionLateral';
import { CLASE_CONTENEDOR_DETALLE, CLASE_REJILLA_DETALLE } from '@/features/viajes/detalleLayout';
import { EstadoSolicitudChip } from '@/features/viajes/EstadoSolicitudChip';
import type { ClavePaso } from '@/features/viajes/pasosViaje';
import { textoOSinDato, textoTracto } from '@/features/viajes/historial/formatoCeldas';
import type { Cotizacion, Solicitud } from '@/lib/contracts';
import { formatDateTime } from '@/lib/utils';
import { avisosDeSolicitud } from './avisosSolicitud';
import { formatoDia, formatoMonto } from './formatoCotizacion';

function DatosDeLaSolicitud({ solicitud }: { readonly solicitud: Solicitud }) {
  const items: DescriptionListItem[] = [
    { label: 'Origen', value: solicitud.origen },
    {
      label: solicitud.destinos.length > 1 ? 'Destinos' : 'Destino',
      value:
        solicitud.destinos.length === 0 ? null : (
          <ol className="m-0 list-decimal pl-5">
            {solicitud.destinos.map((destino, indice) => (
              <li key={`${indice}-${destino.nombre}`}>{destino.nombre}</li>
            ))}
          </ol>
        ),
    },
    { label: 'Tipo de servicio', value: textoOSinDato(solicitud.tipo_servicio ?? undefined) },
    { label: 'Tracto', value: textoOSinDato(textoTracto(solicitud.tracto ?? undefined)) },
    {
      label: 'Fecha del servicio',
      value: textoOSinDato(
        solicitud.fecha_hora_servicio ? formatDateTime(solicitud.fecha_hora_servicio) : undefined,
      ),
    },
  ];
  return (
    <Card variant="outlined" padding="lg">
      <CardHeader title="Detalles" />
      <CardBody>
        <DescriptionList items={items} columns={2} orientation="vertical" />
      </CardBody>
    </Card>
  );
}

function CotizacionVigente({ cotizacion }: { readonly cotizacion: Cotizacion }) {
  const items: DescriptionListItem[] = [
    { label: 'Monto', value: formatoMonto(cotizacion.monto, cotizacion.moneda) },
    { label: 'Fecha del servicio', value: formatDateTime(cotizacion.fecha_hora_servicio) },
    { label: 'Vigente hasta', value: formatoDia(cotizacion.vigente_hasta) },
    { label: 'Notas', value: textoOSinDato(cotizacion.notas ?? undefined) },
  ];
  return (
    <Card variant="outlined" padding="lg">
      <CardHeader title="Cotización vigente" />
      <CardBody>
        <DescriptionList items={items} columns={2} orientation="vertical" />
      </CardBody>
    </Card>
  );
}

function Avisos({ solicitud }: { readonly solicitud: Solicitud }) {
  const avisos = avisosDeSolicitud(solicitud);
  if (avisos.length === 0) return null;
  return (
    <Stack gap={3}>
      {avisos.map((aviso) => (
        <Alert key={aviso.clave} variant={aviso.variante} title={aviso.titulo}>
          {aviso.texto}
        </Alert>
      ))}
    </Stack>
  );
}

export function SolicitudDetailSection({
  solicitud,
  estadoHistorial,
  acciones,
  conversacion,
}: {
  readonly solicitud: Solicitud;
  readonly estadoHistorial?: ClavePaso | undefined;
  /** Botones del encabezado (responder la cotización). */
  readonly acciones?: ReactNode;
  /** Contenido del panel de conversación con el pool de cotización. */
  readonly conversacion?: ReactNode;
}) {
  const { historial } = useBreadcrumbLinks();
  const titulo = `Solicitud ${solicitud.id}`;
  return (
    <>
      <Stack gap={4} className={CLASE_CONTENEDOR_DETALLE}>
        <PageHeader
          breadcrumb={<Breadcrumb items={[historial(estadoHistorial), { label: titulo }]} />}
          title={
            <Inline gap={3} align="center" wrap>
              <span>{titulo}</span>
              <EstadoSolicitudChip estado={solicitud.estado} />
            </Inline>
          }
          {...(acciones !== undefined ? { actions: acciones } : {})}
        />
        <Avisos solicitud={solicitud} />
        <div className={CLASE_REJILLA_DETALLE}>
          <Section title="Solicitud">
            <DatosDeLaSolicitud solicitud={solicitud} />
          </Section>
          <Section title="Cotización">
            {solicitud.cotizacion ? (
              <CotizacionVigente cotizacion={solicitud.cotizacion} />
            ) : (
              <EmptyState
                size="sm"
                icon={<FileText />}
                title="Sin cotizar"
                description="AI27 todavía no envía la cotización de esta solicitud."
              />
            )}
          </Section>
        </div>
      </Stack>
      {conversacion !== undefined && (
        <ConversacionLateral key={solicitud.id} referencia={solicitud.id}>
          {conversacion}
        </ConversacionLateral>
      )}
    </>
  );
}
