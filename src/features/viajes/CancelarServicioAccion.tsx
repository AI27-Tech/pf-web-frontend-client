/*
 * CancelarServicioAccion — cancelar el servicio o rechazar el asignado, carril cliente
 * (E1-HU-002 / E9-T7, AI27-26).
 *
 * Es UN solo botón en el encabezado del detalle, «Cancelar servicio», más su diálogo de
 * confirmación. Sin tarjeta propia.
 *
 * Detrás hay DOS acciones con DOS desenlaces distintos (E9-T7: «dos acciones distintas con dos
 * desenlaces distintos, no una sola con variantes»), y por eso el diálogo no las funde:
 *   - **Cancelar** (`CANCELADO`): el cliente ya no quiere el servicio, antes de la
 *     salida. Disponible en SOLICITADO, APROBADO, ASIGNADO o APTO_PARA_SALIDA.
 *   - **Rechazar** (`RECHAZADO_POR_CLIENTE`): el cliente no acepta el servicio asignado.
 *     Disponible solo en ASIGNADO o APTO_PARA_SALIDA.
 * Cuando aplican las dos (ASIGNADO, APTO_PARA_SALIDA) el diálogo pide elegir cuál; cuando solo
 * aplica cancelar no hay nada que elegir. Cada elección tiene su texto y su etiqueta de
 * confirmar, para que el cliente sepa cuál ejecuta.
 * PENDIENTE DE REGISTRARSE COMO DEC: el botón único es una instrucción de Product Management;
 * la ficha sigue pidiendo dos acciones y dos estados terminales, así que aquí se conservan
 * los dos desenlaces dentro del diálogo.
 *
 * La disponibilidad se DERIVA del estado que ya trae `ViajeSeguimiento` (`hito.estado`,
 * token del enum del contrato, ADR 19). Si ninguna de las dos acciones aplica en el estado
 * actual (el viaje ya salió o ya finalizó), el botón NO se pinta: no se ofrece nada que
 * falle al pulsar. La máquina de estados real vive en `operacion`: esta guarda de UI es la
 * primera línea, no la única (el servidor puede ganar una carrera y responder 409; se maneja
 * abajo).
 *
 * El motivo (`causa`) es OBLIGATORIO en ambas acciones (DEC-111): el botón de confirmar
 * queda deshabilitado mientras el motivo esté vacío. No dependemos solo del 400 del
 * servidor; la guarda está en la UI, y el 400 se maneja igual por si acaso.
 *
 * Fuera de alcance V1: cancelar/rechazar SOLO cambian de estado. Sin penalizaciones,
 * reembolsos ni flujo de aprobación.
 */

import { useState } from 'react';
import {
  Alert,
  Button,
  Form,
  FormField,
  FormSection,
  Inline,
  Modal,
  Radio,
  Textarea,
} from '@ai27-tech/ui';
import { EstadoViaje, type ViajeSeguimiento } from '@/lib/contracts';
import { isApiError } from '@/lib/api/errors';
import { useTransicionViaje } from './useTransicionViaje';

/** Estados en los que el cliente todavía puede CANCELAR (antes de la salida). */
const ESTADOS_CANCELABLES: readonly string[] = [
  EstadoViaje.Solicitado,
  EstadoViaje.Aprobado,
  EstadoViaje.Asignado,
  EstadoViaje.AptoParaSalida,
];

/** Estados en los que el cliente puede RECHAZAR el servicio asignado. */
const ESTADOS_RECHAZABLES: readonly string[] = [EstadoViaje.Asignado, EstadoViaje.AptoParaSalida];

/** El botón de confirmar vive en el pie del diálogo, fuera del <form>: se asocia por este id. */
const ID_FORMULARIO_MOTIVO = 'form-motivo-transicion';

/** Texto del botón del encabezado y título del diálogo. */
const TITULO = 'Cancelar servicio';

/** La acción que el cliente está confirmando en el diálogo abierto. */
type AccionCliente = 'cancelar' | 'rechazar';

const META: Record<
  AccionCliente,
  {
    readonly aEstado: Extract<EstadoViaje, 'CANCELADO' | 'RECHAZADO_POR_CLIENTE'>;
    /** Opción del diálogo cuando hay que elegir entre las dos. */
    readonly opcion: string;
    readonly descripcion: string;
    readonly etiquetaMotivo: string;
    readonly confirmar: string;
  }
> = {
  cancelar: {
    aEstado: EstadoViaje.Cancelado,
    opcion: 'Cancelar el viaje',
    descripcion:
      'El viaje se cancelará y no se realizará el servicio. Esta acción no se puede deshacer. Cuéntanos el motivo.',
    etiquetaMotivo: 'Motivo de la cancelación',
    // Etiqueta de confirmar DISTINTA del botón que abre el diálogo: así la acción de
    // confirmar es inequívoca (no choca con el disparador) y el cliente sabe qué ejecuta.
    confirmar: 'Confirmar cancelación',
  },
  rechazar: {
    aEstado: EstadoViaje.RechazadoPorCliente,
    opcion: 'Rechazar el servicio asignado',
    descripcion:
      'Rechazarás el servicio que AI27 asignó a este viaje. Esta acción no se puede deshacer. Cuéntanos el motivo.',
    etiquetaMotivo: 'Motivo del rechazo',
    confirmar: 'Confirmar rechazo',
  },
};

