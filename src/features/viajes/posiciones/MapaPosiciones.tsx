/*
 * Mapa de la escolta para el cliente, con Leaflet (DEC-159 #16.10; copiado y adaptado del
 * panel interno). Se carga de forma perezosa desde `SeguimientoPosiciones` para no meter
 * Leaflet en el bundle inicial ni en jsdom. El cliente solo ve «Escolta {orden}»: la marca
 * no recibe ni pinta placas, número económico ni ids (DEC-159 #16.12).
 *
 * Mapa base: servicio en línea del INEGI para la prueba (DEC-159 #16.10.1), con la
 * atribución de sus Términos de Libre Uso. Origen configurable en `configMapaBase.ts`.
 * TODO(Angel/Lead): es un servidor ajeno y sin garantía de servicio publicada; la
 * decisión del proveedor para producción sigue abierta.
 */

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { configMapaBase } from './configMapaBase';
import type { TonoPosicion } from './estadoPosicion';

export interface MarcaUnidad {
  readonly orden: number;
  /** «Escolta 1», más el estado de la posición («En marcha», «Estacionado desde 15:27»…). */
  readonly etiqueta: string;
  readonly tono: TonoPosicion;
  readonly lat: number;
  readonly lon: number;
}

/** Escapa la etiqueta antes de meterla al HTML del `divIcon`. */
function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
}

/**
 * Color Y forma por tono: activa = círculo del color primario; inactiva = círculo gris; alerta (sin
 * señal) = rombo de advertencia. Solo tokens del tema (sin colores nuevos). Así «sin señal» no se confunde con «estacionado» ni siquiera sin ver el color, y
 * la etiqueta de la marca repite el estado en texto.
 */
const ESTILO_MARCA: Readonly<Record<TonoPosicion, string>> = {
  activa: 'border-radius:50%;background:var(--ui-color-primary)',
  inactiva: 'border-radius:50%;background:var(--ui-color-text-muted)',
  alerta: 'border-radius:2px;transform:rotate(45deg);background:var(--ui-color-warning)',
};
export default function MapaPosiciones({ marcas }: { readonly marcas: readonly MarcaUnidad[] }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!contenedor.current) return;
    const instancia = L.map(contenedor.current).setView([19.43, -99.13], 5);
    const base = configMapaBase(import.meta.env);
    const opciones = { maxZoom: base.maxZoom, attribution: base.atribucion };
    (base.tipo === 'wms'
      ? L.tileLayer.wms(base.url, {
          ...opciones,
          layers: base.capa,
          format: base.formato,
          version: '1.1.1',
        })
      : L.tileLayer(base.url, opciones)
    ).addTo(instancia);
    mapa.current = instancia;
    return () => {
      instancia.remove();
      mapa.current = null;
    };
  }, []);

  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia || marcas.length === 0) return;
    // Sin interpolación: cada vuelta del polling reemplaza las marcas en su posición reportada.
    // `divIcon` evita los PNG por defecto, que el bundler no resuelve. El punto queda en el
    // anclaje exacto (centro del ícono de 16 px); la etiqueta se desplaza a su derecha.
    const capa = L.layerGroup(
      marcas.map((marca) => {
        const nombre = escaparHtml(marca.etiqueta);
        return L.marker([marca.lat, marca.lon], {
          title: marca.etiqueta,
          alt: marca.etiqueta,
          icon: L.divIcon({
            className: '',
            iconSize: [16, 16],
            iconAnchor: [8, 8],
            html:
              `<span role="img" aria-label="${nombre}" style="position:absolute;left:-8px;top:-8px;` +
              `width:16px;height:16px;box-sizing:border-box;${ESTILO_MARCA[marca.tono]};` +
              'border:3px solid var(--ui-color-surface,#fff);' +
              'box-shadow:0 0 0 1.5px var(--ui-color-text,#111),0 1px 4px rgba(0,0,0,.5)"></span>' +
              '<span class="ui-text-body-xs" style="position:absolute;left:22px;top:-6px;' +
              'background:var(--ui-color-surface,#fff);color:var(--ui-color-text,#111);' +
              'border:1px solid var(--ui-color-border,#999);border-radius:4px;padding:2px 6px;' +
              `white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.3)">${nombre}</span>`,
          }),
        });
      }),
    ).addTo(instancia);
    return () => {
      capa.remove();
    };
  }, [marcas]);

  // El encuadre depende solo de las coordenadas: un cambio de etiqueta (reloj) no quita el zoom.
  const coordenadas = marcas.map((m) => `${m.lat},${m.lon}`).join(';');
  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia || coordenadas === '') return;
    const limites = L.latLngBounds(
      coordenadas.split(';').map((c) => c.split(',').map(Number) as [number, number]),
    );
    // Margen amplio, sobre todo a la derecha, para que ninguna etiqueta quede cortada.
    // maxZoom 17: el INEGI no sirve más cerca (verificado). Una sola unidad: zoom fijo.
    if (!coordenadas.includes(';')) instancia.setView(limites.getCenter(), 15, { animate: false });
    else
      instancia.fitBounds(limites, {
        paddingTopLeft: [60, 60],
        paddingBottomRight: [200, 60],
        maxZoom: 17,
        animate: false,
      });
  }, [coordenadas]);

  return (
    <div
      ref={contenedor}
      role="region"
      aria-label="Mapa de la escolta"
      style={{ height: '20rem', width: '100%', borderRadius: 'var(--ui-radius-md, 8px)' }}
    />
  );
}
