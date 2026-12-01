/*
 * useDetalleListo: ¿ya llegó TODO lo que el detalle del viaje necesita para pintarse entero?
 *
 * El detalle junta lecturas que salen de peticiones distintas: el seguimiento (lo trae el `loader`
 * de la ruta), el resumen del listado (origen, destino, tracto y fecha), los casos de emergencia y
 * la conversación. Si cada bloque se pintara al llegar la suya, la pantalla se armaría a trozos
 * (el título y el recorrido primero, «Detalles» y las incidencias después, la conversación al
 * final) y lo que el esqueleto ya mostraba cambiaría varias veces. Este hook devuelve `true` solo
 * cuando la PRIMERA lectura de cada una terminó, con éxito o con error: un error no deja la
 * pantalla cargando para siempre, cada bloque muestra su propio estado de fallo.
 *
 * Solo cuenta la primera lectura. Una vez lista, la pantalla se queda lista: ni el polling ni el
 * reintento de una lectura que falló (TanStack Query la vuelve a `pending` cuando un bloque nuevo
 * se monta y la pide otra vez) la devuelven al esqueleto. Sin ese seguro, una lectura con error
 * haría parpadear la pantalla en un ciclo: se pinta, sus bloques piden la lectura, el esqueleto
 * vuelve, los bloques se desmontan, y así sin parar.
 *
 * Las consultas son las mismas que usan después los bloques (misma clave de caché): esperar aquí
 * no duplica peticiones. La conversación solo se espera si la pantalla la va a pintar
 * (`conConversacion`) y el panel arranca abierto; con el panel cerrado (pantalla angosta) no hay
 * nada que esperar.
 */
import { useState } from 'react';
import { useConversacion } from '@/features/conversacion/useConversacion';
import { useExpandidoSegunPantalla } from '@/lib/pantallaAngosta';
import { useEmergencias } from './useEmergencias';
import { useViajeResumen } from './useViajeResumen';

export function useDetalleListo(viajeId: string, conConversacion: boolean): boolean {
  const resumen = useViajeResumen(viajeId);
  const { consulta: emergencias } = useEmergencias(viajeId);
  const { conversacion, mensajes } = useConversacion(viajeId);
  const [panelAbierto] = useExpandidoSegunPantalla();

  // Para qué viaje ya se pintó la pantalla. Se guarda el id para que un viaje distinto (misma
  // ruta, otro parámetro) vuelva a esperar sus lecturas.
  const [listoPara, setListoPara] = useState<string | null>(null);

  const esperaConversacion = conConversacion && panelAbierto;
  const conversacionLista = !esperaConversacion || (!conversacion.isPending && !mensajes.isPending);

  const listoAhora = !resumen.isPending && !emergencias.isPending && conversacionLista;
  if (listoAhora && listoPara !== viajeId) setListoPara(viajeId);

  return listoAhora || listoPara === viajeId;
}
