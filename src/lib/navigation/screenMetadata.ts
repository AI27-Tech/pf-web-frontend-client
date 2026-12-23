/*
 * Metadatos de pantalla del portal: título de la pestaña e identidad de la pantalla.
 *
 * Todo sale de la ruta (pathname). Nada espera datos de la red: el título tiene que
 * estar correcto desde el primer render, incluso mientras el detalle sigue cargando.
 */

/** Marca institucional que cierra todos los títulos. */
const MARCA = 'AI27';

/** Título sin nombre propio. */
export const TITULO_SIN_PANTALLA = 'AI27 · Portal de cliente';

/** Nombre de cada pantalla. */
export const NOMBRES_DE_PANTALLA = {
  login: 'Iniciar sesión',
  historial: 'Historial de Viajes',
  nuevaSolicitud: 'Solicitar nuevo servicio',
  configuracion: 'Configuración',
  noEncontrada: 'Esta página no existe',
  detalleViaje: (viajeId: string) => `Viaje ${viajeId}`,
  detalleSolicitud: (solicitudId: string) => `Solicitud ${solicitudId}`,
} as const;

/** Rutas con nombre fijo. La llave es el pathname normalizado. */
const TITULOS_ESTATICOS: Readonly<Record<string, string>> = {
  '/login': NOMBRES_DE_PANTALLA.login,
  '/viajes': NOMBRES_DE_PANTALLA.historial,
  '/viajes/new': NOMBRES_DE_PANTALLA.nuevaSolicitud,
  '/configuracion': NOMBRES_DE_PANTALLA.configuracion,
};

const TITULOS_DINAMICOS: readonly {
  readonly patron: RegExp;
  readonly titulo: (id: string) => string;
}[] = [
  { patron: /^\/viajes\/([^/]+)$/, titulo: NOMBRES_DE_PANTALLA.detalleViaje },
  { patron: /^\/solicitudes\/([^/]+)$/, titulo: NOMBRES_DE_PANTALLA.detalleSolicitud },
];

export function buildScreenTitle(pantalla: string | null | undefined): string {
  return pantalla ? `${pantalla} · ${MARCA}` : TITULO_SIN_PANTALLA;
}

function normalizePath(pathname: string): string {
  const conDiagonalInicial = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return conDiagonalInicial.replace(/\/+$/, '') || '/';
}

/** Decodifica un segmento sin romper la navegación si la URL viene mal formada. */
function decodeSegment(segmento: string): string {
  try {
    return decodeURIComponent(segmento);
  } catch {
    return segmento;
  }
}

/**
 * Nombre propio de la pantalla para una ruta, o `null` si la ruta no tiene (solo `/`,
 * que redirige).
 */
export function resolveScreenName(pathname: string): string | null {
  const path = normalizePath(pathname);
  if (path === '/') return null;

  const estatico = TITULOS_ESTATICOS[path];
  if (estatico !== undefined) return estatico;

  for (const ruta of TITULOS_DINAMICOS) {
    const segmento = ruta.patron.exec(path)?.[1];
    if (segmento) return ruta.titulo(decodeSegment(segmento));
  }
  return NOMBRES_DE_PANTALLA.noEncontrada;
}

/** Título completo de la pestaña para una ruta. */
export function resolveScreenTitle(pathname: string): string {
  return buildScreenTitle(resolveScreenName(pathname));
}

/** Identifica la pantalla para decidir si corresponde mover el foco. */
export function resolveScreenIdentity(pathname: string): string {
  return normalizePath(pathname);
}
