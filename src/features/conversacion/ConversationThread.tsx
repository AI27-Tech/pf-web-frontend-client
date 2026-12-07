/*
 * ConversationThread: la lista de mensajes de una conversación (propuesta de UI; reemplaza al
 * `MessageThread` de `@ai27-tech/ui`).
 *
 * Diseño "integrado": sin fondo propio ni divisiones. Los mensajes flotan sobre la misma
 * superficie del panel; lo único que los separa es el espacio. El día se marca con un texto
 * centrado (sin líneas) y cada racha lleva arriba una línea con el nombre y la hora del primer
 * mensaje ("AI27 Operations  07:22 a.m.").
 *
 *   - Orden: por `secuencia` de dominio, nunca por fecha (la fecha puede repetirse o no ser
 *     confiable; la secuencia sí).
 *   - Rachas: mensajes seguidos del mismo autor, a menos de 5 minutos y del mismo día. El
 *     nombre del otro lado ("AI27 Operations") NO se repite aquí: va una sola vez en el encabezado
 *     del panel (ver `ConversacionLateral`). Cada racha lleva solo su hora.
 *   - Pendientes: los envíos en curso o fallidos van al final, con su estado y, si falló,
 *     "Reintentar".
 *   - Desplazamiento: al abrir y al llegar un mensaje nuevo se baja al final, salvo que la
 *     persona haya subido a leer; al ANTEPONER historia se conserva el lugar que se leía.
 */
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Skeleton, type Mensaje, type MensajePendiente } from '@ai27-tech/ui';
import { cx } from '@/lib/utils';

/** Radio de una burbuja. El CSS de `Skeleton` no va en una capa: una utilidad de Tailwind no le gana. */
const RADIO_BURBUJA = { borderRadius: 'var(--ui-radius-2xl)' } as const;

const VENTANA_RACHA_MS = 5 * 60 * 1000;
const UMBRAL_FONDO_PX = 80;

interface Racha {
  readonly propia: boolean;

  readonly mensajes: readonly Mensaje[];
}

interface Dia {
  readonly clave: string;
  readonly etiqueta: string;
  readonly rachas: readonly Racha[];
}

function claveDeDia(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return `${fecha.getFullYear()}-${fecha.getMonth()}-${fecha.getDate()}`;
}

function etiquetaDeDia(iso: string, ahora: Date): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  const ayer = new Date(ahora);
  ayer.setDate(ahora.getDate() - 1);
  if (claveDeDia(iso) === claveDeDia(ahora.toISOString())) return 'Hoy';
  if (claveDeDia(iso) === claveDeDia(ayer.toISOString())) return 'Ayer';
  const texto = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formatearHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' }).format(fecha);
}

/** Función pura: ordena por secuencia y agrupa por día y por racha de autor. */
function agrupar(mensajes: readonly Mensaje[], esPropio: (m: Mensaje) => boolean): Dia[] {
  const ordenados = [...mensajes].sort((a, b) => a.secuencia - b.secuencia);
  const ahora = new Date();
  const dias: { clave: string; etiqueta: string; rachas: Racha[] }[] = [];
  for (const mensaje of ordenados) {
    const clave = claveDeDia(mensaje.creadoEn);
    let dia = dias.at(-1);
    if (dia === undefined || dia.clave !== clave) {
      dia = { clave, etiqueta: etiquetaDeDia(mensaje.creadoEn, ahora), rachas: [] };
      dias.push(dia);
    }
    const propia = esPropio(mensaje);
    const ultima = dia.rachas.at(-1);
    const anterior = ultima?.mensajes.at(-1);
    const sigueRacha =
      ultima !== undefined &&
      anterior !== undefined &&
      ultima.propia === propia &&
      new Date(mensaje.creadoEn).getTime() - new Date(anterior.creadoEn).getTime() <=
        VENTANA_RACHA_MS;
    if (sigueRacha) {
      dia.rachas[dia.rachas.length - 1] = { ...ultima, mensajes: [...ultima.mensajes, mensaje] };
    } else {
      dia.rachas.push({ propia, mensajes: [mensaje] });
    }
  }
  return dias;
}

function Burbuja({
  propia,
  cuerpo,
  ultima,
  atenuada = false,
}: {
  readonly propia: boolean;
  readonly cuerpo: string;
  readonly ultima: boolean;
  readonly atenuada?: boolean;
}) {
  return (
    <div
      className={cx(
        'max-w-[85%] min-w-0 rounded-2xl px-3.5 py-2 text-sm',
        propia ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface',
        ultima && (propia ? 'rounded-br-md' : 'rounded-bl-md'),
        atenuada && 'opacity-60',
      )}
    >
      <p className="m-0 [overflow-wrap:anywhere] whitespace-pre-wrap">{cuerpo}</p>
    </div>
  );
}

function Pie({ children, propia }: { readonly children: ReactNode; readonly propia: boolean }) {
  return (
    <div
      className={cx(
        'text-on-surface-variant mt-1 flex items-center gap-2 px-1 text-xs',
        propia && 'justify-end',
      )}
    >
      {children}
    </div>
  );
}

interface ConversationThreadProps {
  readonly mensajes: readonly Mensaje[];
  /** Si el mensaje lo envió quien mira. */
  readonly isOwn: (mensaje: Mensaje) => boolean;
  readonly pendientes?: readonly MensajePendiente[];
  readonly loading?: boolean;
  readonly hayMas?: boolean;
  readonly onCargarAnteriores?: () => void;
  readonly loadingPrevious?: boolean;
  readonly emptyState?: ReactNode;
  readonly className?: string;
}

