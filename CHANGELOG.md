# CHANGELOG

## 2026:12:07 13:00

**Resumen:** La carga del recorrido, de las incidencias y de los mensajes del detalle del viaje se ve como bloques sólidos de tarjeta, y se borra código sin uso.
**Cambios:**

- **Recorrido en `loading`:** un bloque `Skeleton` de 122 px (el alto de la tarjeta cargada) con el radio de `Card`, en lugar de `Timeline loading`, que en horizontal se salía de la tarjeta y medía 14 px más. Se eliminó de `ViajeDetailSection.css` la regla que parchaba ese `loading`. La ruta de la solicitud (`SolicitudVistaPrevia`) sigue con `Timeline loading`.
- **Incidencias en `loading`:** dos bloques `Skeleton` de 68 px (el alto de una `Alert` cargada) en lugar de `Alert loading`.
- **Mensajes en `loading`:** tres burbujas `Skeleton` (60 %, 80 % y 50 % de ancho, del lado ajeno, propio y ajeno) y un bloque de 86 px en lugar de la caja de mensaje (`MessageBox`), con el radio de 16 px de la caja. Ya no se usa `MessageThread loading`.
- Con esto el detalle en `loading` coincide con el cargado a ±1 px: `e2e/journey.spec.ts` vuelve a exigir ±1 px en el recorrido y en «Detalles» (antes toleraba 16 px) y mide los bloques por posición, porque en `loading` el recorrido ya no es una `Card`.
- **Código sin uso eliminado:** `NOTA_EMERGENCIA_MAX_CHARS` (`constants.ts`), `backoffWithJitter` y `formatRelativeTime` (`utils.ts`) y `optionalNumber` (`wire/readers.ts`: ninguna referencia en `src`, `tests` ni `e2e`). `FileDropzone`, `RadioCard` y `FreshnessMark` NO se borran: los usa `src/_desconectado/` (el código desconectado que se conserva) y tienen pruebas en `tests/ui/`.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetailSection.tsx`, `ViajeDetailSection.css`
- `src/features/conversacion/ConversationThread.tsx`, `ConversacionPanel.tsx`
- `src/lib/constants.ts`, `src/lib/utils.ts`, `src/lib/wire/readers.ts`
- `e2e/journey.spec.ts`

## 2026:12:04 21:00

**Resumen:** En teléfono (< 640 px) el Historial muestra los viajes como tarjetas desplegables en lugar de la tabla.
**Cambios:**

- Nuevo `ViajesLista` (`historial/ViajesLista.tsx`): cada viaje es una tarjeta con su ID y su estado; al pulsarla se despliegan origen, destino, tracto, fecha del servicio e incidencias, y un enlace «Ver detalle» (conserva la pestaña activa). Pueden quedar varias abiertas. El botón lleva `aria-expanded`/`aria-controls` y mide 44 px de alto.
- `HistorialViajesTable` pinta la tabla con `max-sm:hidden` y la lista con `sm:hidden`: desde 640 px se ve la tabla, por debajo las tarjetas. Las pestañas, el buscador y la paginación son los mismos para las dos. El mensaje «Sin resultados» es el mismo en las dos.
- En teléfono no hay orden por columna: el orden es de la tabla. Es un componente del portal porque la librería no tiene un desplegable de lista (`Table responsive="stacked"` muestra todos los datos siempre, sin desplegar).
- Pruebas: `movil.spec.ts` (la lista se ve y la tabla no; un viaje se despliega con sus cinco datos y el enlace lleva al detalle; desplegar no ensancha la página) y `historial-resumen.spec.ts` (con 375 px la lista y no la tabla; con 640 px o más al revés). Se comprobó que quitar `max-sm:hidden` o `sm:hidden` hace fallar las pruebas.
  **Archivos modificados:**
- `src/features/viajes/historial/ViajesLista.tsx` (nuevo)
- `src/features/viajes/historial/HistorialViajesTable.tsx`
- `e2e/movil.spec.ts`, `e2e/historial-resumen.spec.ts`

## 2026:12:04 20:00

**Resumen:** Vuelven los cambios de teléfono y tablet que se habían apartado el 2026:12:04 17:00.
**Cambios:**

- **Barra lateral:** el cajón de teléfono (`SidebarTrigger`, `mobileOpen`/`onMobileOpenChange`) y el `z-50` de su contenedor.
- **Burbuja de mensajes:** `usePantallaAncha` en `pantallaAngosta.ts`; arriba a la derecha desde 1024 px y abajo en las demás.
- **Detalle del viaje:** «Incidencias» primero al apilarse (`CLASE_SECCION_INCIDENCIAS`), `max-sm:-mx-4`, `sm:` en la rejilla y `max-lg:pb-16` (`lg:pt-8` vuelve a ser `lg:pt-8`).
- **Encabezado:** acciones a todo el ancho por debajo de 640 px en `PageHeader`.
- **Historial:** `CLASE_RESUMEN` vuelve a ser `'max-lg:hidden'`: las tarjetas de resumen solo se ven desde 1024 px.
- **Pruebas:** vuelven `e2e/movil.spec.ts` y `e2e/historial-resumen.spec.ts` (adaptada a la tarjeta «Cotizaciones por revisar» y a la descripción de «Monitoreos activos»); las pruebas de 1023, 800 y 375 px de `e2e/conversacion.spec.ts`; y las de burbuja arriba y abajo de `ViajeDetailSection.test.tsx`. `e2e/barra-lateral.spec.ts` no se recrea: sus pruebas están en `movil.spec.ts`.
- **Cómo se aplicó:** el parche de `.scratch/responsive-aparte/` ya no aplicaba, porque entre tanto cambió el código (commits `1e43b06` y `bf0ed3e`, con cotizaciones y otros cambios). Se mezclaron los cambios archivo por archivo contra el estado actual, a mano donde chocaban (`AppShell.tsx`, `ConversacionLateral.tsx`, `detalleLayout.ts`).
  **Archivos modificados:**
- `src/app/shell/AppShell.tsx`
- `src/lib/pantallaAngosta.ts`
- `src/features/conversacion/ConversacionLateral.tsx`
- `src/features/viajes/detalleLayout.ts`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/components/ui/PageHeader.tsx`
- `src/features/viajes/historial/resumenVisible.ts`
- `e2e/movil.spec.ts`, `e2e/historial-resumen.spec.ts`, `e2e/conversacion.spec.ts`
- `tests/viajes/ViajeDetailSection.test.tsx`

## 2026:12:04 19:30

**Resumen:** «Monitoreos activos» lleva una línea de texto bajo la cifra, como las otras tres tarjetas.

**Cambios:**

- `HistorialStats`: «Monitoreos activos» muestra «Viajes en curso ahora» (o «Sin viajes en curso» si la cifra es 0). Es un texto fijo, sin regla de negocio; si se prefiere un desglose por estado, se cambia ahí.
- Como las cuatro tarjetas ya llevan descripción, el alto mínimo de `loading` (`--ui-gradient-card-min-height`) se aplica a todas.
- `e2e/historial-resumen.spec.ts` comprueba el texto nuevo.

  **Archivos modificados:**

- `src/features/viajes/historial/HistorialStats.tsx`
- `e2e/historial-resumen.spec.ts`

## 2026:12:04 19:00

**Resumen:** En las tarjetas del Historial, «Monto asegurado» se reemplaza por «Cotizaciones por revisar» (con su vencimiento) y «Viajes totales» muestra cuántos van solicitados y cuántos finalizados.

**Cambios:**

- **«Cotizaciones por revisar»** (tono `warning`): cuenta las solicitudes en `COTIZADO` (`GET /solicitudes?estado=COTIZADO`). La línea de abajo dice cuándo vence la más próxima, a partir de `cotizacion.vigente_hasta` (último día de vigencia, contado en `America/Mexico_City`): «Vence hoy», «Vence mañana», «Vence en 3 días», «La más próxima vence en 3 días» (si hay varias) o «Ya venció». Sin cotizaciones: «Sin cotizaciones pendientes».
- **Falla aislada:** esta tarjeta tiene su propia lectura. Mientras llega se pinta en `loading` sola, y si falla muestra «—» y «No se pudo cargar»; las otras tres tarjetas y la tabla no esperan por ella.
- **«Viajes totales»** agrega la línea «N solicitados · N finalizados». Usa el agrupamiento de `pasosViaje.ts`: solicitados = paso Solicitado (`SOLICITADO` y `APROBADO`), finalizados = paso Entregado (`CERRADO`). Ese agrupamiento sigue pendiente de validar con Product Management.
- **BRECHA DE VERSIÓN:** `listarSolicitudes` existe en el contrato desde tracer.53; el portal tiene fijado tracer.37. Por eso `SolicitudResumen` (subconjunto de `Solicitud`) es un tipo PROVISIONAL en `lib/contracts/dominio.ts`. No se subió el contrato: tracer.53 cambia la máquina de estados del viaje (quita `SOLICITADO` y los rechazos, y renombra `CANCELADO` a `CANCELADO_POR_CLIENTE`). Contra un `bff` que aún no publique `/solicitudes`, la tarjeta muestra el estado de falla.
- Se retiró `monto_asegurado` (tipo `MontoAsegurado`, campo de `ViajeResumen`, datos del mock y `montoAsegurado.ts`): no existe en el contrato y nada más lo usaba.
- Mocks: `GET /solicitudes` con filtro `?estado=` y paginación; las vigencias son relativas a hoy (3, 9 y 12 días) para que no caduquen.
- Pruebas: `e2e/historial-resumen.spec.ts` actualizado a las etiquetas y textos nuevos (el esqueleto sigue midiendo lo mismo que las tarjetas cargadas); `tests/viajes/HistorialViajesSection.test.tsx` simula `listSolicitudes`.

  **Archivos modificados:**

- `src/features/viajes/historial/HistorialStats.tsx`
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/features/viajes/historial/cotizacionesPorRevisar.ts` (nuevo)
- `src/features/viajes/historial/useCotizacionesPorRevisar.ts` (nuevo)
- `src/features/viajes/historial/montoAsegurado.ts` (eliminado)
- `src/lib/api/solicitudes.ts` (nuevo)
- `src/lib/contracts/dominio.ts`, `src/lib/contracts/index.ts`
- `src/mocks/data.ts`, `src/mocks/handlers.ts`
- `e2e/historial-resumen.spec.ts`, `tests/viajes/HistorialViajesSection.test.tsx`

## 2026:12:04 18:00

**Resumen:** El Historial pinta su carga con las mismas pantallas (`HistorialStats` y `HistorialViajesTable` con `cargando`). Se elimina `HistorialSkeleton`, la última maqueta de carga aparte.
**Cambios:**

- `HistorialStats` recibe `cargando` (y `actuales` pasa a ser opcional): sin las incidencias actuales, o cargando, pinta las cuatro tarjetas `Stat variant="gradient" loading` con sus etiquetas reales para lectores de pantalla. El parche de alto mínimo de las dos tarjetas con descripción (`--ui-gradient-card-min-height`) pasó aquí, comentado, hasta que `Stat` en `loading` reserve esa línea.
- `HistorialViajesTable` recibe `cargando`: pinta `Tabs loading` con las cinco pestañas y `Table variant="card" loading` de 8 filas, con las columnas reales. Va antes del caso «No hay viajes», que sin datos aún sería falso.
- `HistorialViajesSection` pasa `cargando` a los dos y envuelve el bloque en un `role="status"` con el nombre «Cargando historial de viajes» mientras carga (lo usan las pruebas). La ruta pendiente sigue siendo `<HistorialViajesSection viajes={[]} cargando />`.
- Se eliminó `src/features/viajes/historial/HistorialSkeleton.tsx`. El portal ya no tiene ninguna maqueta de carga aparte: formulario, detalle e Historial se pintan con sus propios componentes en `loading`.
- Sin cambios de tamaño: la tabla en carga sigue siendo de 8 filas y sin la barra de paginación, así que la página es más corta que ya cargada (913 contra 1183 px a 1440 px); el contenido de arriba no se mueve.
  **Archivos modificados:**
- `src/features/viajes/historial/HistorialStats.tsx`
- `src/features/viajes/historial/HistorialViajesTable.tsx`
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/features/viajes/historial/HistorialSkeleton.tsx` (eliminado)

## 2026:12:04 17:00

**Resumen:** Se apartan, hasta nuevo aviso, todos los cambios de teléfono y tablet hechos en esta sesión. El portal queda pensado solo para escritorio; los cambios se pueden volver a aplicar con un parche.
**Cambios:**

- **Apartado:** el cajón de la barra lateral y su botón de menú (`SidebarTrigger`, `mobileOpen`, `z-50`); la burbuja de mensajes abajo en pantallas angostas (`usePantallaAncha`: ahora va siempre arriba); en el detalle, «Incidencias» primero al apilarse, `max-sm:-mx-4`, `sm:` en la rejilla y `max-lg:pb-16` (`lg:pt-8` pasa a `pt-8`); las acciones a todo el ancho en `PageHeader`; y las tarjetas de resumen del Historial ocultas por debajo de 1024 px (ahora se ven en todos los tamaños, `CLASE_RESUMEN` es `undefined`).
- **Se conserva** lo que ya existía antes de estos cambios: la barra arranca contraída por debajo de 1024 px, y las dos columnas del detalle se apilan cuando su contenedor mide menos de 36 rem.
- **Pruebas:** `e2e/movil.spec.ts` se retira; sus pruebas de escritorio pasan a `e2e/barra-lateral.spec.ts`. Se quitan las de 1023, 800 y 375 px de `e2e/conversacion.spec.ts` y `e2e/historial-resumen.spec.ts`, y la de «burbuja abajo» de `ViajeDetailSection.test.tsx`.
- **Cómo volver:** `.scratch/responsive-aparte/` guarda las copias de antes y después y `restaurar.patch` (ver `LEEME.md`). Se comprobó que el parche deja `src`, `e2e` y `tests` idénticos a como estaban.
- **Efecto conocido:** por debajo de 640 px la barra de la librería es un panel fuera de pantalla que solo abre `SidebarTrigger`; sin ese botón, en un teléfono no se puede abrir el menú.
  **Archivos modificados:**
- `src/app/shell/AppShell.tsx`
- `src/lib/pantallaAngosta.ts`
- `src/features/conversacion/ConversacionLateral.tsx`
- `src/features/viajes/detalleLayout.ts`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/components/ui/PageHeader.tsx`
- `src/features/viajes/historial/resumenVisible.ts`
- `e2e/barra-lateral.spec.ts` (nuevo), `e2e/movil.spec.ts` (eliminado), `e2e/conversacion.spec.ts`, `e2e/historial-resumen.spec.ts`
- `tests/viajes/ViajeDetailSection.test.tsx`

## 2026:12:04 16:00

**Resumen:** El detalle del viaje pinta su carga con la misma pantalla (`ViajeDetailSection cargando`) y el recorrido usa el `loading` de `Timeline`. Se elimina `ViajeDetailPendiente`, que repetía la estructura.
**Cambios:**

- `ViajeDetailSection` acepta `cargando` (con `viajeId` en lugar de `viaje`): mismo encabezado, mismas secciones y las mismas tarjetas, con `Badge`, `Timeline`, `DescriptionList` y `Alert` en `loading`. Cargando no hay acciones, ni burbuja de conversación, ni animación de entrada; al llegar los datos el bloque anima en su lugar (no se vuelve a montar). La rejilla lleva `role="status"` y el nombre «Cargando el detalle del viaje».
- Se eliminó `src/features/viajes/ViajeDetailPendiente.tsx`. `ViajeDetalle` y la ruta del detalle usan `<ViajeDetailSection cargando viajeId=… />`.
- `Reveal` gana `inactive`: sin animación mientras la pantalla carga. `NuevaSolicitudForm` lo usa en lugar del ayudante `Entrada` que se había agregado, que se eliminó.
- El recorrido en `loading` es el de la librería y no coincide del todo con el cargado: la tarjeta mide unos 14 px más (136 contra 122 px) y «Detalles» baja lo mismo. Además, en horizontal la lista en carga hereda el relleno lateral de 327 px del `ol` y se sale de la tarjeta; `ViajeDetailSection.css` lo anula con una regla que se puede borrar cuando la librería respete la orientación en `loading` (brief 8, punto 2).
- `e2e/journey.spec.ts`: la prueba de que la carga ocupa el mismo lugar que lo cargado tolera 16 px en la posición vertical de «Detalles» por esa diferencia; todo lo demás sigue en ±1 px.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailSection.css`
- `src/features/viajes/ViajeDetailPendiente.tsx` (eliminado)
- `src/features/viajes/ViajeDetalle.tsx`
- `src/features/viajes/NuevaSolicitudForm.tsx`
- `src/features/viajes/detalleLayout.ts`
- `src/features/viajes/useDetalleListo.ts`
- `src/routes/_private/viajes/$viajeId/index.tsx`
- `src/components/ui/Reveal.tsx`
- `e2e/journey.spec.ts`

## 2026:12:04 15:00

**Resumen:** «Solicitar nuevo servicio» y el detalle del viaje pintan su carga con los estados `loading` de la librería (`Form`, `DescriptionList`, `Alert` y `Badge`). Ya no hay esqueletos propios en esas dos pantallas.
**Cambios:**

- `NuevaSolicitudForm` recibe `cargando`: pasa `loading` a `Form` y a `SolicitudVistaPrevia` (`Timeline` y `DescriptionList` en `loading`). La pantalla pendiente de `/viajes/new` pinta ese mismo formulario (`<NuevaSolicitudForm cargando />`), así que se eliminó `NuevaSolicitudSkeleton.tsx`. En carga los dos `Switch` quedan deshabilitados (la librería no les da estado de carga), el botón de envío también y los bloques no se animan; la entrada llega con el formulario real.
- `ViajeDetailPendiente`: el chip de estado es `Badge dot pill loading` (7.2 rem de ancho), «Detalles» es `DescriptionList loading` con sus seis etiquetas y «Incidencias» son dos `Alert loading`. Se quitaron los `Skeleton` sueltos, los radios y el `PILDORA`/`ENTRADA`. El recorrido sigue siendo el `Timeline` normal con los pasos pendientes: el `loading` de `Timeline` no respeta la orientación horizontal.
- Medidas en Chromium, carga contra cargado (1440 px): formulario 808 × 605 en los dos; recorrido 800 × 122 en los dos; «Detalles» 251 contra 253 px; cada `Alert` 66 contra 68 px; chip 115 × 20 contra 115 × 21; resumen de la solicitud 400 contra 411 px (el botón de envío baja 11 px al cargar).
- Se actualizó `@ai27-tech/ui` a la compilación de la rama `feat/client-loading-states` (`/tmp/ai27-tech-ui-0.3.0-beta.3.tgz` renovado): cambia la huella del `.tgz` en `pnpm-lock.yaml`.
  **Archivos modificados:**
- `src/features/viajes/NuevaSolicitudForm.tsx`
- `src/features/viajes/SolicitudVistaPrevia.tsx`
- `src/features/viajes/NuevaSolicitudSkeleton.tsx` (eliminado)
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/routes/_private/viajes/new.tsx`
- `pnpm-lock.yaml`

## 2026:12:04 00:00

**Resumen:** «Solicitar nuevo servicio» y la lista de mensajes ya no arman esqueletos propios: usan los de la librería.
**Cambios:**

- `NuevaSolicitudSkeleton` pasó de una maqueta a mano (campos, secciones, resumen) a dos `SkeletonCard` de `@ai27-tech/ui` en la misma rejilla de la pantalla (formulario a la izquierda, resumen a la derecha). La librería no tiene esqueleto de `Form`, así que la forma es aproximada y el alto del formulario ya cargado puede cambiar un poco al llegar. Cada tarjeta lleva su propio aviso de carga para lectores de pantalla.
- `ConversationThread`: la carga usa el `loading` de `MessageThread` de la librería (esqueleto de burbujas) en lugar de tres `Skeleton` sueltos.
- Con esto el portal no define ningún esqueleto propio salvo `ViajeDetailPendiente`, que sigue armado con `Skeleton` de la librería porque `DescriptionList`, `Card` y un `Timeline` en carga con la medida del real no existen todavía.
  **Archivos modificados:**
- `src/features/viajes/NuevaSolicitudSkeleton.tsx`
- `src/features/conversacion/ConversationThread.tsx`

## 2026:12:03 23:00

**Resumen:** Las tarjetas de resumen del Historial se ven solo en pantalla web (desde 1024 px); en tablet y teléfono no se ven.
**Cambios:**

- `resumenVisible.ts`: se quitó el interruptor `MOSTRAR_RESUMEN`, que mostraba u ocultaba las tarjetas en todos los tamaños a la vez. `CLASE_RESUMEN` ahora es siempre `'max-lg:hidden'`: por debajo de 1024 px (el mismo corte de la barra lateral expandida y de la burbuja de mensajes arriba) el contenedor de las tarjetas, y el de su esqueleto, quedan en `display: none`. `HistorialViajesSection` e `HistorialSkeleton` usan la clase directamente.
- Pruebas (`e2e/historial-resumen.spec.ts`): a 1440 px se ven las cuatro tarjetas en 4 columnas; a 1023, 800 y 375 px no se ven y la tabla sí; el esqueleto mide lo mismo que las tarjetas cargadas a 1440 y a 1024 px. Se comprobó que cambiar la clase a `max-sm:hidden` hace fallar las pruebas de 1023 y 800 px.
  **Archivos modificados:**
- `src/features/viajes/historial/resumenVisible.ts`
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/features/viajes/historial/HistorialSkeleton.tsx`
- `e2e/historial-resumen.spec.ts`

## 2026:12:03 22:00

**Resumen:** Los esqueletos de carga y el parpadeo de la emergencia salen de la librería; el portal ya no define ninguno propio.
**Cambios:**

- Esqueletos: se eliminó `src/components/ui/Skeleton.tsx` y todo el CSS que lo sostenía en `globals.css` (utilidad `bg-shimmer`, animación y fotogramas `shimmer`). `NuevaSolicitudSkeleton`, `ViajeDetailPendiente` y `ConversationThread` usan `Skeleton` de `@ai27-tech/ui`. El CSS de la librería no va en una capa, así que una utilidad de Tailwind (`h-5`, `rounded-full`) no le gana: el tamaño se pasa por `width`/`height` y el radio por `style` (`--ui-radius-*`). Las medidas son las mismas que antes.
- Parpadeo: `EmergenciaItem` usa `blink` de la `Alert` de la librería en lugar de la clase local `animate-emergencia`; se eliminaron `--animate-emergencia` y sus fotogramas de `globals.css`. La librería ya lo apaga con `prefers-reduced-motion`.
- Pruebas: en `ViajeDetailSection.test.tsx` las dos pruebas del parpadeo ahora comprueban `data-blink` (presente en la emergencia en atención, ausente en la resuelta) en vez de la clase local.
- Sin cambios: `HistorialSkeleton` ya usaba componentes de la librería; `Reveal`, `PageHeader` y el CSS del recorrido siguen locales.
  **Archivos modificados:**
- `src/components/ui/Skeleton.tsx` (eliminado)
- `src/features/viajes/NuevaSolicitudSkeleton.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/conversacion/ConversationThread.tsx`
- `src/styles/globals.css`
- `tests/viajes/ViajeDetailSection.test.tsx`

## 2026:12:03 21:00

**Resumen:** En teléfono, el detalle del viaje muestra «Incidencias» primero y el botón de acción ocupa todo el ancho.
**Cambios:**

- `detalleLayout.ts` agrega `CLASE_SECCION_INCIDENCIAS` (`order-first sm:@[36rem]:order-none`): cuando la rejilla del detalle se apila (teléfono o contenedor angosto) «Incidencias» va antes que «Seguimiento»; en dos columnas sigue en la columna derecha. La usan `ViajeDetailSection` y su esqueleto (`ViajeDetailPendiente`), para que la pantalla no cambie de forma al cargar. Solo cambia el orden visual; el orden del DOM no se toca.
- `PageHeader`: por debajo de 640 px la fila de acciones ocupa todo el ancho (`max-sm:w-full`) y cada botón reparte el espacio (`max-sm:*:flex-1`). Con dos botones («Cancelar servicio» y «Activar emergencia») se reparten la fila; con uno solo, lo ocupa entero. Desde 640 px no cambia.
- Pruebas (`e2e/movil.spec.ts`, 16): en teléfono «Incidencias» queda arriba de «Seguimiento»; el botón «Cancelar servicio» mide todo el ancho de la columna de contenido; en escritorio (1440 px) «Incidencias» sigue a la derecha. Se comprobó que quitar cualquiera de las dos clases hace fallar su prueba.
  **Archivos modificados:**
- `src/features/viajes/detalleLayout.ts`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/components/ui/PageHeader.tsx`
- `e2e/movil.spec.ts`

## 2026:12:03 20:00

**Resumen:** La barra lateral se organiza en secciones, como la del panel interno: «Operación» y «Cuenta».
**Cambios:**

- `AppShell` usa `SidebarGroup label="…"` de `@ai27-tech/ui`. «Operación» agrupa «Historial de Viajes» y «Solicitar Servicio»; «Cuenta» agrupa «Configuración», que antes iba en el `footer` y ahora es una fila de esa sección (sigue abriendo el mismo diálogo). Con la barra contraída los títulos de sección se ocultan y quedan solo los iconos.
- «Inicio» no se agrega todavía: no hay pantalla de inicio (el Panel de Control está cerrado porque `GET /api/v1/panel` no existe en el contrato). Se suma como sección cuando haya una. «Gestión» no aplica al portal del cliente.
- Pruebas (`e2e/movil.spec.ts`, 13): nueva prueba de escritorio que comprueba los títulos «Operación» y «Cuenta», el orden vertical de las filas dentro de cada sección y que contraída los títulos se ocultan mientras las filas siguen visibles. Se comprobó que renombrar la sección «Cuenta» hace fallar la prueba.
  **Archivos modificados:**
- `src/app/shell/AppShell.tsx`
- `e2e/movil.spec.ts`

## 2026:12:03 19:00

**Resumen:** La barra lateral del portal usa la barra de la librería, con el mismo estilo del panel interno (columna de borde a borde, no la tarjeta flotante), con el botón de contraer ARRIBA y el logo del portal.
**Cambios:**

- `AppShell` usa `Sidebar` de `@ai27-tech/ui` (variante `fixed`) con `togglePosition="top"`: 15 rem de ancho expandida y 4 rem contraída, encabezado de 56 px con el logo (`ai27_logo_v1.png`) a la izquierda y el botón de contraer a su derecha. Contraída solo deja el botón. Las filas son `SidebarItem as={Link}`, y «Configuración» (que abre el diálogo de siempre) va en el `footer`. La columna es `sticky` y del alto de la pantalla; el documento sigue siendo el que se desplaza.
- Menos de 1024 px arranca contraída (columna de iconos de 4 rem, que sigue empujando al contenido) y sigue al ancho de la ventana al cruzar ese punto.
- En teléfono (< 640 px) la librería la vuelve un cajón de 15 rem con velo, Escape, trampa de foco y cierre al elegir una fila; lo abre `SidebarTrigger` (botón de 44 px al inicio de la página). Ya no hace falta el cajón y el botón propios que se habían hecho el 2026:12:01.
- El contenedor de la barra lleva `z-50`: `sticky` crea su propia capa y, sin eso, el cajón y su velo quedaban debajo de los bloques con animación de entrada del contenido (se veía el chip de estado sobre la fila «Solicitar Servicio»).
- Se eliminó `src/components/ui/FloatingSidebar.tsx` y su `max-sm:pt-18` de `<main>`. El panel de mensajes (burbuja) no cambia.
- Efecto en el detalle del viaje: sin los márgenes de la tarjeta flotante, el contenido gana 40 px de ancho en pantalla ancha (de 1440 px sale 1168 px de contenido).
- Pruebas (`e2e/movil.spec.ts`, 12): sin columna en teléfono y con botón de menú de 44 px; el cajón se abre encima del contenido (240 × alto de la pantalla, con velo) y todo el ancho de su fila queda al frente, Escape lo cierra y el foco vuelve al botón de menú; clic en el velo y elegir una fila lo cierran; con 640 px la columna mide 64 px; cruzar los 640 px alterna cajón y columna; en escritorio la barra mide 240 × 900 con el logo y el botón arriba, contraída mide 64 px y sin logo, y vuelve a 240 px. Se comprobó que quitar el `z-50` hace fallar la prueba del cajón.
  **Archivos modificados:**
- `src/app/shell/AppShell.tsx`
- `src/components/ui/FloatingSidebar.tsx` (eliminado)
- `src/lib/pantallaAngosta.ts`
- `src/features/viajes/detalleLayout.ts`
- `e2e/movil.spec.ts`
- `CHANGELOG.md`

## 2026:12:03 17:30

**Resumen:** La conversación del viaje usa el panel de mensajes flotante de `@ai27-tech/ui` y se oculta como BURBUJA: arriba a la derecha en pantalla ancha y abajo a la derecha en las demás. Se retira del portal el panel lateral propio.
**Cambios:**

- `ConversacionLateral` pinta `MessagePanel variant="floating" collapsedAs="bubble"` con `anchor="top"` desde 1024 px de ventana y `anchor="bottom"` por debajo (nuevo `usePantallaAncha`, que sigue al ancho de la ventana). Abierta es una hoja a la derecha de 352 px, a 12 px de los bordes, sin velo; el botón de contraer o Escape la cierran y el foco vuelve a la burbuja. El indicador de mensajes sin leer es el de la librería («9+» desde 10), con su descripción accesible. Se pinta por portal en `document.body`, porque el contenedor del detalle (`@container`) haría que un elemento `fixed` se colocara respecto a él y no a la ventana.
- Arranca CERRADA en todos los tamaños (antes abría desde 1280 px y empujaba al contenido 22 rem). Ahora el panel no ocupa lugar: el contenido usa todo el ancho y no cambia al abrir o cerrar. En consecuencia a 1440 px el recorrido va en horizontal y el detalle gana ancho.
- Para que la burbuja no tape nada, el contenedor del detalle deja `lg:pt-8` arriba en pantalla ancha (la burbuja quedaría sobre «Activar emergencia») y `max-lg:pb-16` abajo en las demás (taparía el final de la página).
- Se eliminaron `src/app/shell/PanelLateral.tsx` (tarjeta, ranura y portal propios), la ranura de `AppShell`, `tests/support/panelLateral.tsx`, `useExpandidoSegunPantalla` y `PANEL_ARRANCA_CONTRAIDO`. El esqueleto del detalle ya no reserva el panel y `useDetalleListo` ya no espera la conversación (sí empieza a leerla en paralelo para que el número de la burbuja llegue pronto).
- Pruebas: `ViajeDetailSection.test.tsx` reescribe el bloque del panel (arranca cerrado como burbuja fuera del detalle, ancla abajo y arriba, abrir, cerrar con su botón y con Escape, mensajes sin leer en singular, plural, «9+», lo ya visto y los que llegan con el panel cerrado). `e2e/conversacion.spec.ts`: burbuja arriba con 1440 y 1024 px y abajo con 1023, 800 y 375 px, cambio al cruzar los 1024 px, la hoja (alto, ancho, fija al desplazar, 375 px), que el panel no mueva el contenido y que la burbuja no tape el botón de emergencia ni el final de la página en teléfono. Se comprobó que quitar el lugar reservado hace fallar esas dos pruebas.
  **Archivos modificados:**
- `src/features/conversacion/ConversacionLateral.tsx`
- `src/lib/pantallaAngosta.ts`
- `src/app/shell/AppShell.tsx`
- `src/app/shell/PanelLateral.tsx` (eliminado)
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/features/viajes/ViajeDetalle.tsx`
- `src/features/viajes/useDetalleListo.ts`
- `src/features/viajes/detalleLayout.ts`
- `src/routes/_private/viajes/$viajeId/index.tsx`
- `src/features/conversacion/ConversationThread.tsx`
- `tests/viajes/ViajeDetailSection.test.tsx`
- `tests/support/panelLateral.tsx` (eliminado)
- `e2e/conversacion.spec.ts`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:12:03 16:20

**Resumen:** El Historial de Viajes usa las pestañas delgadas y la tabla de tarjeta de `@ai27-tech/ui`, y se retiran del portal los componentes propios que ellas reemplazan (`Tabs`, `DataTable` y `StatCard`).
**Cambios:**

- Pestañas: `Tabs variant="line"` de la librería con `TabList`, `Tab` (con `count`) y un solo `TabPanel` (`sharedPanel`), porque las pestañas filtran la misma tabla. Conservan lo de antes: las flechas solo mueven el foco y Enter o Espacio activan (`activationMode="manual"`), el contorno de foco es el del portal (`focusStyle="outline"`), la búsqueda por ID va a la derecha de la misma barra (`trailing`) y el nombre accesible sigue siendo «Todos 15». Medido: 13 px, peso 500, alto 50 px, activa en primario.
- Tabla: `Table variant="card"` con `hoverable="accent"` y `allowUnsort`. El ciclo de orden (sin orden → ascendente → descendente → sin orden) ahora lo lleva la librería, así que se quitó `siguienteOrden` de `ordenViajes.ts`. Medido: radio de 16 px y encabezado con relleno de 14 × 20 px, igual que antes.
- Carga: `HistorialSkeleton` usa `Tabs loading` y `Table variant="card" loading` de la librería en lugar de barras propias.
- Se eliminaron `src/components/ui/DataTable.tsx`, `StatCard.tsx` y `Tabs.tsx`, y de `globals.css` los colores `--color-stat-*` y su comentario (los degradados ahora salen de la librería). Ya no queda ninguna referencia a ellos.
- No cambia: el aspecto del Historial, la URL de la pestaña activa, la búsqueda, la paginación ni la navegación al detalle. Las 76 pruebas e2e fuera del formulario siguen pasando, incluidas las del orden, las pestañas y las tarjetas.
  **Archivos modificados:**
- `src/features/viajes/historial/HistorialViajesTable.tsx`
- `src/features/viajes/historial/HistorialSkeleton.tsx`
- `src/features/viajes/historial/HistorialStats.tsx`
- `src/features/viajes/historial/ordenViajes.ts`
- `src/styles/globals.css`
- `src/components/ui/DataTable.tsx` (eliminado)
- `src/components/ui/StatCard.tsx` (eliminado)
- `src/components/ui/Tabs.tsx` (eliminado)
- `CHANGELOG.md`

