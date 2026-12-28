/*
 * Alta de solicitud del cliente (E1-HU-001, ADR 38). Reglas:
 *   - Origen y destino final son texto libre y obligatorios (DEC-010 #1, DEC-020 #1).
 *   - El último destino de la lista cierra el viaje (DEC-013).
 *   - El cliente no se captura: lo deriva el `bff` del token (DEC-010 #5).
 *   - El servidor rechaza una fecha pasada, medida en America/Mexico_City (DEC-148 #66).
 *
 *   - Tipo de escolta y tipo de sobreescolta son opcionales, incluso con la sobreescolta
 *     encendida (DEC-167 #1 y #3). Fecha y hora también (DEC-148 #38, DEC-010 #2): vacías son
 *     válidas; si se captura solo una de las dos, o una fecha inválida, no se envía.
 *
 * BRECHA B6: la escolta se captura y se muestra en la vista previa, pero `CrearSolicitudEntrada`
 * no la acepta, así que NO se envía. Moto está oculta de los selectores hasta que exista la
 * regla de zona (DEC-167 #10 a #12).
 */

import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  DateInput,
  EmptyState,
  Form,
  FormField,
  FormRow,
  FormSection,
  Inline,
  Input,
  Select,
  SortableFieldList,
  Stack,
  Switch,
  TimePicker,
} from '@ai27-tech/ui';
import { CircleCheck, MapPin } from 'lucide-react';
import { crearSolicitud } from '@/lib/api/solicitudes';
import type { CrearSolicitudEntrada } from '@/lib/contracts';
import { isApiError } from '@/lib/api/errors';
import { useCapturaPendiente } from '@/lib/capturaPendiente';
import { resolverFechaHora } from './fechaHora';
import { moverElemento, nuevoDestinoIntermedio, type DestinoIntermedio } from './ordenDestinos';
import { SolicitudVistaPrevia } from './SolicitudVistaPrevia';
import { revelar } from '@/lib/revelar';

type TipoServicio = 'local' | 'foraneo';

const OPCIONES_TIPO_SERVICIO: readonly { readonly value: TipoServicio; readonly label: string }[] =
  [
    { value: 'local', label: 'Local' },
    { value: 'foraneo', label: 'Foráneo' },
  ];

function aTipoServicio(valor: string | number): TipoServicio | '' {
  return OPCIONES_TIPO_SERVICIO.find((opcion) => opcion.value === valor)?.value ?? '';
}

type TipoEscolta = 'patrulla' | 'moto';

const OPCIONES_ESCOLTA = (
  [
    { value: 'patrulla', label: 'Patrulla' },
    { value: 'moto', label: 'Moto' },
  ] as const
)
  // shortcut: moto oculta hasta que se entregue la lista de ciudades (DEC-167 #10)
  .filter((opcion) => opcion.value !== 'moto');

function aTipoEscolta(valor: string | number): TipoEscolta | '' {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === valor)?.value ?? '';
}

function etiquetaEscolta(tipo: TipoEscolta | ''): string {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === tipo)?.label ?? '';
}

const ICONO_UBICACION = <MapPin aria-hidden="true" className="size-4" />;

const ID_FORMULARIO = 'form-nueva-solicitud';

const SIN_ELEGIR = 'Selecciona un tipo';

/** Id de la indicación de lo que falta. */
const ID_FALTANTES = 'solicitud-faltantes';

