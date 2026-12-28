import type { DestinoCliente, Tracto } from '@/lib/contracts';

export function textoOSinDato(texto: string | undefined) {
  if (texto === undefined || texto === '') {
    return (
      <span className="text-on-surface-variant">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Sin dato</span>
      </span>
    );
  }
  return texto;
}

export function textoTracto(tracto: Tracto | null | undefined): string | undefined {
  const partes = [tracto?.economico, tracto?.placas].filter(
    (parte): parte is string => parte !== undefined && parte !== '',
  );
  return partes.length === 0 ? undefined : partes.join(' · ');
}

/** El último destino de la lista: el que cierra el servicio (DEC-013). */
export function textoDestino(destinos: readonly DestinoCliente[] | undefined): string | undefined {
  return destinos?.at(-1)?.nombre;
}
