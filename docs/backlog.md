# Backlog detallado y deuda técnica

> Especificaciones de las historias pendientes y deuda anotada. Se lee **antes de implementar** una
> historia, no en cada sesión — por eso vive acá y no en `CLAUDE.md`.
> La tabla resumen de historias y el modelo de estados están en `CLAUDE.md` (raíz).

## Historias pendientes

| ID | Título | Épica | Puntos | Prioridad KANO | Rol |
|----|--------|-------|--------|----------------|-----|
| H0010 | Rehacer llaves de una categoría | Inscripción y llaves | 5 | Performance | Coordinador |
| H0012 | Categoría desierta | Inscripción y llaves | 3 | Performance | Coordinador |
| H0014 | Catálogo de escuelas (FK, no texto libre) | Datos maestros | 8 | Básico | Coordinador |
| H0015 | Gestión de usuarios (alta de Profesores) | Datos maestros | 5 | Básico | Coordinador |
| H0016 | Profesor responsable del competidor (FK) | Datos maestros | 5 | Performance | Coordinador |
| H0008 | Generar reporte PDF | Reportes Director | 8 | Performance | Director |
| H0011 | Doble participación (Combate + Formas) | Inscripción y llaves | 13 | Atractivo | Coordinador |
| H0013 | Tablas de competidores filtrables/ordenables/paginadas | Usabilidad | 5 | Performance | Coordinador + Profesor |

- H0008: usar **QuestPDF** (ya está la licencia Community configurada en `Infrastructure/DependencyInjection.cs`).

### Orden de implementación

**H0010 → H0012 → H0014 → H0015 → H0016 → H0008 → H0011 → H0013** (H0009 ya está hecha).

El orden no es el de numeración sino el de dependencias y costo de retrabajo:

| # | Historia | Pts | Por qué en esa posición |
|---|----------|-----|-------------------------|
| 1 | H0010 Rehacer llaves | 5 | El bucle de corrección: sin él, un error de clasificación es permanente |
| 2 | H0012 Categoría desierta | 3 | Se apoya en H0010 (crear la categoría implica regenerar) |
| 3 | H0014 Catálogo de escuelas | 8 | Antes de acumular datos reales en texto libre |
| 4 | H0015 Gestión de usuarios | 5 | Saca la dependencia del `DbSeeder` para crear Profesores |
| 5 | H0016 Profesor por FK | 5 | Necesita H0014 y H0015 |
| 6 | H0008 Reporte PDF | 8 | Después de H0014: agrupar por escuela deja de ser texto libre |
| 7 | H0011 Doble participación | 13 | Cambio de modelo grande: hacerlo una sola vez, al final |
| 8 | H0013 Tablas filtrables | 5 | Su columna/filtro de "Categoría" se rehace con H0011 |

**Las tres razones de fondo:**

1. **La cadena de llaves antes que la de datos maestros.** Las dos empiezan con historias Básico, pero la
   de llaves es la que bloquea el uso real: sin H0010, un error de clasificación no tiene salida. El
   argumento de que el backfill de H0014 se encarece con el tiempo es cierto pero recién pesa cuando se
   carguen torneos reales.
2. **H0014 antes que H0008.** El reporte del Director agrupa por escuela, y sobre texto libre devuelve
   varias filas para la misma escuela. Sanear el dato antes de construir el reporte es más barato que
   corregir el reporte después.
3. **H0011 anteúltima.** Es la única que cambia el modelo de datos (competidor ↔ categoría pasa a N—N) y
   toca clasificador, brackets, reportes y toda la UI. Cada historia hecha antes es una que no se rehace
   encima.

**Si solo se hacen dos más:** H0010 → H0014. Deja el torneo operable de punta a punta —con forma de
corregir una clasificación equivocada— y los datos sanos antes de que se acumulen.

⚠️ **Punto discutible:** poner H0008 antes de H0011 implica retocar el reporte después, porque con N—N un
competidor cuenta en dos categorías y los totales agregados se recalculan. Se priorizó igual porque la
épica del Director está vacía y el retrabajo se limita a los conteos, no a la estructura del reporte. Para
cero retrabajo, mover H0008 después de H0011.