## 2026:12:03 15:00

**Resumen:** Las tarjetas de resumen del Historial de Viajes vuelven, ahora con las tarjetas de degradado de `@ai27-tech/ui` (`Stat variant="gradient"` y `StatGroup`, de la 0.3.0-beta.3).
**Cambios:**

- `HistorialStats` usa `Stat` con `variant="gradient"`: dos tarjetas `brand` («Monitoreos activos», «Viajes totales»), una `success` («Monto asegurado», cifra `lg` con «En 13 viajes») y una `danger` («Incidencias actuales», con su desglose). El grupo es `StatGroup`, que mide su propio contenedor: 1 columna, 2 desde 40 rem y 4 desde 64 rem. La entrada escalonada de 90 ms sigue siendo del portal (clase `animate-reveal` y `animation-delay` sobre cada tarjeta).
- El esqueleto de carga usa la misma `Stat` en `loading` dentro de un `StatGroup`, así que tiene la misma rejilla. Las dos últimas llevan el alto de una tarjeta con descripción (196 px, vía `--ui-gradient-card-min-height`) para que no haya salto al cargar; se midió con 1440, 1100, 800 y 375 px.
- `MOSTRAR_RESUMEN` de `historial/resumenVisible.ts` queda en `true` (tarjetas visibles en todos los tamaños). Si se quieren solo en pantallas anchas, cambiar `'hidden'` por `'max-sm:hidden'` en ese archivo: en un teléfono las cuatro tarjetas miden unos 780 px en una columna.
- `src/components/ui/StatCard.tsx` (`StatCard`, `StatGrid`, `StatGridSkeleton`) queda sin uso (se eliminó después, ver la entrada de las 16:20).
- Los colores del degradado son los de la librería (límite de luminosidad para conservar el contraste), un poco más oscuros que los del `StatCard` propio, sobre todo el rojo.
- Pruebas: `e2e/movil.spec.ts` ya no espera las tarjetas ocultas en teléfono. `e2e/historial-resumen.spec.ts` (6): con 1440, 800 y 375 px se ven las cuatro tarjetas en 4, 2 y 1 columnas, con sus etiquetas y la descripción del monto; y el esqueleto mide lo mismo que las tarjetas ya cargadas (±1 px).
  **Archivos modificados:**
- `src/features/viajes/historial/HistorialStats.tsx`
- `src/features/viajes/historial/HistorialSkeleton.tsx`
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/features/viajes/historial/resumenVisible.ts`
- `e2e/historial-resumen.spec.ts`
- `e2e/movil.spec.ts`
- `CHANGELOG.md`

## 2026:12:01 19:10

**Resumen:** Las tarjetas de resumen del Historial de Viajes se quitan de la vista también en la versión web (antes solo en teléfono), por ahora.
**Cambios:**

- La bandera pasa de `RESUMEN_EN_TELEFONO` a `MOSTRAR_RESUMEN` y el archivo, de `historial/resumenVisible.ts` a `historial/resumenVisible.ts`. Con la bandera en `false` las tarjetas y su esqueleto de carga llevan `display: none` en todos los tamaños. No se borró nada (`HistorialStats`, `StatCard`, `StatGrid` y `StatGridSkeleton` siguen en el código); para volver a mostrarlas basta con poner `MOSTRAR_RESUMEN` en `true`. Para mostrarlas solo en pantallas anchas, usar `'max-sm:hidden'` en lugar de `'hidden'`.
- Pruebas: `e2e/historial-resumen.spec.ts` comprueba con 375, 800 y 1440 px que las tarjetas no se ven y que la tabla y las pestañas sí. Se ajustó `e2e/movil.spec.ts`: la prueba de 640 px ya no espera las tarjetas.
  **Archivos modificados:**
- `src/features/viajes/historial/resumenVisible.ts` (antes `resumenMovil.ts`)
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/features/viajes/historial/HistorialSkeleton.tsx`
- `e2e/historial-resumen.spec.ts`
- `e2e/movil.spec.ts`
- `CHANGELOG.md`

## 2026:12:01 18:30

**Resumen:** Mejoras para teléfono (ventana menor de 640 px): la barra lateral deja de ocupar una columna y pasa a ser un cajón, y las tarjetas de resumen del Historial de Viajes se quitan de la vista por ahora.
**Cambios:**

- Barra lateral como cajón en teléfono: contraída ya no se ve ni reserva los 96 px de la columna (casi una cuarta parte de un teléfono de 375 px; el contenido pasa de 279 a 375 px de ancho). Un botón de menú de 44 px flota arriba a la izquierda (a 12 px de los bordes) y abre la barra encima del contenido, con el mismo velo de siempre. Escape, un clic en el velo o elegir una fila la cierran. Al abrir, el foco pasa a su botón de cerrar; al cerrar, vuelve al botón de menú. `<main>` deja 72 px arriba en teléfono para que el botón no tape el título.
- De 640 px en adelante nada cambia: columna contraída de 72 px (96 con el margen) y, al expandir, superpuesta.
- Corrección de paso: la barra superpuesta (menor de 1024 px) medía 12 px de más y se pasaba del borde inferior de la pantalla; ahora deja 12 px de margen arriba y abajo.
- Tarjetas de resumen del Historial: no se ven en teléfono. No se borró nada: `HistorialStats`, `StatCard` y su esqueleto siguen en el código y de 640 px en adelante se ven igual. La bandera `RESUMEN_EN_TELEFONO` de `historial/resumenVisible.ts` las vuelve a mostrar. Se ocultan con CSS (`max-sm:hidden`), así que no se vuelven a montar al girar el teléfono o cambiar el tamaño de la ventana.
- Detalle del viaje en teléfono: el `Section` de la librería suma 16 px de margen lateral solo en móvil, y `<main>` ya trae los suyos, así que el detalle quedaba sangrado 32 px frente al título. `max-sm:-mx-4` en la rejilla los deja en 16 px. Además la rejilla de dos columnas pide ahora `sm:` además de su ancho de contenedor: sin eso, con la barra fuera de la columna, los teléfonos más anchos habrían vuelto a dos columnas justo después de ir en una entre 640 y 703 px. El cambio de dos columnas a una sigue siendo uno solo, a ~704 px.
- Pruebas: `e2e/movil.spec.ts` (11): sin columna de barra y con botón de menú de 12 × 12 y 44 × 44 px; el cajón se abre encima del contenido sin moverlo, con 12 px de margen y 256 px de ancho, y el foco va a su botón de cerrar; Escape lo cierra y devuelve el foco; un clic en el velo lo cierra; elegir una fila navega y lo cierra; Historial, Solicitar servicio (también con 320 px) y detalle no se salen de lado; el detalle queda alineado con su título; las tarjetas de resumen no se ven en teléfono y con 640 px sí; cruzar los 640 px con la ventana alterna cajón y columna. Se comprobó que quitar cada pieza (`max-sm:hidden` de la barra, `max-sm:-mx-4`, la bandera de las tarjetas) hace fallar la prueba correspondiente.
- Dos pruebas e2e que ya fallaban antes de este cambio quedan reparadas: «el detalle muestra el seguimiento curado» buscaba un encabezado «Incidencias» y el título de `Section` de la librería no es un encabezado (ahora busca la región), y «en una pantalla angosta la palabra larga tampoco desborda» medía mientras la hoja del panel aún se deslizaba (ahora espera a que terminen las animaciones).
  **Archivos modificados:**
- `src/components/ui/FloatingSidebar.tsx`
- `src/app/shell/AppShell.tsx`
- `src/features/viajes/historial/resumenMovil.ts`
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/features/viajes/historial/HistorialSkeleton.tsx`
- `src/features/viajes/detalleLayout.ts`
- `e2e/movil.spec.ts`
- `e2e/journey.spec.ts`
- `e2e/conversacion.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 20:15

**Resumen:** Al cambiar el tamaño de la ventana, el detalle del viaje se reordena mucho menos: pasa de dos columnas a una solo una vez (cerca de los 700 px) y el recorrido casi siempre va en vertical.
**Cambios:**

- Causa: el ancho del contenido no bajaba parejo con la ventana, porque la barra lateral y el panel de la conversación cambian de modo (1280 y 1024 px) y el detalle se acomodaba según ese ancho. Entre 1700 y 375 px la rejilla pasaba de dos columnas a una y de vuelta cuatro veces, y el recorrido cambiaba seis veces entre horizontal y vertical (p. ej. con 1280 px iba en una columna con recorrido horizontal y con 1440 px en dos columnas con recorrido vertical).
- El panel de la conversación arranca abierto solo desde 1280 px (antes, desde 1024 px). Entre 1024 y 1279 px arranca contraído a su franja de 4.5 rem; el usuario lo abre a mano y al cruzar 1280 px se abre o se contrae solo, como ya hacía al cruzar 1024 px. Así el contenido mide al menos 592 px de 704 px de ventana para arriba. Cambia `useExpandidoSegunPantalla` (`lib/pantallaAngosta.ts`, nueva constante `PANEL_ARRANCA_CONTRAIDO`); la barra lateral no cambia.
- La rejilla de dos columnas arranca en 36 rem de contenido (antes 46 rem), es decir, desde ventanas de ~704 px. La columna de «Incidencias» pasa de 22 rem fijos a un ancho fluido entre 15 y 22 rem (36 % del contenido), para que la columna del recorrido y «Detalles» no quede angosta en el corte.
- El recorrido va en vertical salvo que su tarjeta mida 560 px o más (ventanas de ~1670 px o más con el panel abierto); antes el umbral era 480 px. Resultado al achicar de 1800 a 375 px: un solo cambio de columnas (de dos a una) y un solo cambio de orientación (de horizontal a vertical). La constante vive en `features/viajes/detalleLayout.ts`, junto con la tabla de anchos que explica los cortes; el esqueleto de carga usa las mismas.
- Pruebas: e2e nuevo que recorre 23 anchos entre 1800 y 375 px y exige a lo más un cambio de columnas y uno de orientación, dos columnas de 704 px para arriba y recorrido vertical hasta 1600 px (con los valores anteriores marcó 5 cambios y falla); e2e del panel (franja a 1100 px y apertura al llegar a 1280 px). Se ajustó el e2e del panel en pantalla angosta: a 800 px ahora el detalle va en dos columnas.
  **Archivos modificados:**
- `src/lib/pantallaAngosta.ts`
- `src/features/viajes/detalleLayout.ts`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `e2e/journey.spec.ts`
- `e2e/conversacion.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 19:30

**Resumen:** El detalle del viaje se pinta entero o no se pinta: hasta que llegan todas sus lecturas se ve el esqueleto completo, y entonces aparece toda la pantalla a la vez. Antes el título y el recorrido salían primero, «Detalles» e «Incidencias» después y la conversación al final.
**Cambios:**

- Nuevo `ViajeDetalle` (usado por la ruta) que espera la PRIMERA lectura de cada fuente: el listado (origen, destino, tracto y fecha), las emergencias y, si el panel de la conversación arranca abierto, la conversación y sus mensajes. Mientras falte alguna pinta `ViajeDetailPendiente` y, cuando llegan todas, `ViajeDetailSection`. Un error en una lectura no deja la pantalla cargando: cada bloque muestra su propio estado de fallo («—» en «Detalles», sin casos en «Incidencias»).
- No se espera lo que no se va a pintar: con el panel cerrado (pantalla angosta) o sin conversación en la ruta no se espera la conversación.
- Las lecturas ya arrancan mientras el `loader` trae el seguimiento (`useDetalleListo` también se llama desde el componente de espera de la ruta), así que la espera total es la de la más lenta y no la suma de todas.
- Una vez pintada, la pantalla no vuelve al esqueleto. Hacía falta: cuando una lectura falla y un bloque nuevo la vuelve a pedir, TanStack Query la regresa a «pendiente»; sin este seguro la pantalla parpadeaba en un ciclo (se pinta, pide la lectura, vuelve el esqueleto, los bloques se desmontan, se pinta…) y repetía la petición sin fin.
- `ViajeDetailSection` ya no tiene estados a medias: se quitaron las barras de «Detalles» mientras llega el listado y el hueco de «Incidencias» mientras llegan las emergencias, porque la sección solo se pinta con todo leído. La corrección de «Sin incidencias reportadas.» falso se mantiene: ahora la garantiza la espera.
- Pruebas: nuevas unitarias en `ViajeDetalle.test.tsx` (con cada una de las cuatro lecturas sin terminar sigue el esqueleto aunque las otras ya llegaron; al llegar la última aparece todo; un error no deja cargando; no se espera la conversación con el panel cerrado ni sin conversación; sin ciclo de peticiones ante un error) y un e2e que observa cada cambio del DOM durante la carga de `viaje-9` y comprueba que nunca hay esqueleto junto a contenido real, ni barras con la pantalla real, ni vuelta al esqueleto. Se quitaron de `ViajeDetailSection.test.tsx` las pruebas de los estados a medias. Se comprobó que quitar cada espera (listado, emergencias, conversación, seguro anti-ciclo, excepción de pantalla angosta) hace fallar la prueba correspondiente, y que dejar pasar siempre hace fallar el e2e. Los e2e del ancho de las incidencias y de la palabra larga en la conversación ahora esperan a que terminen las animaciones antes de medir: con todo leído de antemano, el contenido ya está en pantalla mientras todavía entra.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetalle.tsx`
- `src/features/viajes/useDetalleListo.ts`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ActivarEmergenciaAccion.tsx`
- `src/routes/_private/viajes/$viajeId/index.tsx`
- `tests/viajes/ViajeDetalle.test.tsx`
- `tests/viajes/ViajeDetailSection.test.tsx`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 19:00

**Resumen:** El detalle del viaje tiene un esqueleto de carga con la forma de la pantalla actual y una entrada escalonada de sus bloques. Se corrigió un aviso falso de «Sin incidencias reportadas.» que aparecía mientras llegaban los casos de emergencia.
**Cambios:**

- Esqueleto de carga (`ViajeDetailPendiente`) rehecho para el diseño actual. Muestra el texto que ya se conoce (ruta de navegación, título «Viaje», títulos de sección y las seis etiquetas de «Detalles») y barras solo donde irá un dato. La etiqueta de estado es una píldora, el recorrido es el `Timeline` real con cuatro pasos pendientes (el `loading` de la librería medía 40 px más) y no hay marcadores de botones, porque un viaje terminado no los tiene.
- En pantallas anchas el esqueleto reserva el panel de conversación (título «Cargando mensajes del viaje», sin botones). Medido en el navegador a 1440 px: el panel, la tarjeta del recorrido y «Detalles» quedan en el mismo lugar que cuando llegan los datos (la altura de «Detalles» difiere 2 px). También se comprobó a 900 px.
- Accesibilidad: el esqueleto va en una región `role="status"` con la etiqueta «Cargando el detalle del viaje» y su contenido es `aria-hidden`, para que un lector de pantalla no lea secciones falsas.
- Entrada escalonada: cada bloque entra con un fundido y un pequeño desplazamiento, con 90 ms entre uno y otro y un máximo de 5 escalones. El recorrido entra primero y «Detalles» después; las emergencias y las incidencias cuentan sus turnos desde cero cada grupo. `Reveal` admite ahora `as="li"` para animar el `li` completo sin cambiar su primer hijo. La etiqueta de estado y los botones de acción entran con un fundido.
- Con movimiento reducido (`prefers-reduced-motion`) no hay animación de entrada.
- Corrección: mientras se leían los casos de emergencia, «Incidencias» mostraba «Sin incidencias reportadas.» aunque el viaje sí tuviera casos (p. ej. `viaje-13`). Ahora muestra una barra de carga y el estado vacío solo aparece cuando ya terminó la lectura. Si la lectura falla, no queda cargando para siempre.
- Pruebas: unitarias nuevas para el esqueleto (`ViajeDetailPendiente.test.tsx`), para la entrada escalonada y para «Incidencias» mientras llega la lista (`ViajeDetailSection.test.tsx`); cuatro e2e en `journey.spec.ts` (el esqueleto ocupa el mismo lugar que el contenido, no hay estado vacío falso en `viaje-13`, retrasos escalonados `[0, 90, 0, 90, 180]` ms en `viaje-9` y movimiento reducido sin animación). Se comprobó que romper cada comportamiento hace fallar la prueba correspondiente.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/components/ui/Reveal.tsx`
- `src/features/viajes/ActivarEmergenciaAccion.tsx`
- `src/features/viajes/CancelarServicioAccion.tsx`
- `tests/viajes/ViajeDetailSection.test.tsx`
- `tests/viajes/ViajeDetailPendiente.test.tsx`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 18:00

**Resumen:** Los casos de emergencia se ven en «Incidencias», tanto los que siguen en atención como los resueltos, cada uno con su fecha y hora. El que sigue en atención va en rojo y parpadea.

**Cambios:**

- Cada caso de emergencia es una entrada de «Incidencias», como una incidencia: título «Emergencia», etiqueta de estado («En atención» o «Resuelta») y fecha y hora de activación. Sustituye al único aviso «Hay una emergencia activa en este viaje.». Orden: las emergencias arriba de las incidencias, las que siguen en atención primero y las resueltas después, cada grupo con la más reciente arriba.
- Lo que el cliente ve de un caso es solo estado y fecha (ADR 21 §6): ni id, ni notas, ni responsable. `abierta` y `en_atencion` se muestran ambas como «En atención». Siguen sin existir las notas de emergencia ni el registro «Casos» como sección aparte.
- En atención: alerta roja que parpadea (`animate-emergencia`, nueva en `globals.css`). El parpadeo anima el fondo, el borde y un halo; el texto se mantiene al 100 % de opacidad y legible. Un ciclo dura 1.4 s (≈0.7 Hz), muy por debajo de los 3 destellos por segundo de WCAG 2.3.1. Medido en el navegador: el fondo toma decenas de valores distintos en 3 s. Resuelta: en calma, verde, como una incidencia resuelta.
- Con movimiento reducido (`prefers-reduced-motion`) no parpadea, pero sigue en rojo y con su etiqueta: el estado no depende de la animación.
- Una vista sin incidencias ni casos de emergencia sigue mostrando «Sin incidencias reportadas.».
- Comentarios al día: el seed de `viaje-9` ya no habla de un selector de caso, y el encabezado de `ActivarEmergenciaAccion` dice dónde se ven ahora los casos.
- Pruebas: unitarias para una emergencia en atención, una resuelta, las dos juntas (orden y fecha), `abierta` como «En atención», qué entrada parpadea, emergencias antes que incidencias y que no se exponga el id; e2e que verifica en el navegador que ambos casos de `viaje-9` se ven con su fecha y hora, que el de atención cambia de color con el tiempo y el resuelto no, y que con movimiento reducido no parpadea. Se comprobó que romper cada comportamiento (quitar la clase, invertir el orden, tratar `abierta` como resuelta, quitar la animación del CSS) hace fallar la prueba correspondiente.

**Archivos modificados:**

- `src/features/viajes/ViajeDetailSection.tsx`
- `src/styles/globals.css`
- `src/features/viajes/ActivarEmergenciaAccion.tsx`
- `src/mocks/data.ts`
- `tests/viajes/ViajeDetailSection.test.tsx`
- `e2e/emergencia.spec.ts`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 17:10

**Resumen:** Las incidencias del detalle del viaje dejan de ir dentro de otra tarjeta y ocupan todo el ancho de su columna.

**Cambios:**

- La sección «Incidencias» ya no envuelve su lista en una `Card`: cada entrada (incidencia o aviso de emergencia) ya es su propia caja, así que la tarjeta de fuera era una caja dentro de otra, con su borde y su relleno de más. Las entradas llegan de lado a lado de la columna (antes quedaban 50 px más angostas). El estado vacío («Sin incidencias reportadas.») tampoco va en tarjeta.
- Separación entre entradas de 16 px (antes 8 px, dentro de la tarjeta), la misma que hay entre las tarjetas de la columna de «Seguimiento».
- El esqueleto de carga de esa columna deja de ser una tarjeta y pasa a dos bloques con forma de entrada, para que no cambie de forma al llegar los datos.
- Pruebas: dos unitarias (con entradas y con el estado vacío: ninguna `Card` envuelve la sección) y un e2e que mide en el navegador que cada entrada mide lo mismo que la columna. Se comprobó que devolver la tarjeta hace fallar las tres (el e2e marca las entradas 50 px más angostas).

**Archivos modificados:**

- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `tests/viajes/ViajeDetailSection.test.tsx`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 16:30

**Resumen:** Se corrige el recorrido del viaje, que se desbordaba y recortaba un extremo, y ahora ocupa todo el ancho de su tarjeta con cada paso centrado. La tarjeta «Hito y ETA» pasa a llamarse «Detalles» y suma los datos de la tabla del Historial.

**Cambios:**

- **Causa del recorrido roto.** Entre `@ai27-tech/ui` 0.3.0-beta.1 y 0.3.0-beta.2 (la versión a la que se subió para tener `SortableFieldList`) la lista del `Timeline` horizontal ganó un relleno lateral de `50% - ancho-mínimo-de-paso / 2`, pensado para llevar cualquier paso al centro de una línea LARGA con desplazamiento. Con cuatro pasos solo estorba: en una tarjeta de 614 px la lista medía 998 px (243 px de relleno por lado y 512 px de pasos), los pasos se corrían a la derecha y, al centrar el paso actual con `scrollIntoView`, la fila se desplazaba y se recortaba un extremo («Solicitado» o «Entregado»). Solo se ve en horizontal, es decir con la tarjeta ancha (panel de la conversación contraído o pantalla grande); con el panel abierto el recorrido se apila en vertical.
- **Arreglo.** Nuevo `ViajeDetailSection.css`: quita ese relleno y centra cada paso (marcador y etiqueta al centro de su celda, conector de marcador a marcador). Los pasos se reparten todo el ancho por igual y la fila queda simétrica; medido en navegador: sin desborde, mismo margen a izquierda y derecha, marcador centrado con 0 px de diferencia en los cuatro pasos. `minItemWidth="6rem"` evita un tramo de anchos en que la fila deba desplazarse. Es CSS sin capa (el de la librería tampoco la usa) y selecciona por estructura y por los atributos `data-*` de la raíz del `Timeline`, no por clases con hash.
- **«Detalles».** La tarjeta «Hito actual / ETA estimado» se titula «Detalles» y suma Origen, Destino, Tracto y Fecha del servicio (lo que la tabla del Historial muestra y la página aún no). El id y el estado ya van en el encabezado y las incidencias en su sección, así que no se repiten.
- **Origen de los datos.** El detalle del contrato (`ViajeSeguimiento`) no trae esos cuatro campos y `/detalle` y `/ficha` son de la audiencia interna (403 para el cliente), así que salen del listado: nuevo `useViajeResumen` lee `GET /viajes` y busca el viaje por id. **Costo:** igual que el Historial (todas las páginas; con el mock, unos 4–5 s). Mientras llegan se ven barras; si la lectura falla o el viaje no aparece, «—» y el resto de la página sigue en pie. **Brecha contractual:** hoy el listado del cliente solo publica `{id, estado, origen}`; destino, tracto y fecha son provisionales y contra un `bff` real se verán «—», igual que en la tabla. Cuando el contrato los publique en el detalle (o haya un resumen por id) el hook desaparece.
- Pruebas: `ViajeDetailSection.test.tsx` ahora sustituye `listViajes` (antes el detalle hacía una petición real en jsdom sin que ninguna prueba lo notara) y cubre «Detalles» (título, datos del listado, orden de las etiquetas, barras mientras carga, «—» si falta el dato, si el listado falla o si el viaje no aparece) y el marcado del que depende el CSS. Dos e2e nuevos en `journey.spec.ts`: uno mide en el navegador que el recorrido no desborde, quede simétrico y con cada marcador centrado (se comprobó que SIN el CSS falla con «la fila no debe desbordar la tarjeta ni desplazarse», 288 px de desborde), y otro verifica los datos de «Detalles». También se comprobó que romper el mapeo de un campo o quitar la clase del contenedor hace fallar las pruebas correspondientes.

**Archivos modificados:**

- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailSection.css` (nuevo)
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/features/viajes/useViajeResumen.ts` (nuevo)
- `tests/viajes/ViajeDetailSection.test.tsx`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 15:00

**Resumen:** Los botones del encabezado del detalle del viaje se ocultan cuando no están disponibles, y «Cancelar viaje» y «Rechazar servicio» pasan a ser un solo botón, «Cancelar servicio».

**Cambios:**

- «Activar emergencia» ya no se muestra deshabilitado: no se pinta fuera del recorrido (en tránsito, en destino o en descarga) ni mientras haya una emergencia sin resolver (el aviso de que la hay está en «Incidencias»). Se quitan el `title` y la descripción accesible que explicaban por qué estaba deshabilitado.
- Mientras se lee por primera vez la lista de casos de emergencia el botón tampoco se pinta, para que no aparezca y desaparezca en un viaje que ya tiene una emergencia activa. Si esa lectura FALLA sí se ofrece: activar una emergencia no puede depender de que la lista cargue (el `bff` rechaza con 409 lo que no procede).
- Si el estado cambia con el diálogo abierto (p. ej. al activarse, la lista pasa a «activa»), el diálogo se sigue pintando hasta cerrarse; el botón sí desaparece.
- «Cancelar viaje» y «Rechazar servicio» se fusionan en un solo botón, «Cancelar servicio». Se pinta solo cuando alguna de las dos acciones aplica (SOLICITADO, APROBADO, ASIGNADO o APTO_PARA_SALIDA).
- Los dos desenlaces se conservan dentro del diálogo: el contrato y la ficha E9-T7 siguen distinguiendo `CANCELADO` de `RECHAZADO_POR_CLIENTE` (estados terminales distintos). Donde aplican las dos (ASIGNADO, APTO_PARA_SALIDA) el diálogo pide elegir con dos opciones («Cancelar el viaje» por defecto y «Rechazar el servicio asignado»); donde solo aplica cancelar no hay nada que elegir. Cada opción trae su texto, la etiqueta de su motivo y su botón de confirmar. El motivo escrito se conserva al cambiar de opción. **Pendiente de registrarse como DEC:** el botón único es una instrucción de Product Management; la ficha pide «dos acciones distintas con dos desenlaces distintos, no una sola con variantes».
- `PageHeader`: el contenedor de acciones colapsa cuando no pinta nada (viaje terminal), para no dejar un hueco en la fila.
- Renombre: `CancelarRechazarAcciones` → `CancelarServicioAccion`, en paralelo con `ActivarEmergenciaAccion`.
- Pruebas: se actualizan las del componente de cancelar (botón único, elección dentro del diálogo, motivo que se conserva, reinicio al reabrir) y las de emergencia (no se pinta fuera del recorrido ni con un caso activo, ni durante la primera lectura; sí si la lectura falla). Se comprobó que romper cualquiera de las dos reglas de disponibilidad hace fallar las pruebas correspondientes. Los e2e de emergencia, cancelar y rechazar siguen la nueva estructura.

**Archivos modificados:**

- `src/features/viajes/ActivarEmergenciaAccion.tsx`
- `src/features/viajes/CancelarServicioAccion.tsx` (nuevo; sustituye a `CancelarRechazarAcciones.tsx`)
- `src/features/viajes/CancelarRechazarAcciones.tsx` (eliminado)
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/components/ui/PageHeader.tsx`
- `tests/viajes/ActivarEmergenciaAccion.test.tsx`
- `tests/viajes/CancelarServicioAccion.test.tsx` (nuevo; sustituye a `CancelarRechazarAcciones.test.tsx`)
- `tests/viajes/CancelarRechazarAcciones.test.tsx` (eliminado)
- `tests/viajes/ViajeDetailSection.test.tsx`
- `e2e/emergencia.spec.ts`
- `e2e/cancelar-rechazar.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 14:00

**Resumen:** Se reestructura el detalle del viaje: el chip de estado va junto al título, las acciones del cliente suben al encabezado (arriba a la derecha), desaparece la sección «Acciones» y «Incidencias» ocupa su columna. La emergencia activa se avisa dentro de «Incidencias», sin «Notas de emergencia» ni «Casos».

**Cambios:**

- Encabezado: el chip de estado queda pegado a la derecha del título (fuera del `<h1>`, para no cargar su nombre accesible). Arriba a la derecha, donde estaba el chip, van los botones «Cancelar viaje», «Rechazar servicio» y «Activar emergencia». Cada uno conserva sus reglas de disponibilidad y su diálogo de confirmación. Cancelar y rechazar pasan de `danger` a `secondary` para que el único botón rojo sea la emergencia.
- `PageHeader` (local) gana `titleAdornment`, el hueco a la derecha del título. El detalle y su esqueleto de carga pasan a usar este encabezado en vez del de `@ai27-tech/ui`, como el Historial.
- Se elimina la sección «Acciones». «Incidencias» pasa a su columna (la de la derecha), como sección propia con su título, alineada con «Seguimiento».
- La emergencia activa se avisa como primera entrada de «Incidencias», con el mismo texto de antes («Hay una emergencia activa en este viaje.»). Ya no hay aviso suelto arriba de la página. Sin incidencias ni emergencia activa se ve el estado vacío.
- Se quitan las «Notas de emergencia» (formulario y selector de caso) y el registro de «Casos» (lista de fecha y estado) de la pantalla. **Pendiente de registrarse como DEC:** E9-T9 / E7-HU-029 todavía listan las notas y el selector de caso como parte del alcance; el contrato las sigue admitiendo (`agregarNotaEmergencia` en `lib/api/emergencias.ts` se conserva, sin uso en la pantalla).
- «Activar emergencia» sigue visible pero deshabilitado fuera del recorrido o con un caso sin resolver; sin tarjeta donde explicarlo, el motivo va en su `title` y como descripción accesible. La guía «actívala solo en caso real» pasa al diálogo de confirmación.
- Si la activación falla, el diálogo se queda abierto y explica el motivo dentro de él (antes el aviso salía en la tarjeta, que ya no existe). Se limpia al volver a abrirlo.
- Renombres: `EmergenciaPanel` → `ActivarEmergenciaAccion` y `CancelarRechazarPanel` → `CancelarRechazarAcciones` (ya no son paneles). `useEmergencias` deja de exponer `agregarNota`.
- El esqueleto de carga del detalle sigue la nueva disposición (recorrido y hito a la izquierda, incidencias a la derecha).
- Pruebas: `ActivarEmergenciaAccion.test.tsx` y `CancelarRechazarAcciones.test.tsx` reemplazan a las anteriores; `ViajeDetailSection.test.tsx` cubre el chip junto al título, los botones del encabezado, la ausencia de «Acciones», el aviso dentro de «Incidencias» y que no haya notas ni casos; los e2e de emergencia, cancelar y conversación se ajustan a la nueva estructura.

**Archivos modificados:**

