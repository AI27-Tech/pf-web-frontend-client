/*
 * mensajesSinLeer: cuántos mensajes de AI27 no ha visto el cliente en la conversación de un viaje.
 *
 * PROVISIONAL, BRECHA CONTRACTUAL: la audiencia Cliente no tiene "leído" en el contrato (el
 * recibo de lectura, `registrarReciboLeido`, es de la superficie interna). Por eso el portal lo
 * recuerda en este navegador: guarda, por viaje, la secuencia de dominio del último mensaje que
 * el cliente tuvo abierto en pantalla. Cuenta como "sin leer" todo mensaje de AI27 con una
 * secuencia mayor. Consecuencias: el dato no viaja entre navegadores ni dispositivos, y un viaje
 * que nunca se abrió en este navegador cuenta como sin leer todos los mensajes de AI27.
 *
 * Los mensajes del propio cliente nunca cuentan. Mientras el panel está abierto, todo lo que
 * llega se considera visto.
 */

import { useEffect } from 'react';
import type { MensajeVista } from '@/lib/api/conversacion';
import { useConversacion } from './useConversacion';

const prefijoClave = 'ai27.conversacion.visto.';

export function leerSecuenciaVista(viajeId: string): number {
  try {
    const valor = Number(window.localStorage.getItem(`${prefijoClave}${viajeId}`));
    return Number.isFinite(valor) && valor > 0 ? valor : 0;
  } catch {
    // Almacenamiento no disponible (modo privado, política del navegador): todo cuenta como nuevo.
    return 0;
  }
}

export function guardarSecuenciaVista(viajeId: string, secuencia: number): void {
  try {
    window.localStorage.setItem(`${prefijoClave}${viajeId}`, String(secuencia));
  } catch {
    // Sin almacenamiento no hay memoria entre visitas; el aviso se comporta sin ella.
  }
}

export function contarSinLeer(mensajes: readonly MensajeVista[], vista: number): number {
  return mensajes.filter((mensaje) => !mensaje.deCliente && mensaje.seq > vista).length;
}

/**
 * Cuenta de mensajes sin leer del viaje. Comparte caché y polling con la conversación: seguir
 * consultando con el panel cerrado es lo que permite avisar de un mensaje nuevo.
 *
 * Con el panel abierto devuelve 0 y va guardando la última secuencia que llega; al cerrarlo, esa
 * es la referencia contra la que se cuentan los siguientes.
 */
export function useMensajesSinLeer(viajeId: string, abierto: boolean): number {
  const { mensajes } = useConversacion(viajeId);
  const lista = mensajes.data ?? [];
  const ultima = lista.at(-1)?.seq ?? 0;

  useEffect(() => {
    if (abierto && ultima > leerSecuenciaVista(viajeId)) guardarSecuenciaVista(viajeId, ultima);
  }, [abierto, ultima, viajeId]);

  return abierto ? 0 : contarSinLeer(lista, leerSecuenciaVista(viajeId));
}
