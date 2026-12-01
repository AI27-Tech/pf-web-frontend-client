/*
 * NuevaSolicitudForm — alta de servicio del portal del cliente (E1-HU-001, E9-T4).
 *
 * Crea una SOLICITUD, no un viaje (tracer.45, ADR 38, DEC-148): el viaje nace después, al
 * aprobarse la solicitud ya cotizada y pagada, con el mismo id. Captura la forma del
 * contrato `CrearSolicitudEntrada`:
 *   { origen, destinos:[{nombre, numero_envio?, ...}], tipo_servicio?,
 *     fecha_hora_servicio?, tracto? }
 * La organización no se envía: la fija el token (el contrato rechaza un `cliente_id`).
 * El `numero_envio` de cada destino es opcional en el contrato y esta pantalla NO lo
 * captura (instrucción de Product Management): ningún destino lo lleva.
 *
 * Disposición: el formulario a la izquierda y, a su derecha, una vista previa en vivo
 * (`SolicitudVistaPrevia`) con el origen, los destinos y el destino final capturados,
 * más el resto de los datos. En pantallas angostas la vista previa queda debajo.
 *
 * Modelo de la ruta: Origen → Destino 1..N → Destino final.
 *   - El DESTINO FINAL es siempre el último punto de la ruta. Es el único campo de destino
 *     obligatorio que no se numera.
 *   - Los DESTINOS (intermedios) son opcionales, van entre el origen y el destino final, y
 *     son los únicos que se numeran (Destino 1, Destino 2, …) según su posición. Se pueden
 *     reordenar arrastrándolos (ver `DestinosIntermedios`).
 *   - Al enviar, `destinos` del contrato lleva los destinos en su orden actual y el destino
 *     final AL ÚLTIMO: `[...destinos, destinoFinal]` (DEC-013: el último destino de la
 *     lista es el que cierra el viaje).
 *
 * Reglas de negocio aplicadas (DEC-010, DEC-020 #1, DEC-017):
 *   - Origen y destino final son TEXTO LIBRE y OBLIGATORIOS. El botón de envío queda
 *     DESHABILITADO mientras falte cualquiera de los dos (o cualquier destino quede
 *     vacío). No dependen de ningún catálogo: `rutas` no es catálogo en V1.
 *   - MÚLTIPLES DESTINOS: el interruptor "Seguimiento con múltiples destinos" va en la
 *     misma fila que la etiqueta del Destino final. Al activarse abre el primer destino
 *     intermedio y permite añadir 1..N uno por uno. Cada destino se puede agregar, quitar
 *     y reordenar; sin destinos el viaje tiene uno solo (el final). No hay tope: ninguna
 *     decisión lo fija.
 *   - Tipo de servicio: el cliente PUEDE elegir entre dos opciones fijas, Local o Foráneo
 *     (instrucción de Product Management, pendiente de registrarse como DEC). Ya no sale
 *     del catálogo `tipos-servicio`: los códigos `local` y `foraneo` los define esta
 *     pantalla y se envían tal cual en `tipo_servicio`. Su obligatoriedad NO está
 *     decidida, así que NO se fuerza en ninguna dirección.
 *   - Fecha y hora del servicio: OBLIGATORIAS. Se capturan en dos campos, Fecha y Hora, y
 *     se envían como UNO solo: `fecha_hora_servicio`, un instante en UTC (RFC 3339). Si
 *     falta cualquiera, o la fecha no es real, el envío queda bloqueado y el motivo se ve
 *     junto al campo (ver `fechaHora.ts`). El portal no valida fechas pasadas: eso lo
 *     decide el servidor, que responde `400` si el servicio queda en el pasado, medido en
 *     `America/Mexico_City` (DEC-148 #66). OJO: E1-HU-001 y DEC-010 #2 siguen diciendo
 *     que son opcionales para el cliente (cotización las fija al cotizar, DEC-148 #38 y
 *     #39); esta obligatoriedad es una instrucción nueva de Product Management,
 *     pendiente de registrarse como DEC.
 *   - El cliente/tenant NO se captura: lo deriva la identidad en el `bff` (DEC-010 #5).
 *
 * BRECHA CONTRACTUAL — escolta: el formulario captura el tipo de escolta (Patrulla o Moto)
 * y, con el interruptor "Agregar sobreescolta", el tipo de la sobreescolta. Hoy
 * `CrearSolicitudEntrada` NO tiene campos para esto, así que se muestran en la vista previa
 * pero NO se envían (no se inventa wire). Cuando el contrato los publique, se agregan a
 * `entrada` en `onSubmit`. Los valores `patrulla`/`moto` coinciden con `tipo` de la unidad
 * del roster (ADR 31). El tipo de escolta es OBLIGATORIO (instrucción de Product
 * Management, pendiente de registrarse como DEC): sin él no se envía, aunque hoy el dato
 * no viaje al backend. La sobreescolta es opcional; si se activa, se exige su tipo (igual
 * que un destino abierto exige su nombre) para no enviar un interruptor encendido sin
 * contenido.
 *
 * No se capturan aquí: el operador (`CrearSolicitudEntrada` no lo modela, hueco heredado de
 * E1-HU-001; lo completa el operador interno en la ficha técnica) y el tracto (el contrato
 * ya lo acepta, opcional, pero esta pantalla no lo pide todavía). Documentos adjuntos:
 * fuera de alcance de esta pantalla.
 *
 * El asistente rico de 4 pasos sigue desconectado en src/_desconectado/solicitud/.
 * Ver docs/decisiones/2026-recorte-al-contrato-bff.md.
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
  Stack,
  Switch,
  TimePicker,
} from '@ai27-tech/ui';
import { CircleCheck, MapPin } from 'lucide-react';
import { crearSolicitud } from '@/lib/api/solicitudes';
import type { CrearSolicitudEntrada } from '@/lib/contracts';
import { isApiError } from '@/lib/api/errors';
import { onCut } from '@/lib/api/sessionCut';
import { DestinosIntermedios } from './DestinosIntermedios';
import { resolverFechaHora } from './fechaHora';
import { moverElemento, nuevoDestinoIntermedio, type DestinoIntermedio } from './ordenDestinos';
import { SolicitudVistaPrevia } from './SolicitudVistaPrevia';

/** Tipo de servicio: dos opciones fijas. El `value` es el código que viaja en `tipo_servicio`. */
type TipoServicio = 'local' | 'foraneo';

