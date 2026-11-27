/*
 * ConversacionLateral: el panel de la conversación del viaje, con su estado abierto o cerrado y
 * el aviso de mensajes sin leer.
 *
 * En pantalla ancha es una tarjeta flotante a lo alto de la pantalla, a la derecha, que empuja a
 * la página, arranca EXPANDIDA y se contrae a una franja con el icono de mensaje (se desliza como
 * la barra lateral). En angosta arranca cerrada, como un botón redondo flotante, y al abrirla es
 * una hoja superpuesta. El estado sigue al viewport (`useExpandidoSegunPantalla`). Si hay mensajes
 * sin leer, el icono del panel cerrado lleva un indicador con la cuenta. Ver `PanelLateral`.
 *
 * El contenido (`children`, la conversación) llega desde la ruta y solo se monta con el panel
 * abierto; el conteo de sin leer sí consulta siempre (ver `useMensajesSinLeer`).
 */

import type { ReactNode } from 'react';
import { MessageSquare } from 'lucide-react';
import { PanelLateral } from '@/app/shell/PanelLateral';
import { useExpandidoSegunPantalla } from '@/lib/pantallaAngosta';
import { ETIQUETA_AI27 } from './mensajeria';
import { useMensajesSinLeer } from './mensajesSinLeer';

/** Id del panel de la conversación: lo referencian sus botones de contraer y expandir. */
const ID_PANEL_CONVERSACION = 'conversacion-panel';

export function ConversacionLateral({
  viajeId,
  children,
}: {
  readonly viajeId: string;
  readonly children: ReactNode;
}) {
  const [expandida, setExpandida] = useExpandidoSegunPantalla();
  const sinLeer = useMensajesSinLeer(viajeId, expandida);

  return (
    <PanelLateral
      id={ID_PANEL_CONVERSACION}
      title="Conversación"
      heading={ETIQUETA_AI27}
      subtitle={viajeId}
      icon={MessageSquare}
      collapsed={!expandida}
      onToggle={() => setExpandida((abierta) => !abierta)}
      collapseLabel="Contraer conversación"
      expandLabel="Expandir conversación"
      sinLeer={sinLeer}
    >
      {children}
    </PanelLateral>
  );
}