export function NuevaSolicitudForm({ cargando = false }: { readonly cargando?: boolean }) {
  const navigate = useNavigate();

  const [origen, setOrigen] = useState('');
  const [paradas, setParadas] = useState<readonly DestinoIntermedio[]>([]);
  const [destino, setDestino] = useState('');
  const [tipoServicio, setTipoServicio] = useState<TipoServicio | ''>('');
  const [tipoEscolta, setTipoEscolta] = useState<TipoEscolta | ''>('');
  const [conSobreescolta, setConSobreescolta] = useState(false);
  const [tipoSobreescolta, setTipoSobreescolta] = useState<TipoEscolta | ''>('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [creado, setCreado] = useState<{ id: string } | null>(null);
  // Con datos sin enviar se pide confirmar al salir y el login avisa si la sesión se corta.
  useCapturaPendiente(
    creado === null &&
      (origen !== '' ||
        destino !== '' ||
        paradas.length > 0 ||
        tipoServicio !== '' ||
        tipoEscolta !== '' ||
        conSobreescolta ||
        fecha !== '' ||
        hora !== ''),
  );

  const conParadas = paradas.length > 0;

  const itemsParadas = paradas.map((parada, indice) => ({
    id: parada.id,
    label: `Destino ${indice + 1}`,
    required: true,
    nombre: parada.nombre,
  }));

  function actualizarParada(indice: number, nombre: string): void {
    setParadas((prev) => prev.map((p, i) => (i === indice ? { ...p, nombre } : p)));
  }

  function agregarParada(): void {
    setParadas((prev) => [...prev, nuevoDestinoIntermedio()]);
  }

  function quitarParada(indice: number): void {
    setParadas((prev) => prev.filter((_, i) => i !== indice));
  }

  function moverParada(desde: number, hasta: number): void {
    setParadas((prev) => moverElemento(prev, desde, hasta));
  }

  function alternarParadas(activo: boolean): void {
    setParadas(activo ? [nuevoDestinoIntermedio()] : []);
  }

  function alternarSobreescolta(activo: boolean): void {
    setConSobreescolta(activo);
    if (!activo) setTipoSobreescolta('');
  }

  const fechaHora = resolverFechaHora(fecha, hora);
  const errorFecha =
    fechaHora.estado === 'invalido'
      ? 'Escribe una fecha válida.'
      : fechaHora.estado === 'incompleto' && fechaHora.falta === 'fecha'
        ? 'Indica también la fecha.'
        : undefined;
  const errorHora =
    fechaHora.estado === 'incompleto' && fechaHora.falta === 'hora'
      ? 'Indica también la hora.'
      : undefined;
  // Vacío es válido (DEC-148 #38); solo bloquean la fecha o la hora a medias.
  const fechaHoraAceptable = fechaHora.estado === 'valido' || fechaHora.estado === 'vacio';

  const puedeEnviar =
    origen.trim() !== '' &&
    destino.trim() !== '' &&
    paradas.every((p) => p.nombre.trim() !== '') &&
    fechaHoraAceptable;

  const faltantes: string[] = [
    ...(origen.trim() === '' ? ['Escribe el origen'] : []),
    ...paradas.flatMap((parada, indice) =>
      parada.nombre.trim() === '' ? [`Escribe el destino ${indice + 1}`] : [],
    ),
    ...(destino.trim() === '' ? ['Escribe el destino'] : []),
    ...(errorFecha !== undefined ? [errorFecha] : []),
    ...(errorHora !== undefined ? [errorHora] : []),
  ];
  const mostrarFaltantes = faltantes.length > 0 && !cargando;

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;
    if (!puedeEnviar) return;

    setError(null);
    setPending(true);

    try {
      // Destinos intermedios primero y el destino final al último (DEC-013).
      const entrada: CrearSolicitudEntrada = {
        origen: origen.trim(),
        destinos: [...paradas.map((p) => p.nombre), destino].map((nombre) => ({
          nombre: nombre.trim(),
        })),
        ...(tipoServicio !== '' ? { tipo_servicio: tipoServicio } : {}),
        ...(fechaHora.estado === 'valido' ? { fecha_hora_servicio: fechaHora.iso } : {}),
      };

      const solicitud = await crearSolicitud(entrada);
      setCreado({ id: solicitud.id });
    } catch (cause) {
      if (isApiError(cause) && cause.esDegradacion) {
        setError('El servicio no responde. Intenta de nuevo en un momento.');
      } else {
        setError('No pudimos crear la solicitud. Revisa los datos e intenta de nuevo.');
      }
    } finally {
      setPending(false);
    }
  }

  function reiniciar(): void {
    setCreado(null);
    setOrigen('');
    setParadas([]);
    setDestino('');
    setTipoServicio('');
    setTipoEscolta('');
    setConSobreescolta(false);
    setTipoSobreescolta('');
    setFecha('');
    setHora('');
    setError(null);
  }

  if (creado !== null) {
    /*
     * Lo creado es una solicitud, no un viaje: el viaje nace solo al aprobarse (ADR 39) y
     * `/viajes/{id}` respondería 404. Por eso no hay enlace al detalle; el seguimiento está en
     * el historial.
     */
    return (
      <div className="mx-auto w-full max-w-xl" role="status" {...revelar()}>
        <Card variant="outlined" padding="lg" className="w-full">
          <CardBody>
            <EmptyState
              icon={<CircleCheck />}
              title="Solicitud enviada"
              description={
                <>
                  ID de la solicitud: <Badge variant="info">{creado.id}</Badge>. La solicitud entra
                  en estado Solicitado. AI27 la revisará y te enviará una cotización.
                </>
              }
              action={
                <Inline gap={3} justify="center" wrap>
                  <Button variant="primary" onClick={() => void navigate({ to: '/viajes' })}>
                    Ver mis viajes
                  </Button>
                  <Button variant="secondary" onClick={reiniciar}>
                    Nueva solicitud
                  </Button>
                </Inline>
              }
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const etiquetaTipoServicio = OPCIONES_TIPO_SERVICIO.find(
    (opcion) => opcion.value === tipoServicio,
  )?.label;

  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <Card variant="outlined" padding="lg" className="w-full">
          <CardBody {...revelar(!cargando)}>
            <Form
              id={ID_FORMULARIO}
              size="lg"
              loading={cargando}
              onSubmit={(event) => void onSubmit(event)}
              noValidate
            >
              <FormSection title="Ruta">
                <FormField label="Origen" required>
                  <Input
                    value={origen}
                    onChange={(event) => setOrigen(event.target.value)}
                    placeholder="Ciudad o sitio de origen"
                    startAdornment={ICONO_UBICACION}
                    required
                  />
                </FormField>

                {conParadas && (
                  <Stack gap={3}>
                    <p className="text-on-surface-variant m-0 text-xs">
                      Agrega destinos intermedios entre el origen y el destino final.
                    </p>
                    <SortableFieldList
                      aria-label="Destinos intermedios"
                      items={itemsParadas}
                      onReorder={(_, cambio) => moverParada(cambio.from, cambio.to)}
                      slotLabel={(indice) => `Destino ${indice + 1}`}
                      renderField={(item, indice) => (
                        <Input
                          aria-label={item.label}
                          value={item.nombre}
                          onChange={(event) => actualizarParada(indice, event.target.value)}
                          placeholder="Ciudad o sitio del destino"
                          startAdornment={ICONO_UBICACION}
                          required
                        />
                      )}
                      onRemove={(item) =>
                        quitarParada(paradas.findIndex((parada) => parada.id === item.id))
                      }
                      onAdd={agregarParada}
                      addLabel="Agregar otro destino"
                    />
                  </Stack>
                )}

                <FormField
                  label="Destino final"
                  required
                  labelEnd={
                    <Switch
                      label="Seguimiento con múltiples destinos"
                      size="sm"
                      checked={conParadas}
                      disabled={cargando}
                      onChange={(event) => alternarParadas(event.target.checked)}
                    />
                  }
                >
                  <Input
                    value={destino}
                    onChange={(event) => setDestino(event.target.value)}
                    placeholder="Ciudad o sitio del destino final"
                    startAdornment={ICONO_UBICACION}
                    required
                  />
                </FormField>
              </FormSection>

              <FormSection title="Servicio">
                <FormRow columns={2}>
                  <FormField label="Tipo de servicio">
                    <Select
                      value={tipoServicio}
                      placeholder={SIN_ELEGIR}
                      onChange={(valor) => setTipoServicio(aTipoServicio(valor))}
                      options={[...OPCIONES_TIPO_SERVICIO]}
                    />
                  </FormField>
                  <FormField label="Tipo de escolta">
                    <Select
                      value={tipoEscolta}
                      placeholder={SIN_ELEGIR}
                      onChange={(valor) => setTipoEscolta(aTipoEscolta(valor))}
                      options={[...OPCIONES_ESCOLTA]}
                    />
                  </FormField>
                </FormRow>

                <Switch
                  label="Agregar sobreescolta"
                  size="sm"
                  checked={conSobreescolta}
                  disabled={cargando}
                  onChange={(event) => alternarSobreescolta(event.target.checked)}
                />
                {conSobreescolta && (
                  <FormRow columns={2}>
                    <FormField label="Tipo de sobreescolta">
                      <Select
                        value={tipoSobreescolta}
                        placeholder={SIN_ELEGIR}
                        onChange={(valor) => setTipoSobreescolta(aTipoEscolta(valor))}
                        options={[...OPCIONES_ESCOLTA]}
                      />
                    </FormField>
                  </FormRow>
                )}
              </FormSection>

              <FormSection title="Fecha y hora">
                <FormRow columns={2}>
                  <FormField label="Fecha del servicio" error={errorFecha}>
                    <DateInput value={fecha} onChange={setFecha} displayFormat="AAAA Mmm DD" />
                  </FormField>
                  <FormField label="Hora del servicio" error={errorHora}>
                    <TimePicker value={hora} onChange={setHora} format="12h" />
                  </FormField>
                </FormRow>
              </FormSection>
            </Form>
          </CardBody>
        </Card>
      </div>

      <div className="lg:sticky lg:top-6">
        <Stack gap={4}>
          <SolicitudVistaPrevia
            origen={origen}
            paradas={paradas.map((p) => p.nombre)}
            destino={destino}
            tipoServicio={etiquetaTipoServicio ?? ''}
            tipoEscolta={etiquetaEscolta(tipoEscolta)}
            sobreescolta={conSobreescolta ? etiquetaEscolta(tipoSobreescolta) : 'No'}
            fechaHora={fechaHora.estado === 'valido' ? fechaHora.iso : ''}
            cargando={cargando}
          />

          {error !== null && <Alert variant="danger">{error}</Alert>}

          {mostrarFaltantes && (
            <ul id={ID_FALTANTES} className="text-on-surface-variant m-0 list-none p-0 text-sm">
              {faltantes.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ul>
          )}

          <Button
            type="submit"
            form={ID_FORMULARIO}
            loading={pending}
            disabled={!puedeEnviar || cargando}
            aria-describedby={mostrarFaltantes ? ID_FALTANTES : undefined}
            fullWidth
          >
            {pending ? 'Enviando' : 'Solicitar servicio'}
          </Button>
        </Stack>
      </div>
    </div>
  );
}
