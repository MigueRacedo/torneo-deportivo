---
name: patrones-frontend
description: Receta y plantillas del frontend React 19 tal como está escrito hoy en el proyecto - tipos, método en lib/api.ts, hook de TanStack Query con query keys, formulario React Hook Form + Zod + toast, página con estados de carga/error/vacío y registro de la ruta en App.tsx (React Router v7) con RoleGuard. Usar al crear o modificar pantallas, formularios, hooks o llamadas a la API del frontend.
---

# Patrones del frontend

Plantillas tomadas del código real. Ante la duda, **copiar el estilo del vecino más parecido**:
`TorneoForm` (formulario crear/editar), `useCategorias` (hooks), `categorias/$categoriaId/editar.tsx`
(página). Para cualquier componente visual, la skill `ux-accesibilidad` es obligatoria.

## Receta: una pantalla nueva

| # | Dónde | Qué |
|---|---|---|
| 1 | `src/types/index.ts` | Tipos del Response y del input (espejo de los records del backend) |
| 2 | `src/lib/api.ts` | Método en el objeto `api.{recurso}`, siempre vía `apiFetch` |
| 3 | `src/hooks/use{Recurso}.ts` | Query/mutation con las keys de `{recurso}Keys` |
| 4 | `src/components/{recurso}/` | Componentes (`{Recurso}Form`, `{Recurso}List`, `{Recurso}Card`) |
| 5 | `src/routes/…` | Página (`export default`). El `$param` del nombre es solo convención |
| 6 | `src/App.tsx` | **Registrar la ruta a mano** (React Router v7 declarativo) con su `RoleGuard` |

## API client

```ts
// lib/api.ts — agregar dentro del recurso correspondiente
categorias: {
  listar: (torneoId: string) => apiFetch<Categoria[]>(`/api/v1/torneos/${torneoId}/categorias`),
  editar: (torneoId: string, id: string, data: CreateCategoriaInput) =>
    apiFetch<Categoria>(`/api/v1/torneos/${torneoId}/categorias/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminar: (torneoId: string, id: string) =>
    apiFetch<void>(`/api/v1/torneos/${torneoId}/categorias/${id}`, { method: 'DELETE' }),
},
```

`apiFetch` ya resuelve el token, el `Content-Type` **solo si hay body**, el logout en 401, el 204 y el
mensaje de error vía `extraerMensajeError` → `ApiError`. No llamar a `fetch` directo.

## Hook (TanStack Query)

```ts
export const categoriaKeys = {
  all: ['categorias'] as const,
  byTorneo: (torneoId: string) => ['categorias', torneoId] as const,
};

/** Lista las categorías de un torneo. */
export function useCategorias(torneoId: string) {
  return useQuery({
    queryKey: categoriaKeys.byTorneo(torneoId),
    queryFn: () => api.categorias.listar(torneoId),
    enabled: Boolean(torneoId),
  });
}

/** Edita una categoría e invalida la lista. */
export function useEditarCategoria(torneoId: string, categoriaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCategoriaInput) => api.categorias.editar(torneoId, categoriaId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: categoriaKeys.byTorneo(torneoId) }),
  });
}
```

- Una mutación invalida **todo lo que su efecto cambia**, aunque sea de otro recurso. Ej.: generar llaves
  invalida categorías, competidores y brackets.
- Si la pantalla la ven varios roles, verificar el `Roles(...)` del endpoint antes de usar el hook; si el
  dato es solo de gestión, `enabled: esCoordinador` (regla 14 de `frontend/CLAUDE.md`).

## Formulario (React Hook Form + Zod + sonner)

```tsx
const schema = z.object({
  nombre: z.string().trim().min(1, 'El nombre del torneo es obligatorio.').max(200, 'Máximo 200 caracteres.'),
});
type Values = z.infer<typeof schema>;