⚠️ **No solapar H0011 con H0014–H0016:** las dos cadenas migran `competidores`, y cada migración debería
poder revisarse por separado.

Acá abajo va el rediseño de UX/UI en curso y después el detalle de cada historia.

---

## Rediseño de UX/UI (en curso)

**Origen:** pedido del usuario (2026-12-29) — "el home lo veo muy vacío, las cards los botones son todos
links", "dentro de las categorías está todo junto", "como si a todo le faltara estilo". Sale de una revisión
completa hecha con el subagente `revisor-ux`.

| Paso | Qué | Estado |
|---|---|---|
| 1 | Base visual (tokens, foco, contraste, botones) y errores de uso | ✅ `1b8d01a` |
| 2 | Página del torneo: encabezado, pestañas y próximo paso | **Siguiente** |
| 3 | Categorías y Competidores: el listado primero, el alta aparte | Pendiente |
| 4 | Home: torneos a todo el ancho, con datos útiles | Pendiente |

No se cambia la paleta ni se unifican las dos vistas de llaves. Lo de abajo es propuesta: mostrar el plan de
cada paso al usuario antes de escribir código.

### Paso 2 — Página del torneo

**Problema:** no hay un "lugar del torneo". Cada página repite su encabezado, sin fecha ni estado; en
Categorías compiten tres botones rojos y el último paso (Iniciar) aparece primero.

- `TorneoLayout` como ruta anidada en `App.tsx`: nombre como `h1`, fecha, lugar y badge de estado.
- Pestañas en azul con `aria-current`: Competidores · Categorías · Llaves (Profesor: Mis alumnos · Categorías ·
  Llaves; Director: Categorías · Llaves). Reemplazan a los enlaces "Ver competidores →" y "Ver todas las llaves →".
- Una barra de "próximo paso" con una frase corta y **un solo botón rojo**, derivada del estado del torneo y de
  `categorias[].estado`. Solo para el Coordinador:

| Situación | Botón rojo | Secundarias | No mostrar |
|---|---|---|---|
| Borrador, sin categorías | Nueva categoría | — | Generar llaves, Iniciar |
| Borrador, sin llaves | Generar llaves | Nueva categoría | Iniciar |
| Borrador, con llaves | Iniciar torneo | Nueva categoría; Generar llaves si quedan categorías sin llaves | — |
| Activo, con categorías sin terminar | Ninguno | Ver llaves (azul); Volver a planificación (solo sin resultados); Finalizar de todos modos | Alta, edición, Generar |
| Activo, todo terminado | Finalizar torneo | Ver llaves | Volver a planificación, Finalizar de todos modos |
| Finalizado | Ninguno | Ver llaves | Toda escritura |

- Sin competidores cargados, el primer paso es cargarlos: falta decidir cómo entra en la tabla.
- El texto largo de cada etapa va dentro del `ConfirmDialog`. En Finalizado hoy se repite la misma frase dos veces
  (`categorias.tsx` y `TorneoEstadoActions.tsx`).
- La página de categorías no avisa si falla la carga del torneo: el panel de estado y el formulario desaparecen.

### Paso 3 — Categorías y Competidores

- Título de sección con cantidad ("Categorías (n)") y, a la derecha, el botón de alta. Las cards pasan a `h3`.
- El alta de categoría pasa a su propia ruta (`/torneos/:torneoId/categorias/nueva`, con `RoleGuard`), igual que
  `editar`. Para competidores se carga en serie: evaluar panel lateral, devolver el foco a Nombre y conservar
  escuela y responsable (hoy `reset` los borra).
- Formularios con `max-w-2xl`: hoy los campos ocupan todo el ancho.
- Columna Categoría en la tabla de competidores (verificar que el listado llene `categoriaNombre`). El filtro y el
  orden son de H0013.
