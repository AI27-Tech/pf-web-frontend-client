/*
 * ActivarEmergenciaAccion — activación de emergencia del cliente (E9-T9, AI27-28).
 *
 * Es el botón «Activar emergencia» del encabezado del detalle (arriba a la derecha) más su
 * diálogo de confirmación. Ya no hay tarjeta propia ni notas. Los casos (en atención y
 * resueltos, con su fecha y hora) se ven como entradas de la sección «Incidencias» (ver
 * `ViajeDetailSection`), no aquí.
 *
 * Carril de audiencia Cliente (ADR 21 §6): el cliente SOLO ve lo que el `bff` proyecta
 * para su audiencia, nunca cuerpos de nota, responsable, recursos ni personal de Reacción.
 * Este componente no renderiza ni pide ninguno de esos datos internos.
 *
 * Comportamiento (reglas del ticket):
 *   - El botón «Activar emergencia» CREA Y ENVÍA de inmediato un caso, sin exigir nota
 *     previa. Genera un `activacion_id` nuevo POR PULSACIÓN intencional (del botón del
 *     diálogo de confirmación), de modo que:
 *       · un reintento técnico de la MISMA mutación reusa el mismo id → no duplica;
 *       · una pulsación nueva genera otro id → crea otro caso.
 *
 * Regla de activación: SOLO con el viaje en recorrido (`EN_TRANSITO`, `EN_DESTINO` o
 * `EN_DESCARGA`; no `EN_EMBARQUE`) y SIN un caso previo sin resolver
 * (`abierta` o `en_atencion`); otra emergencia se activa hasta que la anterior esté `resuelta`.
 * Fuera de esa regla el botón NO se pinta (no se ofrece algo que no se puede usar): el
 * aviso de que ya hay una emergencia activa lo da la sección «Incidencias». Mientras se lee por
 * primera vez la lista de casos tampoco se pinta, para que no aparezca y desaparezca en un
 * viaje que ya tiene una emergencia activa; si esa lectura FALLA sí se ofrece, porque activar una
 * emergencia no puede depender de que la lista cargue (el `bff` aplica la misma regla con un
 * 409). Ese 409, si el estado cambió entre el último polling y el clic, se explica DENTRO del
 * diálogo, que se queda abierto, en vez del error genérico.
 *
 * Notas: el contrato las admite (`agregarNotaEmergencia` en `lib/api/emergencias.ts`) pero esta
 * pantalla ya no las ofrece, por instrucción de Product Management. Pendiente de registrarse
 * como DEC: E9-T9 / E7-HU-029 todavía las listan como parte del alcance.
 *
 * Fuera de alcance V1: sin ubicación en el payload; la activación no crea incidencia ni
 * condición.
 */

import { useState } from 'react';
import { Alert, Button, Inline, Modal, Stack } from '@ai27-tech/ui';
import { isApiError } from '@/lib/api/errors';
import { EstadoViaje } from '@/lib/contracts';
import { useEmergencias } from './useEmergencias';

/**
 * Estados del viaje en los que se puede activar una emergencia: el recorrido, es decir
 * EN_TRANSITO y el bucle de paradas EN_DESTINO y EN_DESCARGA (ADR 19, DEC-013).
 */
const ESTADOS_CON_EMERGENCIA: readonly string[] = [
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
];

/**
 * Mensaje del fallo de activación. Un 409 del `bff` significa que el viaje ya no admite
 * emergencia (salió del recorrido o terminó); no se ata al `codigo` exacto para no copiar
 * un literal del contrato que aún no se publica.
 */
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
  /** Estado actual del viaje (hito del seguimiento). Solo el recorrido admite activar. */
  readonly estadoViaje: string;
}) {
  const { consulta, activar } = useEmergencias(viajeId);

  const [confirmando, setConfirmando] = useState(false);

  // `emergencia_activa` = hay algún caso `abierta` o `en_atencion` (ADR 21 §6).
  const emergenciaActiva = consulta.data?.emergencia_activa ?? false;
  // Se activa solo con el viaje en recorrido Y sin un caso previo sin resolver: otra
  // emergencia hasta que la anterior esté `resuelta`.
  const enRecorrido = ESTADOS_CON_EMERGENCIA.includes(estadoViaje);
  const puedeActivar = enRecorrido && !emergenciaActiva;

  // Se espera a la primera lectura de los casos (ver arriba); un error no bloquea el botón.
  const visible = puedeActivar && !consulta.isPending;

  // Si el estado cambia con el diálogo abierto (p. ej. al activarse, la lista pasa a «activa»),
  // el diálogo se sigue pintando hasta cerrarse; el botón sí desaparece.
  if (!visible && !confirmando) return null;

  function abrir(): void {
    // Un error de un intento anterior no debe aparecer en el diálogo nuevo.
    activar.reset();
    setConfirmando(true);
  }

  function confirmarActivacion(): void {
    // `activacion_id` POR PULSACIÓN: se genera aquí, al confirmar. Un reintento de la
    // misma mutación (p. ej. la red falló y TanStack Query reintenta) reusa este id;
    // una pulsación nueva vuelve a entrar aquí y genera otro.
    // Si falla, el diálogo se queda abierto con el motivo; solo se cierra al lograrse.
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
          // Aparece junto con el resto de la pantalla (y cuando el viaje entra al recorrido): con un fundido.
          className="animate-fade-in motion-reduce:animate-none"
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
