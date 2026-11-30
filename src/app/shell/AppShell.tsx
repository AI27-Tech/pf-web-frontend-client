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
import { Button, Inline, Modal } from '@ai27-tech/ui';
import { FloatingSidebar, FloatingSidebarItem } from '@/components/ui/FloatingSidebar';
import logoAi27 from '@/app/assets/ai27_logo_v1.png';
import { PANTALLA_ANGOSTA, esPantallaAngosta } from '@/lib/pantallaAngosta';
import { useSession } from '@/context/SessionContext';
import { ProveedorRanuraPanelLateral, RanuraPanelLateral } from './PanelLateral';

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
  const [ajustesAbiertos, setAjustesAbiertos] = useState(false);
  const [ranuraPanel, setRanuraPanel] = useState<HTMLElement | null>(null);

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

  useEffect(() => {
    if (colapsado || !esPantallaAngosta()) return;
    const alTeclear = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape') setColapsado(true);
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [colapsado]);

  /** En pantalla angosta la barra tapa el contenido: al navegar se contrae sola. */
  function contraerSiAngosta(): void {
    if (esPantallaAngosta()) setColapsado(true);
  }

  /*
   * Un item con `to` exacto que coincide con el pathname "reclama" esa ruta: en ese
   * caso, un item padre no-exact (ej. `/viajes`) NO debe activarse tambien. Asi, en
   * `/viajes/new` se activa solo "Solicitar Servicio", no "Historial de Viajes".
   */
  const claimedByExact = nav.some((item) => item.exact === true && pathname === item.to);

  return (
    // El documento scrollea de forma normal (`min-h-dvh`, sin recortar el overflow): el
    // FloatingSidebar se queda a la vista porque es `sticky`, no porque el shell fije la
    // altura. Nada de overflow en el contenedor, o el `position: sticky` no pegaria.
    <ProveedorRanuraPanelLateral ranura={ranuraPanel}>
      <div className="flex min-h-dvh">
        <FloatingSidebar
          aria-label="Principal"
          collapsed={colapsado}
          onToggle={() => setColapsado((actual) => !actual)}
          collapseLabel="Contraer barra lateral"
          expandLabel="Expandir barra lateral"
          logo={<img src={logoAi27} alt="AI27" className="h-13 w-auto" />}
          footer={
            <FloatingSidebarItem
              label="Configuración"
              icon={<Settings />}
              render={(props) => (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setAjustesAbiertos(true)}
                  {...props}
                />
              )}
            />
          }
        >
          {nav.map(({ to, label, icon: Icon, exact = false }) => {
            const active = isItemActive(pathname, to, exact) && (exact || !claimedByExact);
            return (
              <FloatingSidebarItem
                key={to}
                label={label}
                icon={<Icon />}
                active={active}
                render={(props) => <Link to={to} onClick={contraerSiAngosta} {...props} />}
              />
            );
          })}
        </FloatingSidebar>

        {/* `min-w-0` deja que <main> se encoja dentro del flex-row (por defecto un item
          flex no baja de su ancho de contenido). No lleva scroll propio: el scroll es el
          del documento, y el sidebar lo acompaña como sticky. */}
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
          <Outlet />
        </main>

        <RanuraPanelLateral refRanura={setRanuraPanel} />
      </div>
    </ProveedorRanuraPanelLateral>
  );
}
