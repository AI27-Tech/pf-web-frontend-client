# pf-web-frontend-client

`portal-cliente` — la aplicación web **de cara al cliente** de la plataforma Argos. SPA en React + TypeScript.

Es la superficie que usa el _cliente de una transportista_ para solicitar un servicio de escolta, seguir sus `viajes` y hablar con la operación por la conversación del viaje. Corre enteramente bajo `Audiencia: Cliente`.

> La autoridad arquitectónica vive en [`docs/arquitectura/`](../../docs/arquitectura/_index.md) del workspace padre. Este README no la reexplica y no reabre las decisiones cerradas. Empieza por [`services/bff.md`](../../docs/arquitectura/services/bff.md).

**Estado.** El portal consume el contrato publicado en `@ai27-tech/contracts` (hoy `0.1.0-tracer.60`) y tiene pruebas unitarias y e2e. Con el modo mock se puede entrar y recorrer contra un `bff` simulado. El cliente ve tres pantallas:

- **Historial de Viajes** (`/viajes`, la home redirige aquí): solicitudes y viajes en un solo listado, con tarjetas de resumen, columnas de destino (el último), tracto y fecha del servicio, filtro por estado, búsqueda por ID, origen, destino o tracto, y paginación.
- **Solicitar nuevo servicio** (`/viajes/new`): formulario que crea una **solicitud** (`POST /solicitudes`). El viaje nace cuando la operación la aprueba, con el mismo id (DEC-148).
- **Detalle del viaje** (`/viajes/{id}`): origen, destinos, tracto y fecha del servicio (de `seguirViaje`, sin leer el listado), hitos, ETA, incidencias, cancelación (el cliente solo puede cancelar su viaje), activación de emergencia y conversación con AI27 en un panel lateral.

**Configuración** no es una ruta de contenido: `/configuracion` es un placeholder, y la «Configuración» de la barra lateral abre un modal con «Cerrar sesión».

> **Seguimiento en vivo fuera de V1.** La posición, la señal, el mapa y el stream SSE se aislaron en [`prototipos-v2/seguimiento-vivo/`](./prototipos-v2/seguimiento-vivo/README.md) (E9-T10 / F-06). Esa carpeta no se compila, no se enruta y está fuera del lint. V1 obtiene hitos y ETA por polling HTTP cada 15 s (`ADR 27`).

---

## Cómo empezar

Requiere Node >= 22 y pnpm (`packageManager: pnpm@12.3.4`; si no lo tienes: `corepack enable pnpm`). `@ai27-tech/ui` y `@ai27-tech/contracts` son paquetes privados de GitHub Packages: `pnpm install` necesita un `.npmrc` con el registry del scope `@ai27-tech` y un token con `read:packages`. El `.npmrc` está en `.gitignore`.

```bash
pnpm install

# a) contra un bff real
cp .env.example .env.local   # ajusta VITE_API_BASE_URL
pnpm dev                     # http://localhost:5173

# b) contra el bff simulado (sin backend)
pnpm dev:mock                # http://localhost:5173
```

En modo mock se entra con **`cliente@demo.ai27`** / **`demo1234`**, con el código de segundo factor **`123456`**.

| Script                    | Qué hace                                                    |
| ------------------------- | ----------------------------------------------------------- |
| `dev`                     | Dev server de Vite, sin mocks                               |
| `dev:mock`                | Dev server con el `bff` simulado                            |
| `build`                   | `tsc --build --force` y luego el bundle de producción       |
| `build:mock`              | Igual, pero con los mocks embarcados. Solo para pruebas     |
| `preview`                 | Sirve el bundle ya construido                               |
| `typecheck`               | `tsc --build --force`, modo estricto, sin emitir            |
| `lint` · `lint:fix`       | ESLint                                                      |
| `format` · `format:check` | Prettier                                                    |
| `test` · `test:watch`     | Vitest + Testing Library                                    |
| `test:e2e`                | Playwright. Construye en modo mock y corre contra el bundle |

