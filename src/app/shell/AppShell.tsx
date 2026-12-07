import { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  LogOut,
  RotateCcwClock,
  Settings,
  ShieldHalf,
  SquarePlus,
  type LucideIcon,
} from 'lucide-react';
import {
  Button,
  Inline,
  Modal,
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarTrigger,
  type SidebarItemProps,
} from '@ai27-tech/ui';
import logoAi27 from '@/app/assets/ai27_logo_v1.png';
import { PANTALLA_ANGOSTA, esPantallaAngosta } from '@/lib/pantallaAngosta';
import { useSession } from '@/context/SessionContext';

type NavItem = {
  readonly to: string;
  readonly label: string;
  readonly icon: LucideIcon;
  /**
   * Match exacto de la ruta. Necesario cuando el `to` es PREFIJO de otro item, para
   * que no se activen dos pestanas a la vez. Ej: `/viajes` es prefijo de `/viajes/new`,
   * asi que sin `exact` ambos se marcarian activos al estar en `/viajes/new`.
   */
  readonly exact?: boolean;
};

/*
 * La navegacion V1 del portal del cliente. Cada entrada lleva a una capacidad real de
 * V1 (criterio de aceptacion de E9-T1): ninguna nombra una capacidad diferida a V2.
 *
 * Lo que cambio respecto al scaffold (E9-T1 / E9-T10):
 *   - Se agrego "Mensajes" (`/conversaciones`): la conversacion por viaje (E3-HU-014)
 *     es una capacidad V1 cuyas dos rutas ya existian pero eran inalcanzables por menu.
 *   - Se retiro "Seguimiento en Vivo" (`/seguimiento`): era una pantalla de telemetria
 *     viva (posicion, mapa, velocidad, señal) que DEC-001 excluye de V1. Se saco del
 *     release path en E9-T10 (F-06); lo que V1 sabe de un viaje en curso ya lo muestran
 *     el Panel de Control y el Historial de Viajes.
 *   - Se retiro "Configuración" (`/configuracion`): era un placeholder sin HU que lo
 *     respalde en V1. La ruta ya no se ofrece por navegacion.
 *   - Se retiro "Panel de Control" (`/`): su pantalla pegaba a `GET /api/v1/panel`, un
 *     endpoint que no existe en el contrato (se construyo contra un mock mas rico que
 *     V1). Mientras la decision de §9 del plan sigue diferida, se cierra el acceso: la
 *     home (`_private/index.tsx`) redirige a `/viajes`. El codigo del panel queda
 *     congelado, no borrado.
 */
const nav: readonly NavItem[] = [
  // `exact: false` a proposito: activo tambien en el detalle `/viajes/$viajeId`.
  { to: '/viajes', label: 'Historial de Viajes', icon: RotateCcwClock, exact: false },
  // `exact: true`: es hijo de `/viajes`, no debe activar tambien a Historial.
  { to: '/viajes/new', label: 'Solicitar Servicio', icon: SquarePlus, exact: true },
  // "Mensajes" (/conversaciones) NO vuelve a la navegación global: en V1 la conversación
  // es POR VIAJE (E9-T8 / E3-HU-014), no una bandeja de conversaciones del cliente. Su
  // entrada vive en el detalle del viaje (`ViajeDetailSection` → /viajes/$viajeId/
  // conversacion), que es donde el contrato la ancla. Ver docs/decisiones/2026-recorte-al-contrato-bff.md.
];

function MarcaAI27() {
  return (
    <>
      <ShieldHalf aria-hidden="true" className="text-primary size-6 shrink-0" />
      <div className="flex flex-col leading-tight">
        <span className="text-base font-bold">AI27</span>
        <span className="text-xs font-semibold opacity-70">Seguridad Logística</span>
      </div>
    </>
  );
}

/**
 * `SidebarItem` reenvía props extra al elemento de `as` (aquí `Link`), pero su tipo solo declara
 * atributos HTML, así que `to` no está en su firma. Este alias lo añade para pasarlo con seguridad.
 */
type FilaDeNavegacionProps = SidebarItemProps & { readonly to: string };
const FilaDeNavegacion = SidebarItem as React.ComponentType<FilaDeNavegacionProps>;

/**
 * Decide si un item esta activo para el pathname actual.
 * - exact: coincide solo la ruta identica (evita que un prefijo active a un hijo).
 * - no exact: coincide la ruta o cualquier subruta (`/viajes` cubre `/viajes/123`).
 * El matching es por SEGMENTO, no por substring: `/viajes` no activa a `/viajesX`.
 */
