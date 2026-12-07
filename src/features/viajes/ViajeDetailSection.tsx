/*
 * ViajeDetailSection. Presentacional (salvo el aviso de emergencia, que lee la caché).
 *
 * Reconstruido sobre `ViajeSeguimiento` del contrato `bff` (recorte al contrato): la
 * vista del cliente es CURADA (DEC-006). Muestra el recorrido del viaje, el hito actual,
 * el ETA estimado con su marca de obsolescencia, y las incidencias curadas (categoría +
 * estado + marca de tiempo, y el impacto en el ETA si el contrato lo trae), nunca el
 * tipo interno de incidencia.
 *
 * Estructura:
 *   - Encabezado: la ruta de navegación (`Breadcrumb`), el título con el chip de estado
 *     pegado a su derecha, y arriba a la derecha las acciones del cliente: «Cancelar
 *     servicio» y «Activar emergencia». Cada una abre su propio diálogo de confirmación y solo
 *     se pinta cuando el estado del viaje la permite (no hay botones deshabilitados).
 *   - Dos columnas, que se apilan si el contenido no es lo bastante ancho: a la izquierda el
 *     seguimiento (recorrido en cuatro pasos y «Detalles») y a la derecha las incidencias.
 *   - Detalles: lo que la tabla del Historial muestra del viaje (origen, destino, tracto y fecha
 *     del servicio; el id y el estado ya van en el encabezado y las incidencias en su sección) más
 *     el hito actual y el ETA estimado. Los cuatro primeros salen del listado (ver
 *     `useViajeResumen`); el contrato no los trae en el detalle.
 *   - Incidencias: las emergencias van arriba de las incidencias, cada una como una entrada con su
 *     estado («En atención» o «Resuelta») y su fecha y hora de activación. Las que siguen en
 *     atención, primero y en rojo con un parpadeo; las resueltas, en calma. El cliente solo ve
 *     eso de cada caso (ADR 21 §6): ni id, ni notas, ni responsable. No hay notas de emergencia.
 *
 * La conversación del viaje va en el panel de mensajes flotante de la librería (`ConversacionLateral`):
 * una BURBUJA que no ocupa lugar, arriba a la derecha en pantalla ancha y abajo en las demás, que
 * abre el panel como una hoja superpuesta. Si hay mensajes sin leer, la burbuja lo indica. La
 * conversación llega como ranura (`conversacion`) desde la ruta: esta sección no sabe cómo se pinta
 * ni de dónde carga. Ver `features/conversacion/ConversacionLateral.tsx`.
 *
 * Lo que el contrato NO expone en el detalle y por eso no se pinta de él: tipo de servicio, unidad
 * y operador, además de folio, fecha de solicitud y "condiciones activas". Origen, destino, tracto y
 * fecha del servicio sí se muestran, pero vienen del listado (y destino, tracto y fecha son
 * provisionales: contra un `bff` real llegan vacíos y se ve «—»). Ver
 * docs/decisiones/2026-recorte-al-contrato-bff.md.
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
  Section,
  Skeleton,
  Stack,
  Timeline,
  type DescriptionListItem,
} from '@ai27-tech/ui';
import { PageHeader } from '@/components/ui/PageHeader';
import { Reveal } from '@/components/ui/Reveal';
import './ViajeDetailSection.css';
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
import { useViajeResumen } from './useViajeResumen';

/*
 * Entrada de la pantalla, igual que el Historial: los bloques suben de uno en uno (`Reveal`) en vez
 * de aparecer de golpe. Primero el recorrido, luego «Detalles»; en la otra columna, cada entrada
 * de «Incidencias» a su turno. El tope evita que una lista larga tarde en terminar de entrar. Con
 * `prefers-reduced-motion` no hay animación (lo resuelve `Reveal`).
 *
 * La pantalla se pinta entera, con todo lo que necesita ya leído (ver `ViajeDetalle`). Las
 * emergencias cuentan su turno desde cero, aparte de las incidencias, para que no esperen a
 * las demás. Una emergencia que llega más tarde (por el polling) se anima al montarse y las que ya
 * estaban no se vuelven a animar: la clave de cada una es estable.
 */
