/*
 * Barra lateral flotante y contraíble (propuesta de UI; reemplaza al `Sidebar` de
 * `@ai27-tech/ui`).
 *
 * Es una tarjeta redondeada que "flota" con un margen respecto al borde de la pantalla.
 * Se contrae a una columna de iconos y se expande a iconos + etiqueta.
 *
 * Cómo se logra que los iconos no se muevan al animar:
 *   - Cada fila es una celda fija de icono (`size-11`) seguida de la etiqueta. La celda
 *     siempre empieza en el mismo punto x, porque el padding horizontal de la tarjeta es
 *     constante. Solo cambia el ancho de la tarjeta.
 *   - La etiqueta vive en un `flex-1 min-w-0 overflow-hidden`: al encogerse la tarjeta,
 *     la etiqueta se recorta sola, sin medir nada en JS. Se le añade un fundido de
 *     opacidad para que el recorte no se vea brusco.
 *   - Ancho contraído = 2 × padding (0.875rem) + celda de icono (2.75rem) = 4.5rem.
 *
 * Contraído, cada fila muestra un tooltip al pasar el cursor o al enfocar con teclado,
 * porque sin etiqueta el icono solo no basta para identificar la acción. El tooltip es
 * `aria-hidden`: el nombre accesible sigue siendo la etiqueta real de la fila.
 *
 * En pantallas menores a `lg` la columna reserva solo el ancho contraído y, al expandirse,
 * la tarjeta se superpone al contenido en vez de empujarlo, con un velo detrás (clic = cerrar).
 *
 * Las filas no conocen el router: reciben `render` para pintar el elemento interactivo
 * (un `<Link>`, un `<button>`) y este componente le inyecta clase, estado y contenido.
 */
import { createContext, useContext, useId, type ReactNode } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cx } from '@/lib/utils';

const SidebarContext = createContext<{ readonly collapsed: boolean }>({ collapsed: false });

/** Props que `FloatingSidebarItem` entrega al elemento interactivo que pinta `render`. */
export interface FloatingSidebarItemRenderProps {
  readonly className: string;
  readonly children: ReactNode;
  readonly 'aria-current'?: 'page';
}

const FADE = 'transition-opacity duration-200 motion-reduce:transition-none';

interface FloatingSidebarProps {
  /** Nombre accesible del `<nav>`. */
  readonly 'aria-label': string;
  readonly collapsed: boolean;
  readonly onToggle: () => void;
  /** Nombre accesible del botón cuando la barra está expandida (acción: contraer). */
  readonly collapseLabel: string;
  /** Nombre accesible del botón cuando la barra está contraída (acción: expandir). */
  readonly expandLabel: string;
  /** Marca, a la izquierda de la cabecera y frente al botón de contraer (p. ej. un `<img>` con su `alt`). */
  readonly logo: ReactNode;
  /** Filas de navegación (`FloatingSidebarItem`). */
  readonly children: ReactNode;
  /** Filas ancladas al fondo de la tarjeta (`FloatingSidebarItem`). */
  readonly footer?: ReactNode;
}

export function FloatingSidebar({
  'aria-label': ariaLabel,
  collapsed,
  onToggle,
  collapseLabel,
  expandLabel,
  logo,
  children,
  footer,
}: FloatingSidebarProps) {
  const listId = useId();

  return (
    <SidebarContext.Provider value={{ collapsed }}>
      <div className="sticky top-0 z-30 h-dvh shrink-0 self-start p-3 max-lg:w-24">
        {/* Velo: solo cuando la barra está superpuesta (< lg) y abierta. Un clic la cierra. */}
        {!collapsed && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={onToggle}
            className="animate-fade-in fixed inset-0 z-20 cursor-default bg-black/50 motion-reduce:animate-none lg:hidden"
          />
        )}
        <nav
          aria-label={ariaLabel}
          data-collapsed={collapsed || undefined}
          className={cx(
            'bg-surface text-on-surface ring-outline-variant/60 flex h-full flex-col gap-6 rounded-xl px-3.5 py-5 shadow-lg ring-1',
            'transition-[width] duration-300 ease-out motion-reduce:transition-none',
            'max-lg:absolute max-lg:inset-y-3 max-lg:left-3 max-lg:z-30',
            collapsed ? 'w-[4.5rem]' : 'w-64',
          )}
        >
          <div className="flex h-11 items-center">
            <div
              className={cx(
                'min-w-0 flex-1 overflow-hidden whitespace-nowrap',
                FADE,
                collapsed ? 'opacity-0' : 'opacity-100 delay-150',
              )}
            >
              {logo}
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label={collapsed ? expandLabel : collapseLabel}
              aria-expanded={!collapsed}
              aria-controls={listId}
              className="text-on-surface-variant hover:bg-surface-container hover:text-on-surface grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-5" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>

          <ul id={listId} role="list" className="flex flex-col gap-1">
            {children}
          </ul>

          {footer !== undefined && (
            <ul role="list" className="mt-auto flex flex-col gap-1">
              {footer}
            </ul>
          )}
        </nav>
      </div>
    </SidebarContext.Provider>
  );
}

interface FloatingSidebarItemProps {
  /** Icono decorativo. */
  readonly icon: ReactNode;
  /** Texto de la fila. */
  readonly label: string;
  readonly active?: boolean;
  /** Pinta el elemento interactivo recibiendo clase, contenido y `aria-current`. */
  readonly render: (props: FloatingSidebarItemRenderProps) => ReactNode;
}

export function FloatingSidebarItem({
  icon,
  label,
  active = false,
  render,
}: FloatingSidebarItemProps) {
  const { collapsed } = useContext(SidebarContext);

  const className = cx(
    'flex h-11 w-full cursor-pointer items-center rounded-xl text-sm transition-colors',
    active
      ? 'bg-primary/10 text-primary font-semibold'
      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-medium',
  );

  const content = (
    <>
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center [&>svg]:size-5">
        {icon}
      </span>
      <span
        className={cx(
          'min-w-0 flex-1 overflow-hidden text-left whitespace-nowrap',
          FADE,
          collapsed ? 'opacity-0' : 'opacity-100 delay-150',
        )}
      >
        {label}
      </span>
    </>
  );

  return (
    <li className="group relative">
      {render({
        className,
        children: content,
        ...(active ? { 'aria-current': 'page' as const } : {}),
      })}
      {collapsed && (
        <span
          aria-hidden="true"
          className="bg-on-surface text-surface pointer-events-none absolute top-1/2 left-full z-10 ml-5 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-has-focus-visible:opacity-100"
        >
          {label}
        </span>
      )}
    </li>
  );
}
