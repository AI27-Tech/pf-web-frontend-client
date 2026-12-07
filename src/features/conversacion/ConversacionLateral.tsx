/*
 * ConversacionLateral: el panel de la conversación del viaje, con el panel de mensajes flotante de
 * `@ai27-tech/ui` (`MessagePanel variant="floating"`).
 */
import { useState, type ReactNode } from 'react';
import { MessageSquare } from 'lucide-react';
import { MessagePanel } from '@ai27-tech/ui';
import { ETIQUETA_AI27 } from './mensajeria';
import { useMensajesSinLeer } from './mensajesSinLeer';

export function ConversacionLateral({
  viajeId,
  children,
}: {
  readonly viajeId: string;
  readonly children: ReactNode;
}) {
  const [abierta, setAbierta] = useState(false);
  const sinLeer = useMensajesSinLeer(viajeId, abierta);

  return (
    <MessagePanel
      variant="floating"
      collapsedAs="bubble"
      anchor="top"
      focusStyle="outline"
      container={document.body}
      ariaLabel="Conversación"
      name={ETIQUETA_AI27}
      subtitle={viajeId}
      icon={<MessageSquare aria-hidden="true" />}
      unreadCount={sinLeer}
      open={abierta}
      onOpenChange={setAbierta}
    >
      {children}
    </MessagePanel>
  );
}
