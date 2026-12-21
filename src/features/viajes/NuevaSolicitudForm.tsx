/*
 * Alta de solicitud del cliente (E1-HU-001, ADR 38). Reglas:
 *   - Origen y destino final son texto libre y obligatorios (DEC-010 #1, DEC-020 #1).
 *   - El último destino de la lista cierra el viaje (DEC-013).
 *   - El cliente no se captura: lo deriva el `bff` del token (DEC-010 #5).
 *   - El servidor rechaza una fecha pasada, medida en America/Mexico_City (DEC-148 #66).
 *
 * Instrucciones de Product Management pendientes de registrarse como DEC: tipo de servicio
 * Local/Foráneo, y tipo de escolta y fecha y hora obligatorios (E1-HU-001 y DEC-010 #2 aún dicen
 * que la fecha es opcional). BRECHA B6: la escolta se captura y se muestra, pero
 * `CrearSolicitudEntrada` no la acepta, así que no se envía.
 */

import { useEffect, useState, type FormEvent } from 'react';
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
import { Car, CircleCheck, MapPin, CalendarCheck, ShieldCheck } from 'lucide-react';
import { crearSolicitud } from '@/lib/api/solicitudes';
import type { CrearSolicitudEntrada } from '@/lib/contracts';
import { isApiError } from '@/lib/api/errors';
import { onCut } from '@/lib/api/sessionCut';
import { resolverFechaHora } from './fechaHora';
import { moverElemento, nuevoDestinoIntermedio, type DestinoIntermedio } from './ordenDestinos';
import imagenSuburban from '@/app/assets/cars/suburban.avif';
import imagenTahoe from '@/app/assets/cars/tahoe.avif';
import { ContadorCampo } from './ContadorCampo';
import { GrupoTarjetas, type OpcionTarjeta } from './GrupoTarjetas';
import { PrecioServicio } from './PrecioServicio';
import { SelectorServicio } from './SelectorServicio';
import {
  calcularPrecio,
  OPCIONES_NIVEL_BLINDAJE,
  OPCIONES_VEHICULO,
  type NivelBlindaje,
  type VehiculoBlindado,
  type ZonaServicio,
} from './tarifasBlindados';
import { SolicitudVistaPrevia } from './SolicitudVistaPrevia';
import { revelar } from '@/lib/revelar';

/*
 * Servicio que se solicita. Por ahora los dos comparten el mismo formulario y el valor no viaja en
 * el envío: `CrearSolicitudEntrada` no lo acepta (brecha contractual por reportar). PPE es el
 * servicio principal. Ver la tarjeta «Propuesta: formulario de Pago por evento (PPE)».
 */
type ServicioSolicitado = 'ppe' | 'escolta_blindada';

const ICONO_PPE = <CalendarCheck aria-hidden="true" className="size-4" />;
const ICONO_ESCOLTA_BLINDADA = <ShieldCheck aria-hidden="true" className="size-4" />;

const OPCIONES_SERVICIO = [
  { value: 'ppe', label: 'PPE', icon: ICONO_PPE },
  { value: 'escolta_blindada', label: 'Escolta blindada', icon: ICONO_ESCOLTA_BLINDADA },
] as const;

type TipoServicio = 'local' | 'foraneo';

const OPCIONES_TIPO_SERVICIO: readonly { readonly value: TipoServicio; readonly label: string }[] =
  [
    { value: 'local', label: 'Local' },
    { value: 'foraneo', label: 'Foráneo' },
  ];

/** La tarifa de la tabla se llama «ciudad» para Local y «carretera» para Foráneo. */
function zonaDeTarifa(tipo: TipoServicio | ''): ZonaServicio | '' {
  if (tipo === 'local') return 'ciudad';
  if (tipo === 'foraneo') return 'carretera';
  return '';
}

function aTipoServicio(valor: string | number): TipoServicio | '' {
  return OPCIONES_TIPO_SERVICIO.find((opcion) => opcion.value === valor)?.value ?? '';
}

type TipoEscolta = 'patrulla' | 'moto';

const OPCIONES_ESCOLTA: readonly { readonly value: TipoEscolta; readonly label: string }[] = [
  { value: 'patrulla', label: 'Patrulla' },
  { value: 'moto', label: 'Moto' },
];

function aTipoEscolta(valor: string | number): TipoEscolta | '' {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === valor)?.value ?? '';
}

