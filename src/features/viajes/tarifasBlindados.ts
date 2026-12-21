/*
 * Tarifas de escolta blindada (MXN, más I.V.A.), tomadas de la tabla «Tarifas blindados» que
 * compartió Producto. Es un dato fijo del portal, sin DEC ni contrato que lo respalde: cuando
 * exista un catálogo de tarifas en `catalogos`, esta tabla se reemplaza por esa fuente.
 *
 * El monto es informativo para el cliente. No viaja en el envío (`CrearSolicitudEntrada` no lo
 * modela) y no incluye I.V.A.: la tasa no está definida en ninguna fuente.
 */

export type VehiculoBlindado = 'tahoe' | 'suburban';
export type NivelBlindaje = 'nivel_3' | 'nivel_5';
/** Zona de la tarifa: `ciudad` es el servicio Local y `carretera` el Foráneo. */
export type ZonaServicio = 'ciudad' | 'carretera';

export const OPCIONES_VEHICULO: readonly {
  readonly value: VehiculoBlindado;
  readonly label: string;
}[] = [
  { value: 'tahoe', label: 'Tahoe' },
  { value: 'suburban', label: 'Chevrolet Suburban' },
];

export const OPCIONES_NIVEL_BLINDAJE: readonly {
  readonly value: NivelBlindaje;
  readonly label: string;
}[] = [
  { value: 'nivel_3', label: 'Nivel de blindaje III' },
  { value: 'nivel_5', label: 'Nivel de blindaje V' },
];

interface Tarifa {
  readonly ciudad: number;
  readonly carretera: number;
  readonly horaExtraCiudad: number;
  readonly horaExtraCarretera: number;
}

const TARIFAS: Readonly<Record<VehiculoBlindado, Readonly<Record<NivelBlindaje, Tarifa>>>> = {
  tahoe: {
    nivel_3: {
      ciudad: 22_000,
      carretera: 24_200,
      horaExtraCiudad: 1_100,
      horaExtraCarretera: 1_100,
    },
    nivel_5: {
      ciudad: 36_700,
      carretera: 39_600,
      horaExtraCiudad: 1_100,
      horaExtraCarretera: 1_100,
    },
  },
  suburban: {
    nivel_3: {
      ciudad: 25_300,
      carretera: 29_000,
      horaExtraCiudad: 1_100,
      horaExtraCarretera: 1_100,
    },
    nivel_5: {
      ciudad: 39_600,
      carretera: 42_900,
      horaExtraCiudad: 1_100,
      horaExtraCarretera: 1_100,
    },
  },
};

/*
 * Costo individual de personal armado: se suma por cada persona que se requiera, no es un nivel de
 * blindaje. Depende del tipo de vehículo y de si el servicio es en ciudad (local) o en carretera
 * (foráneo). Hoy la tabla trae los mismos montos para los dos vehículos, pero se guarda por
 * vehículo para que puedan diferir. Que su hora extra también se multiplique por persona es una
 * suposición pendiente de confirmar con Producto.
 */
const PERSONAL_ARMADO: Readonly<
  Record<
    VehiculoBlindado,
    { readonly ciudad: number; readonly carretera: number; readonly horaExtra: number }
  >
> = {
  tahoe: { ciudad: 6_800, carretera: 7_400, horaExtra: 550 },
  suburban: { ciudad: 6_800, carretera: 7_400, horaExtra: 550 },
};

/*
 * Tasa de I.V.A. del 16 %. Sale de la cotización de ejemplo que compartió Producto; no hay una DEC
 * ni una regla de negocio registrada que la fije. Pendiente de confirmar.
 */
export const TASA_IVA = 0.16;

const aCentavos = (monto: number): number => Math.round(monto * 100) / 100;

export interface DesglosePrecio {
  readonly servicio: number;
  readonly horasExtra: number;
  readonly costoHoraExtra: number;
  readonly personalArmado: {
    readonly cantidad: number;
    readonly costoPorPersona: number;
    readonly subtotal: number;
    readonly horasExtraSubtotal: number;
  };
  /** Suma de los conceptos, sin I.V.A. */
  readonly subtotal: number;
  readonly iva: number;
  readonly totalConIva: number;
}

/** Devuelve `null` mientras falte vehículo, nivel o zona: sin ellos no hay tarifa que aplicar. */
export function calcularPrecio(
  vehiculo: VehiculoBlindado | '',
  nivel: NivelBlindaje | '',
  zona: ZonaServicio | '',
  horasExtra: number,
  personasArmadas: number,
): DesglosePrecio | null {
  if (vehiculo === '' || nivel === '' || zona === '') return null;
  const tarifa = TARIFAS[vehiculo][nivel];
  const servicio = zona === 'ciudad' ? tarifa.ciudad : tarifa.carretera;
  const costoHoraExtra = zona === 'ciudad' ? tarifa.horaExtraCiudad : tarifa.horaExtraCarretera;
  const personal = PERSONAL_ARMADO[vehiculo];
  const costoPorPersona = zona === 'ciudad' ? personal.ciudad : personal.carretera;
  const subtotal = personasArmadas * costoPorPersona;
  const horasExtraSubtotal = personasArmadas * horasExtra * personal.horaExtra;
  const subtotalTotal = servicio + horasExtra * costoHoraExtra + subtotal + horasExtraSubtotal;
  const iva = aCentavos(subtotalTotal * TASA_IVA);
  return {
    servicio,
    horasExtra,
    costoHoraExtra,
    personalArmado: { cantidad: personasArmadas, costoPorPersona, subtotal, horasExtraSubtotal },
    subtotal: subtotalTotal,
    iva,
    totalConIva: aCentavos(subtotalTotal + iva),
  };
}

const FORMATO_MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export function formatearMonto(monto: number): string {
  return FORMATO_MXN.format(monto);
}
