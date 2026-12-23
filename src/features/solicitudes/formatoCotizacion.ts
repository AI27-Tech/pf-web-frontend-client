/*
 * Formato de los datos de la cotización. Funciones puras.
 */

/**
 * `18500.00` -> `$18,500.00 MXN`. El monto llega como decimal en texto (sin punto flotante en el
 * contrato) y se formatea solo para mostrarlo. La moneda es la del contrato: siempre `MXN`.
 */
export function formatoMonto(monto: string, moneda: string): string {
  const numero = Number(monto);
  if (!Number.isFinite(numero)) return `${monto} ${moneda}`;
  const cantidad = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(numero);
  return `${cantidad} ${moneda}`;
}

/**
 * `2026-12-17` -> `17 de diciembre de 2026`. `vigente_hasta` es un día calendario de
 * `America/Mexico_City` sin hora: se formatea en UTC para que la zona del navegador no lo corra
 * un día.
 */
export function formatoDia(dia: string): string {
  const fecha = new Date(`${dia}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return dia;
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' }).format(fecha);
}
