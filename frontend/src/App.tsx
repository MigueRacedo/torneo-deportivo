import type { ReactNode } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { TorneoLayout } from '@/components/torneos/TorneoLayout';
import LoginPage from '@/routes/login';
import CategoriasPage from '@/routes/torneos/$torneoId/categorias';
import NuevaCategoriaPage from '@/routes/torneos/$torneoId/categorias/nueva';
import EditarCategoriaPage from '@/routes/torneos/$torneoId/categorias/$categoriaId/editar';
import LlavesCategoriaPage from '@/routes/torneos/$torneoId/categorias/$categoriaId/llaves';
import LlavesTorneoPage from '@/routes/torneos/$torneoId/llaves';
import MisAlumnosPage from '@/routes/torneos/$torneoId/mis-alumnos';
import CompetidoresPage from '@/routes/torneos/$torneoId/competidores';
import NuevoCompetidorPage from '@/routes/torneos/$torneoId/competidores/nuevo';
import EditarCompetidorPage from '@/routes/torneos/$torneoId/competidores/$competidorId/editar';
import EditarTorneoPage from '@/routes/torneos/$torneoId/editar';
import NuevoTorneoPage from '@/routes/torneos/nuevo';
import TorneosPage from '@/routes/torneos';
import { useAuthStore } from '@/store/authStore';

function AppShell({ children }: { children: ReactNode }) {
  const usuario = useAuthStore((state) => state.usuario);
  const logout = useAuthStore((state) => state.logout);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-secondary text-secondary-foreground">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <Link
            to="/torneos"
            className="inline-flex min-h-11 shrink-0 items-center text-lg leading-relaxed font-bold focus-visible:outline focus-visible:outline-3 focus-visible:outline-white"
          >
            TorneoApp
          </Link>
          {usuario && (
            <div className="flex items-center gap-4">
              <span className="text-sm leading-relaxed">
                {usuario.nombre} · {usuario.rol}
              </span>
              <button
                type="button"
                onClick={logout}
                className="flex min-h-11 shrink-0 items-center rounded-md px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-white"
              >
                Cerrar sesión
              </button>
            </div>
          )}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/*"
        element={
          <RoleGuard>
            <AppShell>
              <Routes>
                <Route path="/" element={<Navigate to="/torneos" replace />} />
                <Route path="/torneos" element={<TorneosPage />} />
                <Route
                  path="/torneos/nuevo"
                  element={
                    <RoleGuard roles={['Coordinador']}>
                      <NuevoTorneoPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/torneos/:torneoId/editar"
                  element={
                    <RoleGuard roles={['Coordinador']}>
                      <EditarTorneoPage />
                    </RoleGuard>
                  }
                />
                {/* Páginas con el encabezado y las pestañas del torneo. */}
                <Route path="/torneos/:torneoId" element={<TorneoLayout />}>
                  <Route index element={<Navigate to="categorias" replace />} />
                  <Route
                    path="competidores"
                    element={
                      <RoleGuard roles={['Coordinador']}>
                        <CompetidoresPage />
                      </RoleGuard>
                    }
                  />
                  {/* Vista del Profesor: sus alumnos. La escuela la resuelve el backend desde el token. */}
                  <Route
                    path="mis-alumnos"
                    element={
                      <RoleGuard roles={['Profesor']}>
                        <MisAlumnosPage />
                      </RoleGuard>
                    }
                  />
                  <Route path="categorias" element={<CategoriasPage />} />
                  {/* Vista consolidada: todas las categorías del torneo; la activa va en ?categoria=<id>. */}
                  <Route path="llaves" element={<LlavesTorneoPage />} />
                </Route>
                {/* Formularios y vista unitaria: fuera de las pestañas, con su propio "Volver". */}
                <Route
                  path="/torneos/:torneoId/competidores/nuevo"
                  element={
                    <RoleGuard roles={['Coordinador']}>
                      <NuevoCompetidorPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/torneos/:torneoId/competidores/:competidorId/editar"
                  element={
                    <RoleGuard roles={['Coordinador']}>
                      <EditarCompetidorPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/torneos/:torneoId/categorias/nueva"
                  element={
                    <RoleGuard roles={['Coordinador']}>
                      <NuevaCategoriaPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/torneos/:torneoId/categorias/:categoriaId/editar"
                  element={
                    <RoleGuard roles={['Coordinador']}>
                      <EditarCategoriaPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/torneos/:torneoId/categorias/:categoriaId/llaves"
                  element={<LlavesCategoriaPage />}
                />
              </Routes>
            </AppShell>
          </RoleGuard>
        }
      />
    </Routes>
  );
}

export default App;