- Criterio de botones: **rojo** = avanza el proceso, uno por vista · **azul** (`secondary`) = entrar a algo ·
  **contorno** = navegación alternativa · **fantasma** = Editar y similares · **fantasma atenuado** = Eliminar, a la
  derecha · **link** = navegación dentro del texto.

### Paso 4 — Home

- Con pocos torneos, filas a todo el ancho en vez de grilla de 3; agrupar En curso / En preparación / Finalizados.
- Botón azul "Abrir torneo" como acción principal; Editar y Eliminar al pie.
- Datos que ya existen: días que faltan (desde `fecha`), `imagenFlyer`, categorías con llaves y finalizadas
  (`useCategorias` por torneo) y total de competidores (`useCompetidores`, solo Coordinador; sumar
  `totalCompetidores` no sirve porque omite a los que no tienen categoría).
- Datos que no existen: totales en `GET /torneos`. Si hay muchos torneos, conviene agregarlos a `TorneoResponse` en
  vez de hacer una consulta por torneo.
- Estados vacíos con ícono, texto y botón.

### Hallazgos sueltos de la revisión

- Componentes por extraer: `PageHeader`, `ErrorAlert` (la misma caja en 8 lugares), `EmptyState`, `FormField` y un
  badge de estado del torneo. `components/ui/card.tsx` no se usa: usarlo o borrarlo.
- Llaves: en la vista de una categoría, su nombre debería ser el `h1`. Los controles de zoom miden menos de 44px.
- Los esqueletos de carga no se anuncian a lectores de pantalla y los errores no ofrecen "Reintentar".
- Colores fijos `amber-*` y `emerald-*` en vez de tokens (`--warning`, `--success`).
- En `CategoriaForm`, una edad con decimales muestra el mensaje de Zod en inglés.
- El paso 1 no se probó con el usuario Profesor.

---

> H0009 (ciclo de vida) está implementada: ver `docs/H0009-ciclo-de-vida-del-torneo.pdf`. La migración está
> aplicada y el usuario llevó un torneo de Borrador a Finalizado en la app (2026-12-29). Falta probar E2E la vuelta a
> Borrador, "Finalizar de todos modos" y los rechazos.

### H0010 — Rehacer llaves de una categoría · 5 pts · Performance

**Origen:** pedido del usuario — "para una categoría con llave ya generada, poder editarla por si necesito
incluir a alguno de los que quedaron fuera".

- Endpoint nuevo: borrar las llaves de una categoría → vuelve a `SinLlaves` y se desbloquea editar/eliminar.
- Decidir si al borrar se **desclasifican** los competidores (`categoria_id → NULL`) para que la próxima
  generación los reparta de nuevo. Probablemente sí, si no la re-clasificación no surte efecto.
- Solo permitido con el torneo en `Borrador` (guard de H0009) y sin ganadores registrados.
- Contradice la regla vigente ("no regenerar llaves") de la skill `algoritmo-llaves`
  (§"Regenerar llaves"): **hay que actualizar la skill** para acotar la regla a "no regenerar mientras el
  torneo está Activo".

### H0011 — Doble participación: Combate y Formas · 13 pts · Atractivo

**Origen:** pedido del usuario — "los competidores pueden competir tanto en su categoría de formas como en
la de combate".

- **Cambio de modelo de datos**: competidor ↔ categoría pasa de 1—N a **N—N** (tabla `competidor_categorias`).
  Es lo que lo vuelve caro y lo que obliga a dejarlo último.
- El clasificador deja de ser *first-fit único*: debe asignar la mejor categoría de **Combate** y la mejor de
  **Formas** por separado.
- Impacto en cadena: `Competidor.CategoriaId`, `CompetidorResponse`, `ClasificadorCompetidores`,
  `GenerarLlavesCommandHandler`, la FK `SET NULL` de categoría→competidores, la vista de competidores,
  la vista consolidada de llaves y los reportes de H0008.
