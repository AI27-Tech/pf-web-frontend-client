/*
 * CancelarRechazarPanel — cancelar un viaje, carril cliente (E1-HU-002 / E9-T7, AI27-26).
 *
 * El nombre del componente se conserva por compatibilidad con sus importadores y pruebas,
 * pero desde tracer.45 solo hay UNA acción: **cancelar** (`CANCELADO_POR_CLIENTE`). El
 * cliente ya no puede rechazar el servicio asignado: un viaje solo existe si el cliente ya
 * aceptó y pagó la cotización (DEC-148 #14, E1-HU-002 escenario 7). Rechazar la cotización
 * es una acción de la solicitud, no del viaje (E10-HU-036).
 *
 * La disponibilidad se DERIVA del estado que ya trae `ViajeSeguimiento` (`hito.estado`,
 * token del enum del contrato, ADR 19): se puede cancelar en APROBADO, ASIGNADO o
 * APTO_PARA_SALIDA. Si la acción no aplica en el estado actual (el viaje ya salió o ya
 * finalizó), la tarjeta NO se pinta: no se ofrece nada que falle al pulsar. La máquina de
 * estados real vive en `operacion`: esta guarda de UI es la primera línea, no la única
 * (el servidor puede ganar una carrera y responder 409; se maneja abajo).
 *
 * El motivo (`causa`) es OBLIGATORIO (DEC-111): el botón de confirmar queda deshabilitado
 * mientras el motivo esté vacío. No dependemos solo del 400 del servidor; la guarda está en
 * la UI, y el 400 se maneja igual por si acaso.
 *
 * PENDIENTE (E1-HU-002): el aviso de la penalización del 50% cuando el viaje nació de una
 * solicitud pagada (`ViajeSeguimiento.cancelacion_con_penalizacion`, DEC-148 #6 y #14) y su
 * confirmación tras cancelar. Este panel todavía no lee ese campo.
 */

import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Form,
  FormField,
  Inline,
  Modal,
  Textarea,
} from '@ai27-tech/ui';
import { EstadoViaje, type ViajeSeguimiento } from '@/lib/contracts';
import { isApiError } from '@/lib/api/errors';
import { useTransicionViaje } from './useTransicionViaje';

/** Estados en los que el cliente todavía puede CANCELAR (antes de la salida). */
const ESTADOS_CANCELABLES: readonly string[] = [
  EstadoViaje.Aprobado,
  EstadoViaje.Asignado,
  EstadoViaje.AptoParaSalida,
];

/** El botón de confirmar vive en el pie del diálogo, fuera del <form>: se asocia por este id. */
const ID_FORMULARIO_MOTIVO = 'form-motivo-transicion';

const META = {
  aEstado: EstadoViaje.CanceladoPorCliente,
  tituloBoton: 'Cancelar viaje',
  tituloDialogo: 'Cancelar el viaje',
  descripcion:
    'El viaje se cancelará y no se realizará el servicio. Esta acción no se puede deshacer. Cuéntanos el motivo.',
  etiquetaMotivo: 'Motivo de la cancelación',
  // Etiqueta de confirmar DISTINTA del botón que abre el diálogo: así la acción de
  // confirmar es inequívoca (no choca con el disparador) y el cliente sabe qué ejecuta.
  confirmar: 'Confirmar cancelación',
} as const;

export function CancelarRechazarPanel({ viaje }: { readonly viaje: ViajeSeguimiento }) {
  const estado = viaje.hito.estado;
  const puedeCancelar = ESTADOS_CANCELABLES.includes(estado);

  const mutacion = useTransicionViaje(viaje.id);

  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');

  // La cancelación no aplica (el viaje ya salió o ya terminó). Si el estado cambia con el
  // diálogo abierto, el diálogo se sigue pintando para que se lea su aviso.
  if (!puedeCancelar && !abierto) return null;

  function abrir(): void {
    setAbierto(true);
    setMotivo('');
    mutacion.reset();
  }

  function cerrar(): void {
    setAbierto(false);
    setMotivo('');
    mutacion.reset();
  }

  function confirmar(): void {
    const causa = motivo.trim();
    // Guarda de la regla `causa` obligatoria (DEC-111): no mandamos sin motivo.
    if (causa === '') return;
    mutacion.mutate({ aEstado: META.aEstado, causa }, { onSuccess: () => cerrar() });
  }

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
      {puedeCancelar && (
        <Card variant="outlined" padding="lg">
          <CardHeader
            title="Cancelación"
            subtitle="Puedes cancelar el viaje mientras no haya salido."
          />
          <CardBody>
            <Inline gap={3} wrap>
              <Button variant="danger" onClick={abrir}>
                {META.tituloBoton}
              </Button>
            </Inline>
          </CardBody>
        </Card>
      )}

      <Modal
        open={abierto}
        onClose={cerrar}
        title={META.tituloDialogo}
        footer={
          <Inline gap={3} justify="end">
            <Button variant="ghost" onClick={cerrar}>
              No, conservar
            </Button>
            <Button
              type="submit"
              form={ID_FORMULARIO_MOTIVO}
              variant="danger"
              loading={mutacion.isPending}
              // Refleja la regla `causa` obligatoria del servidor: sin motivo, no se
              // habilita (no dependemos solo del 400).
              disabled={motivoVacio}
            >
              {META.confirmar}
            </Button>
          </Inline>
        }
      >
        {abierto && (
          <Form
            id={ID_FORMULARIO_MOTIVO}
            onSubmit={(event) => {
              event.preventDefault();
              confirmar();
            }}
            noValidate
          >
            <p>{META.descripcion}</p>
            <FormField label={META.etiquetaMotivo}>
              <Textarea
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                rows={3}
                placeholder="Escribe el motivo"
              />
            </FormField>
            {error !== null && <Alert variant="danger">{error}</Alert>}
          </Form>
        )}
      </Modal>
    </>
  );
}