export function CancelarServicioAccion({ viaje }: { readonly viaje: ViajeSeguimiento }) {
  const estado = viaje.hito.estado;
  const puedeCancelar = ESTADOS_CANCELABLES.includes(estado);
  const puedeRechazar = ESTADOS_RECHAZABLES.includes(estado);

  const mutacion = useTransicionViaje(viaje.id);

  const [abierto, setAbierto] = useState(false);
  const [accion, setAccion] = useState<AccionCliente>('cancelar');
  const [motivo, setMotivo] = useState('');

  // Ni cancelar ni rechazar aplican: no hay botón. Si el estado cambia con el diálogo abierto
  // se sigue pintando para que se lea su aviso; desaparece al cerrarlo.
  const hayAcciones = puedeCancelar || puedeRechazar;
  if (!hayAcciones && !abierto) return null;

  // Solo se elige cuando las dos aplican; si no, la única acción disponible es cancelar.
  const puedeElegir = puedeCancelar && puedeRechazar;

  function abrir(): void {
    setAccion('cancelar');
    setMotivo('');
    mutacion.reset();
    setAbierto(true);
  }

  function cerrar(): void {
    setAbierto(false);
    setMotivo('');
    mutacion.reset();
  }

  function elegir(cual: AccionCliente): void {
    setAccion(cual);
    // El aviso de un intento anterior era de la otra acción: no se arrastra.
    mutacion.reset();
  }

  function confirmar(): void {
    const causa = motivo.trim();
    // Guarda de la regla `causa` obligatoria (DEC-111): no mandamos sin motivo.
    if (causa === '') return;
    mutacion.mutate({ aEstado: META[accion].aEstado, causa }, { onSuccess: () => cerrar() });
  }

  const meta = META[accion];
  const motivoVacio = motivo.trim() === '';

  // Taxonomía de respuestas del servidor para el mensaje del diálogo (verificado con
  // contrato/servicio): 409 = carrera de la máquina de estados; 400 = motivo/cuerpo
  // inválido; 404 = fuera de alcance (tratado como "no encontrado", no como permiso).
  function mensajeError(): string | null {
    const error = mutacion.error;
    if (!isApiError(error))
      return error === null ? null : 'No pudimos completar la acción. Intenta de nuevo.';
    if (error.status === 409) {
      return 'El viaje cambió de estado mientras confirmabas (quizá ya salió). Cierra este diálogo; la vista se actualizará con el estado más reciente.';
    }
    if (error.status === 400) {
      return 'Falta el motivo o no es válido. Escribe por qué y vuelve a intentar.';
    }
    if (error.status === 404) {
      return 'No encontramos este viaje. Es posible que ya no esté disponible.';
    }
    return 'No pudimos completar la acción. Intenta de nuevo.';
  }

  const error = mensajeError();

  return (
    <>
      {hayAcciones && (
        <Button
          variant="secondary"
          onClick={abrir}
          className="animate-fade-in motion-reduce:animate-none"
        >
          {TITULO}
        </Button>
      )}

      <Modal
        open={abierto}
        onClose={cerrar}
        title={TITULO}
        footer={
          <Inline gap={3} justify="end">
            <Button variant="ghost" onClick={cerrar}>
              No, conservar
            </Button>
            <Button
              type="submit"
              form={ID_FORMULARIO_MOTIVO}
              variant={accion === 'cancelar' ? 'danger' : 'secondary'}
              loading={mutacion.isPending}
              // Refleja la regla `causa` obligatoria del servidor: sin motivo, no se
              // habilita (no dependemos solo del 400).
              disabled={motivoVacio}
            >
              {meta.confirmar}
            </Button>
          </Inline>
        }
      >
        <Form
          id={ID_FORMULARIO_MOTIVO}
          onSubmit={(event) => {
            event.preventDefault();
            confirmar();
          }}
          noValidate
        >
          {puedeElegir && (
            <FormSection title="¿Qué quieres hacer?">
              {(['cancelar', 'rechazar'] as const).map((cual) => (
                <Radio
                  key={cual}
                  name="accion-cliente"
                  value={cual}
                  label={META[cual].opcion}
                  checked={accion === cual}
                  onChange={() => elegir(cual)}
                />
              ))}
            </FormSection>
          )}
          <p>{meta.descripcion}</p>
          <FormField label={meta.etiquetaMotivo}>
            <Textarea
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
              rows={3}
              placeholder="Escribe el motivo"
            />
          </FormField>
          {error !== null && <Alert variant="danger">{error}</Alert>}
        </Form>
      </Modal>
    </>
  );
}
