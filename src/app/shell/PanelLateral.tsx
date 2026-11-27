/*
 * PanelLateral: el panel del lado derecho del shell (hoy, la conversación del viaje). Es una
 * tarjeta FLOTANTE, redondeada y contraíble, hermana de `FloatingSidebar` (la barra de la
 * izquierda): mismo margen, sombra y animación de ancho.
 *
 * Dos piezas:
 *   - `RanuraPanelLateral` es el contenedor vacío que pinta `AppShell` junto a `<main>`. Se
 *     oculta solo (`empty:hidden`) cuando nadie le pone un panel, así que no ocupa lugar.
 *   - `PanelLateral` lo usa la pantalla que quiere un panel: su contenido se pinta DENTRO de
 *     la ranura (portal), aunque la pantalla viva dentro de `<main>`. Sin ranura (fuera del
 *     shell) no pinta nada.
 *
 * Dos modos según el ancho (corte `lg`):
 *   - Ancho: la tarjeta ocupa su lugar y empuja al contenido. Contraída es una columna de 4.5 rem
 *     con el icono; expandida mide 22 rem. El ancho se anima.
 *   - Angosto: no ocupa lugar. Contraída es un botón redondo flotante abajo a la derecha;
 *     expandida es una hoja superpuesta. SIN velo: no oscurece ni bloquea la página, que se sigue
 *     leyendo, pulsando y desplazando mientras se chatea. Se cierra con su botón o con Escape.
 *
 * Con mensajes sin leer (`sinLeer`), el icono del panel contraído lleva un indicador con la cuenta.
 *
 * El contenido va con un ancho fijo dentro de la tarjeta, así que al animar el ancho solo se
 * recorta o se revela, sin reacomodarse. Al contraer se conserva montado lo que dura la
 * animación (`DURACION_MS`) para que no desaparezca de golpe.
 */
import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PanelRightClose, type LucideIcon } from 'lucide-react';
import { cx } from '@/lib/utils';
import { esPantallaAngosta } from '@/lib/pantallaAngosta';

const ContextoRanura = createContext<HTMLElement | null>(null);

const DURACION_MS = 300;

/** Tope de la cuenta que se pinta en el indicador: más de esto se muestra como "9+". */
const TOPE_SIN_LEER = 9;

export function ProveedorRanuraPanelLateral({
  ranura,
  children,
}: {
  readonly ranura: HTMLElement | null;
  readonly children: ReactNode;
}) {
  return <ContextoRanura.Provider value={ranura}>{children}</ContextoRanura.Provider>;
}

export function RanuraPanelLateral({
  refRanura,
}: {
  readonly refRanura: (el: HTMLElement | null) => void;
}) {
  return (
    <div ref={refRanura} className="sticky top-0 z-30 h-dvh shrink-0 self-start empty:hidden" />
  );
}

