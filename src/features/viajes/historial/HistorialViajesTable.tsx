/*
 * HistorialViajesTable: la tabla del Historial de Viajes.
 *
 * Lista SOLICITUDES y VIAJES en un solo listado (E2-HU-011 V2, DEC-148 #32). Una solicitud
 * que aún no se aprueba no tiene viaje: se pinta con su propio chip y su ID no es enlace
 * (todavía no hay detalle de solicitud). Al aprobarse, la misma fila pasa a ser el viaje.
 * La prop se sigue llamando `viajes` por compatibilidad, pero acepta las dos clases de fila.
 *
 * Presentacional: recibe las filas por props y no llama a la API. Usa `FilterTable` de
 * `@ai27-tech/ui`, que compone la barra de filtros (`FilterBar` con su `Select`) y la
 * `Table` en un solo bloque, y `Pagination` debajo. No se les cambia el aspecto desde aquí.
 *
 * FILTRO POR ESTADO: cableado (E9-T3 / AI27-22). El select de estado navega con un
 * search param de la ruta; el `loader` lo lee con `loaderDeps` y bff devuelve la
 * pagina ya filtrada. El filtrado es del SERVIDOR: la lista completa no vive en el
 * navegador. `estado` es el UNICO filtro que el contrato `listarViajes` y `listarSolicitudes`
 * soportan hoy.
 *
 * TODO(contracts): la PAGINACION sigue siendo estado de UI que recorta en cliente
 * sobre la pagina que bff devolvio. El contrato expone `cursor`, pero mover la
 * paginacion a search param + `cursor` es un paso aparte; aqui se prioriza cerrar el
 * filtro por estado. La lista completa no debe acumularse en el navegador.
 */

import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Truck } from 'lucide-react';
import {
  EmptyState,
  FilterTable,
  Pagination,
  Stack,
  type Column,
  type FilterDefinition,
  type SelectOption,
} from '@ai27-tech/ui';
import { EstadoSolicitud, EstadoViaje, type FiltroEstado } from '@/lib/contracts';
import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';
import { EstadoSolicitudChip } from '@/features/viajes/EstadoSolicitudChip';
import { EstadoViajeChip } from '@/features/viajes/EstadoViajeChip';
import { conservarFiltro } from '@/features/viajes/filtroEstado';

/**
 * Registros por página del historial.
 */
export const HISTORIAL_PAGE_SIZE = 10;
/*
 * Opciones del filtro. Mezclan estados de la solicitud (Solicitado, Cotizado, Pagado, Vencida)
 * y del viaje (Aprobado, En tránsito, Cerrado). `Cancelado` existe en los dos y trae ambos.
 * Los textos son una propuesta pendiente de validar con producto (ver `EstadoSolicitudChip`).
 */
const OPCIONES_ESTADO: SelectOption[] = [
  { value: EstadoSolicitud.Solicitado, label: 'Solicitado' },
  { value: EstadoSolicitud.Cotizado, label: 'Cotizado' },
  { value: EstadoSolicitud.Pagado, label: 'Pagado' },
  { value: EstadoViaje.Aprobado, label: 'Aprobado' },
  { value: EstadoViaje.EnTransito, label: 'En tránsito' },
  { value: EstadoViaje.Cerrado, label: 'Cerrado' },
  { value: EstadoViaje.CanceladoPorCliente, label: 'Cancelado' },
  { value: EstadoSolicitud.Vencida, label: 'Vencida' },
];

const FILTROS: FilterDefinition[] = [
  {
    key: 'estado',
    label: 'Estado',
    placeholder: 'Todos los estados',
    options: OPCIONES_ESTADO,
  },
];

/*
 * Columnas mínimas apegadas al contrato `ViajeResumen` ({id, estado, origen}). Las
 * columnas Folio/Fecha, Ruta (destino/sitios), Vehículo/Conductor y Reporte de
 * Seguridad se retiraron: el contrato no las define. Volverán cuando el contrato las
 * publique. Ver docs/decisiones/2026-recorte-al-contrato-bff.md.
 *
 * Es función del filtro activo: el enlace al detalle lleva el `estado` del historial para
 * que volver al historial regrese al mismo listado filtrado.
 */