function etiquetaEscolta(tipo: TipoEscolta | ''): string {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === tipo)?.label ?? '';
}

const ICONO_UBICACION = <MapPin aria-hidden="true" className="size-4" />;

const ID_FORMULARIO = 'form-nueva-solicitud';

const ICONO_TARJETA = 'size-6';

const TARJETAS_VEHICULO: readonly OpcionTarjeta<VehiculoBlindado>[] = OPCIONES_VEHICULO.map(
  (opcion) => ({
    ...opcion,
    icon: <Car aria-hidden="true" className={ICONO_TARJETA} />,
    imagen: opcion.value === 'tahoe' ? imagenTahoe : imagenSuburban,
  }),
);

function aOpcion<V extends string>(
  opciones: readonly { readonly value: V }[],
  valor: string | number,
): V | '' {
  return opciones.find((opcion) => opcion.value === valor)?.value ?? '';
}

const SIN_ELEGIR = 'Selecciona un tipo';

export function NuevaSolicitudForm({ cargando = false }: { readonly cargando?: boolean }) {
  const navigate = useNavigate();

  const [servicio, setServicio] = useState<ServicioSolicitado>('ppe');
  const [vehiculo, setVehiculo] = useState<VehiculoBlindado | ''>('');
  const [nivelBlindaje, setNivelBlindaje] = useState<NivelBlindaje | ''>('');
  const [horasExtra, setHorasExtra] = useState(0);
  const [personalArmado, setPersonalArmado] = useState(0);
  const [pasajeros, setPasajeros] = useState(1);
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
  const [avisoSesionFinalizada, setAvisoSesionFinalizada] = useState(false);

  useEffect(() => onCut(() => setAvisoSesionFinalizada(true)), []);

  const conParadas = paradas.length > 0;
  const esBlindada = servicio === 'escolta_blindada';
  const precio = esBlindada
    ? calcularPrecio(
        vehiculo,
        nivelBlindaje,
        zonaDeTarifa(tipoServicio),
        horasExtra,
        personalArmado,
      )
    : null;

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
  const fechaHoraCompleta = fechaHora.estado === 'valido';

  const puedeEnviar =
    origen.trim() !== '' &&
    destino.trim() !== '' &&
    paradas.every((p) => p.nombre.trim() !== '') &&
    (esBlindada || tipoEscolta !== '') &&
    fechaHoraCompleta &&
    (esBlindada || !conSobreescolta || tipoSobreescolta !== '');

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
    setVehiculo('');
    setNivelBlindaje('');
    setHorasExtra(0);
    setPersonalArmado(0);
    setPasajeros(1);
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
      <div className="flex justify-center lg:col-start-1 lg:row-start-1">
        <SelectorServicio
          aria-label="Servicio que solicitas"
          value={servicio}
          onChange={setServicio}
          disabled={cargando}
          options={OPCIONES_SERVICIO}
        />
      </div>
      <div className="lg:col-start-1 lg:row-start-2">
        <Card variant="outlined" padding="lg" className="w-full">
          {/*
           * `key` reinicia el cuerpo al cambiar de servicio, así el contenido vuelve a entrar con
           * la misma animación de la carga. Lo capturado vive en este componente y no se pierde.
           */}
          <CardBody key={servicio} {...revelar(!cargando)}>
            <Form
              id={ID_FORMULARIO}
              size="lg"
              loading={cargando}
              onSubmit={(event) => void onSubmit(event)}
              noValidate
            >
              {avisoSesionFinalizada && (
                <Alert variant="warning">
                  Tu sesión finalizó. La información capturada no se envió.
                </Alert>
              )}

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
                      label={
                        esBlindada ? 'Múltiples destinos' : 'Seguimiento con múltiples destinos'
                      }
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
                {!esBlindada && (
                  <FormRow columns={2}>
                    <FormField label="Tipo de servicio">
                      <Select
                        value={tipoServicio}
                        placeholder={SIN_ELEGIR}
                        onChange={(valor) => setTipoServicio(aTipoServicio(valor))}
                        options={[...OPCIONES_TIPO_SERVICIO]}
                      />
                    </FormField>
                    <FormField label="Tipo de escolta" required>
                      <Select
                        value={tipoEscolta}
                        placeholder={SIN_ELEGIR}
                        onChange={(valor) => setTipoEscolta(aTipoEscolta(valor))}
                        options={[...OPCIONES_ESCOLTA]}
                      />
                    </FormField>
                  </FormRow>
                )}

                {esBlindada && (
                  <>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch sm:justify-start">
                      <GrupoTarjetas
                        legend="Vehículo"
                        value={vehiculo}
                        onChange={setVehiculo}
                        options={TARJETAS_VEHICULO}
                      />
                      <div className="sm:w-44 sm:shrink-0">
                        <ContadorCampo
                          label="Número de pasajeros"
                          value={pasajeros}
                          onChange={setPasajeros}
                          min={1}
                          vertical
                          disabled={cargando || vehiculo === ''}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      <FormRow columns={2}>
                        <FormField label="Nivel de blindaje">
                          <Select
                            value={nivelBlindaje}
                            placeholder={SIN_ELEGIR}
                            onChange={(valor) =>
                              setNivelBlindaje(aOpcion(OPCIONES_NIVEL_BLINDAJE, valor))
                            }
                            options={[...OPCIONES_NIVEL_BLINDAJE]}
                          />
                        </FormField>
                        <FormField label="Tipo de servicio">
                          <Select
                            value={tipoServicio}
                            placeholder={SIN_ELEGIR}
                            onChange={(valor) => setTipoServicio(aTipoServicio(valor))}
                            options={[...OPCIONES_TIPO_SERVICIO]}
                          />
                        </FormField>
                      </FormRow>
                      <Stack gap={2}>
                        <p className="text-on-surface-variant m-0 text-xs font-medium tracking-wide uppercase">
                          Extras
                        </p>
                        <FormRow columns={2}>
                          <ContadorCampo
                            label="Horas extra"
                            value={horasExtra}
                            onChange={setHorasExtra}
                            disabled={cargando}
                          />
                          <ContadorCampo
                            label="Personal armado"
                            value={personalArmado}
                            onChange={setPersonalArmado}
                            disabled={cargando}
                          />
                        </FormRow>
                      </Stack>
                    </div>
                  </>
                )}

                {!esBlindada && (
                  <>
                    <Switch
                      label="Agregar sobreescolta"
                      size="sm"
                      checked={conSobreescolta}
                      disabled={cargando}
                      onChange={(event) => alternarSobreescolta(event.target.checked)}
                    />
                    {conSobreescolta && (
                      <FormRow columns={2}>
                        <FormField label="Tipo de sobreescolta" required>
                          <Select
                            value={tipoSobreescolta}
                            placeholder={SIN_ELEGIR}
                            onChange={(valor) => setTipoSobreescolta(aTipoEscolta(valor))}
                            options={[...OPCIONES_ESCOLTA]}
                          />
                        </FormField>
                      </FormRow>
                    )}
                  </>
                )}
              </FormSection>

              <FormSection title="Fecha y hora">
                <FormRow columns={2}>
                  <FormField label="Fecha del servicio" error={errorFecha} required>
                    <DateInput value={fecha} onChange={setFecha} displayFormat="AAAA Mmm DD" />
                  </FormField>
                  <FormField label="Hora del servicio" error={errorHora} required>
                    <TimePicker value={hora} onChange={setHora} format="12h" />
                  </FormField>
                </FormRow>
              </FormSection>
            </Form>
          </CardBody>
        </Card>
      </div>

      <div className="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-2">
        <Stack gap={4}>
          <SolicitudVistaPrevia
            mostrarTipos={!esBlindada}
            origen={origen}
            paradas={paradas.map((p) => p.nombre)}
            destino={destino}
            tipoServicio={etiquetaTipoServicio ?? ''}
            tipoEscolta={etiquetaEscolta(tipoEscolta)}
            sobreescolta={conSobreescolta ? etiquetaEscolta(tipoSobreescolta) : 'No'}
            fechaHora={fechaHora.estado === 'valido' ? fechaHora.iso : ''}
            cargando={cargando}
          />

          {esBlindada && <PrecioServicio precio={precio} />}

          {error !== null && <Alert variant="danger">{error}</Alert>}

          <Button
            type="submit"
            form={ID_FORMULARIO}
            loading={pending}
            disabled={!puedeEnviar || cargando}
            fullWidth
          >
            {pending ? 'Enviando' : 'Solicitar servicio'}
          </Button>
        </Stack>
      </div>
    </div>
  );
}
