/*
 * Tabla de datos (propuesta de UI; reemplaza a `FilterTable`/`Table` de `@ai27-tech/ui`).
 *
 * Presentacional y sin filtros: la barra de filtros salió del Historial (ahora son
 * pestañas), así que la tabla solo pinta columnas y filas.
 *
 *   - HTML semántico (`table`/`thead`/`tbody`, `scope="col"`) con `aria-label`.
 *   - `onRowClick` es una comodidad para el ratón: la fila no es tabulable. El acceso por
 *     teclado lo da el enlace que la fila ya trae en una celda (que debe llamar a
 *     `stopPropagation` para no disparar también el clic de la fila).
 *   - Al pasar el ratón (o enfocar el enlace de la fila) la fila se tiñe con el color primario y
 *     muestra una marca lateral en su primera celda.
 *   - Sin filas: pinta `emptyState` dentro de la propia tarjeta.
 *   - En pantallas angostas la tarjeta se desplaza en horizontal.
 *   - Orden: una columna con `sortable` pinta su encabezado como botón con una flecha
 *     (neutra, hacia arriba o hacia abajo). La tabla NO ordena los datos: avisa con
 *     `onSortChange(key)` y quien la usa decide el orden y le pasa `data` ya ordenada y `sort`
 *     con el orden vigente. El `<th>` lleva `aria-sort`.
 */
import type { Key, ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cx } from '@/lib/utils';

export interface DataTableColumn<T> {
  readonly key: string;
  readonly header: string;
  readonly cell: (fila: T) => ReactNode;
  readonly align?: 'left' | 'center' | 'right';
  readonly sortable?: boolean;
}

/** Orden vigente de la tabla. */
export interface DataTableSort {
  readonly key: string;
  readonly direction: 'asc' | 'desc';
}

interface DataTableProps<T> {
  readonly 'aria-label': string;
  readonly columns: readonly DataTableColumn<T>[];
  readonly data: readonly T[];
  readonly rowKey: (fila: T) => Key;
  readonly onRowClick?: (fila: T) => void;
  readonly emptyState?: ReactNode;
  readonly sort?: DataTableSort | null;
  readonly onSortChange?: (key: string) => void;
}

const ALINEACION = { left: 'text-left', center: 'text-center', right: 'text-right' } as const;

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

function IconoOrden({ direccion }: { readonly direccion: 'asc' | 'desc' | undefined }) {
  if (direccion === undefined) {
    return (
      <ArrowUpDown
        aria-hidden="true"
        className="size-3.5 opacity-40 transition-opacity group-hover/orden:opacity-100"
      />
    );
  }
  const Flecha = direccion === 'asc' ? ArrowUp : ArrowDown;
  return <Flecha aria-hidden="true" className="text-primary size-3.5" />;
}

export function DataTable<T>({
  'aria-label': ariaLabel,
  columns,
  data,
  rowKey,
  onRowClick,
  emptyState,
  sort,
  onSortChange,
}: DataTableProps<T>) {
  const vacia = data.length === 0;

  return (
    <div className="bg-surface border-outline-variant overflow-hidden rounded-2xl border">
      <div className="overflow-x-auto">
        <table aria-label={ariaLabel} className="w-full text-sm">
          <thead>
            <tr className="border-outline-variant border-b">
              {columns.map((columna) => {
                const ordenable = columna.sortable === true && onSortChange !== undefined;
                const direccion = sort?.key === columna.key ? sort.direction : undefined;
                return (
                  <th
                    key={columna.key}
                    scope="col"
                    {...(ordenable
                      ? { 'aria-sort': direccion === undefined ? 'none' : ARIA_SORT[direccion] }
                      : {})}
                    className={cx(
                      'text-on-surface-variant px-5 py-3.5 text-xs font-semibold tracking-wider uppercase',
                      ALINEACION[columna.align ?? 'left'],
                    )}
                  >
                    {ordenable ? (
                      <button
                        type="button"
                        onClick={() => onSortChange(columna.key)}
                        className={cx(
                          'group/orden hover:text-on-surface -mx-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 font-[inherit] tracking-[inherit] whitespace-nowrap uppercase transition-colors',
                          direccion !== undefined && 'text-on-surface',
                        )}
                      >
                        {columna.header}
                        <IconoOrden direccion={direccion} />
                      </button>
                    ) : (
                      columna.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-outline-variant/60 divide-y">
            {data.map((fila) => (
              <tr
                key={rowKey(fila)}
                onClick={onRowClick !== undefined ? () => onRowClick(fila) : undefined}
                className={cx(
                  // `group` para que la primera celda dibuje la marca lateral al pasar por la fila.
                  'group hover:bg-primary/10 focus-within:bg-primary/10 transition-colors',
                  onRowClick !== undefined && 'cursor-pointer',
                )}
              >
                {columns.map((columna, indice) => (
                  <td
                    key={columna.key}
                    className={cx(
                      'text-on-surface px-5 py-4 transition-shadow',
                      // Marca lateral (inset: no cambia el ancho ni mueve el contenido).
                      indice === 0 &&
                        'group-focus-within:shadow-[inset_3px_0_0_var(--color-primary)] group-hover:shadow-[inset_3px_0_0_var(--color-primary)]',
                      ALINEACION[columna.align ?? 'left'],
                    )}
                  >
                    {columna.cell(fila)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {vacia && <div className="border-outline-variant border-t px-5 py-10">{emptyState}</div>}
    </div>
  );
}