export function ConversationThread({
  mensajes,
  isOwn,
  pendientes = [],
  loading = false,
  hayMas = false,
  onCargarAnteriores,
  loadingPrevious = false,
  emptyState,
  className,
}: ConversationThreadProps) {
  const contenedor = useRef<HTMLDivElement | null>(null);
  const previo = useRef<{ primeraSecuencia: number | null; total: number; altura: number } | null>(
    null,
  );

  const primeraSecuencia = mensajes.reduce<number | null>(
    (menor, m) => (menor === null || m.secuencia < menor ? m.secuencia : menor),
    null,
  );
  const total = mensajes.length + pendientes.length;

  useLayoutEffect(() => {
    const el = contenedor.current;
    if (el === null) return;
    const antes = previo.current;
    if (antes === null) {
      // Primera pintura con contenido: al final, donde está lo más reciente.
      el.scrollTop = el.scrollHeight;
    } else if (
      primeraSecuencia !== null &&
      antes.primeraSecuencia !== null &&
      primeraSecuencia < antes.primeraSecuencia
    ) {
      // Se antepuso historia: conservar el lugar que se estaba leyendo.
      el.scrollTop += el.scrollHeight - antes.altura;
    } else if (total > antes.total) {
      // Llegó o se envió algo: bajar solo si ya se estaba al final.
      const alFondo = antes.altura - el.scrollTop - el.clientHeight <= UMBRAL_FONDO_PX;
      if (alFondo) el.scrollTop = el.scrollHeight;
    }
    previo.current = { primeraSecuencia, total, altura: el.scrollHeight };
  }, [primeraSecuencia, total]);

  if (loading) {
    // Tres burbujas de `Skeleton` de la librería, de distinto ancho y lado, como una conversación.
    return (
      <div
        role="status"
        aria-label="Cargando mensajes"
        className={cx('flex flex-col gap-3 py-2', className)}
      >
        <Skeleton
          variant="rect"
          height="2.5rem"
          width="60%"
          className="self-start"
          style={RADIO_BURBUJA}
        />
        <Skeleton
          variant="rect"
          height="3.5rem"
          width="80%"
          className="self-end"
          style={RADIO_BURBUJA}
        />
        <Skeleton
          variant="rect"
          height="2.5rem"
          width="50%"
          className="self-start"
          style={RADIO_BURBUJA}
        />
      </div>
    );
  }

  const dias = agrupar(mensajes, isOwn);
  const vacio = mensajes.length === 0 && pendientes.length === 0;

  return (
    <div
      ref={contenedor}
      role="log"
      aria-label="Mensajes"
      aria-live="polite"
      aria-relevant="additions"
      className={cx('flex flex-col gap-4 overflow-y-auto py-2', className)}
    >
      {hayMas && !vacio && (
        <button
          type="button"
          onClick={onCargarAnteriores}
          disabled={loadingPrevious}
          className="text-primary hover:text-on-surface mx-auto shrink-0 cursor-pointer text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-60"
        >
          {loadingPrevious ? 'Cargando mensajes anteriores…' : 'Cargar mensajes anteriores'}
        </button>
      )}

      {vacio && emptyState}

      {dias.map((dia) => (
        <section key={dia.clave} className="flex flex-col gap-3">
          {dia.etiqueta !== '' && (
            <h3 className="text-on-surface-variant m-0 text-center text-xs font-medium">
              {dia.etiqueta}
            </h3>
          )}
          {dia.rachas.map((racha) => {
            const primero = racha.mensajes[0]!;
            const ultimo = racha.mensajes[racha.mensajes.length - 1]!;
            return (
              <div
                key={primero.id}
                className={cx('flex flex-col gap-1', racha.propia ? 'items-end' : 'items-start')}
              >
                <div
                  className={cx(
                    'flex items-baseline gap-2 px-1 text-xs',
                    racha.propia && 'justify-end',
                  )}
                >
                  <time dateTime={primero.creadoEn} className="text-on-surface-variant/70">
                    {formatearHora(primero.creadoEn)}
                  </time>
                </div>
                {racha.mensajes.map((mensaje) => (
                  <Burbuja
                    key={mensaje.id}
                    propia={racha.propia}
                    cuerpo={mensaje.cuerpo}
                    ultima={mensaje === ultimo}
                  />
                ))}
              </div>
            );
          })}
        </section>
      ))}

      {pendientes.length > 0 && (
        <div className="flex flex-col items-end gap-1">
          {pendientes.map((pendiente) => (
            <div key={pendiente.clientMessageId} className="flex flex-col items-end gap-1">
              <Burbuja propia cuerpo={pendiente.cuerpo} ultima atenuada />
              <Pie propia>
                {pendiente.deliveryStatus === 'failed' ? (
                  <>
                    <span className="text-error">No se envió</span>
                    {pendiente.onRetry !== undefined && (
                      <button
                        type="button"
                        onClick={pendiente.onRetry}
                        className="text-primary hover:text-on-surface cursor-pointer font-medium underline-offset-2 hover:underline"
                      >
                        Reintentar
                      </button>
                    )}
                  </>
                ) : (
                  <span>Enviando…</span>
                )}
              </Pie>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
