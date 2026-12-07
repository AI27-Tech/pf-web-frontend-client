/*
 * Activación de emergencia del cliente (E9-T9, ADR 21 §6). Las notas no se ofrecen por
 * instrucción de Product Management, pendiente de registrarse como DEC.
 */

import { useState } from 'react';
import { Alert, Button, Inline, Modal, Stack } from '@ai27-tech/ui';
import { isApiError } from '@/lib/api/errors';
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
  const { consulta, activar } = useEmergencias(viajeId);

  const [confirmando, setConfirmando] = useState(false);

  const emergenciaActiva = consulta.data?.emergencia_activa ?? false;
  const enRecorrido = ESTADOS_CON_EMERGENCIA.includes(estadoViaje);
  const puedeActivar = enRecorrido && !emergenciaActiva;

  // Si la lectura de casos falla, el botón se ofrece igual: activar no depende de esa lista.
  const visible = puedeActivar && !consulta.isPending;

  if (!visible && !confirmando) return null;

  function abrir(): void {
    activar.reset();
    setConfirmando(true);
  }

  function confirmarActivacion(): void {
    // Un id por pulsación: los reintentos de la misma mutación no duplican el caso.
    activar.mutate(
      { activacion_id: crypto.randomUUID() },
      { onSuccess: () => setConfirmando(false) },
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
        onClose={() => setConfirmando(false)}
        title="Activar emergencia"
        footer={
          <Inline gap={3} justify="end">
            <Button variant="ghost" onClick={() => setConfirmando(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmarActivacion} loading={activar.isPending}>
              Activar ahora
            </Button>
          </Inline>
        }
      >
        <Stack gap={3}>
          <p>
            Se activará una emergencia para este viaje y el equipo de AI27 será notificado de
            inmediato. Actívala solo si tu unidad está en riesgo real. ¿Quieres continuar?
          </p>
          {activar.isError && (
            <Alert variant="danger">{mensajeErrorActivacion(activar.error)}</Alert>
          )}
        </Stack>
      </Modal>
    </>
  );
}
