/*
 * ViajeDetailPendiente: el detalle del viaje mientras llega la primera lectura.
 *
 * Reproduce la forma de `ViajeDetailSection` tal como es hoy para que la pantalla no cambie de
 * forma al llegar los datos: encabezado, la columna de «Seguimiento» (recorrido y «Detalles») y
 * la de «Incidencias».
 *
 * Lo que ya se sabe se pinta de verdad y solo lo que falta son barras: la ruta de navegación y
 * el título (salen del `viajeId` de la URL), los títulos de las dos secciones y la tarjeta de
 * «Detalles» con sus seis etiquetas. Así el texto no parpadea y las medidas son las de la
 * pantalla ya cargada, porque son los mismos componentes. Donde va el chip de estado hay una
 * pastilla de barra: siempre hay un chip, aunque aún no se sepa cuál.
 *
 * El panel de la conversación también es parte de la pantalla: en pantallas anchas arranca
 * ABIERTO y le quita 22 rem al contenido, así que el esqueleto lo reserva (con su encabezado real y
 * burbujas de mensaje en barras). Sin eso, al cargar el contenido se encogería de golpe. En
 * pantallas angostas arranca cerrado como un botón flotante que no ocupa lugar, y no se pinta.
 *
 * No se reservan los botones del encabezado: depende del estado del viaje que haya o no (un viaje
 * terminal no tiene ninguno), y una barra que luego desaparece sería peor que un fundido al llegar.
 *
 * Todo lo de la cuadrícula va `aria-hidden` y el conjunto se anuncia como «Cargando…»: así ni los
 * lectores de pantalla ni las pruebas confunden los títulos del esqueleto con las secciones reales.
 */
import { MessageSquare } from 'lucide-react';
import {
  Breadcrumb,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  Section,
  Stack,
  Timeline,
  type DescriptionListItem,
  type TimelineItemData,
} from '@ai27-tech/ui';
import { PanelLateral } from '@/app/shell/PanelLateral';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBreadcrumbLinks } from '@/app/shell/useBreadcrumbLinks';
import { ETIQUETA_AI27 } from '@/features/conversacion/mensajeria';
import { useExpandidoSegunPantalla } from '@/lib/pantallaAngosta';
import { PASOS_VIAJE, type ClavePaso } from './pasosViaje';
import './ViajeDetailSection.css';
import {
  CLASE_CONTENEDOR_DETALLE,
  CLASE_REJILLA_DETALLE,
  RECORRIDO_VERTICAL_BAJO_PX,
} from './detalleLayout';

/**
 * Las etiquetas de «Detalles», en el orden de `ViajeDetailSection`. Mantenerlas iguales es lo que
 * deja la tarjeta con la misma altura antes y después de cargar.
 */
const ETIQUETAS_DETALLES = [
  'Origen',
  'Destino',
  'Tracto',
  'Fecha del servicio',
  'Hito actual',
  'ETA estimado',
] as const;

const DETALLES: DescriptionListItem[] = ETIQUETAS_DETALLES.map((label) => ({
  label,
  value: <Skeleton className="h-5 w-32 rounded-full" />,
}));

/** El contenido del panel mientras carga: tres burbujas y la caja para escribir, como la conversación. */
function PanelEnEspera() {
  return (
    <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex min-h-0 flex-1 flex-col gap-3 py-2">
        <Skeleton className="h-10 w-3/5 self-start rounded-2xl" />
        <Skeleton className="h-14 w-4/5 self-end rounded-2xl" />
        <Skeleton className="h-10 w-1/2 self-start rounded-2xl" />
      </div>
      <Skeleton className="h-[5.5rem] shrink-0 rounded-2xl" />
    </div>
  );
}

/**
 * Los cuatro pasos del recorrido con todos los marcadores pendientes. Los nombres no cambian de un
 * viaje a otro, así que se pintan de verdad; lo que falta por saber es en cuál va el viaje. Es el
 * mismo `Timeline` que la pantalla cargada (no el `loading` de la librería, que dibuja filas de
 * dos líneas y mide 40 px más), así que ocupa lo mismo en horizontal y apilado.
 */
const PASOS_EN_ESPERA: TimelineItemData[] = PASOS_VIAJE.map((nombre) => ({
  id: nombre,
  title: nombre,
  status: 'upcoming',
}));

export function ViajeDetailPendiente({
  viajeId,
  estadoHistorial,
}: {
  readonly viajeId: string;
  readonly estadoHistorial?: ClavePaso | undefined;
}) {
  const { historial } = useBreadcrumbLinks();
  // El panel arranca abierto en pantallas anchas y cerrado en angostas (igual que el real).
  const [panelAbierto] = useExpandidoSegunPantalla();

  return (
    <Stack gap={4} className={CLASE_CONTENEDOR_DETALLE}>
      <PageHeader
        breadcrumb={
          <Breadcrumb items={[historial(estadoHistorial), { label: `Viaje ${viajeId}` }]} />
        }
        title={`Viaje ${viajeId}`}
        titleAdornment={<Skeleton className="h-6 w-28 rounded-full" />}
      />
      <div role="status" aria-label="Cargando el detalle del viaje">
        <div aria-hidden="true" className={CLASE_REJILLA_DETALLE}>
          <Section title="Seguimiento">
            <Stack gap={4}>
              {/* El recorrido: el mismo `Timeline`, con los marcadores aún sin saber en qué paso va. */}
              <Card variant="outlined" padding="lg">
                <CardBody className="recorrido-viaje">
                  <Timeline
                    aria-label="Progreso del viaje"
                    orientation="horizontal"
                    minItemWidth="6rem"
                    stackBelow={RECORRIDO_VERTICAL_BAJO_PX}
                    items={PASOS_EN_ESPERA}
                  />
                </CardBody>
              </Card>
              <Card variant="outlined" padding="lg">
                <CardHeader title="Detalles" />
                <CardBody>
                  <DescriptionList
                    items={DETALLES}
                    columns={2}
                    orientation="vertical"
                    emptyValue="Sin ETA"
                  />
                </CardBody>
              </Card>
            </Stack>
          </Section>
          <Section title="Incidencias">
            {/* Sin tarjeta alrededor: cada entrada es su propia caja. */}
            <Stack gap={4}>
              <Skeleton className="h-[3.9rem] rounded-lg" />
              <Skeleton className="h-[3.9rem] rounded-lg" />
            </Stack>
          </Section>
        </div>
      </div>
      {panelAbierto && (
        // El título es solo el nombre accesible del `<aside>`: distinto de «Conversación» a propósito,
        // para que nada confunda este panel de espera con el real.
        <PanelLateral
          title="Cargando mensajes del viaje"
          heading={ETIQUETA_AI27}
          subtitle={viajeId}
          icon={MessageSquare}
        >
          <PanelEnEspera />
        </PanelLateral>
      )}
    </Stack>
  );
}
