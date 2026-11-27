/*
 * Pestañas con conteo (propuesta de UI; reemplaza al `FilterBar`/`Select` del filtro).
 */
import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/lib/utils';

export interface PestanaItem {
  readonly valor: string;
  readonly etiqueta: string;
  readonly conteo?: number;
}

function idPestana(idBase: string, valor: string): string {
  return `${idBase}-pestana-${valor}`;
}

function idPanel(idBase: string): string {
  return `${idBase}-panel`;
}

interface TabsProps {
  readonly 'aria-label': string;
  readonly idBase: string;
  readonly items: readonly PestanaItem[];
  readonly valor: string;
  readonly onChange: (valor: string) => void;
  readonly actions?: ReactNode;
}

export function Tabs({
  'aria-label': ariaLabel,
  idBase,
  items,
  valor,
  onChange,
  actions,
}: TabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function alTeclear(evento: KeyboardEvent<HTMLButtonElement>, indice: number): void {
    const ultimo = items.length - 1;
    const destino =
      evento.key === 'ArrowRight'
        ? indice === ultimo
          ? 0
          : indice + 1
        : evento.key === 'ArrowLeft'
          ? indice === 0
            ? ultimo
            : indice - 1
          : evento.key === 'Home'
            ? 0
            : evento.key === 'End'
              ? ultimo
              : null;
    if (destino === null) return;
    evento.preventDefault();
    refs.current[destino]?.focus();
  }

  return (
    <div className="border-outline-variant flex flex-wrap-reverse items-end gap-x-4 gap-y-1 border-b">
      <div className="max-w-full min-w-0 shrink-0 overflow-x-auto">
        <div role="tablist" aria-label={ariaLabel} className="flex min-w-max gap-8 px-1">
          {items.map((item, indice) => {
            const activa = item.valor === valor;
            return (
              <button
                key={item.valor}
                ref={(el) => {
                  refs.current[indice] = el;
                }}
                type="button"
                role="tab"
                id={idPestana(idBase, item.valor)}
                aria-selected={activa}
                aria-controls={idPanel(idBase)}
                tabIndex={activa ? 0 : -1}
                onClick={() => onChange(item.valor)}
                onKeyDown={(evento) => alTeclear(evento, indice)}
                className={cx(
                  'relative -mb-px flex cursor-pointer items-baseline gap-2 border-b-2 py-3 text-sm font-medium whitespace-nowrap transition-colors',
                  activa
                    ? 'border-primary text-primary'
                    : 'text-on-surface-variant hover:text-on-surface border-transparent',
                )}
              >
                {item.etiqueta}
                {/* El espacio literal separa etiqueta y conteo en el nombre accesible ("Todos 6"). */}
                {item.conteo !== undefined && ' '}
                {item.conteo !== undefined && (
                  <span
                    className={cx(
                      'text-base tabular-nums',
                      activa ? 'text-primary' : 'text-on-surface-variant/70',
                    )}
                  >
                    {item.conteo}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {actions !== undefined && (
        <div className="flex min-w-56 flex-1 basis-56 justify-end self-center">{actions}</div>
      )}
    </div>
  );
}

interface TabPanelProps {
  readonly idBase: string;
  /** Valor de la pestaña activa: da nombre accesible al panel. */
  readonly valor: string;
  readonly className?: string;
  readonly children: ReactNode;
}

export function TabPanel({ idBase, valor, className, children }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      id={idPanel(idBase)}
      aria-labelledby={idPestana(idBase, valor)}
      {...(className !== undefined ? { className } : {})}
    >
      {children}
    </div>
  );
}