`test:e2e` necesita el navegador una primera vez: `pnpm exec playwright install chromium`. El servidor de e2e usa el puerto 4173.

`src/routeTree.gen.ts` lo genera el plugin de TanStack Router dentro de `vite` (dev o build). En un checkout limpio, corre `pnpm exec vite build --mode mock` antes de `typecheck` o `test`, como hace el CI.

### Variables de entorno

Todo lo que lleva prefijo `VITE_` acaba en el bundle: no pongas secretos.

| Variable            | Para qué sirve                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | Origen de `bff`. Vacío = mismo origen (así corre el modo mock). Las rutas cuelgan de `/api/v1` |
| `VITE_ENABLE_MOCKS` | Activa el `bff` simulado. Vive en `.env.mock`; se usa con `--mode mock`, no va en `.env.local` |

`.env.example` todavía lista `VITE_COGNITO_USER_POOL_ID` y `VITE_COGNITO_CLIENT_ID`; el código no las lee. Ya no hay `VITE_STREAM_BASE_URL`.

### Pre-commit

Husky + lint-staged: ESLint (`--max-warnings=0`) y Prettier sobre lo _staged_, más `tsc --build --force` del proyecto completo. El typecheck va completo a propósito: un cambio de tipo en `lib/` rompe consumidores que no están en el commit, y lint-staged no los vería.

### CI

`.github/workflows/ci.yml` corre en cada PR y en cada push a `pf-wfc-m`, `pf-wfc-d` y `pf-wfc-q`: el job `calidad` (build mock para generar rutas, lint, typecheck y pruebas unitarias) y el job `e2e` (Playwright). `promotion-pr-dq.yml` y `promotion-pr-qm.yml` abren los PR de promoción `-d → -q → -m`.

---

## Lo que no es

| No es esto                                       | Dónde vive                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------------- |
| `panel-admin` — la consola interna               | repo aparte, `Audiencia: Interno`                                            |
| Nada que hable con muchos servicios              | es exactamente lo que `bff` existe para evitar                               |
| Ningún lugar donde se filtre por audiencia       | el filtrado es del servidor, **antes** de publicar (**P10**)                 |
| Un punto de decisión de autorización             | los claims del token son toda la historia; el navegador nunca amplía alcance |
| Seguimiento en vivo, mapa, posición de la unidad | `prototipos-v2/seguimiento-vivo/`, congelado y fuera del bundle              |

---

## Stack

Las versiones están fijadas exactas en `package.json` (salvo `@fontsource-variable/inter`, con rango `^`).

| Preocupación       | Elección                                              | Nota                                                                                                                |
| ------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Framework          | **React 19.2**                                        | —                                                                                                                   |
| Lenguaje           | **TypeScript 6.0**, `strict`                          | Más `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`                                  |
| Build / dev server | **Vite 8.2**                                          | —                                                                                                                   |
| Router             | **TanStack Router 1.170**                             | File-based; `src/routeTree.gen.ts` es generado y está en `.gitignore`                                               |
| Estado de servidor | **TanStack Query 5.102**                              | Dueño de la caché y del polling. La política de reintento sigue la taxonomía de errores (`queryClient.ts`)          |
| Estado de cliente  | **React Context**                                     | `SessionContext` y `ModalContext`. Sin Zustand/Redux/Jotai                                                          |
| Estilos            | **Tailwind 4.3**                                      | Config en CSS (`@theme` en `src/styles/globals.css`). **Por eso no hay `tailwind.config.ts`**                       |
| Componentes UI     | **`@ai27-tech/ui` 0.3.0-beta.3**                      | Librería propia (`pf-library-frontend-components`). Las primitivas propias del portal viven en `src/components/ui/` |
| Contratos          | **`@ai27-tech/contracts` 0.1.0-tracer.60**            | Tipos del wire generados desde `pf-pkg-contracts`; `src/lib/contracts/` los adapta a tipos de dominio               |
| Mapa               | ninguno                                               | V1 no monta mapa                                                                                                    |
| Pruebas            | **Vitest 5** + Testing Library + **Playwright 1.63**  | —                                                                                                                   |
| Lint / formato     | **ESLint 10** + typescript-eslint 8.70 + Prettier 3.9 | —                                                                                                                   |