export function PanelLateral({
  id,
  title,
  heading,
  subtitle,
  icon: Icono,
  collapsed = false,
  onToggle,
  collapseLabel,
  expandLabel,
  sinLeer = 0,
  children,
}: {
  readonly id?: string;
  /** Nombre accesible del `<aside>` y, si no se pasa `heading`, su encabezado visible. */
  readonly title: string;
  /** Encabezado visible, si debe ser distinto del nombre accesible (p. ej. con quién se habla). */
  readonly heading?: string;
  /** Línea tenue bajo el encabezado (p. ej. de qué viaje es la conversación). */
  readonly subtitle?: string;
  /** Icono del panel contraído (es el botón que lo expande). */
  readonly icon: LucideIcon;
  /** Contraído: solo el botón con el icono; el contenido no se pinta. */
  readonly collapsed?: boolean;
  /** Contrae o expande. Sin él (p. ej. el esqueleto de carga) no hay botones. */
  readonly onToggle?: () => void;
  /** Nombre accesible del botón que contrae el panel. */
  readonly collapseLabel?: string;
  /** Nombre accesible del botón (icono) que expande el panel. */
  readonly expandLabel?: string;
  /** Mensajes sin leer: con el panel contraído, si es mayor que 0, el icono lleva un indicador. */
  readonly sinLeer?: number;
  readonly children: ReactNode;
}) {
  const ranura = useContext(ContextoRanura);
  const idAviso = useId();

  // Al contraer, el contenido sigue montado `DURACION_MS` para que la animación no lo corte.
  // El cambio de `collapsed` se detecta al renderizar (sin efecto) para no ir un cuadro atrás.
  const [colapsadoAnterior, setColapsadoAnterior] = useState(collapsed);
  const [saliendo, setSaliendo] = useState(false);
  if (colapsadoAnterior !== collapsed) {
    setColapsadoAnterior(collapsed);
    setSaliendo(collapsed);
  }
  useEffect(() => {
    if (!saliendo) return;
    const temporizador = setTimeout(() => setSaliendo(false), DURACION_MS);
    return () => clearTimeout(temporizador);
  }, [saliendo]);

  const cerrable = !collapsed && onToggle !== undefined;
  useEffect(() => {
    if (!cerrable || !esPantallaAngosta()) return;
    const alTeclear = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape') onToggle();
    };
    document.addEventListener('keydown', alTeclear, true);
    return () => document.removeEventListener('keydown', alTeclear, true);
  }, [cerrable, onToggle]);

  if (ranura === null) return null;
  if (collapsed && onToggle === undefined) return null;

  const verContenido = !collapsed || saliendo;
  const hayAviso = collapsed && sinLeer > 0;

  return createPortal(
    <div className="h-full p-3 max-lg:contents">
      <aside
        {...(id !== undefined ? { id } : {})}
        aria-label={title}
        data-collapsed={collapsed || undefined}
        className={cx(
          'bg-surface text-on-surface ring-outline-variant/60 flex flex-col shadow-lg ring-1',
          'transition-[width] duration-300 ease-out motion-reduce:transition-none',
          verContenido ? 'overflow-hidden' : 'overflow-visible',
          collapsed
            ? 'h-full w-[4.5rem] rounded-xl max-lg:fixed max-lg:right-4 max-lg:bottom-4 max-lg:z-30 max-lg:h-12 max-lg:w-12 max-lg:rounded-full'
            : 'h-full w-[22rem] rounded-xl max-lg:fixed max-lg:inset-y-3 max-lg:right-3 max-lg:z-30 max-lg:h-auto max-lg:w-[min(22rem,calc(100vw-1.5rem))]',
        )}
      >
        <div
          className={cx(
            'flex shrink-0 items-center gap-2 px-3.5 py-3.5',
            collapsed && 'max-lg:justify-center max-lg:p-0',
          )}
        >
          {!collapsed && (
            <div className="min-w-0 flex-1 px-1">
              <h2 className="m-0 truncate text-base font-bold">{heading ?? title}</h2>
              {subtitle !== undefined && (
                <p className="text-on-surface-variant m-0 truncate text-xs">{subtitle}</p>
              )}
            </div>
          )}
          {onToggle !== undefined && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={collapsed ? (expandLabel ?? 'Expandir') : (collapseLabel ?? 'Contraer')}
              title={collapsed ? (expandLabel ?? 'Expandir') : (collapseLabel ?? 'Contraer')}
              aria-expanded={!collapsed}
              {...(id !== undefined ? { 'aria-controls': id } : {})}
              // El aviso va como descripción y no en el nombre, para que el nombre del botón sea estable.
              {...(hayAviso ? { 'aria-describedby': idAviso } : {})}
              className={cx(
                'text-on-surface-variant hover:bg-surface-container hover:text-on-surface grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl transition-colors [&>svg]:size-5',
                collapsed && 'max-lg:size-12 max-lg:rounded-full',
              )}
            >
              {collapsed ? <Icono aria-hidden="true" /> : <PanelRightClose aria-hidden="true" />}
            </button>
          )}
        </div>
        {hayAviso && (
          <>
            <span id={idAviso} className="sr-only">
              {sinLeer === 1 ? '1 mensaje sin leer' : `${sinLeer} mensajes sin leer`}
            </span>
            {/* Sobre el icono: en la franja, junto a su esquina; en el botón redondo, en su borde. */}
            <span
              aria-hidden="true"
              data-sin-leer={sinLeer}
              className="bg-error text-on-error ring-surface pointer-events-none absolute top-2 right-2.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[0.6875rem] leading-none font-bold ring-2 max-lg:-top-1 max-lg:-right-1"
            >
              {sinLeer > TOPE_SIN_LEER ? `${TOPE_SIN_LEER}+` : sinLeer}
            </span>
          </>
        )}
        {verContenido && (
          <div
            className={cx(
              'flex min-h-0 w-[min(22rem,calc(100vw-1.5rem))] flex-1 flex-col px-4 pb-4',
              collapsed
                ? 'opacity-0 transition-opacity duration-200 motion-reduce:transition-none'
                : 'animate-fade-in motion-reduce:animate-none',
            )}
          >
            {children}
          </div>
        )}
      </aside>
    </div>,
    ranura,
  );
}
