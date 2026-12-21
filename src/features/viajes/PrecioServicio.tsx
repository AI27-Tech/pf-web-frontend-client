/*
 * PrecioServicio: apartado con el precio estimado del servicio de escolta blindada. Presentacional:
 * recibe el desglose ya calculado (o `null` si falta elegir vehículo, nivel o zona).
 *
 * Cada concepto va a la izquierda y su monto alineado a la derecha, con cifras tabulares para que
 * los montos se lean en columna.
 */

import { Card, CardBody, CardHeader } from '@ai27-tech/ui';
import { revelarPropio } from '@/lib/revelar';
import { formatearMonto, TASA_IVA, type DesglosePrecio } from './tarifasBlindados';

const FILA = 'flex items-baseline justify-between gap-4';
const ETIQUETA = 'text-on-surface-variant text-xs font-medium tracking-wide uppercase';
const MONTO = 'text-on-surface m-0 shrink-0 text-sm whitespace-nowrap tabular-nums';

export function PrecioServicio({ precio }: { readonly precio: DesglosePrecio | null }) {
  return (
    <aside aria-label="Precio del servicio" {...revelarPropio()}>
      <Card variant="outlined" padding="lg">
        <CardHeader title="Precio del servicio" subtitle="Más I.V.A." />
        <CardBody>
          {precio === null ? (
            <p className="text-on-surface-variant m-0 text-sm">
              Elige vehículo, nivel de blindaje y tipo de servicio para ver el precio.
            </p>
          ) : (
            <dl className="m-0 flex flex-col gap-3">
              <div className={FILA}>
                <dt className={ETIQUETA}>Servicio</dt>
                <dd className={MONTO}>{formatearMonto(precio.servicio)}</dd>
              </div>
              <div className={FILA}>
                <dt className={ETIQUETA}>
                  Horas extra ({precio.horasExtra} × {formatearMonto(precio.costoHoraExtra)})
                </dt>
                <dd className={MONTO}>
                  {formatearMonto(precio.horasExtra * precio.costoHoraExtra)}
                </dd>
              </div>
              {precio.personalArmado.cantidad > 0 && (
                <>
                  <div className={FILA}>
                    <dt className={ETIQUETA}>
                      Personal armado ({precio.personalArmado.cantidad} ×{' '}
                      {formatearMonto(precio.personalArmado.costoPorPersona)})
                    </dt>
                    <dd className={MONTO}>{formatearMonto(precio.personalArmado.subtotal)}</dd>
                  </div>
                  {precio.horasExtra > 0 && (
                    <div className={FILA}>
                      <dt className={ETIQUETA}>Horas extra del personal armado</dt>
                      <dd className={MONTO}>
                        {formatearMonto(precio.personalArmado.horasExtraSubtotal)}
                      </dd>
                    </div>
                  )}
                </>
              )}
              <div className={`${FILA} border-outline-variant mt-1 border-t pt-3`}>
                <dt className={ETIQUETA}>Subtotal</dt>
                <dd className={MONTO}>{formatearMonto(precio.subtotal)}</dd>
              </div>
              <div className={FILA}>
                <dt className={ETIQUETA}>I.V.A. ({TASA_IVA * 100}%)</dt>
                <dd className={MONTO}>{formatearMonto(precio.iva)}</dd>
              </div>
              <div className={`${FILA} border-outline-variant mt-1 border-t pt-3`}>
                <dt className="text-on-surface text-sm font-semibold">Total con IVA</dt>
                <dd className="text-on-surface m-0 shrink-0 text-right" aria-live="polite">
                  <span className="text-2xl font-semibold whitespace-nowrap tabular-nums">
                    {formatearMonto(precio.totalConIva)}
                  </span>
                </dd>
              </div>
            </dl>
          )}
        </CardBody>
      </Card>
    </aside>
  );
}