- El first-fit (decisión 1 de `CLAUDE.md` y §"Clasificación" de la skill `algoritmo-llaves`) queda
  **derogado** cuando esto se implemente.

### H0012 — Categoría desierta · 3 pts · Performance

**Origen:** pedido del usuario — "si un competidor no entra en ninguna categoría, poder crearle una donde
está solo (categoría desierta)".

- Flujo para crear una categoría a medida de un competidor que no encajó, desde la vista consolidada
  (la lista de "Competidores sin categoría" ya muestra sus 4 atributos clasificatorios para esto).
- Hoy el backend ya trata a una categoría de 1 competidor como *"campeón directo"* y **no le genera bracket**
  (`GenerarLlavesCommandHandler`); falta representarlo explícitamente como estado/resultado en vez de
  como un caso sin llaves, y que el competidor figure como campeón.
- Depende de H0010 (crear la categoría implica volver a generar).

### H0013 — Tablas de competidores filtrables, ordenables y paginadas · 5 pts · Performance

**Origen:** pedido del usuario (2026-08-20). Con 15 competidores ya cuesta encontrar uno; un torneo real
tiene cientos y hoy las tablas son listados planos sin ningún control.

**Alcance — las dos tablas de competidores que existen hoy:**
- `components/competidores/CompetidorList.tsx` (página de competidores del torneo).
- `components/bracket/CompetidoresSinCategoria.tsx` (vista consolidada de llaves).
- **H0007 ya creó una tercera tabla** (`components/competidores/MisAlumnosList.tsx`): al hacer H0013 hay que migrar las tres al componente compartido.

**Implementación:** extraer un componente de tabla reutilizable (ej. `components/ui/data-table.tsx`) con
**`@tanstack/react-table`** — hay que agregar la dependencia, hoy no está instalada. Es la opción coherente
con el stack (ya se usa TanStack Query) y es headless, así que no pelea con Tailwind ni con shadcn/ui.

**Decisión de diseño clave — paginación del lado del CLIENTE, no del servidor:**
Es tentador paginar en el backend, pero hoy sería un error. Varias vistas ya **derivan datos del listado
completo**: `routes/torneos/$torneoId/llaves.tsx` calcula `competidoresPorCategoria` recorriendo todos los
competidores, y `sinCategoria` filtra sobre el total. Con paginación server-side esos conteos pasarían a
ser "los de la página actual", que es simplemente incorrecto. Sumado a que un torneo son cientos de filas
(no miles), la paginación en cliente sobre la query que ya está en cache es lo correcto.
→ Migrar a server-side recién si un torneo supera ~2000 competidores, y entonces habrá que agregar
endpoints de conteo agregado para las vistas derivadas.

**Criterios de aceptación:**
- Filtro de texto libre (nombre/apellido/escuela) y filtros por columna en sexo, graduación y categoría.
- Orden ascendente/descendente por columna, con indicador visible del criterio activo.
- Paginación con tamaño de página configurable y total de resultados a la vista.
- El estado de filtro/orden/página es **UI state**, no server state: no va a TanStack Query (regla 7 de
  `CLAUDE.md` raíz). Evaluar reflejarlo en la URL como se hizo con `?categoria=` en la vista de llaves.

**Accesibilidad (obligatorio, skill `ux-accesibilidad`):**
- Los headers ordenables son `<button>` dentro del `<th>`, con **`aria-sort`** en el `th`
  (`ascending`/`descending`/`none`) — el orden no puede comunicarse solo con un ícono.
- Los controles de paginación necesitan nombre accesible ("Página siguiente", no solo "›") y ≥44×44px.
- Los inputs de filtro llevan `<Label>` visible, no solo placeholder.
- Anunciar el resultado del filtrado en una región `aria-live` ("12 de 150 competidores").

**Atadura con H0011:** la columna y el filtro de "Categoría" se rehacen cuando un competidor pase a tener
varias (Combate + Formas). El resto de la tabla no se ve afectado.

---

---

## Cómo verificar H0005 end-to-end

