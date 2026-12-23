/*
 * Cancelar un viaje (E1-HU-002 / E9-T7). Desde tracer.45 el cliente ya no rechaza el servicio
 * asignado (DEC-148 #14). El motivo es obligatorio (DEC-111).
 *
 * PENDIENTE: el aviso de penalización (`cancelacion_con_penalizacion`, DEC-148 #6).
 */

import { useState } from 'react';
import { Alert, Button, Form, FormField, Inline, Modal, Textarea } from '@ai27-tech/ui';
import { EstadoViaje, type ViajeSeguimiento } from '@/lib/contracts';
import { isApiError } from '@/lib/api/errors';
import { revelarPropio } from '@/lib/revelar';
import { useCapturaPendiente } from '@/lib/capturaPendiente';
import { useTransicionViaje } from './useTransicionViaje';

const ESTADOS_CANCELABLES: readonly string[] = [
  EstadoViaje.Aprobado,
  EstadoViaje.Asignado,
  EstadoViaje.AptoParaSalida,
];

/** El botón de confirmar está fuera del <form>, en el pie del diálogo. */
const ID_FORMULARIO_MOTIVO = 'form-motivo-transicion';

/** Indicación visible de lo que falta. */
const ID_FALTA_MOTIVO = 'cancelar-falta-motivo';

const META = {
  aEstado: EstadoViaje.CanceladoPorCliente,
  tituloBoton: 'Cancelar servicio',
  tituloDialogo: 'Cancelar el viaje',
  descripcion:
    'El viaje se cancelará y no se realizará el servicio. Esta acción no se puede deshacer. Cuéntanos el motivo.',
  etiquetaMotivo: 'Motivo de la cancelación',
  confirmar: 'Confirmar cancelación',
  faltaMotivo: 'Escribe el motivo',
} as const;

export function CancelarServicioAccion({ viaje }: { readonly viaje: ViajeSeguimiento }) {
  const estado = viaje.hito.estado;
  const puedeCancelar = ESTADOS_CANCELABLES.includes(estado);

  const mutacion = useTransicionViaje(viaje.id);

  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  useCapturaPendiente(abierto && motivo.trim() !== '');

  // Con el diálogo abierto se sigue pintando aunque el estado cambie, para que se lea su aviso.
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
    if (causa === '') return;
    mutacion.mutate({ aEstado: META.aEstado, causa }, { onSuccess: () => cerrar() });
  }

  const motivoVacio = motivo.trim() === '';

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
        <Button variant="secondary" onClick={abrir} className="max-sm:flex-1" {...revelarPropio()}>
          {META.tituloBoton}
        </Button>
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
              disabled={motivoVacio}
              aria-describedby={motivoVacio ? ID_FALTA_MOTIVO : undefined}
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
            {motivoVacio && (
              <p id={ID_FALTA_MOTIVO} className="text-on-surface-variant m-0 text-sm">
                {META.faltaMotivo}
              </p>
            )}
            {error !== null && <Alert variant="danger">{error}</Alert>}
          </Form>
        )}
      </Modal>
    </>
  );
}