const ALTO_RECORRIDO = '7.625rem';
const ALTO_INCIDENCIA = '4.25rem';
const RADIO_TARJETA = { borderRadius: 'var(--ui-radius-lg)' } as const;

const ESCALON_MS = 90;
const TOPE_ESCALONES = 5;
const turno = (indice: number): number => Math.min(indice, TOPE_ESCALONES) * ESCALON_MS;

/** Una incidencia curada: en atención se resalta como advertencia; resuelta, en calma. */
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

/**
 * Un caso de emergencia. El cliente solo ve el estado agregado y cuándo se activó: `abierta` y
 * `en_atencion` son ambas «En atención» para él (ADR 21 §6).
 *
 * En atención: alerta roja que parpadea (`animate-emergencia`, ver `globals.css`) para que no
 * pase desapercibida; con movimiento reducido no parpadea y se queda en rojo con su etiqueta.
 * Resuelta: en calma, como una incidencia resuelta.
 */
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

/** Más reciente primero: lo último que pasó es lo primero que se lee. */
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
  // Misma clave de caché que usa `ActivarEmergenciaAccion`: no es una segunda petición.
  const { consulta: emergencias } = useEmergencias(viajeId);
  // Casos de emergencia: en atención primero y, después, resueltos; cada grupo, el más reciente
  // arriba. `abierta` y `en_atencion` son lo mismo de cara al cliente.
  const casos = emergencias.data?.casos ?? [];
  const casosEnAtencion = casos.filter((c) => c.estado !== 'resuelta').sort(masRecientePrimero);
  const casosResueltos = casos.filter((c) => c.estado === 'resuelta').sort(masRecientePrimero);

  const recorrido = hito === undefined ? null : recorridoDelViaje(hito.estado);

  // Origen, destino, tracto y fecha: del listado (el detalle no los trae). Si la lectura falla (o
  // el viaje no aparece), «—», como en la tabla. Aquí ya se leyó: `ViajeDetalle` no pinta esta
  // sección hasta que llegan todas las lecturas.
  const resumen = useViajeResumen(viajeId);
  const dato = resumen.data ?? undefined;

  const datos: DescriptionListItem[] = [
    { label: 'Origen', value: textoOSinDato(dato?.origen) },
    { label: 'Destino', value: textoOSinDato(dato?.destino) },
    { label: 'Tracto', value: textoOSinDato(textoTracto(dato?.tracto)) },
    {
      label: 'Fecha del servicio',
      value: textoOSinDato(
        dato?.fecha_hora_servicio === undefined
          ? undefined
          : formatDateTime(dato.fecha_hora_servicio),
      ),
    },
    // Hito (solo si el contrato trae su etiqueta) y ETA.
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

  // Sin incidencias ni emergencias (activas o resueltas) no hay nada que listar. Solo es cierto si
  // la lista de emergencias ya se leyó (con una emergencia abierta, «Sin incidencias» sería
  // falso): por eso `ViajeDetalle` no pinta esta sección cargada antes de que llegue.
  const sinNovedades = incidencias.length === 0 && casos.length === 0;
  const entradasEmergencia = [...casosEnAtencion, ...casosResueltos];

  return (
    <Stack gap={4} className={CLASE_CONTENEDOR_DETALLE}>
      <PageHeader
        breadcrumb={
          <Breadcrumb items={[historial(estadoHistorial), { label: `Viaje ${viajeId}` }]} />
        }
        title={`Viaje ${viajeId}`}
        // El estado del hito es un token del enum del contrato (ADR 19) junto con el resto de la pantalla, con un fundido.
        titleAdornment={
          hito === undefined ? (
            <Badge dot pill loading loadingWidth="7.2rem" />
          ) : (
            <span className="animate-fade-in motion-reduce:animate-none">
              <EstadoViajeChip estado={hito.estado as EstadoViaje} />
            </span>
          )
        }
        // Cada acción trae su propio diálogo y sus reglas de disponibilidad (estado del viaje).
        {...(viaje !== undefined && hito !== undefined
          ? {
              actions: (
                <>
                  <CancelarServicioAccion viaje={viaje} />
                  <ActivarEmergenciaAccion viajeId={viaje.id} estadoViaje={hito.estado} />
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
            {(cargando || recorrido !== null) && (
              <Reveal inactive={cargando}>
                {recorrido === null ? (
                  <Skeleton variant="rect" height={ALTO_RECORRIDO} style={RADIO_TARJETA} />
                ) : (
                  <Card variant="outlined" padding="lg">
                    <CardBody className="recorrido-viaje">
                      <Timeline
                        aria-label="Progreso del viaje"
                        orientation="horizontal"
                        // Cuatro pasos de 6 rem caben desde 24 rem. El umbral es alto a propósito: ver
                        // `RECORRIDO_VERTICAL_BAJO_PX` (que no cambie de orientación al mover la ventana).
                        minItemWidth="6rem"
                        stackBelow={RECORRIDO_VERTICAL_BAJO_PX}
                        items={recorrido}
                      />
                    </CardBody>
                  </Card>
                )}
              </Reveal>
            )}
            <Reveal inactive={cargando} delay={ESCALON_MS}>
              <Card variant="outlined" padding="lg">
                <CardHeader title="Detalles" />
                <CardBody>
                  <DescriptionList
                    items={datos}
                    loading={cargando}
                    columns={2}
                    orientation="vertical"
                    emptyValue="Sin ETA"
                  />
                </CardBody>
              </Card>
            </Reveal>
          </Stack>
        </Section>

        <Section title="Incidencias" className={CLASE_SECCION_INCIDENCIAS}>
          {/* Sin tarjeta alrededor: cada entrada ya es su propia caja y ocupa todo el ancho de la columna. */}
          {cargando ? (
            <Stack gap={4}>
              <Skeleton variant="rect" height={ALTO_INCIDENCIA} style={RADIO_TARJETA} />
              <Skeleton variant="rect" height={ALTO_INCIDENCIA} style={RADIO_TARJETA} />
            </Stack>
          ) : sinNovedades ? (
            <Reveal>
              <EmptyState size="sm" icon={<CircleCheck />} title="Sin incidencias reportadas." />
            </Reveal>
          ) : (
            <Stack as="ul" gap={4}>
              {/* Las emergencias van primero, las que siguen en atención arriba de todo: es lo más urgente que el cliente debe ver. */}
              {entradasEmergencia.map((caso, i) => (
                <Reveal as="li" key={caso.id} delay={turno(i)}>
                  <EmergenciaItem caso={caso} />
                </Reveal>
              ))}
              {incidencias.map((incidencia, i) => (
                <Reveal as="li" key={`${incidencia.categoria}-${i}`} delay={turno(i)}>
                  <IncidenciaItem incidencia={incidencia} />
                </Reveal>
              ))}
            </Stack>
          )}
        </Section>
      </div>

      {/* `key`: al cambiar de viaje el panel reinicia su estado y cuenta sus propios sin leer. */}
      {!cargando && conversacion !== undefined && (
        <ConversacionLateral key={viajeId} viajeId={viajeId}>
          {conversacion}
        </ConversacionLateral>
      )}

      {/*
        El enlace a "Bitacora" se desconectó con el recorte al contrato: la ruta
        /viajes/$viajeId/bitacora se retiró del enrutado (el contrato bff no define
        la bitácora). El componente se conserva en src/_desconectado/bitacora/.
      */}
    </Stack>
  );
}