const OPCIONES_TIPO_SERVICIO: readonly { readonly value: TipoServicio; readonly label: string }[] =
  [
    { value: 'local', label: 'Local' },
    { value: 'foraneo', label: 'Foráneo' },
  ];

/** Valor del `Select` → tipo de servicio, o '' si no se eligió ninguno. */
function aTipoServicio(valor: string | number): TipoServicio | '' {
  return OPCIONES_TIPO_SERVICIO.find((opcion) => opcion.value === valor)?.value ?? '';
}

/** Tipo de vehículo de la escolta. Coincide con `tipo` de la unidad del roster (ADR 31). */
type TipoEscolta = 'patrulla' | 'moto';

const OPCIONES_ESCOLTA: readonly { readonly value: TipoEscolta; readonly label: string }[] = [
  { value: 'patrulla', label: 'Patrulla' },
  { value: 'moto', label: 'Moto' },
];

/** Valor del `Select` → tipo de escolta, o '' si no se eligió ninguno. */
function aTipoEscolta(valor: string | number): TipoEscolta | '' {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === valor)?.value ?? '';
}

function etiquetaEscolta(tipo: TipoEscolta | ''): string {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === tipo)?.label ?? '';
}

const ICONO_UBICACION = <MapPin aria-hidden="true" className="size-4" />;

/** El botón de envío vive fuera del <form> (bajo la vista previa) y se asocia por este id. */
const ID_FORMULARIO = 'form-nueva-solicitud';

/** Marcador del `Select` sin elección. Lo pinta la librería como opción deshabilitada. */
const SIN_ELEGIR = 'Selecciona un tipo';

