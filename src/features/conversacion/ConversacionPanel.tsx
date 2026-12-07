/*
 * ConversacionPanel — la conversación de UN viaje, como contenido del panel lateral del
 * shell (E9-T8 / E3-HU-014, AI27-27). Solo existe en el detalle del viaje: carga únicamente
 * los mensajes de ese viaje. El panel (columna fija a la derecha, con su título y su botón de
 * cierre) lo monta y lo oculta `ViajeDetailSection`; al ocultarse, este componente se
 * desmonta (deja de consultar) y al mostrarse retoma la historia de la caché.
 */

import { useMemo, useState } from 'react';
import { Info, MessageSquare } from 'lucide-react';
import {
  Alert,
  EmptyState,
  Skeleton,
  type EnviarMensajeEntrada,
  type MensajePendiente,
} from '@ai27-tech/ui';
import { ErrorState } from '@/components/ui/ErrorState';
import { isApiError } from '@/lib/api/errors';
import { aMensajeLibreria, esMensajePropio, razonSoloLectura } from './mensajeria';
import { ConversationStatusLine } from './ConversationStatusLine';
import { ConversationThread } from './ConversationThread';
import { MessageBox } from './MessageBox';
import { useConversacion } from './useConversacion';

function AvisoSuave({ children }: { readonly children: string }) {
  return (
    <p className="text-on-surface-variant m-0 flex items-start gap-2 px-1 text-xs leading-snug">
      <Info aria-hidden="true" className="mt-px size-4 shrink-0" />
      {children}
    </p>
  );
}

/** Un envío en curso o fallido: lo que se pinta como mensaje pendiente. */
interface Intento {
  readonly envio: EnviarMensajeEntrada;
  readonly creadoEn: string;
}

export function ConversacionPanel({ viajeId }: { readonly viajeId: string }) {
  const { conversacion, mensajes, enviar, cargarMasAntiguos } = useConversacion(viajeId);

  const [borrador, setBorrador] = useState('');
  const [intento, setIntento] = useState<Intento | null>(null);
  // `hayMas` arranca indefinido: tras la primera carga, si el servidor dijo que hay más
  // historia hacia atrás, se ofrece "Cargar mensajes anteriores". Al agotarse, se oculta.
  const [hayMas, setHayMas] = useState<boolean | undefined>(undefined);
  const [cargandoAnteriores, setCargandoAnteriores] = useState(false);

  const lista = useMemo(
    () => (mensajes.data ?? []).map((mensaje) => aMensajeLibreria(mensaje, viajeId)),
    [mensajes.data, viajeId],
  );

  const errorDeCarga = conversacion.error ?? mensajes.error;
  // El bff responde 404 cuando el viaje no tiene conversación.
  const sinConversacion = isApiError(errorDeCarga) && errorDeCarga.kind === 'noEncontrado';

  // Un 409 con `codigo` de máquina `conversacion_solo_lectura` significa que la conversación
  // se volvió solo lectura entre que se cargó y se intentó enviar.
  const soloLecturaServidor =
    isApiError(enviar.error) &&
    enviar.error.status === 409 &&
    (enviar.error.detail?.includes('conversacion_solo_lectura') ?? true);

  function enviarEntrada(envio: EnviarMensajeEntrada): void {
    setIntento({ envio, creadoEn: new Date().toISOString() });
    setBorrador('');
    // El mensaje confirmado ya se fusionó en la caché (hook); aquí solo se retira el pendiente.
    enviar.mutate(envio, { onSuccess: () => setIntento(null) });
  }

  const pendientes: MensajePendiente[] =
    intento === null || soloLecturaServidor
      ? []
      : [
          {
            clientMessageId: intento.envio.clientMessageId,
            cuerpo: intento.envio.cuerpo,
            creadoEn: intento.creadoEn,
            deliveryStatus: enviar.isError ? 'failed' : 'sending',
            ...(enviar.isError
              ? {
                  // Mismo `client_message_id`: reintentar no duplica.
                  onRetry: () =>
                    enviar.mutate(intento.envio, { onSuccess: () => setIntento(null) }),
                }
              : {}),
          },
        ];

  async function cargarAnteriores(): Promise<void> {
    setCargandoAnteriores(true);
    try {
      setHayMas(await cargarMasAntiguos());
    } finally {
      setCargandoAnteriores(false);
    }
  }

  const cargandoMensajes = conversacion.isPending || mensajes.isPending;

  const estado = conversacion.data?.estado;
  const razon = estado !== undefined ? razonSoloLectura(estado) : null;

  // Un solo aviso a la vez, por prioridad: carga fallida, ventana cerrada al enviar, razón.
  let aviso = null;
  if (sinConversacion) {
    aviso = <AvisoSuave>Este viaje todavía no tiene una conversación.</AvisoSuave>;
  } else if (errorDeCarga !== null) {
    aviso = (
      <ErrorState
        error={errorDeCarga}
        onRetry={() => {
          void conversacion.refetch();
          void mensajes.refetch();
        }}
      />
    );
  } else if (soloLecturaServidor) {
    aviso = (
      <Alert variant="warning">
        Esta conversación ya no admite mensajes: la ventana de escritura se cerró.
      </Alert>
    );
  } else if (razon !== null) {
    aviso = <AvisoSuave>{razon}</AvisoSuave>;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {conversacion.data !== undefined && (
        <ConversationStatusLine
          estado={conversacion.data.estado}
          atendida={conversacion.data.atendida === true}
        />
      )}
      {aviso !== null && <div className="shrink-0">{aviso}</div>}
      <ConversationThread
        className="min-h-0 flex-1"
        mensajes={lista}
        isOwn={esMensajePropio}
        pendientes={pendientes}
        loading={cargandoMensajes}
        hayMas={hayMas !== false && lista.length > 0}
        onCargarAnteriores={() => void cargarAnteriores()}
        loadingPrevious={cargandoAnteriores}
        emptyState={
          errorDeCarga !== null ? (
            <></>
          ) : (
            <EmptyState size="sm" icon={<MessageSquare />} title="Sin mensajes todavía" />
          )
        }
      />
      {cargandoMensajes ? (
        <Skeleton
          variant="rect"
          height="5.375rem"
          style={{ borderRadius: 'var(--ui-radius-2xl)' }}
        />
      ) : (
        <MessageBox
          value={borrador}
          onChange={setBorrador}
          onSend={enviarEntrada}
          sending={enviar.isPending}
          disabled={conversacion.data === undefined}
          {...(estado !== undefined ? { estadoConversacion: estado } : {})}
        />
      )}
    </div>
  );
}
