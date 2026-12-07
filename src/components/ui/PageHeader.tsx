/*
 * Encabezado de página (propuesta de UI; reemplaza al `PageHeader` de `@ai27-tech/ui`).
 *
 * Mismas props y misma tipografía que el de la librería (usa sus tokens `--ui-text-*`), pero
 * sin su fallo en pantallas angostas: allí la librería pasa la fila a COLUMNA y deja a la
 * columna de texto con `flex: 20rem`, que en una columna es un ALTO de 20 rem. El encabezado
 * medía 320 px con un hueco vacío bajo la descripción.
 *
 * Aquí la fila nunca cambia de dirección: el texto ocupa el espacio (`basis-60`) y las
 * acciones bajan solas cuando no caben (`flex-wrap`). En teléfono (< 640 px) las acciones ocupan
 * todo el ancho: cada botón reparte el espacio disponible (`flex-1`).
 */
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/utils';

interface PageHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  readonly title: ReactNode;
  readonly titleAdornment?: ReactNode;
  /** Texto breve bajo el título. */
  readonly description?: ReactNode;
  /** Ruta de navegación, arriba del título. */
  readonly breadcrumb?: ReactNode;
  /** Acciones de la página. */
  readonly actions?: ReactNode;
  /** Zona inferior. */
  readonly children?: ReactNode;
  /** Nivel del título. */
  readonly titleAs?: 'h1' | 'h2';
}

export function PageHeader({
  title,
  titleAdornment,
  description,
  breadcrumb,
  actions,
  children,
  titleAs: Titulo = 'h1',
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header className={cx('text-on-surface flex min-w-0 flex-col gap-3', className)} {...props}>
      {breadcrumb !== undefined && <div className="min-w-0">{breadcrumb}</div>}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Titulo className="m-0 [font-size:var(--ui-text-headline-lg-size)] [line-height:var(--ui-text-headline-lg-line)] [font-weight:var(--ui-text-headline-lg-weight)] [letter-spacing:var(--ui-text-headline-lg-tracking)] max-sm:[font-size:var(--ui-text-headline-sm-size)] max-sm:[line-height:var(--ui-text-headline-sm-line)] max-sm:[font-weight:var(--ui-text-headline-sm-weight)] max-sm:[letter-spacing:var(--ui-text-headline-sm-tracking)]">
              {title}
            </Titulo>
            {titleAdornment}
          </div>
          {description !== undefined && (
            <p className="text-on-surface-variant m-0 [font-size:var(--ui-text-body-md-size)] [line-height:var(--ui-text-body-md-line)]">
              {description}
            </p>
          )}
        </div>
        {actions !== undefined && (
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2 empty:hidden max-sm:w-full max-sm:*:flex-1">
            {actions}
          </div>
        )}
      </div>
      {children}
    </header>
  );
}