- `src/components/ui/PageHeader.tsx`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/features/viajes/ViajeDetailPendiente.tsx`
- `src/features/viajes/ActivarEmergenciaAccion.tsx` (nuevo; sustituye a `EmergenciaPanel.tsx`)
- `src/features/viajes/CancelarRechazarAcciones.tsx` (nuevo; sustituye a `CancelarRechazarPanel.tsx`)
- `src/features/viajes/EmergenciaPanel.tsx` (eliminado)
- `src/features/viajes/CancelarRechazarPanel.tsx` (eliminado)
- `src/features/viajes/useEmergencias.ts`
- `tests/viajes/ActivarEmergenciaAccion.test.tsx` (nuevo; sustituye a `EmergenciaPanel.test.tsx`)
- `tests/viajes/CancelarRechazarAcciones.test.tsx` (nuevo; sustituye a `CancelarRechazarPanel.test.tsx`)
- `tests/viajes/ViajeDetailSection.test.tsx`
- `e2e/emergencia.spec.ts`
- `e2e/cancelar-rechazar.spec.ts`
- `e2e/conversacion.spec.ts`
- `CHANGELOG.md`

## 2026:11:30 13:15

**Resumen:** La cabecera de la barra lateral cambia de estructura: la marca va en el extremo izquierdo y, a su derecha, un icono para contraer; contraída queda solo el icono para expandir.

**Cambios:**

- `FloatingSidebar`: la marca pasa al inicio de la cabecera y el botón al final. Antes el botón de menú (tres rayas) iba a la izquierda y la marca a su derecha.
- El icono del botón dice lo que hace: `PanelLeftClose` con la barra expandida y `PanelLeftOpen` con la barra contraída (antes `Menu` en ambos casos).
- Contraída, la marca se desvanece y solo queda el botón, en la misma columna que los iconos de navegación (centro en x = 48 px, verificado en navegador), así que nada se mueve al contraer o expandir.
- Sin medir nada en JS: la marca es el único elemento que se encoge (`flex-1 min-w-0 overflow-hidden`) y el botón, que no se encoge, queda solo al estrecharse la tarjeta. Los nombres accesibles del botón ("Contraer barra lateral" / "Expandir barra lateral") no cambian.

**Archivos modificados:**

- `src/components/ui/FloatingSidebar.tsx`
- `CHANGELOG.md`

## 2026:11:30 11:50

**Resumen:** La pantalla gana esqueleto de carga y animación de entrada como el Historial de Viajes.

**Cambios:**

- Nuevo `NuevaSolicitudSkeleton`: esqueleto con la forma de la pantalla (tarjeta del formulario con sus tres secciones, tarjeta del resumen y botón de envío) y las mismas medidas, para que al llegar el contenido no se corra nada (la diferencia de alto con la pantalla cargada es de 1 px). Usa el mismo `Skeleton` con barrido de luz que el Historial.
- La ruta `/viajes/new` declara `pendingComponent`: pinta el mismo encabezado que la pantalla cargada y debajo el esqueleto. Esta ruta no tiene loader, así que el estado pendiente es la descarga del código de la pantalla (`autoCodeSplitting`), que se nota en conexiones lentas.
- Animación de entrada con `Reveal`, como las tarjetas del Historial: primero la tarjeta del formulario y 120 ms después el resumen. La pantalla "Solicitud enviada" también entra con `Reveal`. Se respeta `prefers-reduced-motion`.
- El `sticky` del resumen pasa al `Reveal`, que es el hijo directo de la rejilla; dentro de un envoltorio del mismo alto que su contenido no tendría por dónde moverse.

**Archivos modificados:**

- `src/features/viajes/NuevaSolicitudForm.tsx`
- `src/features/viajes/NuevaSolicitudForm.css`
- `src/features/viajes/NuevaSolicitudSkeleton.tsx` (nuevo)
- `src/routes/_private/viajes/new.tsx`
- `CHANGELOG.md`

## 2026:11:27 20:15

**Resumen:** Ajustes al formulario "Solicitar nuevo servicio": sin divisores, el interruptor de múltiples destinos vuelve a la fila de "Destino final", los destinos intermedios usan `SortableFieldList` de la librería y el icono del reloj queda en el extremo derecho.

**Cambios:**

- Se quitan los divisores entre secciones. Para que sigan leyéndose como grupos, la separación entre secciones sube de 32 px a 40 px.
- "Seguimiento con múltiples destinos" va en la misma fila que la etiqueta de "Destino final", a la derecha. Si la columna no alcanza para las dos cosas en una línea (consulta de contenedor, no de pantalla), baja debajo del campo.
- Los destinos intermedios se pintan con `SortableFieldList`: etiqueta fija por posición ("Destino 1"), tarjeta con asa, campo e icono para quitar, y botón "Agregar otro destino". Se reordena con el puntero y con el teclado (espacio toma, flechas mueven, espacio suelta, Escape cancela). Se elimina `DestinosIntermedios.tsx`, que hacía lo mismo a mano con el arrastre nativo del navegador.
- La etiqueta de posición y la separación de la lista siguen el mismo estilo y ritmo que el resto de campos.
- El icono del reloj del campo "Hora del servicio" queda en el extremo derecho, como el del calendario en "Fecha del servicio".
- Dependencia: `@ai27-tech/ui` 0.3.0-beta.1 → 0.3.0-beta.2 (primera versión que publica `SortableFieldList`).
- Pruebas: los nombres accesibles pasan a "Reordenar Destino N" y "Quitar Destino N" (los arma la librería). El unit cubre el flujo de teclado, Home/End y Escape; el arrastre con puntero se prueba en e2e porque jsdom no calcula posiciones.

**Archivos modificados:**

- `package.json`
- `pnpm-lock.yaml`
- `src/features/viajes/NuevaSolicitudForm.tsx`
- `src/features/viajes/NuevaSolicitudForm.css`
- `src/features/viajes/DestinosIntermedios.tsx` (eliminado)
- `src/features/viajes/ordenDestinos.ts`
- `tests/viajes/NuevaSolicitudForm.test.tsx`
- `e2e/solicitud.spec.ts`
- `CHANGELOG.md`

## 2026:11:27 19:00

**Resumen:** El formulario "Solicitar nuevo servicio" se reordena con un ritmo de espacios consistente y la tipografía de la tarjeta "Resumen de tu solicitud".

**Cambios:**

- Escala en múltiplos de 4 px (la de la librería): etiqueta a control 8 px, fila a fila y columna a columna 24 px, título a primera fila 16 px, y entre secciones 32 px + divisor + 32 px. Antes eran 4 px y 16 px, sin divisor.
- Tipografía: los títulos de sección ("Ruta", "Servicio", "Fecha y hora") usan el estilo del título del Resumen; las etiquetas de campo usan el de las etiquetas del Resumen (mayúsculas, espaciado y color tenue). Todo sale de los tokens `--ui-*` de la librería, sin valores sueltos.
- Controles de 48 px (`size="lg"`) y con el mismo radio que las tarjetas (8 px). El `Select` ganaba al tamaño `lg` con su propio relleno y letra; se corrige en el CSS del formulario.
- Campos relacionados lado a lado: Tipo de servicio con Tipo de escolta, y Fecha con Hora. En pantallas angostas se apilan.
- "Seguimiento con múltiples destinos" deja de flotar sobre la etiqueta de Destino final: va debajo del campo, en el flujo normal, como "Agregar sobreescolta".
- La sección de fecha y hora lleva título. El selector de hora llena su columna y el marcador AM/PM ya no se recorta.
- Las tarjetas de destino intermedio ganan relleno (`CardBody`) y "Quitar" queda en la fila de la etiqueta sin invadir el campo.
- Las reglas viven en un solo archivo, sin capa (el CSS de la librería tampoco la usa, así que una capa de Tailwind no lo vencería), acotadas a `.solicitud-form` y seleccionando por estructura y no por las clases con hash de la librería.

**Archivos modificados:**

- `src/features/viajes/NuevaSolicitudForm.tsx`
- `src/features/viajes/NuevaSolicitudForm.css` (nuevo)
- `src/features/viajes/DestinosIntermedios.tsx`
- `CHANGELOG.md`

## 2026:11:27 17:30

**Resumen:** Las columnas de la tabla del Historial de Viajes se pueden ordenar desde su encabezado, con una flecha como único control.

**Cambios:**

- Cada encabezado es un botón con flecha (neutra, hacia arriba o hacia abajo). Al pulsarlo: ascendente, descendente y de vuelta al orden original. Pulsar otra columna empieza en ascendente. El `<th>` lleva `aria-sort`.
- ID, Origen, Destino, Tracto y Estado ordenan alfabéticamente (sin distinguir mayúsculas ni acentos; los números por su valor, así `viaje-2` va antes que `viaje-10`). Estado ordena por la etiqueta que se ve, no por el token del contrato.
- Fecha del servicio ordena cronológicamente.
- Incidencias, ascendente: emergencia (rojo), incidencia (amarillo) y sin nada. Descendente es el inverso.
- Un viaje sin el dato (destino, tracto o fecha ausentes, o indicador aún sin resolver) va siempre al final, en ambas direcciones. Los empates conservan el orden original.
- Se ordena toda la lista filtrada y luego se pagina. Cambiar el orden vuelve a la página 1. El orden es estado local y se conserva al cambiar de pestaña.
- Solo al ordenar por Incidencias se piden las dos lecturas por viaje de TODA la lista filtrada (mismas claves de caché que la celda, así que no se repiten). Ordenar por otra columna no hace peticiones.
- La etiqueta de cada estado pasa de `EstadoViajeChip` a `etiquetaEstado.ts` para que el chip y el orden usen la misma.

**Archivos modificados:**

- `src/components/ui/DataTable.tsx`
- `src/features/viajes/EstadoViajeChip.tsx`
- `src/features/viajes/etiquetaEstado.ts` (nuevo)
- `src/features/viajes/historial/HistorialViajesTable.tsx`
- `src/features/viajes/historial/ordenViajes.ts` (nuevo)
- `src/features/viajes/historial/useIndicadoresPorViaje.ts` (nuevo)
- `CHANGELOG.md`

## 2026:11:19 17:00

**Resumen:** La tarjeta "Cancelar o rechazar" solo se pinta cuando la acción está permitida, y el botón "Activar emergencia" ocupa todo el ancho de su tarjeta.

**Cambios:**

- `CancelarRechazarPanel`: si ni cancelar ni rechazar aplican (el viaje ya salió o ya terminó), no pinta la tarjeta. Se elimina la tarjeta con candado que explicaba por qué (`explicacionNoDisponible`, icono `Lock`). Si el estado cambia con el diálogo de confirmación abierto, el diálogo se sigue pintando para que se lea su aviso, y la tarjeta desaparece al cerrarlo.
- `EmergenciaPanel`: "Activar emergencia" usa `fullWidth` de la librería, así llena el ancho entre el divisor y el registro de casos.
- Pruebas: el unit y el e2e de cancelar afirman que la tarjeta ya no existe en ventana cerrada y en estado terminal (también tras cancelar). Nuevo e2e que mide que el botón de emergencia mide el ancho útil de la tarjeta.

**Verificación:** `typecheck`, `lint`, `vitest` (319 pruebas) y `pnpm test:e2e` (56 pruebas) en verde. Revisado en pantalla con un viaje en tránsito (solo Emergencia) y uno solicitado (ambas tarjetas).

## 2026:11:19 12:00

**Resumen:** La conversación del viaje pasa de aside dentro de la rejilla del detalle a un panel lateral del shell: una columna fija a la derecha que ocupa todo el alto de la pantalla, como el `Sidebar` de la izquierda. Sigue abierta al entrar y se oculta o muestra igual que antes.

**Cambios:**

- Nuevo `src/app/shell/PanelLateral.tsx`: `RanuraPanelLateral` (contenedor vacío que pinta `AppShell` a la derecha de `<main>`; se oculta solo cuando está vacío) y `PanelLateral` (portal que pinta el panel dentro de la ranura, con título, botón de cierre opcional y los mismos tokens del `Sidebar`: fondo `surface`, borde `border`, alto de encabezado `--ui-navbar-height`). Desde `lg` es `sticky` de todo el alto (`h-dvh`) y la página se angosta; debajo de `lg` se superpone por la derecha.
- `ViajeDetailSection` ya no pinta un `<aside>` en la rejilla: monta `PanelLateral` con la conversación. Además del botón del encabezado, el panel trae su propio botón "Cerrar conversación".
- `ConversacionPanel` deja de ser una `Card` con alto fijo: llena el alto del panel (estado y avisos arriba, hilo con scroll, compositor abajo).
- `detalleLayout.ts`: una sola rejilla de dos columnas basada en container query (`@3xl`): Seguimiento y Acciones van lado a lado si el contenido mide 48 rem o más, con el panel abierto o cerrado. Se eliminan `claseRejillaDetalle` y `CLASE_ASIDE_CONVERSACION`.
- `ViajeDetailPendiente`: el esqueleto de carga también pinta el panel (con esqueleto), para que la página no se corra al llegar los datos.
- Pruebas: `tests/support/panelLateral.tsx` (shell mínimo con ranura); el detalle prueba el panel (abierto, ocultar, mostrar, cierre propio, fuera de la rejilla); `e2e/conversacion.spec.ts` afirma columna pegada al borde derecho de todo el alto (también tras desplazar), Seguimiento y Acciones lado a lado, el cierre del panel y la superposición en pantallas angostas.

**Verificación:** `typecheck`, `lint`, `vitest` (319 pruebas) y `pnpm test:e2e` (55 pruebas) en verde. Revisado a 1440, 1100 y 760 px, y en carga.

## 2026:11:18 18:00

**Resumen:** La conversación del viaje es un aside a la derecha del detalle: arranca abierto y se oculta o muestra con un botón del encabezado. Vive solo en el detalle de un viaje y carga solo los mensajes de ese viaje. Se eliminan el botón "Conversación" que llevaba a otra pantalla, la página `/viajes/$viajeId/conversacion` y el panel flotante.

**Cambios:**

- Nuevo `ConversacionPanel`: `Card` con `CardHeader`, `ConversationStatus`, `MessageThread` y `MessageComposer` de `@ai27-tech/ui`, sin `MessagePanel` ni `MessageDock`. Envío optimista con "Enviando…", "No se envió" y "Reintentar" (reusa el mismo `client_message_id`); 409 `conversacion_solo_lectura` explicado en un aviso; viaje sin conversación (404) y error de carga con aviso.
- `ViajeDetailSection` recibe la conversación como ranura opcional (`conversacion`) y la pinta en un `<aside aria-label="Conversación">`. Un botón del encabezado ("Ocultar conversación" / "Mostrar conversación", con `aria-expanded` y `aria-controls`) lo oculta y lo muestra. Arranca visible. Al ocultarlo se desmonta (deja de consultar) y al mostrarlo retoma la historia de la caché. Sin ranura no hay aside ni botón.
- Rejilla en `detalleLayout.ts`, compartida con el esqueleto de carga. Con el aside visible: una columna en pantallas angostas, dos desde `lg` (el aside ocupa la fila de abajo) y tres desde `xl` (el aside mide 22 rem y se queda pegado arriba). Oculto, Seguimiento y Acciones recuperan el ancho.
- `useConversacion`: la mutación de envío recibe el `clientMessageId` que genera el compositor, en vez de crearlo por su cuenta.
- Se eliminan `ConversacionSection.tsx`, `ConversacionViaje.tsx`, la ruta de la conversación y `useBreadcrumbLinks.viaje`.
- Pruebas: `ConversacionPanel.test.tsx` reemplaza a `ConversacionSection.test.tsx`; el detalle prueba el aside (arranca abierto, ocultar, mostrar, rejilla); `e2e/conversacion.spec.ts` afirma tres columnas lado a lado, el apilado en pantallas angostas, ocultar y mostrar, que Seguimiento recupera el ancho, que nada tapa los botones y que solo se piden los mensajes del viaje visto.

**Verificación:** `typecheck`, `lint`, `vitest` (318 pruebas) y `pnpm test:e2e` (53 pruebas) en verde. Las tres fallas e2e que causaba el panel flotante (emergencia y cancelar) desaparecen.

## 2026:11:18 12:00

**Resumen:** El portal usa los componentes de `@ai27-tech/ui` en lugar de piezas propias. La librería sube de `0.2.0-beta.6` a `0.3.0-beta.1`. No se agregó ni se personalizó ningún componente: lo que la librería no cubre queda como brecha en `docs/plan-integracion-libreria-ui.md`.

**Cambios:**

- Solicitud: `DateInput` con formato visual `AAAA Mmm DD`, `TimePicker` de 12 horas, `Form`/`FormSection`/`FormRow` y `Alert` para los errores. El botón "Solicitar servicio" sigue bajo el resumen. El valor enviado no cambia (`YYYY-MM-DD` y `HH:mm` en 24 h).
- Resumen de la solicitud: `DescriptionList` vertical con valores vacíos y `Timeline` para la ruta.
- Historial: `PageHeader`, `FilterTable` (barra de filtros con `Select` + `Table`), fila clicable y `Pagination`.
- Detalle del viaje: `Timeline` horizontal para el seguimiento, `DescriptionList` para hito y ETA, `Alert` para incidencias y aviso de emergencia, `EmptyState` para los vacíos.
- Carga: `ProgressBar` indeterminada fija arriba (`PageProgress`) y esqueletos (`Table`, `Timeline`, `SkeletonCard`, `SkeletonText`). El router muestra el esqueleto a partir de 150 ms y los mocks tardan 900 ms para poder verlos.
- Navegación: `Breadcrumb` dentro de `PageHeader` en las pantallas con más de un nivel (detalle y conversación); reemplaza "Volver al historial" y "Volver al viaje". `Sidebar` con `headerCollapsed` y un elemento "Configuración" que abre un `Modal` con la marca de AI27 y "Cerrar sesión" (el botón fijo del pie se retira).
- Login: `Form` y `Input passwordToggle`.
- Se eliminan `Spinner` y `EmptyState` propios (`components/ui/Feedback.tsx` pasa a `ErrorState.tsx`, dibujado con `Alert`), `ProgresoViaje.tsx` y `HistorialHeader.tsx`.
- Pruebas: se ajustan a los nombres accesibles nuevos (el `Select` se nombra por su etiqueta) y se agregan pruebas de fila clicable, carga, breadcrumb, `PageProgress`, formato de fecha y hora de 12 h.

**Verificación:** `typecheck`, `lint`, `build`, `vitest` (308 pruebas) y `pnpm test:e2e` (34 pruebas) en verde.

**Archivos modificados:** ver el commit; el plan y las brechas están en `docs/plan-integracion-libreria-ui.md`.

## 2026:11:13 18:10

**Resumen:** Corrección de la regla de activación: el botón "Activar emergencia" se ofrece durante todo el recorrido del viaje (`EN_TRANSITO`, `EN_DESTINO` y `EN_DESCARGA`), no solo en tránsito. `EN_EMBARQUE` queda fuera porque es previo al recorrido. Misma regla que aplica el `bff`.
**Cambios:**

- `EmergenciaPanel.tsx`: la lista de estados permitidos (`ESTADOS_CON_EMERGENCIA`) vive en el propio panel y compara contra el enum generado del contrato. Textos nuevos: fuera del recorrido, "La emergencia solo se puede activar durante el recorrido: en tránsito, en destino o en descarga."; ante un 409, "El viaje ya no admite emergencias en su estado actual, por eso no se pudo activar."
- `mocks/handlers.ts`: se retira el 409 simulado de la activación; el mock queda igual que en `pf-wfc-d`.
- `EmergenciaPanel.test.tsx` y `ViajeDetailSection.test.tsx`: se ajustan a los tres estados permitidos y a `EN_EMBARQUE` fuera.
  **Verificación:** `typecheck`, `lint`, `format:check` y `vitest` (299 pruebas) en verde; `e2e/emergencia.spec.ts` con 3 pruebas en verde.
  **Archivos modificados:**
- `src/features/viajes/EmergenciaPanel.tsx` · `src/mocks/handlers.ts`
- `tests/viajes/EmergenciaPanel.test.tsx` · `tests/viajes/ViajeDetailSection.test.tsx`
- `CHANGELOG.md`

## 2026:11:13 17:31

**Resumen:** El portal solo ofrece "Activar emergencia" cuando el viaje está en tránsito y todos los casos del viaje están resueltos. Antes el botón aparecía en cualquier estado y aunque ya hubiera una emergencia en curso. Si el `bff` responde 409 al activar, el portal avisa que el viaje ya no está en tránsito.
**Cambios:**

- `EmergenciaPanel.tsx`: recibe el estado del viaje (`estadoViaje`). El botón solo se muestra si el viaje es `EN_TRANSITO` y no hay casos `abierta` ni `en_atencion`. Fuera de tránsito explica el motivo; con un caso sin resolver dice "Podrás activar otra cuando la emergencia actual esté resuelta." Los casos y las notas de los casos existentes se siguen viendo. Un 409 al activar muestra "El viaje ya no está en tránsito, por eso no se pudo activar la emergencia."
- `ViajeDetailSection.tsx`: pasa el estado del hito al panel.
- `EmergenciaPanel.test.tsx` y `ViajeDetailSection.test.tsx`: pruebas por cada estado distinto de `EN_TRANSITO`, bloqueo con casos `abierta` y `en_atencion`, botón con todos los casos resueltos, reaparición del botón al refrescar, aviso del 409 y integración con el hito.
- Pendiente: la regla de un caso a la vez solo vive en el portal; el `bff` no la aplica y requiere un DEC. El código `viaje_no_admite_emergencia` aún no está en el contrato.
  **Verificación:** `typecheck`, `lint`, `format:check` y `vitest` (296 pruebas) en verde; `e2e/emergencia.spec.ts` con 3 pruebas en verde.
  **Archivos modificados:**
- `src/features/viajes/EmergenciaPanel.tsx` · `src/features/viajes/ViajeDetailSection.tsx`
- `tests/viajes/EmergenciaPanel.test.tsx` · `tests/viajes/ViajeDetailSection.test.tsx`
- `CHANGELOG.md`

## 2026:11:11 21:00

**Resumen:** Se quitó el botón "Actualizar" de la tarjeta "ETA estimado" del seguimiento de un viaje. El seguimiento sigue actualizándose solo con el polling (ADR 27), que no cambió. Sin el botón, la fecha del ETA ocupa todo el ancho de la tarjeta y deja de partirse en dos líneas.
**Cambios:**

- `ViajeDetailSection.tsx`: sin el botón ni las props `onActualizar` y `actualizando`. De paso, el `col-span-2` de la tarjeta de ETA cuando no hay etiqueta de hito pasó de `sm:` a `xl:`, que es el punto desde el que la rejilla de hito y ETA tiene dos columnas.
- `routes/_private/viajes/$viajeId/index.tsx`: ya no pasa `refetch` ni `isFetching`.
- `ViajeDetailSection.test.tsx`: se eliminaron las dos pruebas del botón.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetailSection.tsx` · `src/routes/_private/viajes/$viajeId/index.tsx`
- `tests/viajes/ViajeDetailSection.test.tsx`
- `CHANGELOG.md`

## 2026:11:11 20:20

**Resumen:** En el seguimiento de un viaje, las dos columnas arrancaban a distinta altura: la derecha llevaba el rótulo "ACCIONES" y la izquierda empezaba directo con la tarjeta del recorrido, así que sus primeras tarjetas quedaban desfasadas. Ahora la izquierda también lleva un rótulo ("SEGUIMIENTO") con el mismo estilo y la misma separación, y las dos columnas usan el mismo espacio entre tarjetas (`gap-4`; antes la derecha usaba `gap-3`). Se midió: en 1024px y 1440px la primera tarjeta de cada columna empieza a la misma altura.
**Archivos modificados:**

- `src/features/viajes/ViajeDetailSection.tsx`
- `CHANGELOG.md`

## 2026:11:11 20:00

**Resumen:** El seguimiento de un viaje (`/viajes/:id`) ahora tiene dos columnas desde el ancho `lg` (1024px): a la izquierda el seguimiento (recorrido, hito y ETA, incidencias) y a la derecha la sección Acciones (cancelar o rechazar, emergencia). El título, el estado, Conversación y el aviso de emergencia siguen arriba a todo el ancho. En pantallas angostas las columnas se apilan en el mismo orden. La columna derecha mide 22rem como máximo y la izquierda ocupa el resto.
**Cambios:**