1. Login como Coordinador. Crear/usar un torneo en Borrador.
2. Crear ≥2 **categorías** con rangos (ej. una Combate Masculino 12–14, cinturón Blanco–Verde).
3. Cargar **competidores** (≥2 que encajen en una categoría: mismo sexo, edad/peso/graduación en rango).
4. En la página de Categorías → botón **"Generar llaves"** → toast con resumen y navega a la vista consolidada.
5. En la vista consolidada: navegar entre categorías, ver las que quedaron sin llaves con su motivo y
   los competidores sin categoría con sus 4 atributos clasificatorios.
6. En la card de la categoría → **"Ver llaves →"** → vista unitaria del bracket (React Flow, pan/zoom).
7. Clic en un competidor de un match → se marca **ganador** y avanza de ronda (y otros clientes lo ven en vivo).

---

## Verificaciones útiles ya hechas (curl, para reproducir)

El backend responde en `:5000`. Para probar por API directa:
```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"email":"coordinador@torneo.test","password":"Coordinador123!"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')
curl -s http://localhost:5000/api/v1/torneos -H "Authorization: Bearer $TOKEN"
# ⚠️ En GET NO mandar Content-Type (rompe FastEndpoints). El frontend ya lo maneja.
```

---

## Deuda técnica anotada

> La deuda de H0007 —el filtro por texto y la falta de UI para asignar escuela a un Profesor— quedó
> promovida a historias: **H0014** y **H0015**. Ver §"Bloque de datos maestros".

> Los tres follow-ups grandes que estaban acá (borrar/regenerar llaves, transición de estados y
> multi-categoría) **se promovieron a historias**: H0010, H0009 y H0011 respectivamente (ver arriba).

Queda como deuda suelta:

- Al eliminar un **competidor que ya está en un match**: la FK de `llaves_competencia` es `Restrict` → daría error.
  Falta guard aplicativo (hoy sale como error crudo de EF en vez de un 409 con mensaje claro).
  **Ya no es latente**: con H0005 verificado E2E hay llaves con datos reales, así que es reproducible.
- Validación de encaje del competidor en su categoría también en edición (hoy la clasificación es solo al generar).
- Nombres de propiedad en errores de validación de rangos aparecen como `RangoEdadMin.Value` (cosmético).
- **No se puede editar un torneo el mismo día o después de su fecha**: "la fecha debe ser posterior a hoy" también
  se valida al editar (`TorneoForm.tsx` y `UpdateTorneoCommandValidator.cs`), así que un torneo Activo no puede
  corregir ni el lugar. Además el frontend calcula "hoy" en UTC: desde las 21 h rechaza la fecha de mañana.
- `frontend`: 1 warning de lint preexistente en `CategoriaForm` (`watch()` de React Hook Form es
  incompatible con el React Compiler y saltea la memoización del componente).
- `backend`: 1 warning de compilación CS8604 en `LoginCommandHandler.cs:36`. Es un **falso positivo**: si el
  usuario es nulo, el handler lanza la excepción antes, pero el compilador no lo deduce a través de
  `passwordValida`. Se va chequeando `usuario is null ||` directamente en el `if`.

---

## Bloque de datos maestros: H0014 → H0015 → H0016

**Origen:** observación del usuario (2026-08-26) — *"no me parece bueno que se tenga que comparar texto
con texto; escuela y responsable podrían ser un combo desplegable"*.

**El problema.** `Competidor.Escuela`, `Competidor.Responsable` y `Usuario.Escuela` son **texto libre**.
El filtro de H0007 compara `usuario.Escuela == competidor.Escuela` por igualdad exacta: un espacio de
más, una mayúscula distinta o "Esc. Central" vs "Escuela Central" hacen que el Profesor **no vea a sus
alumnos, sin ningún error visible**. Lo mismo va a romper los agrupamientos por escuela de H0008.

**Por qué conviene no postergarlo.** El costo del backfill crece con cada torneo cargado: hoy son pocas
variantes de texto por normalizar, dentro de unos meses es limpieza de datos a mano.

