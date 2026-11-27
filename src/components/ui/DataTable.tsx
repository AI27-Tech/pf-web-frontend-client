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
 */
import type { Key, ReactNode } from 'react';
import { cx } from '@/lib/utils';

export interface DataTableColumn<T> {
  readonly key: string;
  readonly header: string;
  readonly cell: (fila: T) => ReactNode;
  readonly align?: 'left' | 'center' | 'right';
}

interface DataTableProps<T> {
  readonly 'aria-label': string;
  readonly columns: readonly DataTableColumn<T>[];
  readonly data: readonly T[];
  readonly rowKey: (fila: T) => Key;
  readonly onRowClick?: (fila: T) => void;
  readonly emptyState?: ReactNode;
}

const ALINEACION = { left: 'text-left', center: 'text-center', right: 'text-right' } as const;

export function DataTable<T>({
  'aria-label': ariaLabel,
  columns,
  data,
  rowKey,
  onRowClick,
  emptyState,
}: DataTableProps<T>) {
  const vacia = data.length === 0;

  return (
    <div className="bg-surface border-outline-variant overflow-hidden rounded-2xl border">
      <div className="overflow-x-auto">
        <table aria-label={ariaLabel} className="w-full text-sm">
          <thead>
            <tr className="border-outline-variant border-b">
              {columns.map((columna) => (
                <th
                  key={columna.key}
                  scope="col"
                  className={cx(
                    'text-on-surface-variant px-5 py-3.5 text-xs font-semibold tracking-wider uppercase',
                    ALINEACION[columna.align ?? 'left'],
                  )}
                >
                  {columna.header}
                </th>
              ))}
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
