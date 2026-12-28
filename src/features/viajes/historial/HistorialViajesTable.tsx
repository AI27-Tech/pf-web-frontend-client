/*
 * Historial de solicitudes y viajes (DEC-148 #32). Las pestañas agrupan por paso del recorrido
 * (`pasosViaje.ts`, pendiente de validar con Product Management) y todo se filtra, ordena y pagina
 * en el cliente sobre la lista completa.
 */
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Search, Truck, X } from 'lucide-react';
import {
  Button,
  EmptyState,
  Inline,
  Input,
  Pagination,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Table,
  Tabs,
  type Column,
  type SortState,
} from '@ai27-tech/ui';
import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';
import { formatDateTime } from '@/lib/utils';
import { EstadoSolicitudChip } from '@/features/viajes/EstadoSolicitudChip';
import { EstadoViajeChip } from '@/features/viajes/EstadoViajeChip';
import { conservarFiltro } from '@/features/viajes/filtroEstado';
import {
  CLAVES_PASO,
  PASOS_VIAJE,
  esClavePaso,
  type ClavePaso,
} from '@/features/viajes/pasosViaje';
import { coincideConBusqueda } from './busquedaHistorial';
import { textoDestino, textoOSinDato, textoTracto } from './formatoCeldas';
import { IndicadorViaje } from './IndicadorViaje';
import { esClaveOrden, ordenarViajes, type Orden } from './ordenViajes';
import { useIndicadoresPorViaje } from './useIndicadoresPorViaje';
import { contarPorPaso, filasDelPaso } from './viajesPorPaso';
import { revelar, revelarPropio } from '@/lib/revelar';

export const HISTORIAL_PAGE_SIZE = 10;

const TODOS = 'todos';

/** En teléfono, la tarjeta cerrada muestra el ID y el estado. */
const COLUMNAS_RESUMEN = ['id', 'estado'];

function pieDeTarjeta(fila: FilaHistorial, estado: ClavePaso | undefined) {
  const clase = 'text-primary font-semibold hover:underline';
  if (esSolicitud(fila)) {
    return (
      <Link
        to="/solicitudes/$solicitudId"
        params={{ solicitudId: fila.id }}
        search={conservarFiltro(estado)}
        className={clase}
      >
        Ver detalle
      </Link>
    );
  }
  return (
    <Link
      to="/viajes/$viajeId"
      params={{ viajeId: fila.id }}
      search={conservarFiltro(estado)}
      className={clase}
    >
      Ver detalle
    </Link>
  );
}

function sinSalto(contenido: ReactNode) {
  return <span className="whitespace-nowrap">{contenido}</span>;
}

function fechaDe(fila: FilaHistorial) {
  const fecha = fila.fecha_hora_servicio;
  return textoOSinDato(fecha ? formatDateTime(fecha) : undefined);
}

function crearColumnas(estado: ClavePaso | undefined): Column<FilaHistorial>[] {
  return [
    {
      key: 'id',
      header: 'ID',
      sortable: true,
      cell: (fila) =>
        esSolicitud(fila) ? (
          <Link
            to="/solicitudes/$solicitudId"
            params={{ solicitudId: fila.id }}
            search={conservarFiltro(estado)}
            onClick={(evento) => evento.stopPropagation()}
            className="text-primary font-semibold whitespace-nowrap hover:underline"
          >
            {fila.id}
          </Link>
        ) : (
          <Link
            to="/viajes/$viajeId"
            params={{ viajeId: fila.id }}
            search={conservarFiltro(estado)}
            onClick={(evento) => evento.stopPropagation()}
            className="text-primary font-semibold whitespace-nowrap hover:underline"
          >
            {fila.id}
          </Link>
        ),
    },
    { key: 'origen', header: 'Origen', sortable: true, cell: (fila) => fila.origen },
    {
      key: 'destino',
      header: 'Destino',
      sortable: true,
      cell: (fila) => textoOSinDato(textoDestino(fila.destinos)),
    },
    {
      key: 'tracto',
      header: 'Tracto',
      sortable: true,
      cell: (fila) => sinSalto(textoOSinDato(textoTracto(fila.tracto))),
    },
    {
      key: 'fecha',
      header: 'Fecha del servicio',
      sortable: true,
      cell: (fila) => sinSalto(fechaDe(fila)),
    },
    {
      key: 'estado',
      header: 'Estado',
      sortable: true,
      cell: (fila) =>
        esSolicitud(fila) ? (
          <EstadoSolicitudChip estado={fila.estado} />
        ) : (
          <EstadoViajeChip estado={fila.estado} />
        ),
    },
    {
      key: 'incidencias',
      header: 'Incidencias',
      align: 'center',
      sortable: true,
      cell: (fila) => (esSolicitud(fila) ? null : <IndicadorViaje viajeId={fila.id} />),
    },
  ];
}

function Buscador({
  value,
  onChange,
  etiqueta,
  onQuitarEtiqueta,
}: {
  readonly value: string;
  readonly onChange: (valor: string) => void;
  readonly etiqueta?: string | undefined;
  readonly onQuitarEtiqueta: () => void;
}) {
  return (
    <div role="search" className="w-full max-w-100">
      <Input
        type="search"
        size="sm"
        value={value}
        onChange={(evento) => onChange(evento.target.value)}
        clearable
        onClear={() => onChange('')}
        aria-label="Buscar viaje por ID, origen, destino o tracto"
        placeholder="Buscar por ID, origen, destino o tracto"
        autoComplete="off"
        spellCheck={false}
        startAdornment={
          <Inline gap={2} align="center" wrap={false}>
            <Search aria-hidden="true" className="size-4" />
            {etiqueta !== undefined && (
              <Button
                size="sm"
                variant="secondary"
                endIcon={<X aria-hidden="true" />}
                onClick={onQuitarEtiqueta}
                aria-label={`Quitar filtro ${etiqueta}`}
              >
                {etiqueta}
              </Button>
            )}
          </Inline>
        }
      />
    </div>
  );
}