export function TorneoForm({ torneo }: { torneo?: Torneo }) {
  const navigate = useNavigate();
  const crear = useCrearTorneo();                 // los dos hooks siempre: nunca un hook condicional
  const editar = useEditarTorneo(torneo?.id ?? '');
  const { mutate, isPending } = torneo ? editar : crear;
  const { register, handleSubmit, formState: { errors } } =
    useForm<Values>({ resolver: zodResolver(schema), defaultValues: torneo ? { nombre: torneo.nombre } : undefined });

  const onSubmit = (values: Values) =>
    mutate(values, {
      onSuccess: (g) => { toast.success(`Torneo "${g.nombre}" guardado correctamente.`); navigate('/torneos'); },
      onError: (e) => toast.error(e instanceof ApiError ? e.message : 'No se pudo guardar el torneo.'),
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">Nombre del torneo</Label>
        <Input id="nombre" className="min-h-11" aria-invalid={Boolean(errors.nombre)}
               aria-describedby={errors.nombre ? 'nombre-error' : undefined} {...register('nombre')} />
        {errors.nombre && <p id="nombre-error" className="text-sm text-destructive">{errors.nombre.message}</p>}
      </div>
      <Button type="submit" disabled={isPending} className="min-h-11">Guardar</Button>
    </form>
  );
}
```

- Mensajes de Zod específicos y accionables. La validación del cliente es UX: el backend re-valida.
- `Label` visible con `htmlFor`, error enlazado con `aria-describedby`, submit deshabilitado con `isPending`.
- ⚠️ No usar `watch()` de RHF (incompatible con el React Compiler, ya hay 1 warning en `CategoriaForm`);
  preferir `useWatch`.

## Página — los tres estados siempre

```tsx
export default function EditarCategoriaPage() {
  const { torneoId = '', categoriaId = '' } = useParams<{ torneoId: string; categoriaId: string }>();
  const { data, isLoading, error } = useCategorias(torneoId);
  const categoria = data?.find((c) => c.id === categoriaId);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/categorias`}>Volver a categorías</BackLink>
        <h1 className="text-2xl leading-relaxed font-bold">Editar categoría</h1>
      </header>
      {isLoading && <div className="h-96 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}
      {error && !data && <ErrorAlert onReintentar={reintentar}>{error instanceof ApiError ? error.message : 'No se pudieron cargar las categorías. Intentá de nuevo.'}</ErrorAlert>}
      {!isLoading && !error && !categoria && <p className="text-sm text-muted-foreground">No se encontró la categoría. Puede que haya sido eliminada.</p>}
      {categoria && <CategoriaForm torneoId={torneoId} categoria={categoria} />}
    </section>
  );
}
```

- `reintentar` lleva el foco al título (`ref` + `tabIndex={-1}`) y llama a `refetch()`: al recargar, el botón desaparece y
  el foco se perdería. Un listado vacío usa `EmptyState` (`components/ui/`).
- Carga en serie: `competidores/nuevo.tsx` remonta el formulario con `key` y `enfocarNombre`. Si se usa `reset()` y
  después `setFocus()`, pasar `keepFieldsRef: true`; sin eso, `setFocus` no encuentra el campo.
- El `<main>` lo pone `AppShell` en `App.tsx`; cada página arranca en `<section>` con su `<h1>`. Excepción: las
  pestañas del torneo, donde el `<h1>` lo pone `TorneoLayout` y la sección arranca en `<h2>`.
- Las acciones de planificación (cargar, editar, eliminar) se muestran solo con `torneo.estado === 'Borrador'`;
  si no, `AvisoPlanificacionCerrada` explica por qué.
- Para precargar una edición, reutilizar el listado ya cacheado en vez de pedir el detalle.

## Ruta en App.tsx

```tsx
<Route
  path="/torneos/:torneoId/categorias/:categoriaId/editar"
  element={<RoleGuard roles={['Coordinador']}><EditarCategoriaPage /></RoleGuard>}
/>
```

Una pestaña nueva del torneo se anida en la ruta de `TorneoLayout` y se agrega en `TorneoTabs`.

Sin `roles`, la ruta queda abierta a cualquier usuario logueado (el `RoleGuard` exterior ya exige sesión).

## Borrar

Todo borrado pasa por `ConfirmDialog` (`components/ui/confirm-dialog.tsx`). Botón atenuado en reposo y rojo
en hover/foco (regla 15 de `frontend/CLAUDE.md`).