`typescript-eslint@8.70` declara `typescript >=4.8.4 <6.1.0`, por eso el repo usa TypeScript 6 y no 7.

`no-restricted-imports` en `eslint.config.js` bloquea librerías fuera de la disciplina del repo (zustand, jotai, redux, `@reduxjs/toolkit`, swr, framer-motion, next-auth, aws-amplify, entre otras).

---

## Transporte de datos: HTTP

El portal lee y escribe por **HTTP** contra `bff`. No hay SSE ni conexión a `realtime`.

- **Detalle del viaje** (hitos, ETA, incidencias): `useQuery` con `refetchInterval` de `VIAJE_POLLING_INTERVAL_MS` (15 s, `src/lib/constants.ts`). La cadencia es configuración técnica, no regla de producto (`ADR 27`).
- **Conversación del viaje:** `useQuery` con la misma cadencia. Cada vuelta pide solo lo nuevo con `despues_de` sobre la secuencia de dominio más alta conocida. El envío lleva un `client_message_id` por intento, así que un reintento no duplica el mensaje.
- **Historial:** pide `GET /solicitudes` y `GET /viajes` por separado y los une por id (`lib/api/historial.ts`; DEC-148 #72). Si una de las dos lecturas falla, falla el historial: no se muestra como completo un dato que no lo es.

### Reglas del cliente y cómo se hacen cumplir

| Regla                                                         | Mecanismo en el código                                                                                                        |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Ordenar y deduplicar por la secuencia **de dominio** (**P5**) | `DomainSeq` es un tipo marcado en `lib/contracts/sequences.ts`; la conversación fusiona mensajes por esa secuencia            |
| Ausente por degradación no es ausente                         | `Fresco<T>` tiene **tres** estados: `presente`, `ausente-por-degradacion`, `sin-dato`. `FreshnessMark` los renderiza distinto |
| Un aguas-abajo caído no es un "no encontrado"                 | `ApiErrorKind` separa `degradado` de `noEncontrado`; `ErrorState` los presenta distinto                                       |
| Un `409` no se reintenta solo                                 | `queryClient.ts`: los errores no reintentables no se repiten y las mutaciones nunca se reintentan (**P20**)                   |
| Sin librerías prohibidas                                      | `no-restricted-imports` en `eslint.config.js`                                                                                 |
| Los artefactos generados no se filtran                        | `no-restricted-imports` prohíbe importar `lib/api/generated/*` fuera de `src/lib/`                                            |

---

## El backend simulado

`src/mocks/` contiene un `bff` de mentira sobre MSW. Se activa solo con `VITE_ENABLE_MOCKS=true`, que vive en `.env.mock` y se carga con `--mode mock`; el import es dinámico, así que con la bandera apagada ni MSW ni los handlers entran en el bundle. El worker (`mockServiceWorker.js`) vive en `public/`; el `postinstall` de `msw` lo actualiza al subir de versión (permitido en `pnpm-workspace.yaml`).

**Los mocks devuelven la forma de contrato (`snake_case`), no modelos de la app.** Así la app corre sus lectores de verdad. Los handlers cubren sesión, `GET`/`POST /solicitudes`, `GET /viajes`, detalle y transición del cliente, conversación y emergencias. Los datos son ficticios y el estado vive en memoria: cada carga de página lo reinicia. `src/mocks/latencia.ts` simula la latencia de red.

Lo que los mocks **no** hacen: máquina de estados real, autorización real ni multi-tenancy. Sirven para trabajar en la UI y para que los e2e cubran el recorrido autenticado; no para validar reglas de negocio.

### Historial de Viajes

`routes/_private/viajes/index.tsx` carga el historial (`lib/api/historial.ts`) y se lo pasa a `features/viajes/historial/HistorialViajesSection`, que compone encabezado, tarjetas de resumen y tabla. Una solicitud aprobada nunca es una fila: su viaje ya existe con el mismo id y es el que se muestra. Un viaje sin unidad muestra «Sin asignar» en vez de fingir un vehículo. El filtro por estado y la paginación son del servidor.

### Solicitar nuevo servicio

`NuevaSolicitudForm` crea la solicitud con origen y destino en texto libre, tipo de servicio, tipo de escolta y fecha y hora. El cliente no se captura: `bff` lo deriva del token. El servidor rechaza una fecha pasada, medida en `America/Mexico_City`. La escolta se captura y se muestra, pero `CrearSolicitudEntrada` no la acepta todavía, así que no se envía.

### Piezas desconectadas

`src/_desconectado/` conserva pantallas que funcionan pero cuyo contrato en `bff` no existe (bitácora visible al cliente, asistente de alta en cuatro pasos, panel de control). No están bajo `src/routes/`, así que no son alcanzables por URL. El inventario y el porqué están en su [README](./src/_desconectado/README.md) y en `docs/decisiones/2026-recorte-al-contrato-bff.md`.

---

## Dónde vive el fetch

No hay Server Components: es una SPA.

- La ruta declara su carga con el `loader` de TanStack Router, o el hook del dominio usa `useQuery` cuando el dato se actualiza después (detalle, conversación).
- Las `*Section` reciben datos **por props** y no llaman a la API. Son presentacionales.
- Carga y error se resuelven con `pendingComponent` y `errorComponent` de cada ruta.
- El estado de interacción vive en los componentes hoja.

---

## Estructura

```
src/
├── main.tsx
├── app/
│   ├── router.tsx              # instancia del router, tipos registrados
│   ├── queryClient.ts          # política de reintento = taxonomía de errores
│   ├── providers.tsx           # QueryClient + SessionProvider + ModalProvider
│   └── shell/                  # AppShell, PageProgress, ScreenAccessibility, breadcrumbs
├── routes/                     # TanStack Router, file-based
│   ├── __root.tsx
│   ├── (auth)/login.tsx        # pública (el segundo factor va en el mismo formulario)
│   ├── _private.tsx            # guarda: beforeLoad exige sesión
│   └── _private/               # index (redirige a /viajes), viajes/{index,new,$viajeId}, configuracion
├── features/                   # *Section y hooks por dominio
│   └── sesion/ viajes/ conversacion/
├── components/ui/              # ErrorState, FileDropzone, FreshnessMark, RadioCard
├── context/                    # SessionContext, ModalContext
├── lib/
│   ├── api/                    # client + wrappers por dominio + tokenStore, refreshCoordinator, sessionCut, errors
│   ├── contracts/              # tipos de dominio del portal sobre @ai27-tech/contracts — barrel en index.ts
│   ├── wire/ navigation/       # lectores del wire; título de pestaña por pantalla
│   └── constants.ts  utils.ts  pantallaAngosta.ts  revelar.ts
├── mocks/                      # bff simulado (MSW), solo en modo mock
├── _desconectado/              # piezas sin contrato; no se enrutan
└── styles/globals.css          # Tailwind + @theme

prototipos-v2/seguimiento-vivo/ # PROTOTIPO V2 aislado: no se compila ni se enruta. Ver su README.
tests/  e2e/  docs/             # Vitest, Playwright y documentos del repo
```

### Convención de nombres

Identificadores en inglés, **salvo los sustantivos de dominio**, que conservan su forma canónica en español: `viaje`, `bitacora`, `conversacion`, `catalogos`, `Audiencia`, `Fresco`, `Sobre`. Son el lenguaje ubicuo de `docs/arquitectura/` y de `contracts/`. Comentarios, docstrings y prosa en español (México).

---

## Superficie que consume

Todo el HTTP va a `bff` (`/api/v1/...`) por `request`/`api` de `src/lib/api/client.ts`. Solo audiencia cliente; bandejas, reclamos, reportes y auditoría son de `panel-admin`.

| Área         | Endpoints                                                                                  | Wrapper                   |
| ------------ | ------------------------------------------------------------------------------------------ | ------------------------- |
| Sesión       | `POST /sesion` · `POST /sesion/refresh` · `DELETE /sesion`                                 | `lib/api/sesion.ts`       |
| Solicitudes  | `POST /solicitudes` · `GET /solicitudes`                                                   | `lib/api/solicitudes.ts`  |
| Viajes       | `GET /viajes` · `GET /viajes/{id}` · `POST /viajes/{id}/transiciones-cliente`              | `lib/api/viajes.ts`       |
| Historial    | combina `GET /solicitudes` y `GET /viajes`                                                 | `lib/api/historial.ts`    |
| Conversación | `/viajes/{id}/conversacion` · `/viajes/{id}/conversacion/mensajes` (lectura y envío)       | `lib/api/conversacion.ts` |
| Emergencias  | `/viajes/{id}/emergencias` (lectura y activación) · `/viajes/{id}/emergencias/{eid}/notas` | `lib/api/emergencias.ts`  |

Sobre la sesión: el login va contra **`bff`** (`POST /sesion`), no contra Cognito, y exige código de segundo factor en el mismo formulario (DEC-094). `SessionContext` refresca con margen de 60 s antes de expirar; un `401` que no se recupera corta la sesión (`sessionCut.ts`) y lleva al login. Toda la sesión (`accessToken`, `refreshToken` y metadatos) vive solo en memoria (`tokenStore.ts`, DEC-162, que extiende DEC-102): recargar la página pide iniciar sesión. La clave `ai27.sesion` que dejaron versiones anteriores se borra al cargar y nunca se lee.

---

## Pruebas

Vitest y Testing Library en `tests/`, agrupadas por dominio; algunas pruebas viven junto al código en `src/lib/api/` (`refreshCoordinator`, `sessionCut`, `tokenStore`). Playwright en `e2e/`.

| Ubicación                                                                     | Qué cubre                                                                                                             |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `tests/contracts/`                                                            | Orden por secuencia de dominio y contrato de sesión                                                                   |
| `tests/conversacion/`                                                         | Panel y estado de la conversación                                                                                     |
| `tests/sesion/`                                                               | Formulario de login                                                                                                   |
| `tests/layout/`                                                               | Título de pestaña por pantalla y foco al cambiar de pantalla                                                          |
| `tests/ui/`                                                                   | `ErrorState`, `FreshnessMark`, `EstadoViajeChip`, primitivas y página inexistente                                     |
| `tests/viajes/`                                                               | Historial, solicitud, detalle, cancelación, emergencia, transición, seguimiento por polling y formato de fecha y hora |
| `e2e/login.spec.ts`                                                           | Que la app arranca, que el login renderiza y que la guarda de rutas privadas redirige (sin API)                       |
| `e2e/journey.spec.ts`                                                         | Recorrido autenticado contra el mock                                                                                  |
| `e2e/historial*.spec.ts`                                                      | Historial de Viajes y sus tarjetas de resumen                                                                         |
| `e2e/solicitud.spec.ts`                                                       | Alta de solicitud                                                                                                     |
| `e2e/cancelar-rechazar.spec.ts`, `emergencia.spec.ts`, `conversacion.spec.ts` | Cancelar el viaje, activar emergencia y la conversación del viaje                                                     |
| `e2e/configuracion.spec.ts`, `movil.spec.ts`, `session-cut.spec.ts`           | Modal de Configuración, versión móvil y corte de sesión                                                               |

`e2e/panel.spec.ts` está congelado (`describe.skip`): el Panel de Control salió de V1. Los e2e corren contra el bundle de producción construido en modo mock. `docs/diagnostico-e2e-desfasado-tras-ui-library.md` es un diagnóstico histórico de e2e tras la migración a `@ai27-tech/ui`.