### H0014 — Catálogo de escuelas · 8 pts · Básico

- Entidad `Escuela` (`id`, `nombre` único, `activa`) + CRUD mínimo para el Coordinador.
- `Competidor.EscuelaId` y `Usuario.EscuelaId` como **FK**, reemplazando los strings.
- **Migración con backfill**, es la parte delicada: crear una fila `escuelas` por cada nombre distinto
  ya existente (normalizando espacios y mayúsculas) y mapear los competidores/usuarios a esos ids antes
  de borrar las columnas de texto. Debe ser reversible.
- Combo desplegable en el alta y edición de competidor, en lugar del `<input>` de texto.
- Al terminar, el filtro de H0007 pasa a ser una comparación de ids: se puede borrar la comparación de
  strings de `GetMisCompetidoresQueryHandler`.
- FK `escuela → competidores`: **RESTRICT** (no se borra una escuela con inscriptos).

### H0015 — Gestión de usuarios (alta de Profesores) · 5 pts · Básico

- CRUD de usuarios para el Coordinador: nombre, email, rol, escuela y contraseña inicial.
- Cierra la deuda anotada en H0007: hoy la **única** forma de crear un Profesor o de asignarle escuela
  es el `DbSeeder`, y el seeder solo corre en Development.
- Es **prerrequisito de H0016**: para elegir un profesor de un combo tiene que haber profesores cargados.
- Ojo con el hash de contraseña: reutilizar `IPasswordHasher`, nunca guardar texto plano (ya cubierto
  por un test del seeder).

### H0016 — Profesor responsable del competidor (FK) · 5 pts · Performance

- `Competidor.ProfesorId` como FK a `Usuario` (rol Profesor), con combo en el alta **filtrado por la
  escuela ya elegida**.
- "Mis alumnos" (H0007) puede pasar a filtrar por **profesor** en vez de por escuela: más preciso cuando
  una escuela tiene varios profesores.
- ⚠️ **Punto a definir antes de implementar:** hoy `responsable` es texto libre y convive con `telefono`,
  sin aclarar si es el profesor o el adulto a cargo. Si `responsable` se convierte en FK al profesor,
  `telefono` queda huérfano (el teléfono del profesor va en su usuario, no repetido en cada competidor)
  y se pierde el contacto del adulto responsable — relevante en un deporte de contacto con menores.
  **Recomendación:** separar en dos campos, `profesorId` (FK) y `contactoEmergencia` + `telefono` (texto).
- Depende de **H0015** (que existan profesores) y **H0014** (para filtrar el combo por escuela).

### Dónde encaja este bloque en el orden general

Es **ortogonal** a H0009–H0012 (ciclo de vida y llaves): toca columnas distintas de `competidores` y no
comparte código con el clasificador ni con el bracket.

En el orden acordado va en las **posiciones 4 a 6**, después de la cadena de llaves y antes de H0008:

- El backfill de H0014 se encarece con cada torneo que se cargue con texto libre.
- H0008 (reportes del Director) necesita agrupar por escuela de forma confiable, así que va después.
- ⚠️ No solaparlo con **H0011**, que también migra `competidores`: cada migración debería poder
  revisarse por separado.

### Deuda que este bloque absorbe (de H0007)

- El filtro de "mis alumnos" compara **escuela por texto exacto**: falla en silencio con diferencias de
  espacios o mayúsculas. → **H0014**.
- **Ningún endpoint tiene test de integración** en todo el proyecto, pese a la regla 5 de `CLAUDE.md`.
  Se siente en H0007: el bug del claim `sub` remapeado (que habría devuelto 401 siempre) no lo habría
  detectado ningún test — los del handler reciben el `usuarioId` ya resuelto. Falta montar la
  infraestructura (`App.Fixture` de FastEndpoints) una vez y usarla de ahí en adelante.
- **No hay UI para asignar la escuela a un Profesor**: solo la pone el `DbSeeder`, que además corre
  únicamente en Development. → **H0015**.
