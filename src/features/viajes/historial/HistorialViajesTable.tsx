/*
 * HistorialViajesTable: el listado del Historial de Viajes, con pestañas por estado.
 *
 * Presentacional: recibe TODOS los viajes por props y no llama a la API.
 *
 * PESTAÑAS: "Todos" y los cuatro pasos del recorrido del viaje (Solicitado, Confirmado,
 * En tránsito, Entregado), los mismos del timeline del detalle. Cada paso agrupa varios
 * estados del contrato y esa traducción vive en `pasosViaje.ts`. Cancelados y rechazos no
 * son parte del recorrido: solo aparecen en "Todos".
 *
 * La pestaña activa vive en la URL (`/viajes?estado=en-transito`) para que el detalle pueda
 * volver a ella. Cambiar de pestaña no vuelve a pedir datos: el agrupado y los conteos se
 * calculan aquí (ver `viajesPorPaso.ts`).
 *
 * TODO(contracts): la PAGINACION sigue siendo estado de UI que recorta en cliente
 * sobre la lista completa. El contrato expone `cursor`, pero mover la paginacion a
 * search param + `cursor` es un paso aparte.
 */

import { useId, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Truck } from 'lucide-react';
import { EmptyState, Pagination, Stack } from '@ai27-tech/ui';
import type { ViajeResumen } from '@/lib/contracts';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Reveal } from '@/components/ui/Reveal';
import { SearchField } from '@/components/ui/SearchField';
import { TabPanel, Tabs, type PestanaItem } from '@/components/ui/Tabs';
import { formatDateTime } from '@/lib/utils';
import { EstadoViajeChip } from '@/features/viajes/EstadoViajeChip';
import { textoOSinDato, textoTracto } from './formatoCeldas';
import { conservarFiltro } from '@/features/viajes/filtroEstado';
import {
  CLAVES_PASO,
  PASOS_VIAJE,
  esClavePaso,
  type ClavePaso,
} from '@/features/viajes/pasosViaje';
import { IndicadorViaje } from './IndicadorViaje';
import { contarPorPaso, viajesDelPaso } from './viajesPorPaso';

/**
 * Registros por página del historial.
 */
export const HISTORIAL_PAGE_SIZE = 10;

/** Valor de la pestaña que no filtra. Las demás usan la clave del paso. */
const TODOS = 'todos';

/** Retraso de entrada (ms) de pestañas y tabla: llegan después de las cuatro tarjetas. */
const REVEAL_PESTANAS_MS = 320;
const REVEAL_TABLA_MS = 400;

/** Envuelve un texto corto que no debe partirse entre líneas (ID, tracto, fecha). */
function sinSalto(contenido: ReactNode) {
  return <span className="whitespace-nowrap">{contenido}</span>;
}

/*
 * Columnas del contrato `ViajeResumen` ({id, estado, origen}), más "Incidencias" (no sale del
 * listado sino de dos lecturas por fila, ver `useIndicadorViaje.ts`) y tres PROVISIONALES
 * (Destino, Tracto, Fecha del servicio) que el contrato aún no publica en el listado de
 * Cliente; ver `ViajeResumen` en `src/lib/contracts/dominio.ts`. Las columnas Folio, Vehículo/
 * Conductor y Reporte de Seguridad siguen retiradas. Ver
 * docs/decisiones/2026-recorte-al-contrato-bff.md.
 *
 * Es función de la pestaña activa: el enlace al detalle la lleva para que volver al
 * historial regrese al mismo listado.
 */
function crearColumnas(estado: ClavePaso | undefined): DataTableColumn<ViajeResumen>[] {
  return [
    {
      key: 'id',
      header: 'ID',
      cell: (viaje) => (
        <Link
          to="/viajes/$viajeId"
          params={{ viajeId: viaje.id }}
          search={conservarFiltro(estado)}
          onClick={(evento) => evento.stopPropagation()}
          className="text-primary font-semibold whitespace-nowrap hover:underline"
        >
          {viaje.id}
        </Link>
      ),
    },
    { key: 'origen', header: 'Origen', cell: (viaje) => viaje.origen },
    { key: 'destino', header: 'Destino', cell: (viaje) => textoOSinDato(viaje.destino) },
    {
      key: 'tracto',
      header: 'Tracto',
      cell: (viaje) => sinSalto(textoOSinDato(textoTracto(viaje.tracto))),
    },
    {
      key: 'fecha',
      header: 'Fecha del servicio',
      cell: (viaje) =>
        sinSalto(
          textoOSinDato(
            viaje.fecha_hora_servicio === undefined
              ? undefined
              : formatDateTime(viaje.fecha_hora_servicio),
          ),
        ),
    },
    {
      key: 'estado',
      header: 'Estado',
      cell: (viaje) => <EstadoViajeChip estado={viaje.estado} />,
    },
    {
      key: 'incidencias',
      header: 'Incidencias',
      align: 'center',
      cell: (viaje) => <IndicadorViaje viajeId={viaje.id} />,
    },
  ];
}