export function NuevaSolicitudForm() {
  const navigate = useNavigate();

  const [origen, setOrigen] = useState('');
  // Destinos intermedios, en orden. Vacío = sin ellos (el interruptor va apagado).
  const [paradas, setParadas] = useState<readonly DestinoIntermedio[]>([]);
  // El destino final: siempre existe y siempre es el último punto de la ruta.
  const [destino, setDestino] = useState('');
  const [tipoServicio, setTipoServicio] = useState<TipoServicio | ''>('');
  // Escolta: hoy solo se captura y se muestra; el contrato aún no la acepta (ver cabecera).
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

  // El interruptor está activo exactamente cuando hay al menos un destino intermedio.
  const conParadas = paradas.length > 0;

  function actualizarParada(indice: number, nombre: string): void {
    setParadas((prev) => prev.map((p, i) => (i === indice ? { ...p, nombre } : p)));
  }

  function agregarParada(): void {
    setParadas((prev) => [...prev, nuevoDestinoIntermedio()]);
  }

  function quitarParada(indice: number): void {
    // Al quitar el último destino, la ruta vuelve a ser origen → destino final.
    setParadas((prev) => prev.filter((_, i) => i !== indice));
  }

  function moverParada(desde: number, hasta: number): void {
    setParadas((prev) => moverElemento(prev, desde, hasta));
  }

  function alternarParadas(activo: boolean): void {
    // Activar abre el primer destino; desactivar descarta todos.
    setParadas(activo ? [nuevoDestinoIntermedio()] : []);
  }

  function alternarSobreescolta(activo: boolean): void {
    setConSobreescolta(activo);
    // Apagar el interruptor descarta el tipo elegido.
    if (!activo) setTipoSobreescolta('');
  }

  // Fecha y hora son obligatorias y van juntas: el contrato solo acepta un instante
  // completo (`fecha_hora_servicio`). Si falta una, o la fecha es irreal, no se envía.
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

  // Origen, destino final, todos los destinos, tipo de escolta, fecha y hora completas y,
  // si se pidió sobreescolta, su tipo gobiernan el envío.
  const puedeEnviar =
    origen.trim() !== '' &&
    destino.trim() !== '' &&
    paradas.every((p) => p.nombre.trim() !== '') &&
    tipoEscolta !== '' &&
    fechaHoraCompleta &&
    (!conSobreescolta || tipoSobreescolta !== '');

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    // Anti-doble-clic: mientras una creación está en vuelo, no se reenvía.
    if (pending) return;
    // Cinturón además del botón deshabilitado: si falta origen o destino, no se crea.
    if (!puedeEnviar) return;

    setError(null);
    setPending(true);

    try {
      // Solo los campos del contrato; los opcionales se omiten vacíos. `numero_envio` no se
      // captura: no va en ningún destino.
      // Los destinos van primero, en su orden actual, y el destino final al último.
      // La escolta no se envía: el contrato aún no la modela (ver cabecera).
      // `fecha_hora_servicio` es el instante en UTC (RFC 3339) que arma `resolverFechaHora`.
      // Todo el armado vive dentro del `try` para que ningún fallo deje `pending` activo.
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
    return (
      <Card variant="outlined" padding="lg" className="mx-auto w-full max-w-xl">
        <CardBody>
          <EmptyState
            icon={<CircleCheck />}
            title="Solicitud enviada"
            description={
              <>
                ID de la solicitud: <Badge variant="info">{creado.id}</Badge>. La solicitud entra en
                estado Solicitado. AI27 la revisará y te enviará una cotización.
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
    );
  }

  const etiquetaTipoServicio = OPCIONES_TIPO_SERVICIO.find(
    (opcion) => opcion.value === tipoServicio,
  )?.label;

  return (
    <div className="grid w-full items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Card variant="outlined" padding="lg" className="w-full">
        <CardBody>
          <Form id={ID_FORMULARIO} onSubmit={(event) => void onSubmit(event)} noValidate>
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
                <Card variant="outlined" padding="md">
                  <CardBody className="flex flex-col gap-4">
                    <p className="text-on-surface-variant text-xs">
                      Agrega destinos intermedios entre el origen y el destino final.
                    </p>

                    <DestinosIntermedios
                      destinos={paradas}
                      onActualizar={actualizarParada}
                      onQuitar={quitarParada}
                      onMover={moverParada}
                    />

                    <Button type="button" variant="outline" onClick={agregarParada}>
                      Agregar otro destino
                    </Button>
                  </CardBody>
                </Card>
              )}

              <div className="relative flex flex-col">
                <FormField label="Destino final" required>
                  <Input
                    value={destino}
                    onChange={(event) => setDestino(event.target.value)}
                    placeholder="Ciudad o sitio del destino final"
                    startAdornment={ICONO_UBICACION}
                    required
                  />
                </FormField>
                <div className="pt-2 sm:absolute sm:-top-1 sm:right-0 sm:pt-0">
                  <Switch
                    label="Seguimiento con múltiples destinos"
                    checked={conParadas}
                    onChange={(event) => alternarParadas(event.target.checked)}
                  />
                </div>
              </div>
            </FormSection>

            <FormSection title="Servicio">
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

              <Switch
                label="Agregar sobreescolta"
                checked={conSobreescolta}
                onChange={(event) => alternarSobreescolta(event.target.checked)}
              />
              {conSobreescolta && (
                <FormField label="Tipo de sobreescolta" required>
                  <Select
                    value={tipoSobreescolta}
                    placeholder={SIN_ELEGIR}
                    onChange={(valor) => setTipoSobreescolta(aTipoEscolta(valor))}
                    options={[...OPCIONES_ESCOLTA]}
                  />
                </FormField>
              )}
            </FormSection>

            <FormSection>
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

      {/*
        Columna derecha: la vista previa y, debajo, el botón de envío y su error. El botón
        está fuera del <form> y lo envía por el atributo `form`; la tecla Enter en un campo
        también lo dispara porque es el botón de envío asociado al formulario.
      */}
      <Stack gap={4} className="lg:sticky lg:top-6">
        <SolicitudVistaPrevia
          origen={origen}
          paradas={paradas.map((p) => p.nombre)}
          destino={destino}
          tipoServicio={etiquetaTipoServicio ?? ''}
          tipoEscolta={etiquetaEscolta(tipoEscolta)}
          sobreescolta={conSobreescolta ? etiquetaEscolta(tipoSobreescolta) : 'No'}
          fechaHora={fechaHora.estado === 'valido' ? fechaHora.iso : ''}
        />

        {error !== null && <Alert variant="danger">{error}</Alert>}

        <Button
          type="submit"
          form={ID_FORMULARIO}
          loading={pending}
          disabled={!puedeEnviar}
          fullWidth
        >
          {pending ? 'Enviando' : 'Solicitar servicio'}
        </Button>
      </Stack>
    </div>
  );
}