- `ViajeDetailSection.tsx`: contenedor en rejilla `lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]`. Las tarjetas de hito y ETA van lado a lado solo desde `xl` (1280px); en `lg` se apilan para no apretar el botón Actualizar.
- Sin cambios de comportamiento ni de textos: las pruebas existentes pasan sin tocarse.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetailSection.tsx`
- `CHANGELOG.md`

## 2026:11:11 19:30

**Resumen:** El seguimiento de un viaje (`/viajes/:id`) se reorganizó con la estructura del diseño de referencia, usando los componentes de `@ai27-tech/ui` (Card, Badge, Button) y los colores ya definidos en `globals.css`; no se agregaron colores. **No se pintó el resumen de ruta** (origen, destino, tipo de servicio, programado, unidad, operador): `ViajeSeguimiento` no trae esos datos. Es una brecha contractual a pedir a `bff`/contratos. Tampoco se copió el texto del diseño "Se calculará al confirmar la unidad" del ETA, porque es una regla de negocio no definida; se conserva "Sin ETA".
**Cambios:**

- Orden de arriba abajo: volver al historial; título, estado y Conversación; aviso de emergencia activa con "Ver casos"; recorrido en 4 pasos; tarjetas Hito actual y ETA estimado (con botón Actualizar); Incidencias; sección Acciones (cancelar o rechazar, emergencia).
- Recorrido nuevo (`ProgresoViaje.tsx`, `pasosViaje.ts`): Solicitado, Confirmado, En tránsito, Entregado. **El agrupamiento de los 13 estados en estos pasos es una propuesta de presentación, pendiente de validar con PM** (SOLICITADO y APROBADO en el primero; ASIGNADO y APTO_PARA_SALIDA en Confirmado; todos los estados en ruta en En tránsito; CERRADO en Entregado). CANCELADO y los rechazos no pintan recorrido.
- Incidencias: en atención se resaltan como advertencia (tokens `warning`) con etiqueta "En atención"; las resueltas, con etiqueta "Resuelta". El texto "(obsoleto)" del ETA pasó de `degradado-800` (casi invisible en el tema oscuro) a `warning`.
- Actualizar vuelve a pedir el seguimiento a demanda (además del polling); la ruta pasa `refetch` e `isFetching`.
- Emergencia: icono, descripción bajo el título, casos con etiqueta de estado; el aviso de arriba comparte la consulta con el panel (misma clave de caché, sin petición extra). Cancelar o rechazar: título y botón en una fila; candado cuando ya no aplica.
- e2e de emergencia: el texto "Hay una emergencia activa en este viaje." ahora sale dos veces (aviso y panel), como en el diseño; las aserciones se acotaron.
  **Archivos modificados:**
- `src/features/viajes/ViajeDetailSection.tsx` · `CancelarRechazarPanel.tsx` · `EmergenciaPanel.tsx` · `ProgresoViaje.tsx` y `pasosViaje.ts` (nuevos)
- `src/routes/_private/viajes/$viajeId/index.tsx`
- `tests/viajes/ViajeDetailSection.test.tsx` · `tests/viajes/pasosViaje.test.ts` (nuevo) · `e2e/emergencia.spec.ts`
- `CHANGELOG.md`

## 2026:11:11 18:30

**Resumen:** En "Solicitar nuevo servicio", **Tipo de servicio tiene solo dos opciones: Local y Foráneo**. Antes salía del catálogo `tipos-servicio`; ahora son opciones fijas del formulario. Sigue siendo opcional. **Aviso:** los códigos que viajan en `tipo_servicio` son `local` y `foraneo`, definidos en esta pantalla; no existen en el catálogo `catalogos` (el demo siembra `custodia_armada`, `monitoreo_activo` y `localizacion_gps`). `operacion` guarda el texto sin validarlo contra el catálogo, así que el envío funciona, pero hay que confirmar los códigos con el dueño de `catalogos` y registrar la decisión como DEC.
**Cambios:**

- `NuevaSolicitudForm.tsx`: sin la prop `tiposServicio`; opciones fijas `local` / `foraneo`.
- `routes/_private/viajes/new.tsx`: se quitó el loader y el spinner de carga; la pantalla ya no consulta el catálogo.
- `lib/api/catalogos.ts` (`listarTiposServicio`) y el handler del mock `tipos-servicio` no se tocaron: quedaron sin uso en esta pantalla.
- Pruebas: 4 nuevas (solo dos opciones, código enviado, sigue opcional, vista previa). El e2e de alta elige Foráneo; ya no recorre la segunda página del catálogo.
  **Archivos modificados:**
- `src/features/viajes/NuevaSolicitudForm.tsx` · `src/routes/_private/viajes/new.tsx`
- `tests/viajes/NuevaSolicitudForm.test.tsx` · `e2e/solicitud.spec.ts`
- `CHANGELOG.md`

## 2026:11:11 18:00

**Resumen:** En "Solicitar nuevo servicio", **Tipo de escolta, Fecha y Hora pasan a ser obligatorios**. El botón "Solicitar servicio" sigue deshabilitado hasta que los tres tengan valor (además de origen y destino final), y cada uno lleva el asterisco de requerido. **Dos avisos:** (1) E1-HU-001 y DEC-010 #2 siguen diciendo que la fecha/hora es opcional para el cliente; esta obligatoriedad es una instrucción nueva de Product Management y falta registrarla como DEC. (2) El tipo de escolta es obligatorio pero todavía no viaja al backend, porque `CrearViajeEntrada` no tiene campo para él (brecha contractual).
**Cambios:**

- `NuevaSolicitudForm.tsx`: `puedeEnviar` exige tipo de escolta y una fecha/hora válida (`valido`, ya no basta `vacio`). Los mensajes "Indica también la fecha/hora" y el de año inválido siguen igual.
- `fechaHora.ts`: solo se actualizó el comentario; la función no cambió.
- Pruebas: las que enviaban con solo origen y destino ahora completan escolta, fecha y hora. Nuevas: obligatorios por separado, asterisco de requerido, y "sin fecha ni hora no se envía". Helpers en `e2e/support/solicitud.ts`.
  **Archivos modificados:**
- `src/features/viajes/NuevaSolicitudForm.tsx` · `fechaHora.ts`
- `tests/viajes/NuevaSolicitudForm.test.tsx` · `e2e/solicitud.spec.ts` · `e2e/solicitud-fecha-hora.spec.ts` · `e2e/support/solicitud.ts` (nuevo)
- `CHANGELOG.md`

## 2026:11:11 17:30

**Resumen:** En "Solicitar nuevo servicio", el botón "Solicitar servicio" pasó de la parte baja del formulario a la columna derecha, debajo de la vista previa. Sigue enviando el mismo formulario: está fuera del `<form>` y se asocia con el atributo `form`, así que Enter en un campo también envía. El mensaje de error de envío se movió con él, para que se vea junto al botón.
**Archivos modificados:**

- `src/features/viajes/NuevaSolicitudForm.tsx` · `SolicitudVistaPrevia.tsx` (el `sticky` ahora está en la columna que agrupa vista previa y botón)
- `tests/viajes/NuevaSolicitudForm.test.tsx` · `e2e/solicitud.spec.ts` (el interruptor se busca por su nombre actual, "Seguimiento con múltiples destinos")
- `CHANGELOG.md`

## 2026:11:11 17:10

**Resumen:** En "Solicitar nuevo servicio", "Seguimiento con múltiples destinos" (antes "Agregar paradas") es ahora un interruptor, los destinos intermedios se pueden reordenar arrastrándolos, y se agregó el tipo de escolta con sobreescolta opcional. **La escolta todavía no se envía:** `CrearViajeEntrada` no tiene campos para ella (brecha contractual). Se captura y se muestra en la vista previa, y falta publicarla en el contrato para agregarla a `entrada` en `onSubmit`.
**Cambios:**

- Nombres: lo que era "Parada N" ahora es "Destino N" y lo que era "Destino" ahora es "Destino final". El interruptor se llama "Seguimiento con múltiples destinos".
- Reordenar destinos: se arrastra el control de la izquierda de cada destino. También funciona con el teclado (↑ y ↓ con el control enfocado) y se anuncia el movimiento a lectores de pantalla. Los destinos se renumeran por posición y el destino final queda siempre al último. Sin librería nueva (arrastre nativo del navegador); no funciona al tacto, para eso quedan las flechas.
- Tipo de escolta (Patrulla o Moto, opcional) y el interruptor "Agregar sobreescolta", que abre otro selector con las mismas dos opciones. Si la sobreescolta está encendida, su tipo es obligatorio para enviar (decisión de interfaz, no regla de negocio: pendiente de confirmar con PM).
- Vista previa: filas "Tipo de escolta" y "Sobreescolta"; la fila "Paradas" pasó a "Destinos intermedios".
  **Archivos modificados:**
- `src/features/viajes/NuevaSolicitudForm.tsx` · `SolicitudVistaPrevia.tsx`
- `src/features/viajes/DestinosIntermedios.tsx` · `ordenDestinos.ts` (nuevos)
- `tests/viajes/NuevaSolicitudForm.test.tsx` (10 pruebas nuevas) · `e2e/solicitud.spec.ts` (3 nuevas) · `e2e/solicitud-fecha-hora.spec.ts`
- `CHANGELOG.md`

## 2026:11:10 17:41

**Resumen:** En la conversación se corrigió el contraste de la burbuja del cliente y se evitó que una palabra larguísima sin espacios se salga de su burbuja. En el tema oscuro (el que usa la app) el texto del cliente se leía casi invisible: usaba `bg-brand-50`, un celeste fijo muy claro, con `text-on-surface`, casi blanco en ese tema. Ahora usa los roles `primary` / `on-primary`, que cambian con el tema, sin colores nuevos ni cambios en `globals.css` ni en la librería.

**Palabra larga:**

- `ConversacionSection.tsx`: las burbujas llevan `wrap-anywhere` (`overflow-wrap: anywhere`). A diferencia de `break-words`, también reduce el ancho mínimo del contenido, que es lo que impide que la burbuja se ensanche. Corrige tanto una palabra de 150 o 300 caracteres como una URL sin guiones.
- Mock: `viaje-9` trae ahora un mensaje del cliente con una "palabra" de 150 caracteres para verlo en `pnpm dev:mock`.
- `e2e/conversacion.spec.ts` (3 pruebas nuevas): la palabra larga del mock, una palabra de 300 caracteres escrita y enviada desde el campo, y la misma a 375px. Miden el layout real (ninguna burbuja es más ancha que su contenido ni sale del cuadro de la conversación). Se comprobó que fallan sin `wrap-anywhere` y pasan con él.

**Archivos modificados:**

- `src/features/conversacion/ConversacionSection.tsx` · `src/mocks/data.ts`
- `e2e/conversacion.spec.ts`
- `CHANGELOG.md`

## 2026:11:10 17:25

**Resumen:** Se corrigieron los acentos de los textos visibles fuera del login: mensajes de error, página "no existe", encabezado y filtros del historial y estados vacíos. Solo cambia texto que ve el usuario; no se tocó ningún identificador, ruta ni campo del contrato.

**Cambios:**

- `src/components/ui/Feedback.tsx` (mensajes de error de todas las pantallas): "Tu sesión no permite ver esto", "Algo se rompió", "…no está respondiendo…", "Vuelve a iniciar sesión…" y "Se registró el fallo. Puedes reintentar."
- `src/routes/__root.tsx`: "Esta página no existe".
- `src/features/viajes/historial/HistorialHeader.tsx`: "operaciones logísticas".
- `src/features/viajes/historial/HistorialViajesTable.tsx`: "Últimos 7 / 30 / 90 días" (opciones del rango de fechas, aún inerte), "Cuando se registren viajes aparecerán aquí." y "Ningún viaje coincide con el estado seleccionado."
- `src/routes/_private/configuracion/index.tsx`: "Esta sección está en construcción." (ruta que ya no está en el menú).
- Pruebas: `tests/ui/ErrorState.test.tsx` y `tests/viajes/HistorialViajesTable.test.tsx` leen los textos nuevos.

**Archivos modificados:**

- `src/components/ui/Feedback.tsx` · `src/routes/__root.tsx` · `src/routes/_private/configuracion/index.tsx`
- `src/features/viajes/historial/HistorialHeader.tsx` · `src/features/viajes/historial/HistorialViajesTable.tsx`
- `tests/ui/ErrorState.test.tsx` · `tests/viajes/HistorialViajesTable.test.tsx`
- `CHANGELOG.md`

## 2026:11:10 17:19

**Resumen:** Se corrigió el contraste del texto del login. En el tema oscuro (el que usa la app) el título "Iniciar sesión" se leía casi invisible (1.06:1), el subtítulo apenas (2.49:1) y el enlace "¿Olvidaste tu contraseña?" mal (2.1:1), porque usaban colores fijos pensados para fondo claro (`text-slate-900`, `text-slate-600`, `text-brand-700`). Ahora usan roles del tema que cambian con él, sin colores nuevos ni cambios en `globals.css` ni en la librería.

**Cambios:**

- `src/routes/(auth)/login.tsx`: el título usa `text-on-surface` y el subtítulo `text-on-surface-variant`, en lugar de `text-slate-900` y `text-slate-600`.
- `src/features/sesion/LoginSection.tsx`: el enlace usa `text-primary-container` en lugar de `text-brand-700`. Se descartó `text-primary` porque en el tema claro quedaba en 4.22:1.
- El panel izquierdo (texto blanco sobre la imagen) ya cumplía y no se tocó.

**Pendiente, de la librería `@ai27-tech/ui` (no se parcha aquí):** el color del placeholder de los campos ("nombre@empresa.com", "123456") queda en 3.35:1 en el tema oscuro y 3.08:1 en el claro. Lo define `::placeholder { color: var(--ui-color-text-placeholder) }`.

**Archivos modificados:**

- `src/routes/(auth)/login.tsx` · `src/features/sesion/LoginSection.tsx`
- `CHANGELOG.md`

## 2026:11:10 16:35

**Resumen:** Se corrigió la ortografía de los textos visibles del login: faltaban acentos, la `ñ` y el signo de apertura `¿`. Solo cambia texto que ve el usuario; no se tocó ningún identificador ni campo del contrato (`contrasena` en `CredencialesEntrada`, `sesion_finalizada`). Las pruebas que buscan por texto se actualizaron.

**Cambios:**

- Etiquetas y botones: "Correo electrónico empresarial", "Contraseña", "Código de verificación", "Iniciar sesión" (botón y título de la página), y los nombres accesibles "Mostrar contraseña" / "Ocultar contraseña".
- Enlace: "¿Olvidaste tu contraseña?" (además faltaba el `¿`).
- Nota de seguridad: "Tu conexión es segura y está protegida por los protocolos de seguridad de AI27."
- Mensajes de error: "Usuario, contraseña o código de verificación incorrectos.", "El servicio de identidad no está disponible…", "No encontramos el servicio de sesión. Revisa la configuración del entorno." y "No pudimos completar el acceso. Inténtalo de nuevo."
- Pruebas actualizadas a los textos nuevos: `tests/sesion/LoginSection.test.tsx`, `e2e/login.spec.ts`, `e2e/journey.spec.ts`, `e2e/support/login.ts` y `e2e/session-cut.spec.ts`. Quien tenga selectores con los textos antiguos (`.scratch/pruebas-portal-cliente/` los cita) debe actualizarlos.

**Archivos modificados:**

- `src/features/sesion/LoginSection.tsx` · `src/routes/(auth)/login.tsx`
- `tests/sesion/LoginSection.test.tsx`
- `e2e/login.spec.ts` · `e2e/journey.spec.ts` · `e2e/support/login.ts` · `e2e/session-cut.spec.ts`
- `CHANGELOG.md`

## 2026:11:10 16:16

**Resumen:** Se quitó del mock la variante con 32 viajes (`viajesMuchosWire`): el mock queda solo con los 15 viajes normales, que con páginas de 10 ya muestran la paginación (10 y 5). La variante solo se podía activar desde Playwright con un header (el navegador no puede enviarlo en `pnpm dev:mock`) y la alternativa por cookie no funcionó al probarla.

**Cambios:**

- `src/mocks/data.ts`: se eliminan `viajesMuchosWire`, la lista de orígenes de la variante, la interfaz `ViajeResumenWire` (solo la usaba la variante) y el import de `ESTADOS_VIAJE`. El comentario de `viajesWire` ya no menciona la variante. `RECHAZADO_POR_AI27` queda sin cubrir en el mock (era el único estado que solo salía en la variante).
- `src/mocks/handlers.ts`: `GET /viajes` vuelve a filtrar `viajesWire` directamente; ya no lee el header `x-mock-viajes-muchos` ni la cookie.
- `e2e/historial.spec.ts`: se elimina el helper `conMuchosViajes` y el test de 32 viajes (cuatro páginas: 10, 10, 10 y 2). Sigue el test de los 15 viajes del mock (10 + 5). Las pruebas unitarias conservan su cobertura de varias páginas (10, 11 y 21 viajes) con datos propios.

**Archivos modificados:**

- `src/mocks/data.ts` · `src/mocks/handlers.ts`
- `e2e/historial.spec.ts`
- `CHANGELOG.md`

## 2026:11:10 16:09

**Resumen:** El Historial de Viajes muestra como máximo **10** viajes por página. La tabla crece con los viajes hasta 10 y, a partir del 11, se parte en páginas de 10; la paginación (conteo y páginas) sigue siempre visible debajo de la tabla. Con los 15 viajes del mock, el historial queda en dos páginas (10 y 5).

**Cambios:**

- `HISTORIAL_PAGE_SIZE` a 10. Es la única fuente del tamaño: la partición de filas y la `Pagination` la leen de ahí.
- Mock: comentarios de `data.ts` y `handlers.ts` al día. Los 15 viajes del mock (`viaje-1` a `viaje-15`) ya no caben en una página: la primera muestra `viaje-1` a `viaje-10` y la segunda `viaje-11` a `viaje-15`, así que la paginación se ve con los datos normales. Ojo: `viaje-11` a `viaje-15` (entre ellos `viaje-14`, con 60 mensajes, y `viaje-15`) quedan en la segunda página.
- Pruebas unitarias: los límites pasan a 10, 11 y 21 viajes (una página llena, 10 + 1, y 10 + 10 + 1), con el cambio de filtro que vuelve a la página 1.
- e2e `historial.spec.ts`: los 15 viajes del mock se ven como 10 + 5 (`1–10 of 15` y `11–15 of 15`) con la paginación justo debajo de la tabla. El filtro "Cerrado" sigue cubriendo la lista corta (`1–2 of 2`).

**Archivos modificados:**

- `src/features/viajes/historial/HistorialViajesTable.tsx` · `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/mocks/data.ts` · `src/mocks/handlers.ts`
- `tests/viajes/HistorialViajesTable.test.tsx` · `e2e/historial.spec.ts`
- `CHANGELOG.md`

## 2026:11:10 16:05

**Resumen:** Se amplió el mock con situaciones distintas para probar el portal sin backend. El historial pasa de 6 a 15 viajes (justo una página) que cubren 12 de los 13 estados del ciclo de vida, y cada viaje del listado ya tiene detalle: antes `viaje-6`, `viaje-7` y `viaje-8` llevaban a "No encontramos lo que buscas". Solo cambian datos del mock y un e2e; no cambia código de la app.

**Cambios:**

- Listado (`viajesWire`): 15 viajes, de `viaje-1` a `viaje-15`. Los 6 originales conservan su id, estado y origen, así que las pruebas que dependen de ellos no cambian. Los nuevos agregan APROBADO, ASIGNADO, EN_TRANSITO, EN_DESTINO, APTO_PARA_SALIDA, EN_EMBARQUE, PATRULLA_EN_CAMINO, EN_DESCARGA y RECHAZADO_POR_CLIENTE. Solo falta RECHAZADO_POR_AI27. Los filtros "Cerrado" (2 filas) y "Cancelado" (1) quedan igual.
- Detalle (`viajeDetalleWire`): detalle para `viaje-4`, `5`, `6`, `7`, `8`, `11`, `12`, `13`, `14` y `15`. Cubre ETA ausente, vigente y obsoleto, incidencias resueltas y en atención, incidencias con impacto en el ETA y las combinaciones de acciones del cliente: solo cancelar (SOLICITADO, APROBADO), cancelar y rechazar (ASIGNADO, APTO_PARA_SALIDA) y ninguna (EN_EMBARQUE, EN_DESCARGA, terminales). La descripción de cada situación está en el comentario de `viajesWire`.
- Conversaciones: `viaje-4` abierta y vacía; `viaje-5` con un mensaje sin respuesta; `viaje-7` en estado `cerrada` (hasta ahora solo había `solo_lectura`); `viaje-9` con un párrafo largo con saltos de línea y una URL larguísima sin espacios; `viaje-10` atendida; `viaje-14` con 60 mensajes (pasa del límite de 50 y ofrece "Cargar mensajes anteriores"); `viaje-15` en solo lectura. `viaje-3`, `8`, `11`, `12` y `13` siguen sin conversación (404) a propósito.
- Emergencias: `viaje-9` con dos casos (uno resuelto y otro en atención, para ver el selector de caso), `viaje-10` con un caso ya resuelto (hay historia pero no emergencia activa) y `viaje-13` con un caso recién abierto.

**Archivos modificados:**

- `src/mocks/data.ts`
- `e2e/historial.spec.ts`
- `CHANGELOG.md`

## 2026:11:10 11:10

**Resumen:** Revisión general de botones del portal. Se quitan dos botones que no hacían nada ("Nuevo viaje" y "Exportar CSV"), se agregan "Cerrar sesión", el botón para plegar el sidebar y los botones de regreso del detalle y la conversación, y el filtro de estado del historial se conserva al moverse entre esas pantallas. Para que el botón del sidebar salga en español se subió `@ai27-tech/ui` de `0.2.0-beta.1` a `0.2.0-beta.6` (la versión de los otros dos portales), lo que obligó a migrar `Select` y `FilterTable`.

**Cambios:**

- Se quitó "Nuevo viaje" del pie del sidebar: solo hacía `console.log` y duplicaba "Solicitar Servicio".
- Se quitó "Exportar CSV" del encabezado del historial: estaba deshabilitado y la exportación es V2 (DEC-023). Se eliminó la prueba e2e que lo exigía deshabilitado.
- "Cerrar sesión" en el pie del sidebar: revoca la sesión (`DELETE /sesion`), limpia los tokens aunque el servidor falle y lleva a `/login` sin el aviso de "sesión finalizada". Cancela las lecturas en vuelo antes de salir y vacía la caché de consultas después de navegar. El `loading` evita enviar la petición dos veces con doble clic.
- Sidebar plegable con `collapsed` y `onToggleCollapse` de la librería. Plegado, el encabezado muestra solo el escudo y "Cerrar sesión" solo el ícono (con `aria-label` y `title`). El estado vive en memoria.
- `@ai27-tech/ui` `0.2.0-beta.1` → `0.2.0-beta.6`: desde `beta.2` el botón de plegar dice "Contraer" y "Expandir barra lateral". Migración por cambios de la librería: `Select` ahora es un botón con lista (`options` y `onChange(valor)`), sin hijos `<option>` ni `aria-label`, así que los dos de la app van en un `role="group"` con su nombre ("Tipo de servicio", "Caso de emergencia"); `FilterTable` exige `label` en cada filtro. En `src/_desconectado/solicitud` solo se cambió el `onChange` de tres `Select`, porque ese código entra al typecheck.
- "Volver al historial" en el detalle del viaje y "Volver al viaje" en la conversación, como `Link` (no `history.back()`) para que funcionen con enlaces directos.
- El filtro de estado del historial viaja en la URL historial → detalle → conversación y de regreso (por ejemplo `/viajes/viaje-1?estado=EN_TRANSITO`). `filtroEstado.ts` comparte el `validateSearch` de las tres rutas y `conservarFiltro`, que revalida el valor porque `Route.useSearch()` mezcla la search del padre sin validar y un `?estado=BASURA` escrito a mano llegaba a los enlaces. Las columnas de la tabla pasan de constante a función del filtro activo.
- Pruebas actualizadas a los selects nuevos (se abre el botón y se pulsa la opción) y al filtro sin "Exportar CSV".

**Archivos modificados:**

- `package.json` · `pnpm-lock.yaml` · `CHANGELOG.md`
- `src/app/shell/AppShell.tsx` · `src/features/viajes/historial/HistorialHeader.tsx` · `src/features/viajes/historial/HistorialViajesTable.tsx` · `src/features/viajes/ViajeDetailSection.tsx` · `src/features/viajes/NuevaSolicitudForm.tsx` · `src/features/viajes/EmergenciaPanel.tsx`
- `src/routes/_private/viajes/index.tsx` · `src/routes/_private/viajes/$viajeId/index.tsx` · `src/routes/_private/viajes/$viajeId/conversacion/index.tsx`
- `src/_desconectado/solicitud/PasoDetalles.tsx` · `src/_desconectado/solicitud/PasoServicioFecha.tsx` · `src/_desconectado/solicitud/__tests__/PasoDetalles.test.tsx` · `src/_desconectado/solicitud/__tests__/PasoServicioFecha.test.tsx`
- `tests/viajes/HistorialViajesTable.test.tsx` · `tests/viajes/HistorialViajesSection.test.tsx` · `tests/viajes/EmergenciaPanel.test.tsx` · `e2e/historial.spec.ts` · `e2e/solicitud.spec.ts`
- (nuevo) `src/features/viajes/filtroEstado.ts`

## 2026:11:05 16:45

**Resumen:** Se reactivó la prueba e2e **"historial · tema oscuro"** (`e2e/historial.spec.ts`), que estaba en `skip`. Agregaba la clase `.dark` al `<html>`, pero el tema de los tokens lo conmuta `@ai27-tech/ui` por el atributo **`data-theme`** (index.html lo fija en `"dark"`); la clase solo ajusta `color-scheme`. Ahora la prueba alterna `data-theme` entre `light` y `dark` y comprueba que cambia el fondo y que el contenido sigue visible. No cambia nada para el usuario del portal. e2e en verde (27 activos, 12 `skip`; antes 26/13). Con la clase `.dark` en lugar de `data-theme`, la prueba falla (comprobado).

**Archivos modificados:**

- `e2e/historial.spec.ts` · `CHANGELOG.md`

## 2026:11:05 16:30

**Resumen:** Se alineó `src/lib/api/` con el `bff.yaml` de `tracer.37`, operación por operación. El hallazgo que cambia algo para el usuario: **"Mis viajes" (`listarViajes`) responde una página `{ items, cursor_siguiente }`, no una lista**, y el portal la trataba como lista; contra el backend real el historial no habría pintado. Ahora se sigue el cursor y se junta el listado. Además, un **404** (viaje inexistente o de otra empresa, DEC-132) se presenta como "No encontramos lo que buscas" en lugar de "Algo se rompió". `lint`, `format:check`, `typecheck` y `test` (35 archivos, 225 pruebas) en verde; e2e en verde (26 activos, 13 `skip`).

**Revisado contra el contrato y sin cambios (ya coincidía):** sesión (`iniciarSesion` con `segundo_factor`, `refrescarSesion`, `cerrarSesion`), `seguirViaje` (hito + ETA con `obsoleto`, sin mapa; DEC-001/DEC-025), `crearViaje`, `transicionarViajeCliente`, las tres operaciones de emergencia (la UI pinta todos los `casos` que manda el servidor, sin filtrar por quién activó; DEC-133) y las tres de conversación (por viaje, DEC-124; compositor deshabilitado en `solo_lectura`/`cerrada` y `409 conversacion_solo_lectura`, DEC-041).

**Decisiones de patrón (y por qué):**

- **`listViajes` junta todas las páginas.** El historial pagina en pantalla, no contra el servidor. Es un atajo marcado en el código: cuando el volumen por empresa lo pida, el cursor pasa a la UI.
- **El 404 no es un fallo.** Para el cliente, "no existe" y "es de otra empresa" son el mismo 404 a propósito (DEC-132); el mensaje no revela cuál de los dos es.
- **Los errores del mock tienen la forma `Error` del contrato** (`{ codigo, mensaje }`), en lugar de `{ error }` o `{ detail }`. El mock de `/viajes` pagina de cuatro en cuatro; con el bucle del cursor roto fallan dos e2e de historial y la prueba unitaria (comprobado).

**Cambios:**

- `src/lib/api/viajes.ts`: `listViajes` lee `PaginaViajesResumen` y sigue `cursor_siguiente`, conservando el filtro `estado`.
- `src/components/ui/Feedback.tsx`: `ErrorState` distingue `noEncontrado`.
- `src/mocks/handlers.ts`: `/viajes` paginado; cuerpos de error `{ codigo, mensaje }`.
- `tests/viajes/listViajes.test.ts`: el doble devuelve la página; prueba nueva de seguimiento del cursor.
- `tests/ui/ErrorState.test.tsx` (nuevo).

**Archivos modificados:**

- `src/lib/api/viajes.ts` · `src/components/ui/Feedback.tsx` · `src/mocks/handlers.ts` · `tests/viajes/listViajes.test.ts` · `tests/ui/ErrorState.test.tsx` · `CHANGELOG.md`

## 2026:11:05 15:55

**Resumen:** El select **Tipo de servicio** del alta (E9-T4 / E1-HU-001) lee ahora el catálogo real del `bff`: operación `listarTiposServicio` (`GET /api/v1/catalogos/tipos-servicio`), que devuelve una **página** `{ items: [{ codigo, etiqueta }], cursor_siguiente }`. Antes el portal esperaba una lista simple `[{ id, nombre }]` de un `/catalogos/{familia}` genérico que el `bff` no expone, así que contra el backend real el select habría quedado vacío. `lint`, `format:check`, `typecheck` y `test` (34 archivos, 222 pruebas) en verde; e2e en verde (26 activos, 13 `skip`).

**Decisiones de patrón (y por qué):**

- **Se sigue el cursor hasta `null`.** El select necesita la lista completa; `listarTiposServicio` junta las páginas en orden. El catálogo sigue siendo no bloqueante: si falla, el loader degrada a lista vacía como antes.
- **Se usan los tipos del contrato tal cual** (`TipoServicioCliente`, `PaginaTiposServicio`). `codigo` es lo que viaja en `tipo_servicio` al crear; `etiqueta` es lo que se pinta. Se retiró `OpcionCatalogo` del barrel y el hook `useCatalogo`, que ya no tenían llamadores.
- **El mock pagina de dos en dos** y el e2e elige un tipo de la segunda página, así que la prueba falla si el portal deja de seguir el cursor (comprobado rompiendo el bucle: falla el e2e y la prueba unitaria).

**Cambios:**

- `src/lib/api/catalogos.ts`: `listarTiposServicio(signal?)` en lugar de `listCatalogo(familia)`.
- `src/lib/contracts/dominio.ts` + `index.ts`: alias `TipoServicioCliente` y `PaginaTiposServicio`; fuera `OpcionCatalogo`.
- `src/routes/_private/viajes/new.tsx`: el loader usa `listarTiposServicio` y le pasa la señal de aborto del router.
- `src/features/viajes/NuevaSolicitudForm.tsx`: opciones por `codigo`/`etiqueta`.
- `src/features/catalogos/useCatalogo.ts`: retirado (sin llamadores).
- `src/mocks/data.ts` + `handlers.ts`: `tiposServicioWire` en forma de contrato y handler paginado; se retiró el handler genérico `/catalogos/:familia` y las familias que el `bff` no sirve.
- `tests/viajes/catalogos.test.ts` (nuevo), `tests/viajes/NuevaSolicitudForm.test.tsx`, `e2e/solicitud.spec.ts`.

**Archivos modificados:**

- `src/lib/api/catalogos.ts` · `src/lib/contracts/dominio.ts` · `src/lib/contracts/index.ts` · `src/routes/_private/viajes/new.tsx` · `src/features/viajes/NuevaSolicitudForm.tsx` · `src/mocks/data.ts` · `src/mocks/handlers.ts` · `tests/viajes/catalogos.test.ts` · `tests/viajes/NuevaSolicitudForm.test.tsx` · `e2e/solicitud.spec.ts` · `CHANGELOG.md` · (retirado) `src/features/catalogos/useCatalogo.ts`

## 2026:11:05 15:30

**Resumen:** Se **subió el pin** `@ai27-tech/contracts` de `0.1.0-tracer.28` a `0.1.0-tracer.37` (en `package.json` y en `minimumReleaseAgeExclude` de `pnpm-workspace.yaml`) y se regeneró `pnpm-lock.yaml`. Es el contrato que sirve el `bff` dentro de `pf-svc-core` `v0.1.4` para el demo (DEC-137). `lint`, `format:check`, `typecheck` y `test` (33 archivos, 220 pruebas) en verde; e2e en verde (26 activos, 13 `skip`).

**Qué cambió para el portal (verificado contra el `bff.yaml` de las dos olas):** se compararon las 15 operaciones que usa o puede usar el cliente (sesión, viajes, transiciones-cliente, emergencias, conversación, `listarTiposServicio`, `listarIncidencias`) y todos los esquemas que alcanzan. Rutas, métodos y códigos de respuesta son idénticos. El único cambio es que `ConversacionCliente` trae ahora **`ultima_secuencia` obligatorio** (cursor de dominio del bootstrap, ADR 28 §2; `0` sin mensajes). `tracer.30` y `tracer.31` no existen para TS (DEC-120).

**Cambios:**

- `package.json` + `pnpm-workspace.yaml` + `pnpm-lock.yaml`: pin a `0.1.0-tracer.37`.
- `src/mocks/handlers.ts`: `GET /viajes/:id/conversacion` devuelve `ultima_secuencia` (secuencia mayor de los mensajes del viaje, `0` si no hay), como el contrato.
- `tests/conversacion/conversacion.test.ts` + `tests/conversacion/ConversacionSection.test.tsx`: los fixtures `ConversacionCliente` llevan el campo nuevo obligatorio.

**Archivos modificados:**

- `package.json` · `pnpm-workspace.yaml` · `pnpm-lock.yaml` · `src/mocks/handlers.ts` · `tests/conversacion/conversacion.test.ts` · `tests/conversacion/ConversacionSection.test.tsx` · `CHANGELOG.md`

## 2026:10:30 15:56

**Resumen:** Se **reconectó la conversación del viaje** en el portal del cliente (E9-T8 / E3-HU-014, AI27-27): el cliente lee los mensajes de su viaje y envía los suyos; las respuestas de AI27 aparecen con la etiqueta fija **"AI27 Operations"** (DEC-021 #4); la conversación muestra su indicador **atendida/resuelto** (DEC-014). El `bff` ya expone la superficie Cliente desde `tracer.26`, **anclada al viaje** (no a un `conversacion_id`). Se **subió el pin** `@ai27-tech/contracts` de `0.1.0-tracer.23` a `0.1.0-tracer.28` (en `package.json` y en `minimumReleaseAgeExclude` de `pnpm-workspace.yaml`) y se reinstaló. `lint`, `typecheck` y `test` (33 archivos, 220 pruebas) en verde; e2e en verde (26 activos, 13 `skip`: +2 de conversación, y se retiraron 2 pruebas `.skip` obsoletas de `/conversaciones`).

> **Nota de pin (verificada contra el repo de contratos):** se fijó `tracer.28`, el pin que el `bff` de E9 (`pf-bff-m`, pin `v0.1.9`) ya tiene desplegado; **nunca `.26`** (ola a medias). Para la conversación, `.27` y `.28` son idénticos: el `diff .27→.28` del `bff.yaml` **no toca la conversación**, solo agrega el catálogo `listarTiposServicio` + `TipoServicioCliente`/`PaginaTiposServicio` (E9-T4, otra HU) —por eso se tomó `.28` de una vez, para no volver a mover el pin cuando se tome E9-T4—. Al reinstalar, el lockfile aún referenciaba `.27` (republicado dentro de la ventana de `minimumReleaseAge`): se regeneró con `pnpm clean --lockfile && pnpm install`, tal como indica el propio error de política. La ramificación del `409` es sobre el `codigo` de máquina `conversacion_solo_lectura`, no sobre el status ni el mensaje.

**Formas tomadas del contrato (NO inventadas):** las rutas y los tipos son los del contrato generado `bff` `tracer.28`: `obtenerConversacionViaje` (`GET /viajes/{id}/conversacion` → `ConversacionCliente`), `listarMensajesViaje` (`GET .../mensajes` → `PaginaMensajesCliente`) y `enviarMensajeViaje` (`POST .../mensajes` → `MensajeCliente`), reexportados por el barrel `@/lib/contracts`. El código desconectado (y los briefs viejos) decían "cursor", `idempotencyKey` como opción y rutas `/conversaciones/{id}`: todo eso quedó obsoleto. El modelo real es **una conversación POR VIAJE**, **paginada POR SECUENCIA** de dominio (`antes_de`/`despues_de`/`limite`, mutuamente excluyentes; respuesta `{ items, hay_mas }`, **sin `cursor_siguiente`**), con el envío **idempotente por `client_message_id` en el CUERPO**.

**Decisiones de patrón (y por qué):**

- **La idempotencia del envío viaja en el CUERPO, no en un header.** El contrato pide `client_message_id` dentro de `EnviarMensajeClienteEntrada`: lo genera el hook **por intento** (`crypto.randomUUID()`). Un reintento técnico de la misma mutación reusa ese id → el servidor devuelve el mensaje original (`200`) y no se duplica; un envío nuevo genera otro id → otro mensaje (`201`). Por eso NO se usó el `Idempotency-Key` del cliente HTTP (mismo criterio que la familia de emergencia).
- **Paginación por secuencia de dominio, no por cursor.** `antes_de` lee la historia hacia atrás (botón "Cargar mensajes anteriores"); `despues_de` recupera lo nuevo tras cada poll (catch-up). Son excluyentes: si llegaran ambos, gana `antes_de`. La historia se acumula en una sola clave de caché y se ordena/deduplica con `orderByDomainSequence` del barrel (ante la misma identidad gana la secuencia mayor).
- **Lectura por `useQuery` + polling (sin SSE en V1).** La metadata y la historia se refrescan con la MISMA cadencia del seguimiento (`VIAJE_POLLING_INTERVAL_MS`, ADR 27). La entrega viva por stream es mejora posterior, no requisito V1.
- **"AI27 Operations" es una etiqueta CONSTANTE del frontend.** El contrato nunca trae `actor_real` ni rol interno: cuando `de_cliente=false`, la UI pinta el alias fijo. Hay prueba de que el DOM no contiene vocabulario interno (monitorista, supervisor, reclamo, bandeja, pool…).
- **La conversación cuelga del viaje, no de la navegación global.** La entrada "Mensajes" NO vuelve al `AppShell`: en V1 no hay bandeja de conversaciones del cliente. El enlace vive en el detalle del viaje (`ViajeDetailSection`), que es donde el contrato la ancla.
- **Taxonomía del envío (verificada con el contrato):** `400` (cuerpo/`client_message_id` inválido) · `401`/`403` · `404` · **`409 conversacion_solo_lectura`** (ventana de escritura vencida tras el cierre, DEC-030/DEC-041): la UI deshabilita el compositor cuando la conversación está `solo_lectura`/`cerrada`, y si el `409` llega en carrera lo explica en vez de presentarlo como fallo genérico.

**Fuera de alcance V1:** el cliente no ve `actor_real`, reclamo, bandeja ni pool (lo recorta el `bff`); sin recibos de lectura individuales (DEC-014/Q113: solo el indicador atendido/resuelto); sin SSE.

**Estados obligatorios (cubiertos por pruebas):** vacía · con historial (paginación por secuencia, `hay_mas`) · enviando (optimista, sin duplicar por reintento) · solo lectura/cerrada (envío deshabilitado con la razón; `409` si llega) · atendida/resuelta (indicador visible) · error de carga.

**Cambios:**

- `package.json` + `pnpm-workspace.yaml`: pin de `@ai27-tech/contracts` a `0.1.0-tracer.27`.
- `src/lib/contracts/dominio.ts` + `index.ts`: alias `ConversacionCliente`, `MensajeCliente`, `PaginaMensajesCliente`, `EnviarMensajeClienteEntrada` del contrato generado, reexportados por el barrel.
- `src/lib/api/conversacion.ts` (nuevo): wrappers `obtenerConversacionViaje`, `listarMensajesViaje(viajeId, { antesDe?|despuesDe?, limite? })`, `enviarMensajeViaje(viajeId, { cuerpo, clientMessageId })`; la `secuencia` int64 se marca como `DomainSeq` para ordenar/deduplicar.
- `src/features/conversacion/useConversacion.ts` (nuevo): hook dueño del estado de servidor (metadata + historia por polling con catch-up por `despues_de`, `cargarMasAntiguos` por `antes_de`) y la mutación idempotente.
- `src/features/conversacion/ConversacionSection.tsx` (nuevo): historia ordenada por secuencia, etiqueta constante "AI27 Operations", indicador `atendida`, compositor deshabilitado en solo lectura/cerrada y manejo del `409`.
- `src/routes/_private/viajes/$viajeId/conversacion/index.tsx` (nueva ruta colgada del viaje).
- `src/features/viajes/ViajeDetailSection.tsx`: enlace "Conversación" en el encabezado del detalle.
- `src/app/shell/AppShell.tsx`: nota actualizada (la conversación es por viaje, no entra a la navegación global).
- `src/mocks/data.ts` + `handlers.ts`: conversación POR VIAJE en forma de contrato (estado + atendida; mensajes con `secuencia`), handlers con paginación por secuencia, idempotencia por `client_message_id` y `409 conversacion_solo_lectura`.
- `tests/conversacion/conversacion.test.ts` (nuevo): idempotencia por `client_message_id` en el cuerpo; paginación por secuencia (`antes_de`/`despues_de` excluyentes, `hay_mas`); orden y dedup por secuencia de dominio.
- `tests/conversacion/ConversacionSection.test.tsx` (nuevo): etiqueta "AI27 Operations", indicador `atendida`, no renderiza datos internos, solo lectura/cerrada y `409` deshabilitan/explican el envío.
- `e2e/conversacion.spec.ts` (nuevo): abrir la conversación del viaje, enviar un mensaje y verlo (sin duplicar); conversación en solo lectura deshabilita el envío.
- `src/_desconectado/conversacion/` **retirado** (reconectado); `src/_desconectado/README.md` y `docs/decisiones/2026-recorte-al-contrato-bff.md` actualizados; bloque `.skip` de `/conversaciones` en `e2e/journey.spec.ts` retirado (cubierto por el spec dedicado).

**Archivos modificados:**

- `package.json` · `pnpm-workspace.yaml` · `src/lib/contracts/dominio.ts` · `src/lib/contracts/index.ts` · `src/lib/api/conversacion.ts` · `src/features/conversacion/useConversacion.ts` · `src/features/conversacion/ConversacionSection.tsx` · `src/routes/_private/viajes/$viajeId/conversacion/index.tsx` · `src/features/viajes/ViajeDetailSection.tsx` · `src/app/shell/AppShell.tsx` · `src/mocks/data.ts` · `src/mocks/handlers.ts` · `tests/conversacion/conversacion.test.ts` · `tests/conversacion/ConversacionSection.test.tsx` · `tests/viajes/ViajeDetailSection.test.tsx` · `e2e/conversacion.spec.ts` · `e2e/journey.spec.ts` · `src/_desconectado/README.md` · `docs/decisiones/2026-recorte-al-contrato-bff.md` · `CHANGELOG.md` · (retirado) `src/_desconectado/conversacion/`

## 2026:10:29 17:10

**Resumen:** Se implementó **cancelar y rechazar el servicio** desde el portal del cliente (E1-HU-002 / E9-T7, AI27-26): dos acciones distintas con dos desenlaces distintos, no una con variantes. **Cancelar** (`CANCELADO`) para el viaje aún no salido; **rechazar** (`RECHAZADO_POR_CLIENTE`) para no aceptar el servicio asignado. Ambas pegan a `POST /api/v1/viajes/{id}/transiciones-cliente` del contrato `bff` (`tracer.23`). Se **subió el pin** `@ai27-tech/contracts` de `0.1.0-tracer.20` a `0.1.0-tracer.23` (en `package.json` y en `minimumReleaseAgeExclude` de `pnpm-workspace.yaml`) y se reinstaló. `lint`, `typecheck` y `test` (31 archivos, 202 pruebas) en verde; e2e en verde (24 activos: +1 de cancelación).

**Formas tomadas del contrato:** la ruta y el cuerpo son los del contrato generado `bff` `tracer.23` —operación `transicionarViajeCliente`, cuerpo `TransicionEntrada = { a_estado, causa }`—, y la respuesta `200` es **`ViajeSeguimiento`**, la MISMA vista curada que devuelve `getViaje` (DEC-006: nunca el estado canónico ni las condiciones). El tipo `TransicionEntrada` se reexporta por el barrel `@/lib/contracts`. La ventana de cada acción se deriva del enum y las aristas **del contrato generado** (`@ai27-tech/contracts/estados`: `puedeTransicionar`, `esTerminal`), no de una tabla propia.

**Decisiones de patrón (y por qué):**

- **Dos acciones, dos desenlaces, dos diálogos.** Cada botón abre su propio `Modal` con título, descripción, etiqueta de motivo y botón de confirmar propios (`Confirmar cancelación` vs `Confirmar rechazo`). La etiqueta de confirmar es DISTINTA de la del disparador, para que la acción sea inequívoca y el cliente sepa cuál ejecutó.
- **El motivo (`causa`) es OBLIGATORIO en ambas (DEC-111, supera DEC-020 #7).** El botón de confirmar queda deshabilitado mientras el motivo esté vacío (recortando espacios). Es guarda de UI, no solo del `400`: no dependemos de que el servidor rechace el envío.
- **La disponibilidad se DERIVA del estado, no se deja fallar al pulsar.** Cancelar se ofrece en `SOLICITADO`/`APROBADO`/`ASIGNADO`/`APTO_PARA_SALIDA`; rechazar solo en `ASIGNADO`/`APTO_PARA_SALIDA`. Fuera de ventana (el viaje ya salió) o en estado terminal NO se ofrece botón: se explica por qué ya no aplica.
- **El `200` refresca SIN un segundo GET.** La mutación (`useTransicionViaje`) escribe el `ViajeSeguimiento` devuelto directo en la query `['viaje', id]` con `setQueryData`. El polling de `useViajeSeguimiento` (ADR 27) sigue su cadencia y confirma después; no se fuerza un refetch.
- **Taxonomía de respuestas (verificada con contrato/servicio):** `400` → falta/!válido el motivo (mensaje en el formulario); `409 transicion_no_permitida` → carrera de la máquina de estados, mensaje claro + la vista se actualiza con el polling; `404` → viaje ajeno/fuera de alcance tratado como «no encontrado» (el servicio devuelve 404, no 403, a propósito); `403`/`401` no son parte del carril normal del cliente.

**Fuera de alcance V1:** cancelar/rechazar SOLO cambian de estado. Sin penalizaciones, reembolsos ni flujo de aprobación. Único cambio de regla frente al brief: el motivo ahora es obligatorio (DEC-111).

**Estados obligatorios (cubiertos por pruebas):** ventana ABIERTA (acción ofrecida en los estados esperados) · ventana CERRADA (`EN_EMBARQUE`/`EN_TRANSITO`: acción ausente + explicación, no un fallo) · viaje TERMINAL (ausente + explicación) · el botón EXIGE motivo (vacío/solo-espacios no habilita ni envía) · los dos desenlaces (`CANCELADO` vs `RECHAZADO_POR_CLIENTE`) distinguibles · el `200` refresca la caché sin segundo GET · carrera con operación (`409`) con mensaje claro · e2e de cancelar en `SOLICITADO`.

**Cambios:**

- `package.json` + `pnpm-workspace.yaml`: pin de `@ai27-tech/contracts` a `0.1.0-tracer.23`.
- `src/lib/contracts/dominio.ts` + `index.ts`: alias `TransicionEntrada` del contrato generado, reexportado por el barrel; se reexporta además `puedeTransicionar` de `estados`.
- `src/lib/contracts/estados.ts`: reexporta `puedeTransicionar` del contrato generado.
- `src/lib/api/viajes.ts` (nuevo wrapper): `transicionarViajeCliente(viajeId, aEstado, causa)` sobre `POST /viajes/{id}/transiciones-cliente`; tipo `EstadoDestinoCliente` que fija las dos únicas aristas del cliente. Devuelve `ViajeSeguimiento`.
- `src/features/viajes/useTransicionViaje.ts` (nuevo): mutación dueña de la escritura; en éxito siembra `['viaje', id]` con el seguimiento devuelto (sin segundo GET).
- `src/features/viajes/CancelarRechazarPanel.tsx` (nuevo): dos acciones con diálogo de confirmación (`Modal`) y captura de motivo obligatorio; deriva disponibilidad del estado; maneja `400`/`409`/`404`.
- `src/features/viajes/ViajeDetailSection.tsx`: monta `CancelarRechazarPanel` con el seguimiento completo.
- `src/mocks/handlers.ts`: handler `POST /viajes/{id}/transiciones-cliente` que imita `400` (sin motivo), `409` (fuera de la máquina de estados), `403` (arista no-cliente), `404` (fuera de alcance) y `200` (devuelve el `ViajeSeguimiento` ya actualizado, mutando el estado del detalle).
- `tests/viajes/transicionViaje.test.ts` (nuevo): el wrapper manda `{ a_estado, causa }` por las dos aristas y devuelve el seguimiento sin segundo GET.
- `tests/viajes/CancelarRechazarPanel.test.tsx` (nuevo): ventana (ofrecida vs no ofrecida por estado), motivo obligatorio, dos desenlaces distinguibles, `200` que refresca la caché sin segundo GET, `409` con mensaje claro.
- `e2e/cancelar-rechazar.spec.ts` (nuevo): cancelar un viaje en `SOLICITADO` exigiendo motivo y reflejando el nuevo estado.

**Archivos modificados:**

- `package.json` · `pnpm-workspace.yaml` · `src/lib/contracts/dominio.ts` · `src/lib/contracts/index.ts` · `src/lib/contracts/estados.ts` · `src/lib/api/viajes.ts` · `src/features/viajes/useTransicionViaje.ts` · `src/features/viajes/CancelarRechazarPanel.tsx` · `src/features/viajes/ViajeDetailSection.tsx` · `src/mocks/handlers.ts` · `tests/viajes/transicionViaje.test.ts` · `tests/viajes/CancelarRechazarPanel.test.tsx` · `e2e/cancelar-rechazar.spec.ts` · `CHANGELOG.md`

## 2026:10:29 09:55

**Resumen:** Se implementó la **emergencia del cliente** en el portal (E9-T9, AI27-28): activación y notas sobre el carril que el `bff` ya tenía mergeado (`tracer.20`, ADR 21 §6). El pendiente técnico del ticket **ya no aplicaba**: las tres rutas (`GET/POST /viajes/{id}/emergencias` y `POST /viajes/{id}/emergencias/{eid}/notas`) existen en el contrato generado, respaldadas por `mensajeria` y proyectadas por audiencia. Este trabajo es **UI + wrappers**, sin dependencia de contrato pendiente. En el portal no había nada de emergencia; ahora el detalle del viaje incluye un **panel de emergencia** con botón de activación y captura de notas. `lint`, `typecheck` y `test` (29 archivos, 181 pruebas) en verde; el e2e en verde (26 activos: +3 de emergencia).

**Formas tomadas del contrato (NO inventadas):** los tipos son los del contrato generado `bff` `tracer.20` —`EmergenciaCliente` (`{id, estado: abierta|en_atencion|resuelta, activada_en}`), `EmergenciasCliente` (`{emergencia_activa, casos[]}`), `ActivarEmergenciaClienteEntrada` (`{activacion_id}`) y `NotaEmergenciaClienteEntrada` (`{cuerpo}`)—, reexportados por el barrel `@/lib/contracts`. El ticket nombraba `CasoEmergencia`/`PaginaEmergencias`/`ActivarEmergenciaEntrada`/`NotaEmergenciaEntrada`; se usaron los nombres REALES del contrato tras leerlo.

**Decisiones de patrón (y por qué):**

- **La idempotencia de la activación viaja en el CUERPO, no en un header.** El contrato pide `activacion_id` dentro de `ActivarEmergenciaClienteEntrada`: es una clave de negocio que genera el cliente **por pulsación intencional** (del botón del diálogo de confirmación). Un reintento técnico de la misma mutación reusa ese id → no duplica; una pulsación nueva genera otro `crypto.randomUUID()` → crea otro caso. Por eso NO se usó el `Idempotency-Key` del cliente HTTP.
- **El botón crea y envía de inmediato, sin exigir nota previa.** Las notas son **opcionales**, multilínea, de 1 a 1000 caracteres, **recortando espacios**; un valor vacío o de solo espacios **no se envía** (botón deshabilitado + guarda). El tope de 1000 es de captura (`maxLength`) y de envío (`NOTA_EMERGENCIA_MAX_CHARS`).
- **Selector mínimo por fecha/hora solo cuando coexisten varios casos.** Con un caso no hay selector; con varios, un `<select>` identifica cada caso **solo por fecha/hora** (sin exponer notas, estado interno ni personal) y la nota va al id elegido.
- **Proyección por audiencia (ADR 21 §6).** El cliente nunca ve cuerpos de nota, responsable, recursos ni datos de Reacción: la UI solo consume `{id, estado, activada_en}` y pinta `abierta`/`en_atencion` como «En atención» y `resuelta` como «Resuelta». Hay prueba de que el DOM no contiene vocabulario interno.
- **Sin dependencia de SSE (ADR 28).** El panel es dueño de su estado de servidor (`useEmergencias` con `useQuery` + polling de ADR 27); activar y notar operan por HTTP. La entrega viva es mejora, no requisito.

**Arreglo transversal (necesario para la nota):** el cliente HTTP (`lib/api/client.ts`) trataba como `roto` cualquier respuesta OK sin cuerpo que no fuera `204`. El contrato de `agregarNotaEmergencia` responde **`201` sin contenido**, así que se ajustó: antes de parsear JSON se lee el texto y un cuerpo vacío es un éxito sin contenido (`undefined`), no una respuesta rota. Solo un cuerpo NO vacío mal formado sigue siendo `roto`.

**Estados obligatorios (cubiertos por pruebas):** sin emergencias · emergencia activa · varios casos (selector por fecha/hora) · reintento idempotente que no duplica (dos reentregas → un caso; dos pulsaciones → dos casos) · nota en el límite (1000 ok; vacía/solo-espacios no se envía) · la vista cliente no renderiza datos internos.

**Cambios:**

- `src/lib/contracts/dominio.ts` + `index.ts`: alias de los cuatro tipos de emergencia del contrato generado, reexportados por el barrel.
- `src/lib/api/emergencias.ts` (nuevo): wrappers `listEmergencias`, `activarEmergencia` (idempotente por `activacion_id` del cuerpo) y `agregarNotaEmergencia` sobre `api` de `client.ts`.
- `src/lib/api/client.ts`: una respuesta OK con cuerpo vacío (no solo `204`) se resuelve como `undefined`; solo un cuerpo no vacío no-JSON es `roto`.
- `src/lib/constants.ts`: `NOTA_EMERGENCIA_MAX_CHARS = 1000`.
- `src/features/viajes/useEmergencias.ts` (nuevo): hook dueño del estado de servidor (lista + dos mutaciones; invalida la lista al terminar).
- `src/features/viajes/EmergenciaPanel.tsx` (nuevo): activación con diálogo de confirmación (`Modal`), captura de notas (`Textarea`), selector por fecha/hora con varios casos, estados vacío/activo.
- `src/features/viajes/ViajeDetailSection.tsx`: monta `EmergenciaPanel` con el `viajeId`.
- `src/mocks/data.ts` + `handlers.ts`: `emergenciasWire` (estado mutable en memoria) y tres handlers que imitan la proyección por audiencia y la idempotencia por `activacion_id`; el handler de notas responde `201` sin cuerpo.
- `tests/support/query.tsx` (nuevo): helper de render con `QueryClient` para componentes con estado de servidor.
- `tests/viajes/emergencias.test.ts` (nuevo): idempotencia por `activacion_id` en el cuerpo (reentrega vs pulsación), forma de las notas y de la lista.
- `tests/viajes/EmergenciaPanel.test.tsx` (nuevo): los seis estados obligatorios de la UI.
- `tests/viajes/ViajeDetailSection.test.tsx`: se envuelve en `QueryClient` y se aísla el carril de emergencia (el detalle ahora monta el panel).
- `e2e/emergencia.spec.ts` (nuevo): activar + agregar nota + la vista cliente sin datos internos.

**Archivos modificados:**

- `src/lib/contracts/dominio.ts` · `src/lib/contracts/index.ts` · `src/lib/api/emergencias.ts` · `src/lib/api/client.ts` · `src/lib/constants.ts` · `src/features/viajes/useEmergencias.ts` · `src/features/viajes/EmergenciaPanel.tsx` · `src/features/viajes/ViajeDetailSection.tsx` · `src/mocks/data.ts` · `src/mocks/handlers.ts` · `tests/support/query.tsx` · `tests/viajes/emergencias.test.ts` · `tests/viajes/EmergenciaPanel.test.tsx` · `tests/viajes/ViajeDetailSection.test.tsx` · `e2e/emergencia.spec.ts` · `CHANGELOG.md`

**Lo que NO se tocó / fuera de alcance V1:** sin ubicación en el payload; la activación **no crea incidencia ni condición**; las notas son **unidireccionales** (sin conversación dentro del caso); no se dependió de SSE ni se tocó `prototipos-v2/`; no se trajo al portal ningún dato interno de `mensajeria` ni de Reacción (viven en superficie interna).

## 2026:10:28 16:47

**Resumen:** Se completó el **segundo factor del login** del portal del cliente (E9-T2, AI27-21). ADR 13 quedó resuelto (DEC-031/DEC-071): **el IdP (Keycloak) entrega y valida el OTP** como **TOTP**, y el `bff` ya propaga el campo en el contrato de sesión (`CredencialesEntrada.segundo_factor`, opcional/nullable, `tracer.20`). El portal **no construye tramo propio de OTP**: el código se captura en el login y **viaja JUNTO a las credenciales en un solo `POST /sesion`**. Se eligió el **flujo de un solo paso** porque el contrato solo admite `segundo_factor` dentro de `POST /sesion` y **no existe endpoint de OTP** (`/otp/...` es del IdP, no del portal); en consecuencia, la ruta placeholder `/two-factor` **se retiró** (no tenía endpoint propio que llamar). `lint`, `typecheck` y `test` (27 archivos, 167 pruebas) en verde; el e2e en verde (20 activos, incluido el recorrido login → segundo factor → panel).

**Decisión del contrato (y por qué un solo paso):**

- Se leyó el esquema real `CredencialesEntrada` del contrato generado antes de decidir. En `tracer.20` acepta `{ usuario, contrasena, segundo_factor? }`; el segundo factor es **TOTP, opcional en V1** (requerido en V2+), y `bff`/`identidad` **solo lo transportan** (el IdP lo valida). Con esa forma, un segundo paso en `/two-factor` sobraba: no hay nada que llamar entre contraseña y código. El flujo correcto es capturar todo junto y mandarlo en una sola llamada.
- Se **bumpeó `@ai27-tech/contracts` de `0.1.0-tracer.11` a `0.1.0-tracer.20`**: la versión instalada no tenía `segundo_factor`, así que enviarlo de forma tipada exigía mover el paquete generado. También se ajustó `minimumReleaseAgeExclude` en `pnpm-workspace.yaml` para la nueva versión.

**Estados obligatorios (y cómo se cumplen):**

- **No enumeración de cuentas.** Credencial inválida, usuario inexistente y **segundo factor inválido o vencido** producen el **mismo 401 uniforme** del lado de `identidad` (DEC-094), y la UI muestra un **mensaje genérico idéntico** en los tres casos («Usuario, contrasena o codigo de verificacion incorrectos»). Hay prueba unitaria que compara el texto exacto exista o no el usuario, y e2e del segundo factor incorrecto con credenciales válidas.
- **IdP no disponible.** Un fallo de degradación (503/504/red) no se presenta como culpa del usuario: el mensaje habla del servicio de identidad, no de credenciales. Cubierto por prueba unitaria.

**Postura de `tokenStore` (confirmada, no cambiada):** V1 **mantiene** accessToken+metadatos en localStorage (`ai27.sesion`) y `refreshToken` solo en memoria. El salto a memoria + cookie httpOnly **no es decisión del portal** (exige `Set-Cookie` del `bff`, es decir, cambio de contrato); si se toma aguas arriba, el cambio ocurre **detrás de la interfaz `TokenStore`** sin tocar a sus consumidores. Se documentó en el encabezado del archivo.

**Cambios:**

- `src/features/sesion/LoginSection.tsx`: campo «Codigo de verificacion» (TOTP, no `required` en cliente: la política de MFA es del IdP), captura de `segundoFactor`, y envío en un solo paso con `segundo_factor` omitido cuando está vacío. Mensaje genérico ampliado para cubrir el segundo factor; mensaje de degradación que no culpa al usuario.
- `src/routes/(auth)/two-factor.tsx`: **eliminado** (ruta placeholder sin endpoint propio). `src/routeTree.gen.ts` regenerado sin la ruta.
- `src/lib/api/tokenStore.ts`: nota de la postura V1 confirmada y del porqué de la interfaz.
- `src/mocks/handlers.ts` y `src/mocks/data.ts`: el `POST /sesion` del mock exige el segundo factor del dev user y devuelve el **mismo** 401 uniforme ante credencial o factor incorrectos; `DEV_USER.segundoFactor = '123456'`.
- `tests/sesion/LoginSection.test.tsx` (nuevo): envío en un solo paso, omisión del campo vacío, no enumeración (mismo mensaje exista o no el usuario y ante factor inválido), y fallo del IdP sin culpar al usuario.
- `tests/contracts/sesion.test.ts`: afirma que `CredencialesEntrada` admite `segundo_factor` opcional en `tracer.20`.
- `e2e/login.spec.ts`, `e2e/journey.spec.ts`, `e2e/session-cut.spec.ts`, `e2e/support/login.ts`: el campo de segundo factor en el render, el recorrido completo login → segundo factor → panel, y el factor incorrecto con el mismo mensaje.
- `package.json` y `pnpm-workspace.yaml`: `@ai27-tech/contracts` a `0.1.0-tracer.20`.
- `README.md`: ADR 13 marcado RESUELTO y la nota de `/two-factor` retirada.

**Archivos modificados:**

- `src/features/sesion/LoginSection.tsx` · `src/routes/(auth)/two-factor.tsx` (eliminado) · `src/routeTree.gen.ts` · `src/lib/api/tokenStore.ts` · `src/mocks/handlers.ts` · `src/mocks/data.ts` · `tests/sesion/LoginSection.test.tsx` · `tests/contracts/sesion.test.ts` · `e2e/login.spec.ts` · `e2e/journey.spec.ts` · `e2e/session-cut.spec.ts` · `e2e/support/login.ts` · `package.json` · `pnpm-workspace.yaml` · `README.md` · `CHANGELOG.md`

**Lo que NO se tocó / fuera de alcance:** el portal **no decide la política de MFA ni de reintentos** (son del IdP); **no hay recuperación de contraseña propia** (el enlace sigue inerte); no se construyó ningún endpoint ni tramo de OTP; no se cambió la postura de custodia de sesión (solo se confirmó y documentó).

## 2026:10:28 13:44

**Resumen:** Se completó el **alta de servicio del portal del cliente** (E1-HU-001, E9-T4, AI27-23). El formulario mínimo pasa de un solo destino a **múltiples paradas 1..N** y hace cumplir las reglas de la HU: **origen y destino son texto libre y obligatorios** (el botón de envío queda **deshabilitado** mientras falte cualquiera), un booleano **"Agregar paradas"** permite **añadir y quitar** destinos uno por uno, y el **doble clic** no reenvía (el botón queda deshabilitado mientras la creación está en vuelo). Tipo de servicio sigue siendo opcional (DEC-010 #3, sin forzar su obligatoriedad); fecha/hora opcional; el cliente/tenant no se captura (lo deriva la identidad en el `bff`). Al crear, el viaje entra en `Solicitado` (estado que fija el servidor). `lint`, `typecheck` y `test` (26 archivos, 161 pruebas) en verde; el e2e de solicitud (4) y el journey en verde.

**Reconciliación de catálogos (parte central del ticket):**

- **El contrato `bff` (bff.yaml) NO define hoy ningún endpoint `/catalogos/{familia}`.** El select de tipo de servicio se lee contra ese path, que por ahora solo responde el mock MSW. Se dejó anotado como `TODO(contracts)` en `catalogos.ts` y el catálogo se trató como **NO bloqueante**: el loader de la ruta **degrada a lista vacía** si el catálogo no responde, de modo que el alta sigue usable (origen/destino no dependen de ningún catálogo).
- Se **recortó la unión `FamiliaCatalogo` a la única familia que el portal activo consume: `tipos-servicio`**. Las otras seis (`rutas`, `zonas`, `prioridades-servicio`, `categorias-carga`, `rangos-valor`, `requisitos-manejo`) alimentaban el asistente rico de 4 pasos, hoy desconectado en `src/_desconectado/solicitud/`, que no importa esta unión. `rutas` **no es catálogo en V1** (origen/destino texto libre, DEC-010 #1, DEC-017).

**Decisiones de patrón (y por qué):**

- **No se capturan operador ni tracto.** DEC-010 #4 los declara opcionales, pero `CrearViajeEntrada` no los modela; capturarlos sería inventar una superficie que el contrato no acepta (se dropearían en silencio). Los completa el operador interno en la bitácora.
- **El envío se arma EXACTAMENTE con la forma del contrato** `{ origen, destinos:[{nombre, numero_envio?}], tipo_servicio?, fecha_hora_servicio? }`. `numero_envio` y los opcionales se omiten cuando están vacíos.
- **El loader ya no tiene `errorComponent`**: como el único dato que carga es presentación no bloqueante, degradar a `[]` es coherente con no tirar la pantalla por un catálogo caído.

**Cambios:**

- `src/features/viajes/NuevaSolicitudForm.tsx`: estado de destinos 1..N, booleano "Agregar paradas" (agregar/quitar), botón de envío gobernado por origen + todos los destinos con texto, guarda anti-doble-clic (`if (pending) return`), y armado de la entrada del contrato con `numero_envio` opcional.
- `src/routes/_private/viajes/new.tsx`: el loader de `tipos-servicio` degrada a `[]` ante fallo (catálogo no bloqueante); se retiró el `errorComponent`.
- `src/lib/api/catalogos.ts`: `FamiliaCatalogo` se recorta a `'tipos-servicio'`; comentario de reconciliación y `TODO(contracts)` por la ausencia del endpoint en `bff.yaml`.
- `tests/viajes/NuevaSolicitudForm.test.tsx` (nuevo): 7 pruebas del comportamiento de la HU (envío deshabilitado sin origen/destino, parada extra vacía bloquea, agregar/quitar paradas, desactivar paradas conserva el primer destino, armado de la forma de contrato con 1..N destinos, anti-doble-clic).
- `e2e/solicitud.spec.ts`: pruebas e2e del envío deshabilitado, agregar/quitar paradas y el flujo completo hasta `Solicitado`.

**Archivos modificados:**

- `src/features/viajes/NuevaSolicitudForm.tsx` · `src/routes/_private/viajes/new.tsx` · `src/lib/api/catalogos.ts` · `tests/viajes/NuevaSolicitudForm.test.tsx` · `e2e/solicitud.spec.ts` · `CHANGELOG.md`

**Lo que NO se tocó:** no se reconectó el asistente de 4 pasos (`src/_desconectado/solicitud/`); no se añadieron campos fuera de `CrearViajeEntrada` (operador, tracto, documentos); no se inventó un catálogo que el contrato `bff` no expone; el cliente/tenant no se captura (P9, P10: lo deriva el `bff` del token).

## 2026:10:26 18:00

**Resumen:** Se implementó E8-T6 en el Portal_Cliente: captura del `refresh_token` contractual, `refreshToken` solo en memoria, refresco reactivo coordinado ante `401`, corte idempotente, navegación al login con destino preservado y Mensaje_Sesion_Finalizada compuesto con `@ai27-tech/ui`.

**Cambios:**

- `src/lib/api/sesion.ts` y `tokenStore.ts`: `refresh_token` y `sesion_id` se conservan en memoria y el refresh envía `{ refresh_token }`.
- `src/lib/api/client.ts`, `refreshCoordinator.ts` y `sessionCut.ts`: máquina de recuperabilidad del `401`, coalescencia del refresco y corte idempotente.
- `src/context/SessionContext.tsx` y la ruta de login: navegación a `/login?motivo=sesion_finalizada` y aviso neutral.
- Pruebas Vitest y `e2e/session-cut.spec.ts` para refresco exitoso, corte, degradación y evento observable.

**Señalado fuera del alcance:** el contrato actual no distingue con un `codigo` entre token expirado y sesión revocada; el portal no inventa esa causa.

Todos los cambios relevantes del proyecto se documentan en este archivo.
Las entradas se escriben en español, con fecha en formato `yyyy:mm:dd` y hora en formato `hora:minuto`.
Las entradas más recientes se colocan al inicio.

## 2026:10:27 20:32

**Resumen:** Se **cableó el filtro por estado del Historial de Viajes** (E9-T3, AI27-22), que pasa de ser **solo-frontend** a filtrar en el **servidor**. Antes la barra de filtros vivía en `useState` local y no filtraba nada, con un botón «Filtrar» deshabilitado. Ahora el select de **estado** navega con un **search param tipado** de la ruta; el `loader` lo lee con **`loaderDeps`** y llama `listViajes({ estado })`, que lo manda como query param `estado` al `GET /viajes`; el `bff` devuelve la página ya filtrada. El filtrado es del servidor: la lista completa no vive en el navegador. «En curso» (SOLICITADO/EN_TRANSITO) y «cerrado» (CERRADO) se distinguen porque producen llamadas y resultados distintos. `typecheck`, `lint` y `test` (24 archivos, 147 pruebas) en verde; el e2e del historial (7 activos) y el journey en verde.

**Decisiones de patrón (y por qué):**

- **El único filtro que el contrato soporta hoy es `estado`.** `listarViajes` (`bff.yaml`) acepta solo `estado` (string) y `cursor`: no hay búsqueda de texto, rango de fechas ni filtros ricos. Se cableó exactamente `estado` y nada más. No se inventaron filtros que el contrato no tiene.
- **La URL es la fuente de verdad del filtro** (patrón de `login.tsx`). La ruta valida su search param con `esEstadoViaje` contra la unión cerrada `EstadoViaje` (ADR 19): un estado inventado se descarta como «sin filtro». El select toma su valor del search param, no de un `useState` local.
- **Regla de seguridad (P9, P10).** `listViajes` nunca manda `tenantId` ni nada derivado del token: el alcance lo deriva `bff` del claim. Hay una prueba que lo afirma.
- **Lo que el contrato no soporta queda deshabilitado y honesto.** El rango de fechas se deja visible pero inerte (todas sus opciones deshabilitadas); la búsqueda de texto no se renderiza (se omite `onSearchChange`, en vez de pintar un cuadro inerte); el «Exportar CSV» (fuera de alcance V1, DEC-023) sigue deshabilitado en el encabezado, sin duplicarse en la toolbar. Se retiró el botón «Filtrar»: el cambio de estado navega al instante, no hay nada que pulsar.
- **La paginación no se forzó.** Sigue siendo estado de UI que recorta en cliente sobre la página que `bff` devolvió. El contrato expone `cursor`, pero moverla a search param + `cursor` es un paso aparte; aquí se priorizó cerrar el filtro por estado, con su `TODO(contracts)`.

**Cambios:**

- `src/lib/api/viajes.ts`: `listViajes` acepta un filtro opcional `{ estado? }` y, cuando viene, lo manda como query param `estado` a `GET /viajes` (el wrapper `api.get` ya soporta `query`). Sin filtro no manda el param: `bff` devuelve todo el alcance.
- `src/lib/contracts/estados.ts` + `index.ts`: nueva guarda de tipo `esEstadoViaje` (valida un valor crudo contra la unión cerrada `EstadoViaje`), reexportada por el barrel.
- `src/routes/_private/viajes/index.tsx`: search param tipado `estado?` con `validateSearch` (valida con `esEstadoViaje`), `loaderDeps` que entrega `estado` al `loader`, y `loader` que llama `listViajes({ estado })`. Pasa `estado` a la Section.
- `src/features/viajes/historial/HistorialViajesSection.tsx`: propaga `estado` a la tabla.
- `src/features/viajes/historial/HistorialViajesTable.tsx`: el select de estado navega con el nuevo search param (`''` = todos → limpia el param, vuelve a página 1); el valor del select viene del prop, no de `useState`. Rango de fechas con opciones deshabilitadas; sin cuadro de búsqueda; sin botón de acción en la toolbar. Un filtro sin coincidencias conserva la toolbar y muestra «Sin resultados» (vía `emptyState` de la tabla).
- `src/mocks/handlers.ts`: el `GET /viajes` del mock honra `?estado=X` (filtra el dataset), para que dev y e2e reflejen el filtrado del servidor. No filtra por tenant (P9, P10).
- `tests/viajes/listViajes.test.ts` (nuevo): 4 pruebas de que `listViajes` manda (o no) el query param `estado`, que «en curso» y «cerrado» difieren, y que nunca mete tenant en la query.
- `tests/viajes/HistorialViajesTable.test.tsx`: se reemplazaron las pruebas de «solo frontend» por pruebas del cableado (elegir un estado navega con el search param; en curso vs cerrado; volver a «todos» limpia el param; refleja el estado activo; un filtro sin resultados conserva la toolbar) y de los controles sin contrato (rango inerte, sin searchbox, sin botón de acción).
- `tests/viajes/HistorialViajesSection.test.tsx`: la prueba de orden de lectura usa el select de estado en vez del botón «Filtrar» retirado.
- `e2e/historial.spec.ts`: se actualizaron los asertos (sin searchbox, sin «Filtrar») y se añadieron pruebas e2e del filtro por estado en el servidor (elegir «Cerrado» lleva `?estado=CERRADO` en la URL y la tabla trae solo cerrados; `?estado=EN_TRANSITO` no trae cerrados ni cancelados).

**Archivos modificados:**

- `src/lib/api/viajes.ts` · `src/lib/contracts/estados.ts` · `src/lib/contracts/index.ts` · `src/routes/_private/viajes/index.tsx` · `src/features/viajes/historial/HistorialViajesSection.tsx` · `src/features/viajes/historial/HistorialViajesTable.tsx` · `src/mocks/handlers.ts` · `tests/viajes/listViajes.test.ts` · `tests/viajes/HistorialViajesTable.test.tsx` · `tests/viajes/HistorialViajesSection.test.tsx` · `e2e/historial.spec.ts` · `CHANGELOG.md`

**Lo que NO se tocó:** no se inventaron filtros fuera del contrato (sin búsqueda de texto ni rango de fechas); no se filtró en el cliente la lista completa; no se agregaron campos a `ViajeResumen`; no se cableó «Exportar CSV» (DEC-023); no se tocó `src/_desconectado/`; la paginación se dejó con su `TODO(contracts)`.

## 2026:10:26 15:42

**Resumen:** Se **agregó el polling HTTP del detalle/seguimiento del viaje** (E9-T5, AI27-24), que cumple ADR 27: el seguimiento V1 (hito + ETA estimado + incidencias curadas) se refresca por **pull inicial + polling periódico** mientras la vista está abierta, sin SSE. Antes el detalle se cargaba **una sola vez** en el `loader` de la ruta. Ahora el `loader` se conserva como **lectura inicial y puerta del primer fallo** (lo sigue cubriendo el `errorComponent` a pantalla completa), y el componente consume el detalle por **`useQuery`** con `refetchInterval`, sembrando su caché con el dato del `loader` (`initialData`). No se tocó la forma de `ViajeSeguimiento` ni el `bff`; `ViajeDetailSection` sigue siendo presentacional. `typecheck`, `lint` y `test` (22 archivos, 139 pruebas) en verde; `test:e2e` con 14 activos en verde y 15 omitidos (preexistentes).

**Decisiones de patrón (y por qué):**

- **`loader` + `useQuery` con `initialData`, no `ensureQueryData`.** El `router` no inyecta el `QueryClient` en su `context` (se crea dentro de `Providers`, uno por montaje), así que un `loader` no tiene acceso al `QueryClient` compartido para precargar la caché. El patrón coherente con el repo es: el `loader` hace la lectura inicial (gatea el primer render y su error), y `useQuery` toma ese resultado como `initialData` y a partir de ahí **posee** el polling. Así el primer fallo de carga sigue siendo del `errorComponent`, y los fallos posteriores del polling no.
- **La cadencia es configuración, no contrato (ADR 27 §3).** Se añadió `VIAJE_POLLING_INTERVAL_MS` en `src/lib/constants.ts` con comentario explícito de que es **ajustable y no es criterio Pass/Fail**; los 5 s del scaffold V2 no se adoptaron.
- **El polling corre solo mientras la ruta está montada** (comportamiento natural de `useQuery`: el intervalo se detiene al desmontar). `refetchIntervalInBackground` queda en su valor por defecto (`false`): si la pestaña no está visible, el poll de fondo se pausa y se reanuda al volver, sin gastar lecturas `bff → operacion`.
- **Un refetch fallido no tira la pantalla.** TanStack Query conserva el último `data` bueno ante un refetch de fondo que falla y expone el fallo aparte (`isError`); el ETA ya trae su propia marca `obsoleto` en el contrato, así que no se forzó `Fresco<T>` donde el dato ya modela su frescura.

**Cambios:**

- `src/lib/constants.ts`: nueva constante `VIAJE_POLLING_INTERVAL_MS` (cadencia del polling de ADR 27) con nota de que es ajustable y no contrato.
- `src/features/viajes/useViajeSeguimiento.ts` (nuevo): hook `useQuery` dueño del estado de servidor del detalle. Clave `['viaje', viajeId]` (helper `viajeQueryKey`), `queryFn = getViaje` con `AbortSignal`, `initialData` del `loader`, `refetchInterval = VIAJE_POLLING_INTERVAL_MS`.
- `src/routes/_private/viajes/$viajeId/index.tsx`: el `loader` se mantiene (lectura inicial + `errorComponent` del primer fallo); el componente pasa a `useViajeSeguimiento(viajeId, Route.useLoaderData())`.
- `tests/viajes/ViajeDetailSection.test.tsx`: +3 pruebas de **frescura del ETA** (presente al día; presente pero obsoleto → marca «(obsoleto)», no se oculta; ausente → «Sin ETA»).
- `tests/viajes/useViajeSeguimiento.test.tsx` (nuevo): 3 pruebas de comportamiento del polling (no refetch al montar con `initialData` + `staleTime`; el polling corre y se repite cada intervalo con timers falsos; un refetch fallido conserva el último dato bueno y marca el fallo aparte, afirmado contra la caché del `QueryClient`).

**Archivos modificados:**

- `src/lib/constants.ts` · `src/features/viajes/useViajeSeguimiento.ts` · `src/routes/_private/viajes/$viajeId/index.tsx` · `tests/viajes/ViajeDetailSection.test.tsx` · `tests/viajes/useViajeSeguimiento.test.tsx` · `CHANGELOG.md`

**Lo que NO se tocó:** no se abrió SSE ni se tocó `prototipos-v2/seguimiento-vivo/` (seguimiento vivo es V2); no se inventó marcador de posición, señal ni ETA continua (DEC-001); no se cambió la forma de `ViajeSeguimiento` ni el `bff`; el `errorComponent` de la ruta sigue cubriendo el primer fallo de carga.

## 2026:10:26 12:02

**Resumen:** Se **cerró con pruebas la vista de incidencias curadas del viaje para el cliente** (E9-T6, AI27-93). La vista ya estaba implementada en `ViajeDetailSection.tsx` sobre `ViajeSeguimiento.incidencias` (contrato `bff`); este trabajo la verifica y la deja probada, sin reescribirla. Se confirmó que el portal solo consume los campos curados del contrato (`categoria`, `estado`, `marca_tiempo`) y que `estado` se traduce únicamente a «En atención»/«Resuelta». Se decidió **renderizar `impacto_eta`** (opcional y nullable en el contrato) de forma mínima: se muestra solo si el `bff` lo trae y se omite por completo cuando es `null` o ausente, sin texto de relleno. El mapeo tipo interno → categoría **sigue viviendo en el `bff`** (`internal/tracking/incidencias.go`), no se trajo al portal (DEC-006). `typecheck`, `lint` y `test` (21 archivos, 133 pruebas) en verde.

**Estados cubiertos por las pruebas (`tests/viajes/ViajeDetailSection.test.tsx`, nuevo):**

- Sin incidencias: estado vacío «Sin incidencias reportadas.» y ninguna lista.
- Una incidencia en atención: categoría + «En atención» + fecha.
- Una incidencia resuelta: estado traducido a «Resuelta».
- Varias incidencias: una entrada por cada una, en orden.
- Incidencia con impacto en el ETA: se muestra «Impacto en el ETA: …» cuando el contrato lo trae; se omite si es `null`/ausente.
- **Invariante de seguridad (DEC-006):** dado un seguimiento con incidencias de las cinco categorías curadas, el DOM nunca contiene ningún nombre técnico interno del catálogo (p. ej. «Asalto o Robo», «Intercepción de custodia», «Sabotaje GPS»); solo aparecen las cinco categorías curadas. Fixtures con forma de contrato.

**Cambios:**

- `src/features/viajes/ViajeDetailSection.tsx`: render mínimo de `impacto_eta` por incidencia (se pinta solo si viene y no es `null`); comentario de por qué el `bff` hoy lo deja `nil`. Se actualizó el docblock de cabecera. No se tocó el consumo de campos ni los wrappers de `lib/api/`.
- `tests/viajes/ViajeDetailSection.test.tsx` (nuevo): 7 pruebas unitarias (Vitest + Testing Library) con fixtures `ViajeSeguimiento`/`IncidenciaCurada` del barrel `@/lib/contracts`.

**Archivos modificados:**

- `src/features/viajes/ViajeDetailSection.tsx` · `tests/viajes/ViajeDetailSection.test.tsx` · `CHANGELOG.md`

**Señalado (no se tocó):** el catálogo interno y su mapeo no se trajeron al portal (DEC-006); `src/_desconectado/` quedó intacto; el contrato y los wrappers de `lib/api/` no se modificaron. Mientras el `bff` deje `impacto_eta` en `nil`, la línea de impacto no se pinta en producción; la rama queda cubierta por prueba para cuando el contrato lo publique.

## 2026:10:20 12:00

**Resumen:** Se **reestructuró el portal cliente para apegarse al contrato `bff`** (`@ai27-tech/contracts`, `v0.1.0-tracer.11`), como ampliación de alcance de **E8-T3** ("el sistema crece conforme al contrato, no al revés"). La sesión y los roles pasan a los tipos generados; las pantallas de viaje se recortan a su versión mínima funcional según lo que el contrato define; y lo que el contrato aún no modela (bitácora, conversación, panel de control, asistente de solicitud completo) se **desconecta sin borrarse**, conservado en `src/_desconectado/` con tipos locales y pruebas, para reconectarlo cuando el contrato crezca. El barrel `lib/contracts/` queda solo con lo que el `bff` define más utilidades de UI. `typecheck`, `lint` y `test` (20 archivos, 126 pruebas) en verde; `test:e2e` con 14 activos en verde y 15 omitidos (conversación y panel desconectados, más tema oscuro preexistente); `build:mock` compila.

**Cambios:**

- `src/lib/contracts/`: `ViajeResumen` recortado a `{id, estado, origen}`; `ViajeDetalle` inventado → `ViajeSeguimiento` del contrato; `EstadoViaje` pasa al enum generado (cerrado, 13 valores, ADR 19); se agregan `HitoCliente`, `IncidenciaCurada`, `CrearViajeEntrada`. Salen del barrel los tipos de panel, bitácora, conversación y asistente. Se conservan `Fresco`, `Eta` y secuencias (utilidades de UI).
- `src/lib/api/sesion.ts`, `src/context/SessionContext.tsx`, `src/features/sesion/LoginSection.tsx`: consumo del contrato de sesión (`{usuario, contrasena}`, `sesion_id` conservado).
- Historial (`HistorialViajesTable.tsx`, `EstadoViajeChip.tsx`): tabla a 3 columnas; chip mapea los 13 estados. Se retiran `RutaCell`/`UnidadCell`/`ReporteSeguridadCell`.
- Detalle (`ViajeDetailSection.tsx`): reconstruido sobre `ViajeSeguimiento` (hito, ETA con obsolescencia, incidencias curadas, DEC-006).
- Solicitud: nuevo `NuevaSolicitudForm.tsx` (campos de `CrearViajeEntrada`, POST real a `/viajes`); asistente de 4 pasos desconectado a `src/_desconectado/solicitud/`.
- Desconectados a `src/_desconectado/` (componentes, API, tipos locales y pruebas): `bitacora/`, `conversacion/`, `panel/`, `solicitud/`. Entrada «Mensajes» retirada del `AppShell`; rutas sin respaldo en el contrato retiradas del enrutado.
- `src/mocks/`: handlers de `/panel`, `/conversaciones` y bitácora desconectados (datos conservados con nota); `POST /viajes` responde forma `ViajeResumen`.
- `tests/contracts/sesion.test.ts` (nuevo): ata el mock de sesión al tipo del tracer. Pruebas de las pantallas desconectadas conservadas junto a su pieza.
- `docs/decisiones/2026-recorte-al-contrato-bff.md` y `src/_desconectado/README.md` (nuevos): decisión, inventario y procedimiento de reconexión.

**Archivos modificados (resumen):**

- `src/lib/contracts/{index,dominio,estados}.ts` · `src/lib/api/{sesion,viajes}.ts`
- `src/features/viajes/{EstadoViajeChip,ViajeDetailSection,NuevaSolicitudForm}.tsx` · `src/features/viajes/historial/HistorialViajesTable.tsx` · `src/features/sesion/LoginSection.tsx`
- `src/context/SessionContext.tsx` · `src/app/shell/AppShell.tsx`
- `src/mocks/{data,handlers}.ts` · `src/routes/_private/viajes/new.tsx`
- `src/_desconectado/**` (bitácora, conversación, panel, solicitud) · `docs/decisiones/2026-recorte-al-contrato-bff.md`
- `tests/contracts/sesion.test.ts` · `tests/ui/EstadoViajeChip.test.tsx` · `tests/viajes/*`

**Señalado (no se tocó):** el refresh del cliente no persiste `refresh_token` (el contrato lo exige en el cuerpo; queda `TODO(auth)` en `lib/api/sesion.ts`). Ampliar el contrato `bff` para las pantallas desconectadas es trabajo aparte en `pf-pkg-contracts`. No se corrió `pnpm format:check` ni la verificación manual en `dev:mock` en esta sesión. La ruta `/configuracion` (placeholder sin HU) no se tocó.

## 2026:10:19 16:30

**Resumen:** Se implementó **E8-T1** (CI y línea base de calidad) en el portal cliente: workflow de CI que corre lint, typecheck, pruebas unitarias y e2e en cada PR y en cada push a las tres ramas del flujo (`pf-wfc-m/d/q`), más los dos workflows de promoción `d → q` y `q → m` copiados del patrón de la plataforma (merge manual; sin auto-merge). Además se **arreglaron los 8 fallos deterministas de la suite e2e** que la entrada del 2026-10-08 dejó señalados: no eran flakiness, sino pruebas escritas contra una UI anterior. `lint`, `typecheck` y `test` (20 archivos, 131 pruebas) en verde; `test:e2e` con 17 activos en verde y 13 omitidos (11 del panel cerrado, 2 de tema oscuro). El CI genera `routeTree.gen.ts` con `vite build --mode mock` antes de typecheck/test, porque ese archivo está gitignorado y `tsc --build` no lo produce.

**Cambios:**

- `.github/workflows/ci.yml` (nuevo): disparo en `push` a `pf-wfc-m/d/q` y en `pull_request`. Job `calidad` (install → generar rutas → lint → typecheck → test) y job `e2e` (install → `playwright install --with-deps chromium` → `test:e2e`).
- `.github/workflows/promotion-pr-dq.yml` y `.github/workflows/promotion-pr-qm.yml` (nuevos): mantienen al día un PR `*-d → *-q` y otro `*-q → *-m`; derivan la rama destino del sufijo; no fusionan.
- `e2e/historial.spec.ts`: `getByLabel('Estado')` → `{ exact: true }`; paginación con aria-labels en inglés (`Next page`) y conteo `1–3 of 6` dentro del nav `Pagination`; prueba de tema oscuro a `test.skip` (V1 no tiene conmutador de tema).
- `e2e/solicitud.spec.ts`: enlace del sidebar sin nav nombrado «Principal» → enlace directo; `Checkbox` del design system con `check({ force: true })` (el recuadro estilizado intercepta el clic); confirmación afirmada por contenido visible (el `Card` con aria-label no es landmark `region`); prueba de tema oscuro a `test.skip`.
- `e2e/journey.spec.ts`: el detalle de un viaje con condición activa muestra la condición en lugar del estado (`EstadoViajeChip` lo reemplaza); la prueba dejó de exigir ver `EN_RUTA` y la condición a la vez.
- `.kiro/specs/e8-t1-ci-calidad/*`: spec del repo con requisitos, diseño, tareas y hallazgos.

**Archivos modificados:**

- `.github/workflows/ci.yml` · `.github/workflows/promotion-pr-dq.yml` · `.github/workflows/promotion-pr-qm.yml`
- `e2e/historial.spec.ts` · `e2e/journey.spec.ts` · `e2e/solicitud.spec.ts`
- `.kiro/specs/e8-t1-ci-calidad/requirements.md` · `design.md` · `tasks.md`

**Señalado (no se tocó):** `pnpm format:check` reporta 165 archivos con estilo pendiente, **preexistentes** a E8-T1 (tests del panel, tsconfig, etc.); no se reformatearon para no mezclar ruido ajeno en este cambio. Los archivos tocados aquí sí pasan Prettier. La activación de branch protection y del permiso de organización para que Actions cree PRs queda a cargo de quien tenga permisos de admin. El toggle de tema oscuro (2 pruebas omitidas) queda pendiente de confirmación con PO.

## 2026:10:08 11:05

**Resumen:** Se **cerró el acceso al Panel de Control** del portal, la pantalla que servía de home de la sesión autenticada. Su `loader` pegaba a `GET /api/v1/panel`, un endpoint que **no existe en el contrato** (`contracts/openapi/bff.yaml`: las únicas rutas del `bff` son `/api/v1/sesion`, `/api/v1/sesion/refresh`, `/api/v1/viajes` y `/api/v1/viajes/{id}`). La pantalla se construyó contra un mock más rico de lo que V1 sabe, así que contra el `bff` real la home se rompería al cargar. Mientras la decisión de fondo sigue diferida —congelar `/panel` como superficie de composición del `bff`, o recomponer el panel con las superficies que V1 sí tiene (`PLAN-EJECUCION-V1.md` §9; es el pendiente que la entrada del 2026-10-07 señaló como **E9-T11**)— se cierra el acceso para no dejar en producción una pantalla rota. **No se borró el panel:** su código (`features/panel/`, `lib/api/panel.ts`, `lib/panel/parsePanel.ts`, `lib/contracts/panel.ts`, el mock handler) queda congelado para cuando se tome esa decisión. `typecheck`, `lint` (0 warnings) y `test` (20 archivos, 131 pruebas) en verde. En e2e, el delta no introduce fallos nuevos: los 8 fallos actuales de la suite son preexistentes al commit `ccb00ec` (se verificó corriendo la suite sobre el árbol limpio).

**Cambios:**

- `src/routes/_private/index.tsx`: la home deja de montar el panel; el `loader` ahora hace `redirect({ to: '/viajes' })` (Historial de Viajes, ruta real del contrato). Comentario con la causa y el apunte a §9.
- `src/app/shell/AppShell.tsx`: se retiró la entrada «Panel de Control» (`/`) del menú y el import huérfano `LayoutDashboard`. El comentario del `nav` registra el porqué.
- `e2e/support/login.ts`: el helper de login espera el nuevo aterrizaje («Historial de Viajes», heading nivel 1) en vez de «Panel de Control».
- `e2e/journey.spec.ts`: el test de sesión afirma el redirect a `/viajes`, no el panel en `/`.
- `e2e/panel.spec.ts`: las cuatro suites del panel quedaron congeladas (`describe.skip`), con comentario que apunta a la decisión diferida de §9. Se reactivan cuando el panel vuelva.

**Archivos modificados:**

- `src/routes/_private/index.tsx`
- `src/app/shell/AppShell.tsx`
- `e2e/support/login.ts` · `e2e/journey.spec.ts` · `e2e/panel.spec.ts`

**Señalado (no se tocó):** la suite e2e del repo tiene 8 fallos preexistentes en `ccb00ec` (historial, journey›viajes›detalle, solicitud), varios de «tema oscuro». Quedan para investigación aparte; son ajenos a este cambio.

## 2026:10:07 13:22

**Resumen:** Se implementó **E9-T1** (shell del portal y navegación) y se **completó E9-T10**, cerrando el hueco que la entrada anterior había dejado explícito. El corte del 2026-10-06 retiró el mapa de MapLibre y el stream SSE, pero dejó viva en el release path la pantalla `/seguimiento` («Seguimiento en Vivo»), que seguía renderizando **telemetría viva ficticia** (mapa, velocidad, temperatura, batería del GPS) alimentada por seis campos de telemetría en el contrato compartido `ViajeEnCurso`. Esa superficie —que `DEC-001` excluye de V1— se movió al prototipo y se depuró el contrato. `typecheck`, `lint`, `test` (20 archivos, 131 pruebas) y `build` en verde; el bundle de producción no contiene `maplibre-gl` ni la superficie de telemetría/stream.

**Cambios (E9-T10, completar el aislamiento):**

- **Movido al prototipo** `prototipos-v2/seguimiento-vivo/features/`: las siete piezas de `features/seguimiento/*` (`SeguimientoSection`, `ViajesActivosCard`, `ViajeActivoCard`, `TelemetriaExtraCard`, `EstadoSeguimientoBadge`, `DetalleViajePlaceholderCard`, `accentClass`) con un tipo local `viaje-activo.ts`, la ruta archivada `route-seguimiento-en-vivo.tsx`, y las pruebas (`tests/features/` + `tests/seguimiento.e2e.spec.ts`).
- **Retirado del release path:** la ruta `/seguimiento` (`routes/_private/seguimiento/`) y su e2e `e2e/seguimiento.spec.ts`.
- **Contrato depurado:** `ViajeEnCurso` (`lib/contracts/panel.ts`) quedó con solo `viajeId`, `folio`, `origen`, `destino`, `estado`, `condicionesActivas`, `eta`. Se eliminaron la interfaz `EstadoSeguimiento`, su export en `contracts/index.ts`, los seis campos de telemetría del tipo, del parser (`parsePanel.ts`), de los mocks (`mocks/data.ts`) y de las fixtures (`tests/fixtures/panelWire.ts`). Se ajustaron las pruebas del panel (`parsePanel.test.ts`, `PanelSection.test.tsx`, `ViajesEnCursoTable.test.tsx`).

**Cambios (E9-T1, navegación):**

- `app/shell/AppShell.tsx`: la navegación quedó en cuatro entradas V1 —Panel de Control, Historial de Viajes, Solicitar Servicio y **Mensajes** (`/conversaciones`, icono `MessageSquare`)—. Se retiraron «Seguimiento en Vivo» (vía E9-T10) y «Configuración» (placeholder sin HU; la ruta sigue existiendo pero fuera del menú). El botón «Nuevo viaje» del footer se dejó intacto.

**Pendiente señalado (no se tocó):** el Panel de Control aún monta un `MapPlaceholderCard` («Vista de mapa»); su destino en V1 (sin mapa) es decisión de **E9-T11**.

**Archivos modificados:**

- `src/app/shell/AppShell.tsx`
- `src/lib/contracts/panel.ts` · `src/lib/contracts/index.ts`
- `src/lib/panel/parsePanel.ts`
- `src/mocks/data.ts`
- `tests/fixtures/panelWire.ts` · `tests/panel/parsePanel.test.ts` · `tests/panel/PanelSection.test.tsx` · `tests/panel/ViajesEnCursoTable.test.tsx`
- `README.md`
- (eliminados) `src/features/seguimiento/*` · `src/routes/_private/seguimiento/*` · `tests/seguimiento/*` · `e2e/seguimiento.spec.ts`
- (nuevos) `prototipos-v2/seguimiento-vivo/features/*` · `prototipos-v2/seguimiento-vivo/tests/features/*` · `prototipos-v2/seguimiento-vivo/tests/seguimiento.e2e.spec.ts`

## 2026:10:06 00:00

**Resumen:** Se implementó **E9-T10** (cierra el hallazgo **F-06**) con la decisión **(a)**: se aisló la superficie de seguimiento en vivo V2 —posición, señal, geocercas y stream SSE— como **prototipo no productivo e inalcanzable**, fuera del release path de V1. El seguimiento vivo lo excluye `DEC-001`; `ADR 27` fija que los hitos y el ETA de V1 van por polling HTTP (no SSE), y `ADR 28` cerró el contrato V1 de `realtime` sin sobres de posición/tracking. Lo que V1 sí necesita —`Fresco<T>`, `FreshnessMark` y el ETA— se conservó intacto. `typecheck`, `test` (24 archivos, 167 pruebas), `lint` y `build` en verde; una búsqueda del bundle de producción no encuentra `maplibre-gl` ni la superficie de posición/stream.

**Cambios:**

- **Prototipo congelado:** se creó `prototipos-v2/seguimiento-vivo/` (fuera de `src/` y `tests/`, ignorado por ESLint y por `tsconfig.app.json`, no lo compila ni lo enruta nada) con el hook `useSeguimiento`, `SeguimientoDetalleSection`, `MapaSeguimiento`, el cliente SSE `streamClient`, el parser `parseSeguimientoPayload`, los contratos V2 (`seguimiento`, `canales`, `envelope`), la degradación (`mode`/`DegradationContext`/`DegradationBanner`), el `realtime` simulado (`mocks/stream` + fixtures), la ruta `/viajes/$viajeId/seguimiento` y sus pruebas. Lleva un `README.md` que explica por qué se aisló y qué aprendizaje preserva.
- **Se retiró del release path de V1:** la ruta `/viajes/$viajeId/seguimiento`, su enlace de navegación en `ViajeDetailSection`, el endpoint pull `getSeguimiento` (`GET /viajes/{id}/tracking`), los handlers mock `GET /stream` y `GET /viajes/:id/tracking`, el dataset `seguimientoWire`, el `DegradationProvider` de `providers.tsx`, las constantes de stream de `constants.ts`, la env `VITE_STREAM_BASE_URL` (de `vite-env.d.ts`, `.env.mock`, `.env.example`) y la dependencia `maplibre-gl` de `package.json`. Se quitaron del e2e `journey.spec.ts` los recorridos de seguimiento vivo.
- **Se conservó en V1:** `Fresco<T>` (`contracts/freshness.ts`) y `FreshnessMark`, el tipo `Eta` (movido a `contracts/eta.ts`), el formato `formatEta`, y los parsers puros `parseEtaWire`/`parseCondicionesWire` (movidos a `lib/seguimiento/parseEtaWire.ts`, que usa el panel). La invariante de las dos secuencias (`contracts/sequences.ts`) **se quedó en V1** porque la conversación de negocio ya la usa (`orderByDomainSequence`, `findDomainSequenceGaps`, `DomainSeq`).
- **Fuera de alcance (deliberado):** el renombre de la entrada «Seguimiento en Vivo» y la reconciliación de la pantalla de lista `/seguimiento` son E9-T1/E9-T5; esta historia no los toca. La superficie que F-06 señala —`maplibre-gl` y el stream de posición— sí se retiró.

**Archivos modificados:**

- `package.json`
- `eslint.config.js`
- `src/app/providers.tsx`
- `src/features/viajes/ViajeDetailSection.tsx`
- `src/lib/api/viajes.ts`
- `src/lib/constants.ts`
- `src/vite-env.d.ts`
- `src/lib/contracts/index.ts` · `src/lib/contracts/panel.ts` · `src/lib/contracts/eta.ts` (nuevo) · `src/lib/contracts/sequences.ts`
- `src/lib/seguimiento/parseEtaWire.ts` (nuevo)
- `src/lib/panel/parsePanel.ts`
- `src/mocks/handlers.ts` · `src/mocks/data.ts`
- `tests/contracts/sequences.test.ts`
- `e2e/journey.spec.ts`
- `.env.mock` · `.env.example`
- `prototipos-v2/seguimiento-vivo/**` (nuevo)
- `CHANGELOG.md`

## 2026:09:15 13:40

**Resumen:** Se migró el tema de Tailwind del portal de cliente para que derive de los design tokens de la librería compartida AI27-tech (`@ai27-tech/ui`), que pasa a ser la única fuente de verdad del color, los radios y la tipografía. Los roles Material 3 que usan los componentes ahora referencian los tokens `--ui-*` con `var()`, sin duplicar valores, espejando el patrón ya aplicado en el frontend interno. No se tocaron componentes ni JSX: los mismos nombres de clase (`bg-primary`, `text-on-surface`, `border-outline`, …) apuntan ahora a los valores de AI27-tech. Build y typecheck en verde.

**Cambios:**

- Se agregó `@ai27-tech/ui@0.2.0-beta.1` como dependencia del portal (misma versión que el frontend interno) y se registró en el lockfile.
- Se importó `@ai27-tech/ui/styles.css` en `src/main.tsx`, antes de `globals.css`, para que las variables `--ui-*` existan cuando el tema las referencia.
- Se fijó `data-theme="light"` en el `<html>` de `index.html`: el portal corre en claro por defecto (no hay toggle de tema todavía) y así la librería no sigue la preferencia del sistema operativo.
- Se reescribió `src/styles/globals.css`: la sección `@theme` (valores oklch de los antiguos design systems "Logistics Core" / "AI27 Command Portal") se reemplazó por un `@theme inline` en el que cada rol referencia su token `var(--ui-*)`. Mapeo aplicado: `surface`/`surface-*`→`--ui-color-surface`/`-muted`/`-raised`/`-container-*`; `on-surface`/`-variant`→`--ui-color-text`/`-muted`; `outline`/`outline-variant`→`--ui-color-border-strong`/`--ui-color-border`; `primary`/`on-primary`→`--ui-color-primary`/`--ui-color-on-primary`; `primary-container`→`--ui-color-primary-hover`; `secondary`/`on-secondary`→`--ui-color-secondary`/`--ui-color-on-secondary`; `secondary-container`→`--ui-color-secondary-hover`; `error`/`on-error`→`--ui-color-danger`/`--ui-color-on-danger`; `error-container`→`--ui-color-danger-container`; `success`/`warning`/`info`→`--ui-color-success`/`-warning`/`-info` (+ `-container`); `background`/`on-background`→`--ui-color-surface-muted`/`--ui-color-text`; radios→`--ui-radius-*`.
- Se retiraron del tema los roles sin equivalente en AI27-tech que NO se usaban en componentes: `tertiary`/`on-tertiary`/`tertiary-container`/`on-tertiary-container`, `inverse-surface`, `inverse-on-surface`, `inverse-primary` y `surface-tint`.
- Se conservaron como roles propios del portal (sin equivalente en AI27-tech pero EN USO en componentes; retirarlos exigiría tocar JSX, fuera de alcance): `sidebar`/`on-sidebar` (Sidebar), `brand-*` (login, chips de conversación) y `degradado-*` (banner y avisos de servicio degradado). Quedan pendientes de decisión para una fase que sí toque componentes.

**Nota / conflicto reportado:** los archivos `PALETA_COLORES_LIGHT_MODE.md` y `PALETA_COLORES_DARK_MODE.md` de la raíz del monorepo describen otro sistema (Material 3, primary `#003595`, fuentes Plus Jakarta Sans/Hanken Grotesk) que NO coincide con el `tokens.css` real publicado por la librería (sistema "Nocturne", primary periwinkle `#7c9df0`, fuente Inter). Por decisión explícita, la fuente de verdad es `tokens.css`. En consecuencia, la migración cambia intencionadamente el azul de marca del portal a periwinkle: es una regresión visual esperada, no un defecto.

**Archivos modificados:**

- `package.json`
- `pnpm-lock.yaml`
- `src/main.tsx`
- `index.html`
- `src/styles/globals.css`
- `CHANGELOG.md`

## 2026:09:15 12:05

**Resumen:** Continuación y cierre del barrido de la convención de nombres, sobre las piezas de tablas/paginación, frescura, Seguimiento en Vivo, helpers de fecha/ETA y mocks. Junto con la entrada de las 11:57, completa el barrido total: los identificadores técnicos en español pasaron a inglés y los sustantivos de dominio y comandos ubicuos se conservaron en español. Verificado con typecheck, la suite completa (206 pruebas) y lint, todo en verde.

**Cambios:**

- **Tablas y paginación:** `Pagination` (`pagina→page`, `totalPaginas→totalPages`, `totalRegistros→totalRecords`, `desde→rangeStart`, `hasta→rangeEnd`, `onCambiarPagina→onPageChange`, `hayAnterior/haySiguiente→hasPrevious/hasNext`) y `Table` (`porPagina→pageSize`, `paginaActual→currentPage`, `conMarco→bordered`, `paginado→paginated`, `filasVisibles→visibleRows`, `toggleSeleccion→toggleSelection`, `seleccionada→selected`, `tono→tone`, `esError→isError`, `indice→index`, `theadClase→theadClass`). Consumidores: `HistorialViajesTable` (`POR_PAGINA→PAGE_SIZE`, `porPagina→pageSize`) y `ViajesEnCursoTable` (`etaMaxCaracteres→etaMaxChars`, `columnas→buildColumns`, `porPagina→pageSize`).
- **Frescura:** `FreshnessMark` (`dato→data`, `render(valor)→render(value)`, `etiqueta→label`, `umbralAntiguedadSeg→staleThresholdSeconds`, `edad→ageSeconds`, `esVieja→isStale`).
- **Helpers ETA/fecha:** `formatEtaTexto→formatEtaText` (renombre propagado a sus consumidores) con `daysBetween`/`target`/`reference`/`now`/`days`/`date`/`time`/`month`/`TIME_FORMAT`/`SHORT_MONTHS`; `EtaCell` (`maxCaracteres→maxChars`, `completo→full`, `visible→truncated`, `ultimo→lastKnown`); `PanelSection` (`conSigno→withSign`).
- **Seguimiento en Vivo:** `rutaAccent.ts→accentClass.ts` (`accentoDeRuta→routeAccentClass`, `ROLES_DE_ACENTO→ACCENT_ROLES`, `RolDeAcento→AccentRole`, `BORDE_POR_ROL→BORDER_BY_ROLE`); `ViajeActivoCard` (`indice→index`, `seleccionada→selected`, `onSeleccionar→onSelect`, `progresoPctAcotado→clampProgressPct`, `EtaTexto→EtaText`); `ViajesActivosCard` (`viajeSeleccionadoId→selectedViajeId`, `onSeleccionar→onSelect`, `enRuta→enRutaCount`); `SeguimientoSection` (`viajeSeleccionadoId→selectedViajeId`, `mostrandoDetalle→showDetail`, `viajeSeleccionado→selectedViaje`); `TelemetriaExtraCard` (`InformationElement` con `icon`/`label`/`value`; `mostrandoDetalle→showDetail`, `onAlternarDetalle→onToggleDetail`); `EstadoSeguimientoBadge` (`Tono→Tone`, `tonoConocido→knownTone`, `iconoPorClave→iconByKey`, `textoClases→textClasses`, `Icono→Icon`).
- **Wizard:** `SolicitarServicioWizard` (`indiceActual→currentIndex`, `siguiente→next`, `anterior→previous`, `enPasoAvanzado→isAdvancedStep`, `confirmacionSinId→isConfirmationWithoutId`, `flujoIniciado→flowStarted`); `StepperSolicitud` (`indiceActual→currentIndex`, `indice→index`, `completado→completed`, `activo→active`); `SolicitudEnviada` (`texto→orFallback`, `formatFecha→formatDate`, `SIN_DATO→NO_DATA`); parámetro `evento→event` en los handlers de `UbicacionFields`, `PasoServicioFecha`, `PasoDetalles`, `PasoRevisar`, `DocumentacionCard` e `HistorialFiltros` (se conservó el `evento` de geocerca, que es dominio).
- **Filtros:** `HistorialFiltros` (`MOTIVO_SIN_FILTRO→NO_FILTER_REASON`, `claseControl→controlClass`, `rango→range`, `busqueda→search`; `estado` se conserva por ser dominio) y `CampoFiltro` (`icono→icon`).
- **wire/mocks:** `wire/readers.ts` (parámetro `parseValor→parseValue` y variable local `valor→value`; la clave de contrato `raw['valor']` se conserva); `mocks/data.ts` (`ahora→now`, `haceMinutos→minutesAgo`, `hoyALas→todayAt`, `mananaALas→tomorrowAt`, `enDiasALas→inDaysAt`, y `fecha/hora/minuto/dias` a inglés).
- **Conservado en español a propósito:** el reducer del borrador (`reducerBorrador`, `AccionBorrador`, `esBorradorVacio`, `generarIdSolicitud`, y las claves `tipo`/`campo`/`valor`/`codigo`/`activo` de la acción), los comandos del asistente (`continuar`, `regresar`, `enviar`, `onEditar`, `onRegresar`, `onEnviar`, `onVolverAlInicio`, `navegarAPaso`, `irAlPaso`) y de sesión, los campos del wire/contrato (`estado_seguimiento.tono/.icono/.etiqueta`, `Fresco.valor/.observadoEn`, `NotificacionPanel.titulo/.cuerpo`, `snake_case`), y todos los sustantivos de dominio. Las rutas HTTP, la URL del navegador `/viajes/$viajeId/tracking` y las clases Tailwind `tracking-wide` no se tocaron.
- **Verificación:** `pnpm typecheck`, `pnpm test` (29 archivos, 206 pruebas) y `pnpm lint`, todo en verde.

**Archivos modificados:**

- `src/components/ui/Pagination.tsx`
- `src/components/ui/Table.tsx`
- `src/components/ui/FreshnessMark.tsx`
- `src/lib/seguimiento/formatEta.ts`
- `src/lib/wire/readers.ts`
- `src/features/panel/EtaCell.tsx`
- `src/features/panel/ViajesEnCursoTable.tsx`
- `src/features/panel/PanelSection.tsx`
- `src/features/seguimiento/accentClass.ts` (renombrado desde `rutaAccent.ts`)
- `src/features/seguimiento/ViajeActivoCard.tsx`
- `src/features/seguimiento/ViajesActivosCard.tsx`
- `src/features/seguimiento/SeguimientoSection.tsx`
- `src/features/seguimiento/TelemetriaExtraCard.tsx`
- `src/features/seguimiento/EstadoSeguimientoBadge.tsx`
- `src/features/viajes/solicitud/SolicitarServicioWizard.tsx`
- `src/features/viajes/solicitud/StepperSolicitud.tsx`
- `src/features/viajes/solicitud/SolicitudEnviada.tsx`
- `src/features/viajes/historial/HistorialFiltros.tsx`
- `src/features/viajes/historial/CampoFiltro.tsx`
- `src/features/viajes/historial/HistorialViajesTable.tsx`
- `src/mocks/data.ts`
- `tests/ui/Pagination.test.tsx`
- `tests/ui/Table.test.tsx`
- `tests/ui/FreshnessMark.test.tsx`
- `tests/panel/ViajesEnCursoTable.test.tsx`
- `tests/seguimiento/ViajeActivoCard.test.tsx`
- `tests/seguimiento/TelemetriaExtraCard.test.tsx`

## 2026:09:15 11:57

**Resumen:** Se aplicó la convención de nombres (`.kiro/steering/naming-conventions.md`) a un lote de componentes y helpers presentacionales: los identificadores técnicos genéricos que estaban en español se pasaron a inglés, conservando los sustantivos de dominio en español. No se tocaron textos visibles de UI (siguen en español), comentarios, rutas HTTP, claves `snake_case` del wire, valores string de dominio, ni el reducer del borrador (`AccionBorrador`, `reducerBorrador`, etc.). Cuando un identificador de dominio o de contrato quedaba enlazado (p. ej. `campo`/`valor` del reducer, `comentarios`, o `estadoSeguimiento {etiqueta,tono,icono}` del wire), se conservó y se mapeó desde parámetros en inglés.

**Cambios:**

- **UI compartida:** `RadioCard` (`titulo→title`, `descripcion→description`, `icono→icon`); `Select` (`OpcionSelect→SelectOption`, `opciones→options`, `opcion→option`); `FileDropzone` (`formatos→formats`). `Input`, `Textarea`, `Checkbox`, `Card`, `Modal`, `Button`, `Feedback` ya cumplían y no se tocaron.
- **Wizard de solicitud:** `SeccionCard` (`titulo→title`, `icono→icon`); `PasoServicioFecha` (`PRESENTACION_TIPO→PRESENTATION_TYPE`, `PRESENTACION_NEUTRA→PRESENTATION_NEUTRAL`, `presentacion→presentation`, `descripcion→description`, `icono→icon` en el record, `setCampo→setField`, `campo→field`, `valor→value`); `PasoRuta` (`resumen→summary`, `ubicacion→location`); `UbicacionFields` (`onCampo→onField`, `ejemplos→examples`); `PasoDetalles` (params de `setCarga`: `campo→field`, `valor→value`; `opciones→options`); `DocumentacionCard` (`formatos→formats`, callback `valor→value`); `PasoRevisar` (`SIN_DATO→NO_DATA`, `etiqueta()→labelFor`, `formatFecha→formatDate`, `textoOSinDato→textOrNoData`, `confirmado→confirmed`, `esAltoValor→isHighValue`, `requisitosTexto→requisitosText`, props internas `titulo→title`/`icono→icon`/`etiqueta→label`/`alineado→aligned`, `esUrgente→isUrgent`, `clases→classes`). Se conservaron `carga`, `onEditar/onRegresar/onEnviar`, `comentarios`, `prioridad`, `catalogo`, `requisito` y demás dominio.
- **Panel:** `KpiCard` (`etiqueta→label`, `valor→value`, `pie→footer`, `icono→icon`, `tono→tone`; `TonoKpi→KpiTone`, `valorTono→valueTone`, `pieTono→footerTone`, `iconoTono→iconTone`); `PanelSection` (consumidor, `etiquetaRiesgo→riesgoLabel`); `NotificacionesCard` (campos de `EstiloSeveridad`: `etiqueta→label`, `contenedor→container`, `borde→border`, `icono→icon`; local `Icono→Icon`).
- **Viajes / Historial:** `EstadoViajeChip` (`Tono→Tone`, `tonoClases→toneClasses`, `puntoClases→dotClasses`, `etiquetaPorEstado→labelByEstado`, `tonoDeEstado→toneForEstado`, `tono→tone`, `texto→text`); `ReporteSeguridadCell` (`Presentacion→Presentation`, `icono→icon`, `texto→text`, `clase→className`, `presentacion()→presentation()`); `HistorialHeader` (`MOTIVO_SIN_EXPORTAR→EXPORT_DISABLED_REASON`).
- **Sesión / Conversación / Mocks:** `LoginSection` (`mostrarPassword→showPassword`, `recordarme→rememberMe` y sus setters, callback `valor→value`); `ConversacionSection` (`huecos→gaps`); `mocks/handlers.ts` (`LATENCIA_MS→LATENCY_MS`, `existentes→existing`, `siguienteSeq→nextSeq`, `creado→created`).
- **Pruebas (ajuste forzado por renombrado de props):** `tests/ui/primitivas.test.tsx` y `tests/panel/KpiCard.test.tsx` actualizadas a los nuevos nombres de props.
- **Verificación:** `pnpm typecheck` en verde; suite afectada `pnpm vitest run` (6 archivos, 39 pruebas) en verde.

**Archivos modificados:**

- `src/components/ui/RadioCard.tsx`
- `src/components/ui/Select.tsx`
- `src/components/ui/FileDropzone.tsx`
- `src/features/viajes/solicitud/SeccionCard.tsx`
- `src/features/viajes/solicitud/PasoServicioFecha.tsx`
- `src/features/viajes/solicitud/PasoRuta.tsx`
- `src/features/viajes/solicitud/UbicacionFields.tsx`
- `src/features/viajes/solicitud/PasoDetalles.tsx`
- `src/features/viajes/solicitud/DocumentacionCard.tsx`
- `src/features/viajes/solicitud/PasoRevisar.tsx`
- `src/features/panel/KpiCard.tsx`
- `src/features/panel/PanelSection.tsx`
- `src/features/panel/NotificacionesCard.tsx`
- `src/features/viajes/EstadoViajeChip.tsx`
- `src/features/viajes/historial/ReporteSeguridadCell.tsx`
- `src/features/viajes/historial/HistorialHeader.tsx`
- `src/features/sesion/LoginSection.tsx`
- `src/features/conversacion/ConversacionSection.tsx`
- `src/mocks/handlers.ts`
- `tests/ui/primitivas.test.tsx`
- `tests/panel/KpiCard.test.tsx`

## 2026:09:15 11:20

**Resumen:** Se aplicó la convención de nombres (`.kiro/steering/naming-conventions.md`) al sustantivo de dominio `seguimiento`, que estaba en inglés como `tracking` en identificadores internos del frontend. Se renombraron carpetas, tipos, hooks, funciones y prosa a su forma canónica en español (Nivel A). No se tocó la frontera del contrato: la ruta HTTP `GET /api/v1/viajes/{id}/tracking`, la URL del navegador `/viajes/$viajeId/tracking` ni la biblioteca backend `packages/tracking-payload` se mantienen intactas hasta que el contrato las cambie. Las clases de Tailwind `tracking-wide` no son de dominio y se conservan.

**Cambios:**

- **Contrato interno (provisional):** `lib/contracts/tracking.ts` → `lib/contracts/seguimiento.ts`; el tipo `TrackingPayload` → `SeguimientoPayload` (actualizado el barrel `lib/contracts/index.ts` y el import de `Eta` en `lib/contracts/panel.ts`).
- **Parser:** `lib/tracking/parseTrackingPayload.ts` → `lib/seguimiento/parseSeguimientoPayload.ts`; función `parseTrackingPayload` → `parseSeguimientoPayload` y error `TrackingPayloadError` → `SeguimientoPayloadError`. Se movió también `lib/tracking/formatEta.ts` → `lib/seguimiento/formatEta.ts` (dominio de seguimiento). Se actualizaron las referencias en `lib/wire/readers.ts` y `lib/panel/parsePanel.ts`.
- **Feature:** los archivos de `features/tracking/` se fusionaron en `features/seguimiento/`: `TrackingSection.tsx` → `SeguimientoDetalleSection.tsx`, `TrackingMap.tsx` → `MapaSeguimiento.tsx`, `useTracking.ts` → `useSeguimiento.ts`. Símbolos renombrados: `useTracking` → `useSeguimiento`, `TrackingSection` → `SeguimientoDetalleSection`, `TrackingMap` → `MapaSeguimiento`, `TIPOS_DE_TRACKING` → `TIPOS_DE_SEGUIMIENTO`, `trackingQueryKey` → `seguimientoQueryKey` (clave de cache `['tracking']` → `['seguimiento']`).
- **Disciplina de color:** al entrar en `features/seguimiento/`, los dos archivos movidos quedaron sujetos al barrido de color de esa carpeta. Se sustituyeron los colores crudos por roles semánticos: `bg-brand-50 text-brand-700` → `bg-primary-container text-on-primary-container` (badge de estado en `SeguimientoDetalleSection`) y `bg-slate-200 text-slate-600` → `bg-surface-container-high text-on-surface-variant` (placeholder de `MapaSeguimiento`).
- **API:** en `lib/api/viajes.ts`, `getTracking` → `getSeguimiento` (la URL HTTP `/viajes/{id}/tracking` se conserva).
- **Ruta:** `routes/_private/viajes/$viajeId/tracking.tsx` conserva su nombre y URL (Nivel B, no tocado); se actualizaron sus imports y el componente interno `TrackingPage` → `SeguimientoPage`.
- **Mocks:** en `mocks/data.ts` la función `trackingWire` → `seguimientoWire`; actualizadas las referencias en `mocks/handlers.ts` y `mocks/stream.ts` (la URL del handler mock se conserva). Prosa de comentarios de "tracking" (dominio) → "seguimiento".
- **Pruebas:** `tests/tracking/parseTrackingPayload.test.ts` → `tests/seguimiento/parseSeguimientoPayload.test.ts` y `tests/fixtures/trackingWire.ts` → `tests/fixtures/seguimientoWire.ts`, con símbolos y prosa actualizados; ajuste menor de prosa en `tests/fixtures/panelWire.ts`.
- **Verificación:** `pnpm typecheck`, `pnpm test` (29 archivos, 206 pruebas en verde) y `pnpm lint` sin errores.

**Archivos modificados:**

- `src/lib/contracts/seguimiento.ts` (renombrado desde `tracking.ts`)
- `src/lib/contracts/index.ts`
- `src/lib/contracts/panel.ts`
- `src/lib/seguimiento/parseSeguimientoPayload.ts` (renombrado desde `lib/tracking/parseTrackingPayload.ts`)
- `src/lib/seguimiento/formatEta.ts` (movido desde `lib/tracking/formatEta.ts`)
- `src/lib/wire/readers.ts`
- `src/lib/panel/parsePanel.ts`
- `src/lib/api/viajes.ts`
- `src/features/seguimiento/SeguimientoDetalleSection.tsx` (renombrado desde `features/tracking/TrackingSection.tsx`)
- `src/features/seguimiento/MapaSeguimiento.tsx` (renombrado desde `features/tracking/TrackingMap.tsx`)
- `src/features/seguimiento/useSeguimiento.ts` (renombrado desde `features/tracking/useTracking.ts`)
- `src/routes/_private/viajes/$viajeId/tracking.tsx`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `src/mocks/stream.ts`
- `tests/seguimiento/parseSeguimientoPayload.test.ts` (renombrado desde `tests/tracking/parseTrackingPayload.test.ts`)
- `tests/fixtures/seguimientoWire.ts` (renombrado desde `tests/fixtures/trackingWire.ts`)
- `tests/fixtures/panelWire.ts`

## 2026:09:11 16:10

**Resumen:** Se rediseñó "Solicitar nuevo servicio" (`/viajes/new`) reemplazando el formulario único por un asistente de cuatro pasos (Servicio y Fecha → Ruta → Detalles → Revisar) más una pantalla de confirmación, siguiendo el diseño. Sin backend: el borrador se conserva en memoria entre pasos y "Enviar solicitud" NO crea ningún registro — solo genera un ID simulado y muestra el acuse.

**Cambios:**

- **Arquitectura (Opción A):** la ruta `/viajes/new` sigue siendo una hoja única. El paso actual vive en el search param `?paso=` (`servicio`/`ruta`/`detalles`/`revisar`/`enviada`), validado en `validateSearch`; el borrador vive en un `useReducer` dentro de `SolicitarServicioWizard`. No se añadió ningún contexto nuevo (se respeta "tres contextos y ni uno más"): el borrador es efímero al flujo. Continuar/Regresar/Editar son navegación real (`navigate({ search: { paso } })`), así que el botón atrás y los enlaces "Editar" funcionan y el paso es enlazable. Un `useEffect` guarda contra la entrada "en frío" (recarga o enlace directo a un paso avanzado con el borrador vacío): rebota al primer paso.
- **Datos:** se modeló el formulario completo como `BorradorSolicitud` (con `DatosServicio`/`DatosUbicacion`/`DatosCarga`/`DatosDocumentacion`) en `lib/contracts/dominio.ts`, marcado PROVISIONAL y separado de `SolicitudViaje` (que es el body de `POST /viajes`, hoy sin usar). El `loader` de la ruta carga cinco catálogos en paralelo con `listCatalogo` y los pasa por props; cada paso es presentacional y no llama a la API.
- **Catálogos mock:** se ampliaron `FamiliaCatalogo` y `catalogosWire` con `prioridades-servicio`, `categorias-carga`, `rangos-valor` y `requisitos-manejo`, y se actualizó `tipos-servicio` a los tres del diseño (`Monitoreo Activo`/`Custodia Armada`/`Localización GPS`). Los `id` son estables en inglés; las descripciones e iconos de las tarjetas de tipo de servicio son presentación y viven en la feature, no en el catálogo.
- **Primitivas UI (M3):** se añadieron `Select`, `Textarea`, `Checkbox`, `RadioCard` y `FileDropzone` (esta última, placeholder inerte: no hay subida real todavía), todas con label asociado, foco visible y error por `aria-describedby`. Se migraron `Input` y `Feedback` de los colores legado (`slate-*`, `brand-*`, `red-*`) a los roles M3. El asistente completo consume solo roles: light/dark cambian de golpe con la clase `.dark`, sin tokens de color nuevos. Estos archivos de componentes son provisionales en lo que se valida e implementa la nueva librería.
- **Pasos:** `PasoServicioFecha` (tarjetas de tipo de servicio, fecha/hora, prioridad y contactos), `PasoRuta` (Origen/Destino con el mismo formulario reutilizable y "Resumen de Ruta" sin cálculo, reutilizando `MapPlaceholderCard`), `PasoDetalles` (carga, unidad, "Documentación" con dropzone inerte y aviso de privacidad), `PasoRevisar` (resumen de solo lectura con "Editar" por sección, chips derivados de prioridad y "Alto Valor", y casilla de confirmación que habilita el envío) y `SolicitudEnviada` (acuse con ID `AI27-YYMMDD-NNN`, resumen de ruta/fecha/hora, "Ver solicitud" inerte y "Volver al inicio" que reinicia el borrador y vuelve al primer paso). Se eliminó "Guardar borrador" según lo acordado.
- Se eliminó `features/viajes/ViajeRequestSection.tsx` (el formulario único) y se reescribió `routes/_private/viajes/new.tsx`. Los dos enlaces existentes a `/viajes/new` (panel y listado) pasaron el paso inicial como search param; `solicitarViaje` se conserva en `lib/api/viajes.ts` como superficie válida, hoy sin consumidor.
- **Pruebas:** 40 nuevas pruebas unitarias en `tests/viajes/` y `tests/ui/primitivas.test.tsx` (reducer y `generarIdSolicitud`, las cinco primitivas nuevas, stepper y navegación del wizard, cada paso y la confirmación), más un barrido de disciplina de color sobre `features/viajes/solicitud/`. Se añadió `e2e/solicitud.spec.ts` (recorrido completo contra el mock, preservación de datos al ir y volver, "Editar" desde Revisar, envío con ID y "Volver al inicio", y tema oscuro). Se actualizaron `e2e/journey.spec.ts` (el alta ya no POSTea ni redirige: abre el asistente), `e2e/panel.spec.ts` y `tests/panel/KpiCard.test.tsx` (el enlace ahora lleva `?paso=servicio`).

**Archivos modificados:**

- `src/lib/contracts/dominio.ts`
- `src/lib/contracts/index.ts`
- `src/lib/api/catalogos.ts`
- `src/mocks/data.ts`
- `src/components/ui/Input.tsx`
- `src/components/ui/Feedback.tsx`
- `src/components/ui/Select.tsx`
- `src/components/ui/Textarea.tsx`
- `src/components/ui/Checkbox.tsx`
- `src/components/ui/RadioCard.tsx`
- `src/components/ui/FileDropzone.tsx`
- `src/features/viajes/solicitud/borrador.ts`
- `src/features/viajes/solicitud/pasos.ts`
- `src/features/viajes/solicitud/StepperSolicitud.tsx`
- `src/features/viajes/solicitud/WizardFooter.tsx`
- `src/features/viajes/solicitud/SolicitarServicioWizard.tsx`
- `src/features/viajes/solicitud/SeccionCard.tsx`
- `src/features/viajes/solicitud/PasoServicioFecha.tsx`
- `src/features/viajes/solicitud/UbicacionFields.tsx`
- `src/features/viajes/solicitud/ResumenRutaCard.tsx`
- `src/features/viajes/solicitud/PasoRuta.tsx`
- `src/features/viajes/solicitud/PasoDetalles.tsx`
- `src/features/viajes/solicitud/DocumentacionCard.tsx`
- `src/features/viajes/solicitud/PrivacidadCard.tsx`
- `src/features/viajes/solicitud/PasoRevisar.tsx`
- `src/features/viajes/solicitud/SolicitudEnviada.tsx`
- `src/features/viajes/ViajeRequestSection.tsx` (eliminado)
- `src/routes/_private/viajes/new.tsx`
- `src/routes/_private/viajes/index.tsx`
- `src/features/panel/QuickActionsCard.tsx`
- `tests/viajes/borrador.test.ts`
- `tests/viajes/SolicitarServicioWizard.test.tsx`
- `tests/viajes/PasoServicioFecha.test.tsx`
- `tests/viajes/PasoRuta.test.tsx`
- `tests/viajes/PasoDetalles.test.tsx`
- `tests/viajes/PasoRevisar.test.tsx`
- `tests/viajes/SolicitudEnviada.test.tsx`
- `tests/ui/primitivas.test.tsx`
- `tests/panel/KpiCard.test.tsx`
- `e2e/solicitud.spec.ts`
- `README.md`
- `CHANGELOG.md`

## 2026:09:11 12:10

**Resumen:** Se rediseñó la pantalla `/viajes` como "Historial de Viajes" según el nuevo mockup: encabezado con descripción y "Exportar CSV", una barra de filtros propia (solo frontend), y una tabla enriquecida con celdas de dos líneas (ruta con sitio, vehículo/conductor), icono de reporte de seguridad, fila resaltada para viajes cancelados y pie de paginación. La tabla del Panel de Control se unificó con la misma primitiva, que ahora pagina.

**Cambios:**

- `lib/contracts/dominio.ts`: `ViajeResumen` sumó `origenSitio`, `destinoSitio`, `unidad` (`UnidadAsignada | null`) y `reporteSeguridad`. Se añadieron los tipos `UnidadAsignada` y `ReporteSeguridad` (unión abierta, como `EstadoViaje`), exportados desde el barrel `lib/contracts/index.ts`. Todos PROVISIONALES, con `TODO(contracts)`. `unidad: null` modela "sin asignar" (viaje recién `SOLICITADO`) en vez de fingir un vehículo.
- `mocks/data.ts`: se extendieron las tres entradas de `viajesWire` con los campos nuevos y se añadieron `viaje-6` (COMPLETADO), `viaje-7` (CANCELADO) y `viaje-8` (COMPLETADO), exclusivos del listado, con sus entradas en `viajeDetalleWire` para que el folio enlazado no dé 404. No contradicen al panel, que solo mira viajes en curso; dan material para la fila cancelada, los chips nuevos y dos páginas a 3 por página. `GET /viajes` sigue devolviendo el array plano.
- `components/ui/Table.tsx`: ganó capacidades genéricas — `rowTone` (resalta una fila en tono de error), `footer`, `headerTone='filled'` (banda de cabecera rellena en mayúsculas), `porPagina` (paginación como **estado de UI**: la tabla posee el número de página, recorta las filas y pinta `Pagination`) y `fill` (estira la tabla al alto de su contenedor: el área de filas crece y el pie de paginación queda anclado abajo, en vez de que la tabla mida solo su contenido). `TODO(contracts)`: cuando `bff` pagine, esto se mueve a un search param + `loaderDeps`.
- La pantalla del Historial y la tabla del Panel usan `fill` para ocupar todo el alto disponible: la ruta `/viajes` y `HistorialViajesSection` propagan el alto con `flex min-h-0 flex-1 flex-col` (mismo patrón que el Panel de Control), y la `Card` de la tabla estira hasta el borde inferior del área de contenido.
- `components/ui/Pagination.tsx` (nuevo): pie controlado con "Mostrando X–Y de Z registros", "Página N de M" y dos botones con `aria-label`, deshabilitados en los límites.
- `features/viajes/EstadoViajeChip.tsx`: se añadió el tono `error` y las etiquetas `COMPLETADO` (info) y `CANCELADO` (error). Sigue en pie: una condición activa gana al estado, y un código sin mapear se pinta en neutro.
- `features/viajes/historial/` (nuevo): `RutaCell`, `UnidadCell` (con "Sin asignar" cuando no hay unidad), `ReporteSeguridadCell` (icono + texto en `sr-only` y `title`, para que el color no sea el único portador de significado), `HistorialViajesTable`, `CampoFiltro`, `HistorialFiltros`, `HistorialHeader` y `HistorialViajesSection`.
- Filtros y "Exportar CSV" son solo frontend: usables pero deshabilitados con su motivo en el `title`. El filtrado y la exportación son del servidor; se cablearán vía search params + `loaderDeps` cuando exista el contrato.
- `routes/_private/viajes/index.tsx`: se quitó el enlace "Solicitar servicio" (sigue en el sidebar y en las acciones rápidas del panel) y se montó `HistorialViajesSection`. Se borró `features/viajes/ViajesListSection.tsx`, que quedó huérfano.
- `features/panel/ViajesEnCursoTable.tsx`: se aplicó `porPagina={3}` para que la tabla del panel pagine sus cinco viajes en curso a dos páginas, con la misma primitiva.
- Solo se usan roles de `globals.css`; ningún color nuevo. Se añadió `tests/viajes/disciplinaColor.test.tsx`, que barre por comodín `features/viajes/historial/*.tsx` más `Pagination.tsx` y `EstadoViajeChip.tsx` en busca de colores crudos, con el mismo criterio que la suite del panel.
- Se actualizaron `e2e/panel.spec.ts` y `e2e/journey.spec.ts` (la tabla del panel ahora muestra 3 filas por página; `EN_ADUANA` cae en la segunda página). Se añadió `e2e/historial.spec.ts`.
- Se corrieron `pnpm typecheck` y `pnpm lint` (en verde) y `pnpm test` (166/168; las dos fallas restantes —`tests/panel/formatEta.test.ts` y `tests/panel/NotificacionesCard.test.tsx`— se confirmaron preexistentes y ajenas reproduciéndolas con `git stash`). En e2e, 37/38 en verde; la única falla (`journey.spec.ts:120`, sobre el detalle de un viaje) se confirmó preexistente con `git stash` antes de estos cambios. Se eliminó `test-results/` generado por Playwright.

**Archivos modificados:**

- `src/mocks/data.ts`
- `src/components/ui/Table.tsx`
- `src/components/ui/Pagination.tsx`
- `src/features/viajes/EstadoViajeChip.tsx`
- `src/features/viajes/historial/RutaCell.tsx`
- `src/features/viajes/historial/UnidadCell.tsx`
- `src/features/viajes/historial/ReporteSeguridadCell.tsx`
- `src/features/viajes/historial/HistorialViajesTable.tsx`
- `src/features/viajes/historial/CampoFiltro.tsx`
- `src/features/viajes/historial/HistorialFiltros.tsx`
- `src/features/viajes/historial/HistorialHeader.tsx`
- `src/features/viajes/historial/HistorialViajesSection.tsx`
- `src/routes/_private/viajes/index.tsx`
- `src/features/panel/ViajesEnCursoTable.tsx`
- `src/features/viajes/ViajesListSection.tsx` (eliminado)
- `tests/ui/Pagination.test.tsx`
- `tests/ui/Table.test.tsx`
- `tests/ui/EstadoViajeChip.test.tsx`
- `tests/viajes/celdasHistorial.test.tsx`
- `tests/viajes/HistorialViajesTable.test.tsx`
- `tests/viajes/HistorialFiltros.test.tsx`
- `tests/viajes/HistorialViajesSection.test.tsx`
- `tests/viajes/disciplinaColor.test.tsx`
- `e2e/historial.spec.ts`
- `e2e/panel.spec.ts`
- `e2e/journey.spec.ts`
- `README.md`
- `CHANGELOG.md`

## 2026:09:10 17:50

**Resumen:** En Seguimiento en Vivo, "Viajes Activos" (o el detalle) ahora estira hasta el borde inferior de la barra de telemetría en vez de quedarse mas corto que la columna del mapa.

**Cambios:**

- `SeguimientoSection`: la fila raíz pasó a `flex min-h-0 flex-1 ... xl:flex-row` para heredar la altura completa que le da `<main>` (ver entrada de las 13:20). La columna izquierda (`xl:w-1/3`) sumó `min-h-0 xl:h-full` para estirarse a esa altura en vez de medir solo su contenido; la columna derecha pasó a `flex min-h-0 flex-1`. El mapa sigue siendo el que absorbe el espacio sobrante (`flex-1` con `min-h-56` de piso), no la telemetría, para que la barra quede al fondo con su alto natural.
- `ViajesActivosCard` y `DetalleViajePlaceholderCard` sumaron `w-full`: sin él, el contenedor flex-row de la izquierda (`items-stretch` solo afecta el eje transversal, no el ancho) dejaba que la tarjeta se achicara a su contenido en vez de llenar el tercio de columna reservado — el hueco que se veia antes de llegar al mapa.
- `routes/_private/seguimiento/index.tsx`: el wrapper de la página pasó a `flex min-h-0 flex-1 flex-col`, el mismo patrón que Panel de Control, para propagar la altura completa desde `<main>` hasta `SeguimientoSection`.
- Se corrieron `pnpm typecheck`, `pnpm lint`, la suite unitaria de `tests/seguimiento/` (33/33) y las suites e2e de `e2e/seguimiento.spec.ts` y `e2e/panel.spec.ts` (19/19 combinadas): todo en verde. Dos fallas preexistentes en `tests/panel/formatEta.test.ts` y `tests/panel/NotificacionesCard.test.tsx` se confirmaron ajenas a este cambio reproduciéndolas con `git stash` antes de aplicar los cambios. Se usaron pruebas Playwright temporales (creadas y eliminadas en la misma sesión, sin comitear) para medir en el navegador que la tarjeta izquierda llena su columna y que su borde inferior queda a menos de 10px del de la telemetría a 1440×900.

**Archivos modificados:**

- `src/features/seguimiento/SeguimientoSection.tsx`
- `src/features/seguimiento/ViajesActivosCard.tsx`
- `src/features/seguimiento/DetalleViajePlaceholderCard.tsx`
- `src/routes/_private/seguimiento/index.tsx`
- `CHANGELOG.md`

## 2026:09:10 17:22

**Resumen:** El Panel de Control ahora ocupa todo el alto disponible de la pantalla: la tabla y la columna del mapa/notificaciones estiran para llegar al borde inferior del viewport en vez de dejar un hueco vacío debajo.

**Cambios:**

- `AppShell`: el `<main>` pasó de un contenedor simple a `flex w-full flex-1 flex-col`, para que crezca dentro del alto que ya reservaba el shell (`min-h-dvh`) en lugar de medir solo su contenido.
- `routes/_private/index.tsx` y `PanelSection`: sus wrappers pasaron a `flex min-h-0 flex-1 flex-col`, propagando el estiramiento desde `<main>` hasta el grid de contenido.
- Dentro de `PanelSection`, la fila inferior (tabla + columna derecha) pasó a `grid min-h-0 flex-1`; ambas columnas ganaron `h-full`. En la columna derecha, el mapa quedó envuelto en `flex-1` (con `min-h-56` como piso) para que sea el mapa —y no las notificaciones— quien absorba el espacio vertical sobrante, igual que ya hacía la barra de telemetría en Seguimiento en Vivo.
- Cambio acotado a Panel de Control: Seguimiento en Vivo, Historial de Viajes, Solicitar Servicio y Configuración no se tocaron en esta entrada (ver la de las 13:40 para el ajuste de altura de Seguimiento en Vivo).
- Se corrieron `pnpm typecheck`, `pnpm lint` y la suite e2e de `e2e/panel.spec.ts` (11/11): todo en verde. Se usó una prueba Playwright temporal (creada y eliminada en la misma sesión, sin comitear) para confirmar en el navegador que `#contenido` supera los 850px de alto y que el mapa crece más allá de su antiguo `min-h-56` fijo a 1440×900.

**Archivos modificados:**

- `src/app/shell/AppShell.tsx`
- `src/routes/_private/index.tsx`
- `src/features/panel/PanelSection.tsx`
- `CHANGELOG.md`

## 2026:09:10 16:54

**Resumen:** El área de contenido de toda la app autenticada (a la derecha del sidebar) dejó de estar limitada a `max-w-6xl` y centrada: ahora ocupa el 100% del ancho disponible en cualquier tamaño de pantalla.

**Cambios:**

- `AppShell`: se quitaron `mx-auto` y `max-w-6xl` del `<main>`, dejando `w-full px-4 py-6`. El cambio vive en el shell compartido, así que aplica por igual a Panel de Control, Seguimiento en Vivo, Historial de Viajes, Solicitar Servicio y Configuración, sin tocar cada ruta por separado.
- Sin tope superior a propósito: en monitores anchos el contenido sigue llenando el espacio junto al sidebar en vez de centrarse con un margen fijo.
- El padding horizontal (`px-4`) y vertical (`py-6`) se mantuvieron sin cambios.
- Se corrieron `pnpm typecheck`, `pnpm lint` y la suite e2e de `e2e/panel.spec.ts` (11/11): todo en verde. Se usó una prueba Playwright temporal (creada y eliminada en la misma sesión, sin comitear) para confirmar en el navegador que `#contenido` mide el ancho completo disponible junto al sidebar a 1920px, superando los 1152px del antiguo `max-w-6xl`.

**Archivos modificados:**

- `src/app/shell/AppShell.tsx`
- `CHANGELOG.md`

## 2026:09:10 12:00

**Resumen:** Se quitó el `min-h-56` de `DetalleViajePlaceholderCard` y se igualó su padding al de `ViajesActivosCard`, para que el espacio de detalle mida exactamente lo mismo que "Viajes Activos" al alternar entre los dos.

**Cambios:**

- `DetalleViajePlaceholderCard` tenía `min-h-56` (heredado de `MapPlaceholderCard`, cuyo contexto es distinto) y `p-6`; `ViajesActivosCard` usa `p-4` sin altura mínima propia, porque su altura la fija el layout de `SeguimientoSection` (`items-stretch` en la fila `xl:flex-row`). Con la mínima puesta, el placeholder podía quedar más alto que la lista cuando esta tenía pocas tarjetas.
- Se quitó `min-h-56` y se cambió `p-6` a `p-4` en `DetalleViajePlaceholderCard`, alineando el padding sin tocar `ViajesActivosCard`.
- Se corrieron `pnpm typecheck`, `pnpm lint`, la suite unitaria de `tests/seguimiento/` (33/33) y la suite e2e de `e2e/seguimiento.spec.ts` (8/8): todo en verde. Se eliminó `test-results/` generado por la corrida de Playwright.

**Archivos modificados:**

- `src/features/seguimiento/DetalleViajePlaceholderCard.tsx`
- `CHANGELOG.md`

## 2026:09:10 11:27

**Resumen:** Se cambió el layout de Seguimiento en Vivo: "Viajes Activos" (o el detalle, cuando está abierto) ahora ocupa toda la altura de la pantalla, y la barra de telemetría se angostó al ancho de la columna del mapa en vez de ir a todo el ancho.

**Cambios:**

- Se cambió `SeguimientoSection` de un grid de dos filas (lista+mapa arriba, telemetría abajo a todo lo ancho) a un flex de dos columnas desde `xl`: la izquierda ("Viajes Activos" o `DetalleViajePlaceholderCard`) ocupa un tercio del ancho y toda la altura de la fila; la derecha apila el mapa y la telemetría, que ahora comparten ese mismo ancho. Por debajo de `xl` sigue apilando verticalmente, con la lista primero.
- La igualdad de alturas sale de `items-stretch` (el valor por defecto de un contenedor flex): sin rejilla ni alturas fijas, la columna izquierda estira tanto como la derecha necesite.
- Se actualizó `tests/seguimiento/SeguimientoSection.layout.test.tsx` para reflejar las clases nuevas (`flex-col`/`xl:flex-row`, `xl:w-1/3`) y para verificar que la telemetría queda debajo del mapa en la misma columna derecha, ya no como hermana de la lista.
- Se corrieron `pnpm typecheck`, `pnpm lint`, la suite unitaria de `tests/seguimiento/` (33/33) y las suites e2e de `e2e/seguimiento.spec.ts` y `e2e/panel.spec.ts` (19/19 combinadas): todo en verde. Se eliminó `test-results/` generado por las corridas de Playwright.

**Archivos modificados:**

- `src/features/seguimiento/SeguimientoSection.tsx`
- `tests/seguimiento/SeguimientoSection.layout.test.tsx`
- `CHANGELOG.md`

## 2026:09:10 11:12

**Resumen:** "Ver Detalles" en Seguimiento en Vivo dejó de navegar a `/viajes/$viajeId`: ahora alterna, dentro de la misma pantalla, entre "Viajes Activos" y un panel de detalle todavía sin implementar.

**Cambios:**

- Se creó `DetalleViajePlaceholderCard`, con el mismo criterio que `MapPlaceholderCard`: un hueco declarado, con icono decorativo (`aria-hidden`) y el texto "Más información" para que un lector de pantalla no se quede con un cuadro vacío.
- Se cambió `TelemetriaExtraCard`: el `Link` a `/viajes/$viajeId` se reemplazó por un `button` que alterna `mostrandoDetalle` (props `mostrandoDetalle` y `onAlternarDetalle`, nuevas). La etiqueta cambia entre "Ver Detalles" y "Volver a Viajes Activos" según el estado, con `aria-pressed` reflejándolo.
- `SeguimientoSection` pasó a poseer el estado `mostrandoDetalle` y a decidir qué se pinta en la columna angosta: `ViajesActivosCard` cuando está cerrado, `DetalleViajePlaceholderCard` cuando está abierto. Cambiar de viaje seleccionado no cierra el detalle: son dos decisiones independientes.
- Se actualizaron las pruebas unitarias de `TelemetriaExtraCard` (botón en vez de enlace, las dos etiquetas, `aria-pressed`) y se agregaron dos casos a `SeguimientoSection.test.tsx` que verifican el intercambio de paneles y el regreso.
- Se actualizó `e2e/seguimiento.spec.ts`: las pruebas que antes verificaban una navegación a `/viajes/viaje-1` ahora verifican que la URL sigue en `/seguimiento` y que el panel de la derecha cambia de "Viajes Activos" a "Detalle del viaje" y de vuelta.
- Se corrieron `pnpm typecheck`, `pnpm lint`, la suite unitaria de `tests/seguimiento/` (33/33) y la suite e2e de `e2e/seguimiento.spec.ts` (8/8): todo en verde. Se eliminó `test-results/` generado por las corridas de Playwright.

**Archivos modificados:**

- `src/features/seguimiento/DetalleViajePlaceholderCard.tsx`
- `src/features/seguimiento/TelemetriaExtraCard.tsx`
- `src/features/seguimiento/SeguimientoSection.tsx`
- `tests/seguimiento/TelemetriaExtraCard.test.tsx`
- `tests/seguimiento/SeguimientoSection.test.tsx`
- `e2e/seguimiento.spec.ts`
- `CHANGELOG.md`

## 2026:09:10 10:36

**Resumen:** Se quitó la barra de progreso visual de las tarjetas de "Viajes Activos" en Seguimiento en Vivo: "Progreso" ahora muestra únicamente el porcentaje como texto.

**Cambios:**

- Se eliminó `ProgresoBar.tsx`: ya no hay ninguna barra dibujada con `role="progressbar"`.
- Se quitó su uso de `ViajeActivoCard`; la fila "Progreso" pasó de una barra con etiqueta debajo a una fila de texto "Progreso" / porcentaje, con el mismo acotado a 0–100 que traía la barra (ahora en `progresoPctAcotado`, local al componente).
- Se quitaron las pruebas de `ProgresoBar` en `tests/seguimiento/ViajeActivoCard.test.tsx` y se agregaron en su lugar pruebas sobre `ViajeActivoCard`: que el porcentaje se muestra como texto, que no se dibuja ningún `role="progressbar"`, y que un valor fuera de rango se acota igual que antes.
- Se corrieron `pnpm typecheck`, `pnpm lint`, la suite unitaria de `tests/seguimiento/` (29/29) y la suite e2e de `e2e/seguimiento.spec.ts` (8/8): todo en verde. Se eliminó `test-results/` generado por la corrida de Playwright.

**Archivos modificados:**

- `src/features/seguimiento/ProgresoBar.tsx` (eliminado)
- `src/features/seguimiento/ViajeActivoCard.tsx`
- `tests/seguimiento/ViajeActivoCard.test.tsx`
- `CHANGELOG.md`

## 2026:09:10 10:21

**Resumen:** Se quitó el enlace "Ver Detalles" de cada tarjeta de "Viajes Activos" en Seguimiento en Vivo: esa navegación queda unicamente en la barra de telemetría inferior, para el viaje seleccionado.

**Cambios:**

- Se eliminó el `Link` a `/viajes/$viajeId` y el bloque que lo contenía en `ViajeActivoCard`; la tarjeta ya no importa `@tanstack/react-router`.
- Se actualizó el comentario de cabecera del componente para reflejar que "Ver Detalles" vive solo en `TelemetriaExtraCard`.
- Se ajustaron las pruebas unitarias de `ViajeActivoCard`: se quitó la aserción del enlace y se agregó una prueba que confirma que no aparece. Al no quedar ningún `Link`, esas pruebas ya no necesitan `renderConRouter` y usan `render` directo.
- Se actualizó `e2e/seguimiento.spec.ts`: la prueba de "Ver Detalles" por tarjeta se reemplazó por una que confirma que la lista de "Viajes Activos" no tiene ningún enlace de ese tipo, y se agregó una prueba de que seleccionar otro viaje cambia el destino del "Ver Detalles" de la barra de telemetría.
- Se corrieron `pnpm typecheck`, `pnpm lint`, la suite unitaria de `tests/seguimiento/` (30/30) y la suite e2e de `e2e/seguimiento.spec.ts` (8/8): todo en verde. Se eliminó `test-results/` generado por la corrida de Playwright.

**Archivos modificados:**

- `src/features/seguimiento/ViajeActivoCard.tsx`
- `tests/seguimiento/ViajeActivoCard.test.tsx`
- `e2e/seguimiento.spec.ts`
- `CHANGELOG.md`

## 2026:09:10 09:42

**Resumen:** Se rediseñó "Seguimiento en Vivo" (`/seguimiento`) para reemplazar el placeholder de "en construcción" por la pantalla completa del diseño: tarjetas de "Viajes Activos" con estado y progreso, un mapa de posición (reutilizando el placeholder existente) y una barra de telemetría del viaje seleccionado.

**Cambios:**

- Se extendió `ViajeEnCurso` en `lib/contracts/panel.ts` con seis campos nuevos —`operadorNombre`, `progresoPct`, `estadoSeguimiento` (etiqueta, tono e icono autorados directo en el wire), `velocidadPromedioKmh`, `temperaturaCargaC` y `bateriaGpsPct`— porque el Panel de Control y Seguimiento en Vivo comparten el mismo viaje en curso y no necesitan contratos separados. Se documentó la decisión y el mapeo de campos en el README.
- `estadoSeguimiento.tono` e `icono` son uniones abiertas, igual que el resto de catálogos del panel: un valor que la UI no reconoce se pinta en neutro en `EstadoSeguimientoBadge` en lugar de romper.
- Se actualizó `lib/panel/parsePanel.ts` para exigir los seis campos nuevos (`operador_nombre`, `progreso_pct`, `estado_seguimiento`, etc.): si faltan, el parser levanta `PanelPayloadError` en lugar de inventar un cero o una etiqueta.
- Se actualizó `panelWire()` en `mocks/data.ts` con datos realistas para los cinco viajes del panel, alineados con los números del diseño (velocidad, temperatura, batería, progreso y operador por viaje).
- Se reescribió `routes/_private/seguimiento/index.tsx` con el mismo patrón que el Panel de Control: `loader` con `getPanel()`, `pendingComponent` y `errorComponent`.
- Se creó `features/seguimiento/` con seis piezas nuevas: `EstadoSeguimientoBadge` (traduce tono/icono del wire a clases M3 y a un icono de `lucide-react`, con fallback neutro), `ProgresoBar` (`role="progressbar"` con los tres `aria-value*`, sin lo cual el progreso no se anuncia a un lector de pantalla), `rutaAccent.ts` (rota los roles M3 `primary`/`secondary`/`tertiary` por posición en la lista para el acento de color de cada tarjeta, decorativo y sin tokens nuevos), `ViajeActivoCard` (tarjeta seleccionable con folio, badge, ruta, operador, ETA en sus tres estados de `Fresco`, progreso y el enlace "Ver Detalles"), `ViajesActivosCard` (el contenedor con el contador "N En Ruta", calculado en el cliente a partir de `estado === 'EN_RUTA'`) y `TelemetriaExtraCard` (velocidad, temperatura y batería del viaje seleccionado, con su propio "Ver Detalles"; sin viaje seleccionado lo dice en vez de mostrar ceros).
- `SeguimientoSection` compone el layout: la lista de tarjetas y el mapa van lado a lado en pantallas anchas (`xl:grid-cols-3`, la lista ocupa una columna y el mapa dos), se apilan por debajo de `xl` con la lista primero, y la barra de telemetría queda a todo el ancho debajo, más ancha que la lista — tal como pide el diseño. El mapa reutiliza `MapPlaceholderCard` sin ningún cambio.
- La selección de tarjeta vive en `SeguimientoSection`: la primera va seleccionada por defecto y un click cambia cuál alimenta la barra de telemetría, sin persistencia más allá del estado del componente.
- "Contactar Operador" no se construyó, según lo acordado. "Ver Detalles" navega a `/viajes/$viajeId`, igual que el folio de la tabla del panel.
- Se agregaron 29 pruebas unitarias en `tests/seguimiento/` (badge, barra de progreso, acento de color, tarjeta con sus tres estados de ETA, selección, contador, estado vacío, composición de la sección, layout responsivo y el barrido de disciplina de color que falla si aparece un color crudo en `features/seguimiento/`).
- Se agregaron 7 pruebas e2e en `e2e/seguimiento.spec.ts`: contenido de las tarjetas y la barra de telemetría con datos reales del mock, que seleccionar otra tarjeta cambia la telemetría, que los dos "Ver Detalles" navegan al viaje correcto, y que el tema oscuro cambia los colores sin tocar ningún componente — el mismo criterio que ya cubre `e2e/panel.spec.ts`.
- Se corrieron `pnpm typecheck`, `pnpm lint` y la suite e2e nueva: todo en verde. `pnpm test` tiene dos fallos preexistentes sin relación con este trabajo (`tests/panel/formatEta.test.ts` y `tests/panel/NotificacionesCard.test.tsx`), verificados sin diferencias en esos archivos.
- Limpieza: se eliminó `test-results/.last-run.json`, el único artefacto que generaron las corridas de Playwright de esta tarea. No se generaron capturas ni trazas porque ninguna prueba falló.
- Los cambios quedan en el árbol de trabajo, sin commitear, a la espera de revisión.

**Archivos modificados:**

- `src/lib/contracts/panel.ts`
- `src/lib/contracts/index.ts`
- `src/lib/panel/parsePanel.ts`
- `src/mocks/data.ts`
- `src/routes/_private/seguimiento/index.tsx`
- `src/features/seguimiento/SeguimientoSection.tsx`
- `src/features/seguimiento/EstadoSeguimientoBadge.tsx`
- `src/features/seguimiento/ProgresoBar.tsx`
- `src/features/seguimiento/rutaAccent.ts`
- `src/features/seguimiento/ViajeActivoCard.tsx`
- `src/features/seguimiento/ViajesActivosCard.tsx`
- `src/features/seguimiento/TelemetriaExtraCard.tsx`
- `tests/fixtures/panelWire.ts`
- `tests/panel/parsePanel.test.ts`
- `tests/panel/ViajesEnCursoTable.test.tsx`
- `tests/panel/PanelSection.test.tsx`
- `tests/seguimiento/ViajeActivoCard.test.tsx`
- `tests/seguimiento/SeguimientoSection.test.tsx`
- `tests/seguimiento/SeguimientoSection.layout.test.tsx`
- `tests/seguimiento/TelemetriaExtraCard.test.tsx`
- `e2e/seguimiento.spec.ts`
- `README.md`
- `CHANGELOG.md`

## 2026:09:09 13:32

**Resumen:** Cierre del Panel de Control: verificación completa, corrección del barrido de colores para que compile con tipos estrictos y limpieza de artefactos.

**Cambios:**

- Se cambió la lectura de fuentes del barrido de colores de `node:fs` a `import.meta.glob` de Vite. `tests/` se compila con el proyecto de la aplicación, que no tiene tipos de Node, y añadirlos habría dejado entrar los globales de Node en el código de la app: peor remedio que enfermedad. El comodín del directorio se conserva, así que un componente nuevo del panel sigue entrando en el barrido sin tocar ninguna lista.
- Se añadió una prueba de que el comodín resuelve al menos siete archivos. Sin ella, si el patrón dejara de encontrar nada el barrido pasaría en verde sin revisar absolutamente nada.
- Verificación final: verificación de tipos sin errores, lint sin avisos, 12 archivos y 92 pruebas unitarias en verde, y la especificación del panel en Playwright con sus 10 casos en verde. No se ejecutó la suite e2e completa, según lo acordado.
- Se formateó `CHANGELOG.md` con Prettier. El resto del repositorio se dejó sin reformatear: `pnpm format:check` falla en 96 archivos por una causa anterior a este trabajo, `core.autocrlf=true` deja CRLF en el árbol y Prettier espera LF.
- Limpieza: se eliminó `test-results/`, que solo contenía el marcador `.last-run.json` de Playwright. No se generaron capturas, vídeos ni trazas, y no queda ningún `.png` nuevo fuera de `src/app/assets/`. El script temporal que se usó para medir contraste ya se había borrado en su propia tarea.
- Los cambios quedan en el árbol de trabajo de la rama `feat/control-panel`, sin commitear, a la espera de revisión.

**Archivos modificados:**

- `tests/panel/PanelSection.test.tsx`
- `CHANGELOG.md`

## 2026:09:09 13:24

**Resumen:** Se verificó el panel en los tres tamaños y en tema oscuro con Playwright, se añadió la prueba unitaria de layout y disciplina de color, y se corrigió el ayudante de login de e2e que estaba roto.

**Cambios:**

- Se agregó `tests/panel/PanelSection.test.tsx` con 20 casos. Mira clases a propósito y el archivo explica por qué: jsdom no aplica media queries, así que la única forma de afirmar en una prueba unitaria que el grid cambia por breakpoint es comprobar que las clases están puestas.
- El barrido de colores crudos recorre los doce archivos del panel más las primitivas migradas y falla si aparece una escala de Tailwind o un color literal. La lista de archivos del panel se construye leyendo el directorio, así que un componente nuevo entra en el barrido sin que nadie lo añada.
- `degradado-*` queda fuera de la lista de prohibidos: es un rol propio del sistema con paridad claro/oscuro, igual que `sidebar`, y no una escala cruda.
- Se agregó una prueba de que la tabla precede al mapa y a las notificaciones en el orden del DOM. Si alguien recolocara con `order-*`, lo que se ve y lo que se lee dejarían de coincidir y la comparación de posición lo detecta.
- Se creó `e2e/panel.spec.ts` con 10 casos, todos en verde: contenido de los indicadores, las tres verdades del ETA, chips reflejando la condición activa, el máximo de 28 caracteres medido sobre la columna real, las dos acciones, el grid en 375 / 768 / 1440 leyendo `gridTemplateColumns` ya calculado por el navegador, el scroll horizontal de la tabla en móvil, el mapa debajo en móvil y al lado en escritorio, y el tema oscuro.
- La prueba de tema oscuro añade la clase `dark` al `<html>` y comprueba que cambian el fondo del `body` y el del chip de estado. Es la verificación de que el panel consume roles: un chip escrito con un verde crudo no cambiaría.
- Se corrigió `e2e/support/login.ts`, que estaba roto en esta rama desde antes de este trabajo. El rediseño del login añadió el botón "Mostrar contrasena", y `getByLabel` casa por subcadena, así que `getByLabel('Contrasena')` resolvía dos elementos y fallaba en modo estricto. Con `exact: true` resuelve solo el campo. Afectaba a todos los recorridos e2e, no solo a los nuevos.
- Se aplicó la misma corrección en el caso de credenciales incorrectas de `e2e/journey.spec.ts`.
- En la prueba de "Solicitar Servicio" el localizador se acotó a la tarjeta de acciones: la sidebar tiene su propio enlace con el mismo nombre. Que existan los dos es correcto —uno es navegación permanente y el otro la acción del panel—, así que lo que se corrigió fue la prueba.
- Playwright no dejó capturas ni trazas: se verificó que `test-results` y `playwright-report` quedan vacíos.

**Archivos modificados:**

- `tests/panel/PanelSection.test.tsx`
- `e2e/panel.spec.ts`
- `e2e/support/login.ts`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:09:09 13:15

**Resumen:** Se compuso el Panel de Control completo y se cableó como home autenticada, sustituyendo la lista plana de viajes que había antes.

**Cambios:**

- Se creó `features/panel/PanelSection.tsx`, presentacional: recibe el panel por props y no llama a la API. Compone los tres indicadores, las acciones, la tabla, el mapa y las notificaciones.
- Los indicadores van de 1 a 2 a 4 columnas. Cuatro tarjetas en fila necesitan unos 1200px para que el número grande no compita con la etiqueta; por debajo van de dos en dos y en móvil se apilan.
- El cuerpo se apila por debajo de `xl` y pasa a 2/3 + 1/3 en `xl`. La tabla va primera en el DOM porque es el contenido principal, y ese orden es también el de lectura en móvil: no se reordena con `order-*`, que separa lo que se ve de lo que se lee.
- El indicador de alertas cambia de tono según el dato: en rojo con "Requieren atención inmediata" cuando hay alguna, en neutro con "Sin alertas pendientes" cuando no. Un cero en rojo seguiría gritando sin motivo.
- La variación de viajes activos se muestra con signo explícito ("+3 desde ayer"): sin él, el número se leería como un total en lugar de como una variación.
- Un nivel de riesgo sin etiqueta conocida se muestra con su código crudo, igual que hace el chip de estado con los estados desconocidos.
- Se reescribió `routes/_private/index.tsx`: `loader` con `getPanel()`, `pendingComponent` con el spinner y `errorComponent` con el estado de error, más el `h1` "Panel de Control". Sin cabecera compartida y sin tocar `AppShell`.
- Se conserva el `h1` aunque el diseño no muestre título de página: sin él la jerarquía del documento empezaría en `h2`. Va visible, y confirma en el contenido lo que la sidebar marca como activo.
- Se corrigió `e2e/support/login.ts`, que esperaba el encabezado "Tus viajes" de la home anterior. Sin este cambio todos los recorridos e2e se habrían quedado colgados en el login, no solo el de la home.
- Se actualizó el aserto de `e2e/journey.spec.ts` para que compruebe el panel: además de las tres filas, que el bloque "Viajes en Curso" es visible.
- `ViajesListSection` sigue en uso en `/viajes`: el panel muestra solo los viajes en curso, que es una vista distinta y no una versión recortada del listado.

**Archivos modificados:**

- `src/features/panel/PanelSection.tsx`
- `src/routes/_private/index.tsx`
- `e2e/support/login.ts`
- `e2e/journey.spec.ts`
- `CHANGELOG.md`

## 2026:09:09 13:10

**Resumen:** Se agregaron la tarjeta de notificaciones recientes y el placeholder del mapa, con la severidad distinguible por algo más que el color.

**Cambios:**

- Se creó `features/panel/NotificacionesCard.tsx`. La severidad se comunica por tres vías a la vez: icono, texto oculto para lectores de pantalla ("Crítica:", "Informativa:") y color. El color solo no basta porque se pierde en escala de grises, en alto contraste y para una parte de la población.
- La lista es una `<ul>` real, así que un lector de pantalla anuncia cuántos avisos hay antes de leerlos: convierte "hay avisos" en "hay dos avisos".
- Una severidad desconocida se pinta en tono neutro y se anuncia como "Aviso", en lugar de caer en el estilo informativo. Disfrazarla de informativa sería decidir por el backend que algo no es grave.
- El tiempo se muestra relativo ("hace 2 minutos") dentro de un `<time>` con `dateTime`, y la fecha legible completa queda en el `title`: lo útil de un vistazo sin perder el instante real.
- Se creó `features/panel/MapPlaceholderCard.tsx` como hueco declarado y no como mapa a medio hacer. MapLibre sigue sin montar por la decisión abierta 9 del README: antes de dibujar hay que decidir cómo se pinta una posición vieja, qué se pinta cuando falta por degradación y si la traza es polilínea o puntos.
- El placeholder lleva texto además del icono. Un icono solo sería un cuadro vacío para quien usa un lector de pantalla, así que el hueco se calla en lo visual pero lo dice con palabras.
- Se agregaron 6 pruebas en `tests/panel/NotificacionesCard.test.tsx`, incluida la que falla si alguien sustituye el icono y el texto oculto por un simple cambio de fondo.

**Archivos modificados:**

- `src/features/panel/NotificacionesCard.tsx`
- `src/features/panel/MapPlaceholderCard.tsx`
- `tests/panel/NotificacionesCard.test.tsx`
- `CHANGELOG.md`

## 2026:09:09 13:06

**Resumen:** Se agregó la tabla "Viajes en Curso" con el chip de estado, la celda de ETA truncada y las utilidades de formato que necesitan.

**Cambios:**

- Se agregó `ETA_MAX_CHARS = 28` a `lib/constants.ts`. No es un número redondo: es la longitud exacta del peor caso del formato pedido, "24 de septiembre 2026, 12:00", con el nombre de mes más largo en español. Elegido así, el límite no corta nunca un ETA bien formado; solo recorta lo que se sale de la plantilla.
- Se agregaron `truncate` y `formatRelativeTime` a `lib/utils.ts`. En `truncate` la elipsis cuenta dentro del límite, porque el límite describe el ancho que la celda puede mostrar, y se limpian los espacios finales para no producir "Hoy a las …".
- Se creó `lib/tracking/formatEta.ts` con `formatEtaTexto`. Vive en el dominio de seguimiento y no en el panel porque la pantalla de tracking necesitará el mismo formato, y dos formatos para el mismo dato es como empiezan las pantallas que no se parecen entre sí.
- "Hoy" y "Mañana" se deciden por día de calendario y no por diferencia de horas: un ETA a trece horas cae hoy o mañana según cuándo se mire, y decir "Hoy" porque faltan menos de veinticuatro horas sería afirmar algo falso sobre el día. `ahora` es un parámetro, así que la función es pura y las pruebas no dependen del día en que se ejecuten.
- Se creó `features/viajes/EstadoViajeChip.tsx`, que no inventa estados. Deriva su apariencia de lo que existe: condición activa presente da tono de aviso y la etiqueta es la condición; `EN_RUTA` limpio da tono de éxito; `SOLICITADO`, informativo; cualquier otro código se pinta tal cual en gris. Los tres tonos del diseño salen sin declarar códigos que el contrato no tiene.
- Que la condición gane al estado no es estético: una condición activa se superpone al estado de progreso, y en una fila de una línea la anomalía es lo que hay que ver antes.
- Se creó `features/panel/EtaCell.tsx` con los tres estados de `Fresco`: hora formateada, "ETA no disponible" con `role="status"` y motivo en el `title`, o "Pendiente". No reutiliza `FreshnessMark` porque esa marca ocupa tres líneas y rompe el ritmo de la tabla, pero mantiene la distinción: "Pendiente" es un viaje sin ETA calculado y "ETA no disponible" es un ETA que existe y no podemos consultar.
- Se creó `features/panel/ViajesEnCursoTable.tsx` con su tarjeta, el título y el enlace inerte "Ver todos". Origen y destino comparten columna porque son una sola unidad de información y separarlos ensancharía la tabla justo donde menos ancho hay.
- Se ampliaron las props opcionales de `components/ui/Table.tsx`: `headerTone` para cabecera atenuada en tablas dentro de una tarjeta (evita dos marcos anidados), `rowAccent` para el indicador vertical de la fila destacada, y `minWidthClass` para que la tabla scrollee en lugar de comprimir columnas. El indicador va en la primera celda y no en el `<tr>` porque el borde en la fila no se pinta igual en todos los navegadores.
- Se agregaron 23 pruebas nuevas en `tests/panel/formatEta.test.ts`, y `tests/panel/ViajesEnCursoTable.test.tsx`, incluidas las que fijan el peor caso del formato en el límite exacto y la que verifica que un estado desconocido se muestra sin disfrazarse.
- Se amplió el helper `tests/support/router.tsx` con la ruta de detalle de viaje, que la tabla enlaza.

**Archivos modificados:**

- `src/lib/constants.ts`
- `src/lib/utils.ts`
- `src/lib/tracking/formatEta.ts`
- `src/components/ui/Table.tsx`
- `src/features/viajes/EstadoViajeChip.tsx`
- `src/features/panel/EtaCell.tsx`
- `src/features/panel/ViajesEnCursoTable.tsx`
- `tests/panel/formatEta.test.ts`
- `tests/panel/ViajesEnCursoTable.test.tsx`
- `tests/support/router.tsx`
- `CHANGELOG.md`

## 2026:09:09 13:00

**Resumen:** Se agregaron las tarjetas de indicador del panel y el bloque de acciones, con "Solicitar Servicio" navegando a la página de solicitud.

**Cambios:**

- Se creó `features/panel/KpiCard.tsx`. El valor es un nodo y no un texto porque los tres indicadores del diseño no tienen la misma forma (un número, un texto en dos líneas, un contador), y forzarlos a un tipo común obligaría a la tarjeta a interpretar el dato. El tono cambia el color del valor, del pie y del icono, nunca el fondo: la jerarquía la da el dato.
- La etiqueta del indicador va en su propio elemento de texto para que un lector de pantalla la lea separada del valor, y el icono se pasa siempre con `aria-hidden` porque la etiqueta ya nombra el indicador.
- Se creó `features/panel/QuickActionsCard.tsx`. "Solicitar Servicio" es un `Link` a `/viajes/new` y no un botón con `onClick`: es una navegación, así que debe poder abrirse en otra pestaña y mostrar su destino.
- "Descargar Reporte" queda visible y habilitado, sin handler y con un `TODO`. No se deshabilita porque un botón deshabilitado comunica "no puedes ahora" y lo cierto es "esto todavía no se ha construido".
- Se agregó `tests/support/router.tsx`, que monta un router de memoria para poder probar componentes con `Link`. Es la alternativa honesta a simular el `Link`: comprueba que el destino resuelve a un `href` real en lugar de comprobar que le pasamos una prop.
- Se agregó `tests/panel/KpiCard.test.tsx` con cinco casos: etiqueta, valor y pie legibles, icono no anunciado, valor de varias líneas, enlace de solicitud y botón de reporte operable.
- Nota de entorno: `pnpm format:check` falla en todo el repositorio por una causa anterior a este trabajo (`core.autocrlf=true` deja CRLF en el árbol y Prettier espera LF). Los archivos de esta tarea se verificaron con Prettier ignorando el fin de línea, sin reformatear los 96 archivos ajenos.

**Archivos modificados:**

- `src/features/panel/KpiCard.tsx`
- `src/features/panel/QuickActionsCard.tsx`
- `tests/support/router.tsx`
- `tests/panel/KpiCard.test.tsx`
- `CHANGELOG.md`

## 2026:09:09 12:56

**Resumen:** Se agregó la ruta de datos del Panel de Control: tipos de contrato, parser propio, wrapper de API y respuesta simulada, con los lectores de wire extraídos para no duplicar la lógica de frescura.

**Cambios:**

- Se creó `lib/wire/readers.ts` con los lectores estructurales del wire (`isRecord`, `requireString`, `requireNumber`, `requireRecord`, `optionalNumber`) y con `parseFrescoWire`, que es donde se cumple la regla "ausente por degradación no es ausente". Se extrajo en lugar de copiarse: si cada parser tuviera su propia versión, la regla se cumpliría dos veces y se rompería una.
- Se refactorizó `lib/tracking/parseTrackingPayload.ts` para consumir esos lectores y se exportaron `parseEtaWire`, `parsePosicionWire` y `parseCondicionesWire` para que el panel reutilice las mismas formas. El parser traduce los fallos de `lib/wire/` a `TrackingPayloadError`, así que su error público no cambia y las pruebas de contrato existentes siguen valiendo.
- Se creó `lib/contracts/panel.ts` con `PanelDeControl`, `ViajeEnCurso`, `NotificacionPanel` y los indicadores. El ETA de un viaje en curso es `Fresco<Eta>` y no `Eta | null`: "no lo sabemos ahora" y "no hay ETA" son casos distintos. `NivelRiesgo` y `SeveridadNotificacion` son uniones abiertas como `EstadoViaje`, porque el contrato de estados todavía no existe.
- Se creó `lib/panel/parsePanel.ts`, que no rellena huecos: si falta un indicador levanta `PanelPayloadError` en lugar de asumir un cero, porque "no hay viajes activos" es una afirmación que el panel no puede hacer cuando el campo no llegó.
- Se creó `lib/api/panel.ts` con `getPanel()`: un solo GET agregado a `/panel`, sin identificador de cliente en la petición, porque el alcance lo deriva el servidor del token.
- Se agregó `panelWire()` a los mocks como función y no como constante, para que los tiempos relativos ("Hoy, 18:30", "hace 2 minutos") se calculen al servir y la pantalla no envejezca sola. Reutiliza los folios, orígenes y destinos de `viajesWire`.
- El ETA de `viaje-2` llega marcado como ausente por degradación, coherente con su ruta de tracking: pintarle una hora concreta habría contradicho el propio dataset. `viaje-3` llega sin ETA. Los tres estados de `Fresco` quedan cubiertos.
- Se agregó el handler `GET /api/v1/panel` y las pruebas `tests/panel/parsePanel.test.ts`, incluida una que hace pasar el dataset de los mocks por el parser real, de modo que un renombre de campo falle en la suite y no al abrir el navegador.

**Archivos modificados:**

- `src/lib/wire/readers.ts`
- `src/lib/tracking/parseTrackingPayload.ts`
- `src/lib/contracts/panel.ts`
- `src/lib/contracts/index.ts`
- `src/lib/panel/parsePanel.ts`
- `src/lib/api/panel.ts`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `tests/fixtures/panelWire.ts`
- `tests/panel/parsePanel.test.ts`
- `CHANGELOG.md`

## 2026:09:09 12:52

**Resumen:** Se agregaron los roles de color de estado (`success`, `warning`, `info`) en ambos temas, se creó la primitiva `Card` y se migraron `Button` y `Table` a roles Material 3 para que respondan al tema oscuro.

**Cambios:**

- Se agregaron doce tokens de color en `@theme` y en `.dark`: par sólido (`success` + `on-success`) y par suave (`success-container` + `on-success-container`) para cada uno de los tres estados. El par sólido es para puntos, bordes e iconos; el suave, para el relleno de chips y avisos.
- Se documentó el uso de los roles nuevos en la guía de la cabecera de `globals.css`, incluida la advertencia de que `warning` (aviso del dominio) no sustituye a `degradado` (el servicio no responde).
- Se verificó el contraste de los dieciocho pares con un script temporal: todos los pares de texto quedan por encima de 4.5:1 y los puntos sólidos sobre relleno suave por encima de 3:1. `on-warning` en claro se oscureció de `L=0.24` a `L=0.22` porque el valor original se quedaba en 4.44:1, justo por debajo del mínimo AA.
- Se creó `components/ui/Card.tsx`: superficie, borde y radio de una tarjeta definidos en un solo sitio, con borde en lugar de sombra según el sistema de diseño, y sin padding propio para que cada tarjeta decida su ritmo interno.
- Se migraron `Button` y `Table` de colores crudos (`brand-*`, `slate-*`, `red-*`) a roles. El hover de las variantes sólidas usa opacidad del mismo rol y no un rol distinto: saltar a `primary-container` funciona en claro pero se rompe en oscuro, donde tanto el fondo como el texto quedarían oscuros.
- Efecto colateral aceptado: el botón del login y el enlace de `/viajes` pasan del azul `brand-600` al azul `primary` del sistema de diseño.

**Archivos modificados:**

- `src/styles/globals.css`
- `src/components/ui/Card.tsx`
- `src/components/ui/Button.tsx`
- `src/components/ui/Table.tsx`
- `CHANGELOG.md`

## 2026:09:08 17:12

**Resumen:** Se agregaron transiciones sutiles a la sidebar para mejorar la interacción, respetando la preferencia de movimiento reducido.

**Cambios:**

- Los enlaces de navegación ahora animan color, fondo y borde en hover/activo, con un ligero desplazamiento a la derecha en hover y un escalado del icono.
- Se reservó el espacio del borde izquierdo (`border-l-4 border-transparent`) en los enlaces inactivos para evitar el salto de layout al activarse y suavizar la transición del borde.
- El botón "Nuevo viaje" se eleva levemente en hover y su icono "plus" gira 90°.
- Todas las animaciones se desactivan con `motion-reduce` para respetar `prefers-reduced-motion`.

**Archivos modificados:**

- `src/app/shell/Sidebar.tsx`
- `CHANGELOG.md`

## 2026:09:08 16:39

**Resumen:** Se agregó un icono "plus" al botón "Nuevo viaje" de la sidebar y se limpió código sin uso.

**Cambios:**

- Se creó el icono `PlusIcon` (signo más simple) en el archivo de iconos.
- Se colocó el icono a la izquierda del texto en el botón "Nuevo viaje" de la sidebar.
- Se eliminó el import y la variable `useSession`/`logout` que ya no se usaban en la sidebar (quedaban del botón "Salir" retirado), evitando un warning de lint.

**Archivos modificados:**

- `src/components/ui/icons.tsx`
- `src/app/shell/Sidebar.tsx`
- `CHANGELOG.md`

## 2026:09:08 15:59

**Resumen:** Se corrigió el bug de la sidebar donde dos pestañas quedaban activas a la vez al navegar entre rutas con prefijo común.

**Cambios:**

- Se reemplazó el resaltado activo basado en `activeProps`/`activeOptions` por un cálculo propio del estado activo con `useRouterState`, que compara el pathname por segmentos.
- Se añadió el campo `exact` por item de navegación: las rutas que son prefijo de otra (`/` y `/viajes`) se controlan explícitamente.
- Se añadió la regla de que un item padre no-exact (ej. `/viajes`) no se activa cuando un item hijo exacto reclama la ruta (ej. `/viajes/new`), evitando el doble activo.
- Como beneficio adicional, el detalle de un viaje (`/viajes/$viajeId`) ahora resalta correctamente "Historial de Viajes".

**Archivos modificados:**

- `src/app/shell/Sidebar.tsx`
- `CHANGELOG.md`

## 2026:09:08 15:44

**Resumen:** Se agregó un icono de escudo a la izquierda del título "AI27" en la sidebar.

**Cambios:**

- Se creó el icono `ShieldIcon` (escudo con marca de verificación) en el archivo de iconos.
- Se colocó el escudo a la izquierda del bloque de marca "AI27 / Seguridad Logística" en la sidebar.

**Archivos modificados:**

- `src/components/ui/icons.tsx`
- `src/app/shell/Sidebar.tsx`
- `CHANGELOG.md`

## 2026:09:08 13:54

**Resumen:** Se corrigió el color de la sidebar para que coincida con el diseño (navy) en ambos temas, creando un rol de color dedicado.

**Cambios:**

- Se añadió el rol semántico propio `sidebar` / `on-sidebar` en `globals.css`, porque ningún rol M3 se mantiene navy en claro y oscuro a la vez. Valores tomados de la paleta: claro `#002266`, oscuro `#101828`.
- Se actualizó la sidebar para usar `bg-sidebar` / `text-on-sidebar`, reemplazando `primary-container` (que no daba el navy correcto en el tema claro).
- El estado activo de cada pestaña usa `primary` / `on-primary` como resalte azul sobre el navy.

**Archivos modificados:**

- `src/styles/globals.css`
- `src/app/shell/Sidebar.tsx`
- `CHANGELOG.md`

## 2026:09:08 13:51

**Resumen:** Se hizo consistente el color de la sidebar entre los temas claro y oscuro, corrigiendo roles de color incoherentes.

**Cambios:**

- Se cambió el fondo de la sidebar a `primary-container`, que se mantiene navy en claro y navy casi negro en oscuro (antes usaba `primary`, que se invertía a azul claro en el tema oscuro).
- Se corrigió el logo "AI27", que usaba `text-primary` (azul sobre azul, casi invisible) por `on-primary-container`.
- Se alineó todo el contenido de la sidebar (subtítulo, enlaces, hover, botón Salir, borde) al par `on-primary-container` para un contraste consistente sobre el fondo navy.
- El estado activo de cada pestaña ahora usa el par `primary` / `on-primary` como resalte.

**Archivos modificados:**

- `src/app/shell/Sidebar.tsx`
- `CHANGELOG.md`

## 2026:09:08 13:35

**Resumen:** Se convirtió la barra de navegación superior en una sidebar lateral izquierda con las pestañas del portal, y se agregaron páginas temporales para las rutas que aún no existen.

**Cambios:**

- Se transformó `AppShell` de una barra superior a un layout de dos columnas con sidebar fija a la izquierda.
- Se creó el componente `Sidebar` con las pestañas: Panel de Control, Seguimiento en Vivo, Historial de Viajes, Solicitar Servicio y Configuración, cada una con su icono.
- Se creó el archivo de iconos SVG inline usados por la sidebar.
- Se mapearon las pestañas a rutas existentes (`/`, `/viajes`, `/viajes/new`) y se crearon páginas temporales para las que faltaban (`/seguimiento`, `/configuracion`) que muestran solo un texto de "en construcción".
- La sidebar y las páginas usan los roles de color Material 3, por lo que respetan los temas claro y oscuro.

**Archivos modificados:**

- `src/app/shell/AppShell.tsx`
- `src/app/shell/Sidebar.tsx`
- `src/components/ui/icons.tsx`
- `src/routes/_private/seguimiento/index.tsx`
- `src/routes/_private/configuracion/index.tsx`
- `CHANGELOG.md`

## 2026:09:08 00:05

**Resumen:** Se amplió la regla de CHANGELOG para exigir un resumen y la lista de archivos modificados en cada entrada.

**Cambios:**

- Se agregaron las reglas 6 y 7 exigiendo un resumen de los cambios y la lista de archivos modificados.
- Se actualizó el formato y el ejemplo de cada entrada.

**Archivos modificados:**

- `.kiro/steering/changelog.md`
- `CHANGELOG.md`

## 2026:09:08 00:00

- Se creó el archivo CHANGELOG.md y la regla de steering que exige registrar cada cambio.
