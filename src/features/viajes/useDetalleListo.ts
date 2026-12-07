/*
 * `true` cuando terminó la PRIMERA lectura de cada dato del detalle (con éxito o error), para
 * pintar la pantalla entera de una vez. Una vez listo no vuelve a `false`: si lo hiciera, un
 * reintento tras un error haría parpadear la pantalla en un ciclo.
 */
import { useState } from 'react';
import { useConversacion } from '@/features/conversacion/useConversacion';
import { useEmergencias } from './useEmergencias';
import { useViajeResumen } from './useViajeResumen';

export function useDetalleListo(viajeId: string): boolean {
  const resumen = useViajeResumen(viajeId);
  const { consulta: emergencias } = useEmergencias(viajeId);
  useConversacion(viajeId);

  // Por viaje: otro `viajeId` en la misma ruta vuelve a esperar sus lecturas.
  const [listoPara, setListoPara] = useState<string | null>(null);

  const listoAhora = !resumen.isPending && !emergencias.isPending;
  if (listoAhora && listoPara !== viajeId) setListoPara(viajeId);

  return listoAhora || listoPara === viajeId;
}
