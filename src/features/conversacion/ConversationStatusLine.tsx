import { Check } from 'lucide-react';
import type { EstadoConversacion } from '@ai27-tech/ui';
import { cx } from '@/lib/utils';

const ESTADOS: Readonly<Record<EstadoConversacion, { etiqueta: string; punto: string }>> = {
  abierta: { etiqueta: 'Abierta', punto: 'bg-success' },
  solo_lectura: { etiqueta: 'Solo lectura', punto: 'bg-warning' },
  cerrada: { etiqueta: 'Cerrada', punto: 'bg-on-surface-variant' },
};

export function ConversationStatusLine({
  estado,
  atendida,
}: {
  readonly estado: EstadoConversacion;
  readonly atendida: boolean;
}) {
  const { etiqueta, punto } = ESTADOS[estado];
  return (
    <p className="text-on-surface-variant m-0 flex items-center gap-2 px-1 text-xs">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className={cx('size-2 rounded-full', punto)} />
        {etiqueta}
      </span>
      {atendida && (
        <span className="inline-flex items-center gap-1">
          <Check aria-hidden="true" className="size-3.5" />
          Atendida
        </span>
      )}
    </p>
  );
}
