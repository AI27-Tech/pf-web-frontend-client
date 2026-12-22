/*
 * Responder la cotización (E10-HU-036, E1-HU-002): dos acciones distintas.
 *   - Rechazar la cotización ("no acepto el precio"): solo en `COTIZADO`, sin penalización.
 *   - Cancelar la solicitud ("ya no la necesito"): en `SOLICITADO`, `COTIZADO` o `PAGADO`. Con
 *     pago hecho, Argos solo marca la penalización; el aviso del 50 % es texto de esta pantalla.
 * El motivo es opcional en las dos (`AccionClienteEntrada.motivo`).
 *
 * PROPUESTA (pendiente de Producto): todos los textos de `TEXTOS` y del aviso de penalización.
 * Producto aún no define los mensajes exactos de cancelar sin pago y con pago.
 */
import { useState } from 'react';
import { Alert, Button, Form, FormField, Inline, Modal, Textarea } from '@ai27-tech/ui';
import { isApiError } from '@/lib/api/errors';
import type { EstadoSolicitud } from '@/lib/contracts';
import { revelarPropio } from '@/lib/revelar';
import { useResponderSolicitud, type AccionSolicitud } from './useResponderSolicitud';

/** El botón de confirmar está fuera del <form>, en el pie del diálogo. */
const ID_FORMULARIO = 'form-responder-solicitud';

const ESTADOS_CANCELABLES: readonly EstadoSolicitud[] = ['SOLICITADO', 'COTIZADO', 'PAGADO'];

// PROPUESTA (pendiente de Producto)
const TEXTOS = {
  rechazar: {
    boton: 'Rechazar cotización',
    titulo: 'Rechazar la cotización',
    descripcion:
      'La solicitud se cerrará sin costo ni penalización. Esta acción no se puede deshacer.',
    confirmar: 'Rechazar cotización',
  },
  cancelar: {
    boton: 'Cancelar solicitud',
    titulo: 'Cancelar la solicitud',
    confirmar: 'Confirmar cancelación',
  },
} as const;

// PROPUESTA (pendiente de Producto)
const DESCRIPCION_CANCELAR_SIN_PAGO =
  'Cancelar antes de pagar no tiene costo. Esta acción no se puede deshacer.';
const AVISO_PENALIZACION =
  'Esta solicitud ya está pagada. Si la cancelas, se aplicará una penalización del 50%. Esta acción no se puede deshacer.';

function mensajeDeError(error: unknown): string | null {
  if (error === null) return null;
  if (isApiError(error)) {
    if (error.status === 409) {
      return 'La solicitud cambió de estado mientras decidías. Actualizamos la vista: revisa su estado y vuelve a intentar si aún aplica.';
    }
    if (error.status === 404) {
      return 'No encontramos esta solicitud. Es posible que ya no esté disponible.';
    }
  }
  return 'No pudimos completar la acción. Intenta de nuevo.';
}

export function ResponderSolicitudAccion({
  solicitudId,
  estado,
}: {
  readonly solicitudId: string;
  readonly estado: EstadoSolicitud;
}) {
  const mutacion = useResponderSolicitud(solicitudId);
  const [accion, setAccion] = useState<AccionSolicitud | null>(null);
  const [motivo, setMotivo] = useState('');

  const puedeRechazar = estado === 'COTIZADO';
  const puedeCancelar = ESTADOS_CANCELABLES.includes(estado);
  // Con el diálogo abierto se sigue pintando aunque el estado cambie, para que se lea su aviso.
  if (!puedeRechazar && !puedeCancelar && accion === null) return null;

  function abrir(nueva: AccionSolicitud): void {
    setAccion(nueva);
    setMotivo('');
    mutacion.reset();
  }
  function cerrar(): void {
    setAccion(null);
    setMotivo('');
    mutacion.reset();
  }
  function confirmar(): void {
    if (accion === null) return;
    mutacion.mutate({ accion, motivo }, { onSuccess: cerrar });
  }

  const aplica = accion === 'rechazar' ? puedeRechazar : puedeCancelar;
  const conPago = estado === 'PAGADO';
  const textos = accion === null ? null : TEXTOS[accion];
  const error = mensajeDeError(mutacion.error);

  return (
    <>
      {puedeRechazar && (
        <Button
          variant="secondary"
          onClick={() => abrir('rechazar')}
          className="max-sm:flex-1"
          {...revelarPropio()}
        >
          {TEXTOS.rechazar.boton}
        </Button>
      )}
      {puedeCancelar && (
        <Button
          variant="secondary"
          onClick={() => abrir('cancelar')}
          className="max-sm:flex-1"
          {...revelarPropio()}
        >
          {TEXTOS.cancelar.boton}
        </Button>
      )}
      <Modal
        open={accion !== null}
        onClose={cerrar}
        title={textos?.titulo ?? ''}
        footer={
          <Inline gap={3} justify="end">
            <Button variant="ghost" onClick={cerrar}>
              Volver
            </Button>
            <Button
              type="submit"
              form={ID_FORMULARIO}
              variant="danger"
              loading={mutacion.isPending}
              disabled={!aplica}
            >
              {textos?.confirmar}
            </Button>
          </Inline>
        }
      >
        {accion !== null && (
          <Form
            id={ID_FORMULARIO}
            onSubmit={(event) => {
              event.preventDefault();
              confirmar();
            }}
            noValidate
          >
            {accion === 'cancelar' && conPago ? (
              <Alert variant="warning">{AVISO_PENALIZACION}</Alert>
            ) : (
              <p>
                {accion === 'rechazar'
                  ? TEXTOS.rechazar.descripcion
                  : DESCRIPCION_CANCELAR_SIN_PAGO}
              </p>
            )}
            <FormField label="Motivo (opcional)">
              <Textarea
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                rows={3}
                placeholder="Cuéntanos por qué"
              />
            </FormField>
            {error !== null && <Alert variant="danger">{error}</Alert>}
          </Form>
        )}
      </Modal>
    </>
  );
}
