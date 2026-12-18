---
name: esquema-bd
description: Esquema de PostgreSQL del proyecto (tablas, FKs y su comportamiento ON DELETE, enums guardados como texto, convención snake_case) y cómo crear migraciones de EF Core. Usar antes de crear o modificar entidades, configuraciones de EF, migraciones o cualquier historia que cambie el modelo de datos (H0011, H0014, H0016).
---

# Esquema de base de datos

**El código es la fuente de verdad**: entidades en `backend/TorneoDeportivo.Domain/Entities/`,
configuración en `backend/TorneoDeportivo.Infrastructure/Persistence/Configurations/`. Esta skill resume
el modelo y las reglas que no son obvias.

## Convenciones

- **snake_case automático** vía `UseSnakeCaseNamingConvention()` (paquete `EFCore.NamingConventions`,
  en `Infrastructure/DependencyInjection.cs`). No usar `HasColumnName` para esto.
- Tablas en plural, PK `id` UUID con `gen_random_uuid()`, FK `{entidad}_id`, `created_at`/`updated_at`.
- **Enums como texto** (`HasConversion<string>()`): la BD guarda `"Borrador"`, no `0`. Renombrar un valor
  de enum es un cambio de datos y necesita migración con `UPDATE`.
- Una `IEntityTypeConfiguration<T>` por entidad; `ApplyConfigurationsFromAssembly` las registra.

## Tablas

| Tabla | Columnas clave | Notas |
|---|---|---|
| `torneos` | nombre(200), fecha, lugar(300), imagen_flyer, **estado** | `Borrador \| Activo \| Finalizado` |
| `categorias` | torneo_id, nombre(200), tipo_competencia, sexo, rango_edad_min/max, rango_peso_min/max (5,2), rango_graduacion_min/max(50), **estado**(30) | Rangos de edad y peso **nullables** (abiertos). Peso solo en Combate. `estado` = `EstadoCategoria` |
| `competidores` | torneo_id, **categoria_id (nullable)**, nombre/apellido(150), sexo, edad, graduacion(50), peso(5,2), altura(4,2), escuela(200), responsable(200), telefono(50) | Se carga sin categoría; la asigna la generación de llaves |
| `llaves_competencia` | categoria_id, ronda, posicion, competidor1_id, competidor2_id, ganador_id, **estado** | `Pendiente \| EnCurso \| Finalizado \| Bye` |
| `usuarios` | nombre(150), email(200, **único**), password_hash, rol, escuela(200, nullable) | `escuela` solo para Profesores (H0007) |

`Categoria.LlavesGeneradas` **no es columna**: es una propiedad calculada (`Estado >= LlavesGeneradas`)
con `builder.Ignore(...)`. La columna `llaves_generadas` existió y la reemplazó `estado` (migración
`CategoriaEstado`, H0009).

## Comportamiento de las FKs

| Relación | ON DELETE | Por qué |
|---|---|---|
| torneo → categorías, competidores | CASCADE | Borrar un torneo (solo en Borrador) borra todo |
| categoría → llaves | CASCADE | Las llaves no tienen sentido sin su categoría |
| categoría → competidores | **SET NULL** | Borrar una categoría devuelve sus competidores a "sin categoría" |
| competidor → llaves (1, 2, ganador) | **RESTRICT** | No se puede borrar a alguien que está en un bracket |

## Enum `Graduacion`

`Domain/Enums/Graduacion.cs`: `CinturonBlanco = 0` … `CinturonRojoPtaNegra = 9` (geup),
`CinturonNegro1Dan = 10` … `CinturonNegro6Dan = 15`. La graduación se guarda como **string** en
competidores y categorías; el clasificador la parsea a este enum para comparar rangos (fail-closed).

## Migraciones

```bash
cd backend
dotnet ef migrations add {Nombre} --project TorneoDeportivo.Infrastructure --startup-project TorneoDeportivo.API
dotnet ef database update --project TorneoDeportivo.Infrastructure --startup-project TorneoDeportivo.API
```

- Generar la migración y **revisar el `Up()` antes de aplicarla**: EF a veces resuelve un rename como
  drop + add, y eso pierde datos.
- Si la migración cambia datos existentes (backfill, cambio de tipo, N—N de H0011), escribir el SQL de
  migración de datos a mano en el `Up()`.
- Una migración aplicada en producción es **inmutable**: se corrige con otra migración.
- No solapar migraciones de H0011 con las de H0014–H0016 (las dos tocan `competidores`).
- Historial: `InitialCreate` → `AddUsuarios` → `CategoriaRangosOpcionales` →
  `CompetidorSinCategoriaYConSexo` → `CategoriaLlavesGeneradas` → `UsuarioEscuela` → `CategoriaEstado`.
