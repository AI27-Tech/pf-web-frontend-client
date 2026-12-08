/*
 * Activación de emergencia del cliente (E9-T9, ADR 21 §6). El modal de confirmación admite una nota
 * opcional (DEC-027 #4 y #6): el caso se crea primero, de inmediato, y la nota se envía después sobre
 * ese caso. Si la nota falla, el caso ya existe y no se revierte. El portal no muestra la nota de
 * vuelta (DEC-027 #7). Las notas posteriores a la activación y el selector de caso quedan fuera de
 * esta entrega (DEC-168).
 */
import { useState } from 'react';
import { Alert, Button, FormField, Inline, Modal, Stack, Textarea } from '@ai27-tech/ui';
import { isApiError } from '@/lib/api/errors';
import { NOTA_EMERGENCIA_MAX_CHARS } from '@/lib/constants';
import { EstadoViaje } from '@/lib/contracts';
import { revelarPropio } from '@/lib/revelar';
import { useEmergencias } from './useEmergencias';

const ESTADOS_CON_EMERGENCIA: readonly string[] = [
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
];

function mensajeErrorActivacion(error: unknown): string {
  if (isApiError(error) && error.status === 409) {
    return 'El viaje ya no admite emergencias en su estado actual, por eso no se pudo activar.';
  }
  return 'No pudimos activar la emergencia. Intenta de nuevo.';
}

export function ActivarEmergenciaAccion({
  viajeId,
  estadoViaje,
}: {
  readonly viajeId: string;
  readonly estadoViaje: string;
}) {
  const { consulta, activar, agregarNota } = useEmergencias(viajeId);
  const [confirmando, setConfirmando] = useState(false);
  const [nota, setNota] = useState('');
  // Caso ya creado cuya nota no se pudo guardar: permite reintentar la nota sin crear otro caso.
  const [casoSinNota, setCasoSinNota] = useState<string | null>(null);

  const emergenciaActiva = consulta.data?.emergencia_activa ?? false;
  const enRecorrido = ESTADOS_CON_EMERGENCIA.includes(estadoViaje);
  const puedeActivar = enRecorrido && !emergenciaActiva;
  // Si la lectura de casos falla, el botón se ofrece igual: activar no depende de esa lista.
  const visible = puedeActivar && !consulta.isPending;

  if (!visible && !confirmando) return null;

  function abrir(): void {
    activar.reset();
    agregarNota.reset();
    setNota('');
    setCasoSinNota(null);
    setConfirmando(true);
  }

  function cerrar(): void {
    setConfirmando(false);
    setCasoSinNota(null);
  }

  function enviarNota(emergenciaId: string, cuerpo: string): void {
    agregarNota.mutate(
      { emergenciaId, cuerpo },
      { onSuccess: cerrar, onError: () => setCasoSinNota(emergenciaId) },
    );
  }

  function confirmarActivacion(): void {
    const cuerpo = nota.trim();
    // Un id por pulsación: los reintentos de la misma mutación no duplican el caso.
    activar.mutate(
      { activacion_id: crypto.randomUUID() },
      {
        onSuccess: (caso) => {
          // Vacío o solo espacios: no se envía nota (DEC-027 #6).
          if (cuerpo === '') cerrar();
          else enviarNota(caso.id, cuerpo);
        },
      },
    );
  }

  return (
    <>
      {visible && (
        <Button
          variant="danger"
          onClick={abrir}
          loading={activar.isPending}
          className="max-sm:flex-1"
          {...revelarPropio()}
        >
          Activar emergencia
        </Button>
      )}
      <Modal
        open={confirmando}
        onClose={cerrar}
        title="Activar emergencia"
        footer={
          <Inline gap={3} justify="end">
            {casoSinNota === null ? (
              <>
                <Button variant="ghost" onClick={cerrar}>
                  Cancelar
                </Button>
                <Button
                  variant="danger"
                  onClick={confirmarActivacion}
                  loading={activar.isPending || agregarNota.isPending}
                >
                  Activar ahora
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={cerrar}>
                  Cerrar
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => enviarNota(casoSinNota, nota.trim())}
                  loading={agregarNota.isPending}
                >
                  Reintentar nota
                </Button>
              </>
            )}
          </Inline>
        }
      >
        <Stack gap={3}>
          <p>
            Se activará una emergencia para este viaje y el equipo de AI27 será notificado de
            inmediato. Actívala solo si tu unidad está en riesgo real. ¿Quieres continuar?
          </p>
          <FormField label="Nota de emergencia" showOptional>
            <Textarea
              value={nota}
              onChange={(event) => setNota(event.target.value)}
              rows={3}
              maxLength={NOTA_EMERGENCIA_MAX_CHARS}
              showCount
              placeholder="Describe la situación (opcional)"
              disabled={casoSinNota !== null}
            />
          </FormField>
          {activar.isError && (
            <Alert variant="danger">{mensajeErrorActivacion(activar.error)}</Alert>
          )}
          {casoSinNota !== null && (
            <Alert variant="warning">
              La emergencia ya se activó, pero no pudimos guardar la nota. Puedes reintentarla.
            </Alert>
          )}
        </Stack>
      </Modal>
    </>
  );
}