function crearColumnas(estado: FiltroEstado | undefined): Column<FilaHistorial>[] {
  return [
    {
      key: 'id',
      header: 'ID',
      cell: (fila) =>
        // Una solicitud aún no tiene detalle: se muestra el ID como texto, no como enlace a
        // `/viajes/{id}`, que respondería 404 mientras no exista el viaje.
        esSolicitud(fila) ? (
          <span className="font-semibold">{fila.id}</span>
        ) : (
          <Link
            to="/viajes/$viajeId"
            params={{ viajeId: fila.id }}
            search={conservarFiltro(estado)}
            onClick={(evento) => evento.stopPropagation()}
            className="text-primary font-semibold hover:underline"
          >
            {fila.id}
          </Link>
        ),
    },
    { key: 'origen', header: 'Origen', accessor: 'origen' },
    {
      key: 'estado',
      header: 'Estado',
      cell: (fila) =>
        esSolicitud(fila) ? (
          <EstadoSolicitudChip estado={fila.estado} />
        ) : (
          <EstadoViajeChip estado={fila.estado} />
        ),
    },
  ];
}

export function HistorialViajesTable({
  viajes,
  estado,
  cargando = false,
}: {
  readonly viajes: readonly FilaHistorial[];
  /** Estado seleccionado hoy (viene del search param de la ruta). Vacio = todos. */
  readonly estado?: FiltroEstado | undefined;
  readonly cargando?: boolean;
}) {
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  /*
   * Cambiar el select de estado navega con el nuevo search param. `''` = todos, asi
   * que se limpia el search param. El loader re-corre por `loaderDeps` y bff devuelve
   * la pagina ya filtrada: el filtrado es del SERVIDOR, no del navegador.
   */
  function onEstadoChange(_clave: string, valor: string) {
    void navigate({
      to: '/viajes',
      search: valor === '' ? {} : conservarFiltro(valor),
    });
    // Al cambiar el filtro, volver a la primera pagina del nuevo resultado.
    setPage(1);
  }

  function limpiarFiltros() {
    void navigate({ to: '/viajes', search: {} });
    setPage(1);
  }

  // Sin viajes Y sin filtro activo: la cuenta no tiene viajes. No hay nada que
  // filtrar, asi que se muestra el vacio sin la barra de filtros.
  if (!cargando && viajes.length === 0 && estado === undefined) {
    return (
      <EmptyState
        icon={<Truck />}
        title="No hay viajes en el historial"
        description="Cuando se registren solicitudes o viajes aparecerán aquí."
      />
    );
  }

  // La pagina se acota al rango valido: si la lista encoge, no se queda una pagina
  // fuera de rango pintando un cuerpo vacio.
  const totalPages = Math.max(1, Math.ceil(viajes.length / HISTORIAL_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * HISTORIAL_PAGE_SIZE;
  const visibleRows = viajes.slice(start, start + HISTORIAL_PAGE_SIZE);

  return (
    <Stack gap={4}>
      <FilterTable
        aria-label="Historial de viajes de tu cuenta, con su origen y estado"
        columns={crearColumnas(estado)}
        data={[...visibleRows]}
        rowKey={(fila) => fila.id}
        loading={cargando}
        loadingRows={HISTORIAL_PAGE_SIZE}
        onRowClick={(fila) => {
          // Una solicitud todavía no tiene detalle al que ir.
          if (esSolicitud(fila)) return;
          void navigate({
            to: '/viajes/$viajeId',
            params: { viajeId: fila.id },
            search: conservarFiltro(estado),
          });
        }}
        filters={FILTROS}
        filterValues={{ estado: estado ?? '' }}
        onFilterChange={onEstadoChange}
        onClear={limpiarFiltros}
        // El conteo lo da `Pagination`; `FilterTable` no repite uno propio.
        hideCount
        // Filtro activo sin coincidencias: el `emptyState` de la propia tabla lo
        // explica, sin un segundo bloque de vacio y sin perder la barra de filtros.
        emptyState={
          <EmptyState
            size="sm"
            title="Sin resultados"
            description="Ningún viaje ni solicitud coincide con el estado seleccionado."
          />
        }
      />
      {!cargando && viajes.length > 0 && (
        <Pagination
          page={currentPage}
          pageSize={HISTORIAL_PAGE_SIZE}
          total={viajes.length}
          onPageChange={setPage}
        />
      )}
    </Stack>
  );
}
