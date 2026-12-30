# Frontend — React 19 + Vite

> Aplica dentro de `/frontend` y complementa al CLAUDE.md raíz. Plantillas de api, hooks, formularios y
> páginas: skill **`patrones-frontend`**. UI: skill **`ux-accesibilidad`** (obligatoria). Bracket: skill
> **`bracket-react-flow`**.

## Stack

React 19 + TypeScript · Vite · **React Router v7** (declarativo, rutas registradas en `App.tsx`) ·
TanStack Query · Zustand (solo auth) · React Hook Form + Zod · **Tailwind v4** (tokens en `src/index.css`,
no hay `tailwind.config`) · shadcn/ui sobre **Base UI** · sonner (toasts) · @xyflow/react · @microsoft/signalr.

## Estructura

```
src/
├── App.tsx            # AppShell (header + nav + <main>) y TODAS las rutas, con su RoleGuard
├── main.tsx           # QueryClientProvider + BrowserRouter + Toaster
├── routes/            # Páginas (export default). El "$param" del nombre de archivo es solo convención
├── components/
│   ├── ui/            # shadcn + propios (confirm-dialog, select, text-link, error-alert, empty-state). button e input están adaptados: no regenerarlos
│   ├── layout/        # RoleGuard
│   ├── auth/ · torneos/ · categorias/ · competidores/
│   └── bracket/       # React Flow: BracketView, MatchNode, BracketPanel, bracketLayout…
├── hooks/             # Un archivo por recurso: queries, mutations y {recurso}Keys
├── lib/               # api.ts (apiFetch + extraerMensajeError) · queryClient · signalr · utils
├── store/authStore.ts # Zustand: token y usuario
└── types/index.ts     # Tipos del dominio (espejo de los Response del backend)
```

## Reglas

1. **Todo server state** vive en TanStack Query, nunca en `useState` ni Zustand.
2. **Zustand solo** para auth y UI global.
3. **Query keys centralizadas** (objeto `{recurso}Keys`).
4. Las mutaciones **invalidan** en `onSuccess` todo lo que su efecto cambia.
5. Formularios con **React Hook Form + Zod**; nunca un hook condicional.
6. La validación del cliente es UX, no seguridad: el backend siempre re-valida.
7. Toda ruta nueva se registra en `App.tsx`; las de gestión llevan `RoleGuard roles={['Coordinador']}`.
8. El bracket es responsive (pan + zoom en mobile).
9. **`Content-Type: application/json` SOLO con body.** En un GET/DELETE sin body, FastEndpoints intenta
   parsear un JSON vacío y responde 400. `apiFetch` ya lo maneja: no reintroducir el header fijo.
10. **Errores del backend con `extraerMensajeError`**, nunca `body.message` a secas (en las validaciones es
    el genérico "One or more errors occurred!"; el detalle está en `errors`).
11. **`pointer-events-auto` en el contenido interactivo de un nodo de React Flow.** Con el lienzo no
    editable, React Flow pone `pointer-events: none` en el wrapper: el clic del mouse nunca llega.
12. **Dos vistas de llaves, a propósito**: unitaria (`/torneos/:id/categorias/:catId/llaves`) y consolidada
    (`/torneos/:id/llaves?categoria=<id>`, con la categoría activa **en la URL**). Las dos montan
    `BracketPanel`. No unificarlas.
13. **SignalR: un `useBracketLiveUpdates(torneoId)` por página** (en las pestañas lo abre `TorneoLayout`), que invalida con `bracketKeys.byTorneo`
    (prefijo), no con `detail`.
14. **Una pantalla compartida entre roles solo usa endpoints abiertos a todos.** Antes de usar un hook en
    una ruta sin guard de Coordinador, verificar el `Roles(...)` del endpoint. Caso real: la vista
    consolidada llamaba a `useCompetidores` (solo Coordinador); el Profesor recibía 403 con cuerpo vacío y
    veía el mensaje genérico. Si el dato es de gestión: `enabled: esCoordinador` y ocultar la sección.
15. **Todo borrado pasa por `ConfirmDialog`** (el backend borra físicamente). Botón "Eliminar" atenuado en
    reposo y rojo en hover/focus: por la regla 60-30-10 el rojo es de los CTAs.
16. **Las pestañas del torneo van dentro de `TorneoLayout`** (`components/torneos/`), que ya pone el `h1`: la
    página arranca en `h2`. El único botón rojo es el de `ProximoPaso`; qué mostrar se decide en
    `calcularProximoPaso.ts`, no en cada página. Las pestañas muestran el listado; el alta va en su propia ruta
    (`categorias/nueva`, `competidores/nuevo`), con un botón azul junto al título que la barra no repite ahí.

## UX/UI — lo mínimo que no se negocia

Rojo (`primary`) solo en CTAs · azul (`secondary`) en navegación · nunca un estado solo con color ·
contraste ≥ 4.5:1 · texto ≥ 12px e interlineado ≥ 1.5 · espaciado en múltiplos de 8 · áreas táctiles de
44×44px · `focus-visible` siempre visible · confirmación en acciones irreversibles · `<Label>` en cada
input · errores accionables · HTML semántico. Detalle y checklist: skill `ux-accesibilidad`.

## Verificación

```bash
npm run build    # tsc + vite: tiene que pasar sin errores
npm run lint     # 1 warning conocido en CategoriaForm (watch() de RHF vs React Compiler)
```

## Variables de entorno

`VITE_API_URL` (default `http://localhost:5000`). En Vite las variables del cliente empiezan con `VITE_`.