function isItemActive(pathname: string, to: string, exact: boolean): boolean {
  if (exact) return pathname === to;
  if (pathname === to) return true;
  const base = to.endsWith('/') ? to : `${to}/`;
  return pathname.startsWith(base);
}

export function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useSession();
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [colapsado, setColapsado] = useState(esPantallaAngosta);
  // En teléfono (< 640 px) la barra es un cajón que abre `SidebarTrigger`.
  const [cajonAbierto, setCajonAbierto] = useState(false);
  const [ajustesAbiertos, setAjustesAbiertos] = useState(false);

  async function cerrarSesion(): Promise<void> {
    if (cerrandoSesion) return;
    setCerrandoSesion(true);
    try {
      await queryClient.cancelQueries();
      await logout();
    } catch {
      // Sin acción: el token local ya se limpió y el destino es el mismo.
    } finally {
      await navigate({ to: '/login' });
      queryClient.clear();
      setCerrandoSesion(false);
      setAjustesAbiertos(false);
    }
  }

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const consulta = window.matchMedia(PANTALLA_ANGOSTA);
    const alCambiar = (evento: MediaQueryListEvent): void => setColapsado(evento.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  /*
   * Un item con `to` exacto que coincide con el pathname "reclama" esa ruta: en ese
   * caso, un item padre no-exact (ej. `/viajes`) NO debe activarse tambien. Asi, en
   * `/viajes/new` se activa solo "Solicitar Servicio", no "Historial de Viajes".
   */
  const claimedByExact = nav.some((item) => item.exact === true && pathname === item.to);

  return (
    // El documento scrollea de forma normal (`min-h-dvh`, sin recortar el overflow): la barra se
    // queda a la vista porque su contenedor es `sticky` y de alto de pantalla, no porque el shell fije
    // la altura. Nada de overflow en este contenedor, o el `position: sticky` no pegaría.
    <>
      <div className="flex min-h-dvh">
        {/* `z-50`: `sticky` crea su propia capa; sin esto el cajón de teléfono (z 200 dentro de ella) y su velo quedan debajo del contenido animado. */}
        <div className="sticky top-0 z-50 h-dvh shrink-0 self-start">
          <Sidebar
            aria-label="Principal"
            togglePosition="top"
            collapsed={colapsado}
            onToggleCollapse={() => setColapsado((actual) => !actual)}
            mobileOpen={cajonAbierto}
            onMobileOpenChange={setCajonAbierto}
            header={<img src={logoAi27} alt="AI27" className="h-10 w-auto" />}
          >
            <SidebarGroup label="Operación">
              {nav.map(({ to, label, icon: Icon, exact = false }) => {
                const active = isItemActive(pathname, to, exact) && (exact || !claimedByExact);
                return (
                  <FilaDeNavegacion
                    key={to}
                    as={Link}
                    to={to}
                    active={active}
                    icon={<Icon />}
                    label={label}
                  >
                    {label}
                  </FilaDeNavegacion>
                );
              })}
            </SidebarGroup>
            <SidebarGroup label="Cuenta">
              <SidebarItem
                icon={<Settings />}
                label="Configuración"
                aria-haspopup="dialog"
                onClick={() => setAjustesAbiertos(true)}
              >
                Configuración
              </SidebarItem>
            </SidebarGroup>
          </Sidebar>
        </div>

        <Modal
          open={ajustesAbiertos}
          onClose={() => setAjustesAbiertos(false)}
          title="Configuración"
          footer={
            <Inline justify="between" align="center" gap={4} wrap className="w-full">
              <Inline gap={3} align="center">
                <MarcaAI27 />
              </Inline>
              <Button
                variant="outline"
                startIcon={<LogOut aria-hidden="true" />}
                loading={cerrandoSesion}
                onClick={() => void cerrarSesion()}
              >
                Cerrar sesión
              </Button>
            </Inline>
          }
        />

        <main id="contenido" className="flex w-full min-w-0 flex-1 flex-col px-4 py-6">
          {/* Botón de menú: la librería solo lo muestra en teléfono (< 640 px). */}
          <div className="-mt-1 mb-3 sm:hidden">
            <SidebarTrigger open={cajonAbierto} onClick={() => setCajonAbierto(true)} />
          </div>
          <Outlet />
        </main>
      </div>
    </>
  );
}
