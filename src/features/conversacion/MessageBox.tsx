/*
 * MessageBox: el cuadro para escribir un mensaje (propuesta de UI; reemplaza al
 * `MessageComposer` de `@ai27-tech/ui`).
 *
 * Una sola caja redondeada: el texto arriba y, abajo a la derecha, el botón de enviar (solo
 * eso: sin adjuntos ni otras acciones). Sin borde que la separe del resto del panel.
 *
 *   - Enter envía; Shift+Enter inserta un salto de línea. Un texto vacío o de solo espacios no
 *     se envía. El cuerpo se envía recortado y con un `clientMessageId` nuevo.
 *   - Deshabilitado (`disabled`), o en una conversación de solo lectura o cerrada: no se puede
 *     escribir ni enviar y el marcador explica por qué.
 *   - Mientras hay un envío en curso (`sending`) el botón se bloquea para evitar doble envío; el
 *     campo sigue libre para ir escribiendo el siguiente mensaje.
 *   - El campo crece con el texto hasta unas seis líneas y luego se desplaza.
 */
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import type { EnviarMensajeEntrada, EstadoConversacion } from '@ai27-tech/ui';
import { cx } from '@/lib/utils';

const ALTURA_MAXIMA_PX = 144;

interface MessageBoxProps {
  readonly value: string;
  readonly onChange: (valor: string) => void;
  readonly onSend: (envio: EnviarMensajeEntrada) => void;
  readonly disabled?: boolean;
  readonly sending?: boolean;
  readonly estadoConversacion?: EstadoConversacion;
}

function marcador(estado: EstadoConversacion | undefined, disabled: boolean): string {
  if (estado === 'solo_lectura') return 'Conversación de solo lectura';
  if (estado === 'cerrada') return 'Conversación cerrada';
  return disabled ? 'No disponible' : 'Escribe un mensaje…';
}

export function MessageBox({
  value,
  onChange,
  onSend,
  disabled = false,
  sending = false,
  estadoConversacion,
}: MessageBoxProps) {
  const campo = useRef<HTMLTextAreaElement | null>(null);
  const bloqueado =
    disabled || estadoConversacion === 'solo_lectura' || estadoConversacion === 'cerrada';
  const cuerpo = value.trim();
  const puedeEnviar = !bloqueado && !sending && cuerpo !== '';

  // Autoajuste de alto: primero se encoge para medir el contenido real.
  useLayoutEffect(() => {
    const el = campo.current;
    if (el === null) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, ALTURA_MAXIMA_PX)}px`;
  }, [value]);

  function enviar(): void {
    if (!puedeEnviar) return;
    onSend({ clientMessageId: crypto.randomUUID(), cuerpo });
  }

  function alTeclear(evento: KeyboardEvent<HTMLTextAreaElement>): void {
    if (evento.key === 'Enter' && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      evento.preventDefault();
      enviar();
    }
  }

  return (
    <div
      className={cx(
        'bg-surface-container-high border-outline-variant/50 focus-within:border-primary/60 flex shrink-0 flex-col gap-1 rounded-2xl border px-3.5 pt-3 pb-2 transition-colors',
        bloqueado && 'opacity-70',
      )}
    >
      <textarea
        ref={campo}
        value={value}
        rows={1}
        disabled={bloqueado}
        aria-label="Mensaje"
        placeholder={marcador(estadoConversacion, disabled)}
        onChange={(evento) => onChange(evento.target.value)}
        onKeyDown={alTeclear}
        className="text-on-surface placeholder:text-on-surface-variant max-h-36 min-h-6 w-full resize-none bg-transparent text-sm leading-6 outline-none disabled:cursor-not-allowed"
      />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={enviar}
          disabled={!puedeEnviar}
          aria-label="Enviar mensaje"
          className={cx(
            'grid size-9 place-items-center rounded-full transition-colors disabled:cursor-not-allowed',
            puedeEnviar
              ? 'text-primary hover:bg-primary/15 cursor-pointer'
              : 'text-on-surface-variant/60',
          )}
        >
          <Send aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  );
}