export function HistorialViajesTable({
  viajes,
  estado,
  cargando = false,
}: {
  readonly viajes: readonly FilaHistorial[];
  readonly estado?: ClavePaso | undefined;
  readonly cargando?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [texto, setTexto] = useState('');
  const [orden, setOrden] = useState<Orden | null>(null);
  const navigate = useNavigate();

  function onTextoChange(valor: string) {
    setTexto(valor);
    setPage(1);
  }

  function onOrdenChange(nuevo: SortState | null) {
    setOrden(
      nuevo !== null && esClaveOrden(nuevo.key)
        ? { clave: nuevo.key, direccion: nuevo.direction }
        : null,
    );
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

  const busqueda = texto.trim().toLowerCase();
  const coincidentes =
    busqueda === '' ? viajes : viajes.filter((fila) => coincideConBusqueda(fila, busqueda));
  const conteo = contarPorPaso(coincidentes);
  const filtradas = filasDelPaso(coincidentes, estado);
  const indicadorDe = useIndicadoresPorViaje(filtradas, orden?.clave === 'incidencias');
  const ordenadas = ordenarViajes(filtradas, orden, indicadorDe);

  const pestanas = [
    { valor: TODOS, etiqueta: 'Todos', conteo: conteo.todos },
    ...CLAVES_PASO.map((clave, indice) => ({
      valor: clave,
      etiqueta: PASOS_VIAJE[indice] ?? clave,
      conteo: conteo.porClave[clave],
    })),
  ];
  const columnas = crearColumnas(estado);

  if (cargando) {
    return (
      <Stack gap={4}>
        <Tabs variant="line" loading>
          <TabList>
            {pestanas.map((pestana) => (
              <Tab key={pestana.valor} value={pestana.valor}>
                {pestana.etiqueta}
              </Tab>
            ))}
          </TabList>
        </Tabs>
        <Table
          variant="card"
          loading
          loadingRows={HISTORIAL_PAGE_SIZE - 2}
          aria-label="Viajes de tu cuenta"
          columns={columnas}
          data={[]}
        />
      </Stack>
    );
  }

  if (viajes.length === 0) {
    return (
      <EmptyState
        {...revelarPropio()}
        icon={<Truck />}
        title="No hay viajes en el historial"
        description="Cuando se registren solicitudes o viajes aparecerán aquí."
        action={
          <Button variant="primary" onClick={() => void navigate({ to: '/viajes/new' })}>
            Solicitar servicio
          </Button>
        }
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(ordenadas.length / HISTORIAL_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * HISTORIAL_PAGE_SIZE;
  const visibleRows = ordenadas.slice(start, start + HISTORIAL_PAGE_SIZE);

  const pestanaActiva = estado ?? TODOS;
  const etiquetaActiva = pestanas.find((p) => p.valor === pestanaActiva)?.etiqueta ?? 'Todos';

  return (
    <Tabs
      {...revelar()}
      variant="line"
      focusStyle="outline"
      activationMode="manual"
      sharedPanel
      value={pestanaActiva}
      onChange={onPestanaChange}
    >
      <TabList
        aria-label="Filtrar viajes por estado"
        trailing={
          <Buscador
            value={texto}
            onChange={onTextoChange}
            etiqueta={estado !== undefined ? etiquetaActiva : undefined}
            onQuitarEtiqueta={() => onPestanaChange(TODOS)}
          />
        }
      >
        {pestanas.map((pestana) => (
          <Tab key={pestana.valor} value={pestana.valor} count={pestana.conteo}>
            {pestana.etiqueta}
          </Tab>
        ))}
      </TabList>
      <TabPanel>
        <Stack gap={4}>
          <Table
            variant="card"
            responsive="accordion"
            summaryColumns={COLUMNAS_RESUMEN}
            rowFooter={(fila) => pieDeTarjeta(fila, estado)}
            hoverable="accent"
            aria-label={`Viajes de tu cuenta: ${etiquetaActiva}`}
            columns={columnas}
            data={[...visibleRows]}
            rowKey={(fila) => fila.id}
            sort={orden === null ? null : { key: orden.clave, direction: orden.direccion }}
            onSortChange={onOrdenChange}
            allowUnsort
            onRowClick={(fila) => {
              if (esSolicitud(fila)) {
                void navigate({
                  to: '/solicitudes/$solicitudId',
                  params: { solicitudId: fila.id },
                  search: conservarFiltro(estado),
                });
                return;
              }
              void navigate({
                to: '/viajes/$viajeId',
                params: { viajeId: fila.id },
                search: conservarFiltro(estado),
              });
            }}
            emptyState={
              <EmptyState
                size="sm"
                title="Sin resultados"
                description={
                  busqueda === ''
                    ? 'Ningún viaje ni solicitud está en este estado.'
                    : `Ningún viaje coincide con "${texto.trim()}" en esta pestaña.`
                }
              />
            }
          />
          {filtradas.length > 0 && (
            <Pagination
              page={currentPage}
              pageSize={HISTORIAL_PAGE_SIZE}
              total={filtradas.length}
              onPageChange={setPage}
            />
          )}
        </Stack>
      </TabPanel>
    </Tabs>
  );
}
