---
name: ux-accesibilidad
description: Lineamientos obligatorios de UX/UI y accesibilidad WCAG 2.2 AA del proyecto (regla de color 60-30-10 rojo/azul/blanco, tipografía, espaciado 8pt, áreas táctiles, foco visible, confirmaciones, labels, mensajes de error, HTML semántico) con su checklist. Usar SIEMPRE antes de crear o modificar componentes o rutas en frontend/src/components o frontend/src/routes, y al revisar UI.
---

# UX/UI y accesibilidad (WCAG 2.2 AA)

Basado en `requerimientos de UX-UI.txt` (raíz). Son reglas obligatorias, no sugerencias.

## 1. Color — regla 60-30-10

| Color | Rol | % | Uso |
|---|---|---|---|
| Blanco / neutro | Base | 60% | Fondo, cards, contenedores. Priorizar espacio en blanco. |
| Azul | Secundario | 30% | Navegación, headers de sección, contenedores que necesitan contraste sin competir con el CTA. |
| Rojo | Acento | 10% | **Solo** CTAs y acciones principales ("Declarar ganador", "Generar llaves") y alertas críticas. |

**Tokens (Tailwind v4, sin `tailwind.config`):** viven como variables CSS en `frontend/src/index.css`.
`--primary` es el **rojo** (CTA), `--secondary` el **azul**, `--destructive` el rojo de error. Usar las
clases `bg-primary`, `bg-secondary`, `text-destructive`, etc. **Nunca hardcodear colores** en componentes.

- El fondo de página (`--background`) es un gris muy claro y las cards, tablas y campos van en blanco
  (`bg-card`), para que se despeguen. No poner contenido en cajas `bg-background`.
- Contraste texto/fondo ≥ **4.5:1**; bordes de campos (`--input`) y foco (`--ring`, azul) ≥ **3:1**. Medirlo,
  no a ojo. No usar los tokens con transparencia (`/50`, `/80`) en foco, texto ni hover de botones: así se
  perdía el contraste.
- **Nunca comunicar un estado solo con color**: siempre con texto o ícono además (ej.: ganador = verde + "✓ Ganó").
- Criterio de botones: **rojo** = avanza el proceso, uno por vista · **azul** (`secondary`) = entrar a algo o abrir un
  alta · **contorno** = acción alternativa · **fantasma** = Editar y similares · **fantasma atenuado** = Eliminar, a la
  derecha · **link** = navegación dentro del texto.
- Botones "Eliminar": atenuados (`text-muted-foreground`) en reposo y rojos en hover o foco. Pintar de rojo
  cada borrar de una lista destacaría justo la acción más peligrosa.

## 2. Tipografía

- Sans serif (la de shadcn ya cumple). Mínimo **12px** (`text-xs` es el piso).
- Interlineado ≥ **1.5** en bloques de texto. Alineado a la izquierda; **nunca** `text-justify`.
- Headings sin saltos: `h1 → h2 → h3`.

## 3. Layout

- Espaciado en **múltiplos de 8pt**: `p-2`, `p-4`, `p-6`, `p-8`, `gap-4`… Evitar `p-1/3/5/7` salvo un
  ajuste fino justificado.
- Grilla: 12 columnas en desktop, 6–8 en tablet, 1–4 en mobile. Mobile-first.
- Proximidad: los dos competidores de un match van en un mismo contenedor; las rondas, separadas por espacio.

## 4. Interacción (ley de Fitts)

- Áreas interactivas de **44×44px** (`min-h-11 min-w-11`); 24×24px es el mínimo absoluto.
- **Foco visible siempre.** Prohibido `outline-none` o `focus:outline-none` sin reemplazo; usar
  `focus-visible:outline focus-visible:outline-3`. `Button`, `Input`, `Select`, `TextLink` y `BackLink`
  (`components/ui/`) ya traen foco y 44px: usarlos antes que repetir clases.

- **El foco no se pierde:** si una acción hace desaparecer el botón que la disparó (eliminar una fila, reintentar), llevarlo
  al título de la sección (`tabIndex={-1}`).
- Botones repetidos en una lista: nombre propio con texto `sr-only` ("Eliminar a Juan Pérez"). Dentro de una caja con
  `overflow-x-auto`, la caja va con `relative`; si no, ese texto ensancha la página en el celular.

## 5. Prevención de errores y formularios

- Acciones irreversibles (declarar ganador, generar llaves, cambiar el estado del torneo, eliminar) → **confirmación**
  con `ConfirmDialog` (`components/ui/confirm-dialog.tsx`) o Deshacer. El backend borra físicamente:
  la confirmación es la única red de contención. Si la acción no elimina, pasar `confirmLabel` con el verbo
  real y `confirmVariant="default"` (el texto por defecto es "Eliminar").
- **No ofrecer acciones que el backend va a rechazar** por el estado del torneo: ocultarlas y explicar el
  motivo (`AvisoPlanificacionCerrada`).
- Todo `<input>` o `<select>` con `<Label>` visible asociado (`htmlFor`/`id`). El placeholder no reemplaza al label.
- Errores **específicos y accionables**, nunca "Se produjo un error". Del backend, el mensaje sale de
  `extraerMensajeError` (`lib/api.ts`), nunca de `body.message`.

## 6. HTML semántico

`<header>`, `<nav>`, `<main>` (uno por página), `<aside>`, y listas `<ul>/<li>` para los listados, antes
de recurrir a ARIA o a CSS complejo.

## Checklist (antes de dar por terminado un componente)

```
[ ] Blanco domina; azul en navegación/headers; rojo SOLO en CTAs (≈10%)
[ ] Ningún estado se comunica solo con color
[ ] Contraste ≥ 4.5:1
[ ] Texto ≥ 12px, interlineado ≥ 1.5, alineado a la izquierda
[ ] Headings sin saltos
[ ] Espaciado en múltiplos de 8pt
[ ] Grilla responsive 12 / 6-8 / 1-4
[ ] Áreas interactivas ≥ 44×44px
[ ] focus-visible visible, nunca outline-none sin reemplazo
[ ] Acciones irreversibles con confirmación o Deshacer
[ ] Inputs con <Label> visible
[ ] Errores específicos y accionables
[ ] HTML semántico antes que ARIA
```