export function HistorialViajesTable({
  viajes,
  estado,
}: {
  readonly viajes: readonly ViajeResumen[];
  /** Pestaña activa (viene del search param de la ruta). Vacio = "Todos". */
  readonly estado?: ClavePaso | undefined;
}) {
  const [page, setPage] = useState(1);
  // Texto del buscador por ID. Es estado local (no va a la URL) y sobrevive al cambio de
  // pestaña, así se puede buscar un mismo viaje en varias pestañas.
  const [texto, setTexto] = useState('');
  const navigate = useNavigate();
  const idBase = useId();

  function onTextoChange(valor: string) {
    setTexto(valor);
    // Al cambiar el filtro, volver a la primera pagina del nuevo resultado.
    setPage(1);
  }

  function onPestanaChange(valor: string) {
    void navigate({
      to: '/viajes',
      search: esClavePaso(valor) ? { estado: valor } : {},
      resetScroll: false,
    });
    setPage(1);
  }

  // Sin viajes en la cuenta: no hay nada que agrupar, asi que se muestra el vacio sin
  // las pestañas.
  if (viajes.length === 0) {
    return (
      <Reveal delay={REVEAL_TABLA_MS}>
        <EmptyState
          icon={<Truck />}
          title="No hay viajes en el historial"
          description="Cuando se registren viajes aparecerán aquí."
        />
      </Reveal>
    );
  }

  /*
   * El contrato `listarViajes` no busca por texto, así que se filtra en el cliente sobre la
   * lista completa (contiene, sin distinguir mayúsculas). Los conteos de las pestañas salen
   * del resultado de la búsqueda: muestran en qué pestaña hay coincidencias.
   */
  const busqueda = texto.trim().toLowerCase();
  const coincidentes =
    busqueda === '' ? viajes : viajes.filter((viaje) => viaje.id.toLowerCase().includes(busqueda));
  const conteo = contarPorPaso(coincidentes);
  const pestanas: PestanaItem[] = [
    { valor: TODOS, etiqueta: 'Todos', conteo: conteo.todos },
    ...CLAVES_PASO.map((clave, indice) => ({
      valor: clave,
      etiqueta: PASOS_VIAJE[indice] ?? clave,
      conteo: conteo.porClave[clave],
    })),
  ];

  const filtrados = viajesDelPaso(coincidentes, estado);
  // La pagina se acota al rango valido: si la lista encoge, no se queda una pagina
  // fuera de rango pintando un cuerpo vacio.
  const totalPages = Math.max(1, Math.ceil(filtrados.length / HISTORIAL_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * HISTORIAL_PAGE_SIZE;
  const visibleRows = filtrados.slice(start, start + HISTORIAL_PAGE_SIZE);
  const pestanaActiva = estado ?? TODOS;
  const etiquetaActiva = pestanas.find((p) => p.valor === pestanaActiva)?.etiqueta ?? 'Todos';

  return (
    <Stack gap={4}>
      <Reveal delay={REVEAL_PESTANAS_MS}>
        <Tabs
          aria-label="Filtrar viajes por estado"
          idBase={idBase}
          items={pestanas}
          valor={pestanaActiva}
          onChange={onPestanaChange}
          actions={
            <SearchField
              value={texto}
              onChange={onTextoChange}
              aria-label="Buscar viaje por ID"
              placeholder="Buscar por ID"
              clearLabel="Borrar búsqueda"
              // El mismo tag que aplica la pestaña activa.
              tag={
                estado !== undefined
                  ? {
                      etiqueta: etiquetaActiva,
                      quitarLabel: `Quitar filtro ${etiquetaActiva}`,
                      onQuitar: () => onPestanaChange(TODOS),
                    }
                  : undefined
              }
              className="w-full max-w-100"
            />
          }
        />
      </Reveal>
      <Reveal delay={REVEAL_TABLA_MS}>
        <TabPanel idBase={idBase} valor={pestanaActiva} className="flex flex-col gap-4">
          <DataTable
            aria-label={`Viajes de tu cuenta: ${etiquetaActiva}`}
            columns={crearColumnas(estado)}
            data={visibleRows}
            rowKey={(viaje) => viaje.id}
            onRowClick={(viaje) =>
              void navigate({
                to: '/viajes/$viajeId',
                params: { viajeId: viaje.id },
                search: conservarFiltro(estado),
              })
            }
            emptyState={
              <EmptyState
                size="sm"
                title="Sin resultados"
                description={
                  busqueda === ''
                    ? 'Ningún viaje está en este estado.'
                    : `Ningún viaje con ID "${texto.trim()}" en esta pestaña.`
                }
              />
            }
          />
          {filtrados.length > 0 && (
            <Pagination
              page={currentPage}
              pageSize={HISTORIAL_PAGE_SIZE}
              total={filtrados.length}
              onPageChange={setPage}
            />
          )}
        </TabPanel>
      </Reveal>
    </Stack>
  );
}
