import { useState, type ReactNode } from 'react';
import { MessageSquare } from 'lucide-react';
import { MessagePanel } from '@ai27-tech/ui';
import { usePantallaAncha } from '@/lib/pantallaAngosta';
import { ETIQUETA_AI27 } from './mensajeria';

export function ConversacionLateral({
  referencia,
  children,
}: {
  /** Id del viaje o de la solicitud de la conversación; es el subtítulo del panel. */
  readonly referencia: string;
  readonly children: ReactNode;
}) {
  const [abierta, setAbierta] = useState(false);
  const ancha = usePantallaAncha();

  return (
    <MessagePanel
      variant="floating"
      collapsedAs="bubble"
      anchor={ancha ? 'top' : 'bottom'}
      focusStyle="outline"
      container={document.body}
      ariaLabel="Conversación"
      name={ETIQUETA_AI27}
      subtitle={referencia}
      icon={<MessageSquare aria-hidden="true" />}
      open={abierta}
      onOpenChange={setAbierta}
    >
      {children}
    </MessagePanel>
  );
}
