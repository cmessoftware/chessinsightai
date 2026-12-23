import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import { CssBaseline } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Componentes
import AppShell from './components/shared/AppShell.jsx'
import ProtectedRoute from './components/shared/ProtectedRoute.jsx'
import ErrorBoundary from './components/shared/ErrorBoundary.jsx'

// Páginas
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import InviteAcceptPage from './pages/InviteAcceptPage.jsx'
import ImportPage from './pages/ImportPage.jsx'
import LogViewerPage from './pages/LogViewerPage.jsx'
import ReportsModulePage from './pages/ReportsModulePage.jsx'
import UnauthorizedPage from './pages/UnauthorizedPage.jsx'
import AdminUserManagementPage from './pages/AdminUserManagementPage.jsx'
import AdminActivityLogPage from './pages/AdminActivityLogPage.jsx'
import AdminGroupsPage from './pages/AdminGroupsPage.jsx'
import InstructorGroupsPage from './pages/InstructorGroupsPage.jsx'
import FeedbackPage from './pages/FeedbackPage.jsx'
import CoachJobsPage from './pages/CoachJobsPage.jsx'
import CoachHomePage from './pages/CoachHomePage.jsx'
import CoachImportarPage from './pages/CoachImportarPage.jsx'
import CoachPartidasPage from './pages/CoachPartidasPage.jsx'
import CoachEstudiosPage from './pages/CoachEstudiosPage.jsx'
import CoachPgmPage from './pages/CoachPgmPage.jsx'
import CoachPgmPlayPage from './pages/CoachPgmPlayPage.jsx'
import CoachSparringPage from './pages/CoachSparringPage.jsx'
import CoachConfiguracionPage from './pages/CoachConfiguracionPage.jsx'
import CoachReviewPage from './pages/CoachReviewPage.jsx'
import CoachGameAnalysisPage from './pages/CoachGameAnalysisPage.jsx'
import CoachPositionPage from './pages/CoachPositionPage.jsx'
import CoachPositionStudyPage from './pages/CoachPositionStudyPage.jsx'
import ChangelogPage from './pages/ChangelogPage.jsx'
import RoadmapPendingChecklistPage from './pages/RoadmapPendingChecklistPage.jsx'
import RoadmapPendingChecklistCompactPage from './pages/RoadmapPendingChecklistCompactPage.jsx'

// Utilidades
import { logger } from './utils/helpers.js'

// Configuración de React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutos
    },
  },
})

// Tema personalizado
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
})

function App() {
  useEffect(() => {
    logger.info('app', 'Aplicación iniciada')
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <ErrorBoundary>
          <Router>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/invite/:token" element={<InviteAcceptPage />} />
              <Route path="/changelog" element={<ChangelogPage />} />
              <Route
                path="/changelog/pendientes"
                element={
                  <ProtectedRoute requiredPermission="admin">
                    <RoadmapPendingChecklistPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/changelog/pendientes/resumen"
                element={
                  <ProtectedRoute requiredPermission="admin">
                    <RoadmapPendingChecklistCompactPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              <Route element={<AppShell />}>
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <HomePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chess-board"
                  element={
                    <ProtectedRoute>
                      <Navigate to="/coach/position" replace />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chess-board/:gameId"
                  element={
                    <ProtectedRoute>
                      <Navigate to="/coach/position" replace />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/games"
                  element={
                    <ProtectedRoute>
                      <Navigate to="/coach/partidas" replace />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/import"
                  element={
                    <ProtectedRoute>
                      <Navigate to="/coach/importar" replace />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/import/legacy"
                  element={
                    <ProtectedRoute customCheck="hasAccessToImport">
                      <ImportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach"
                  element={
                    <ProtectedRoute>
                      <CoachHomePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/importar"
                  element={
                    <ProtectedRoute>
                      <CoachImportarPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/partidas"
                  element={
                    <ProtectedRoute>
                      <CoachPartidasPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/estudios"
                  element={
                    <ProtectedRoute>
                      <CoachEstudiosPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/pgm"
                  element={
                    <ProtectedRoute>
                      <CoachPgmPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/pgm/play/:gameId"
                  element={
                    <ProtectedRoute>
                      <CoachPgmPlayPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/sparring"
                  element={
                    <ProtectedRoute>
                      <CoachSparringPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/configuracion"
                  element={
                    <ProtectedRoute>
                      <CoachConfiguracionPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/import"
                  element={
                    <ProtectedRoute>
                      <Navigate to="/coach/importar" replace />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/jobs"
                  element={
                    <ProtectedRoute>
                      <CoachJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/position"
                  element={
                    <ProtectedRoute>
                      <CoachPositionPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/position/study"
                  element={
                    <ProtectedRoute>
                      <CoachPositionStudyPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/games/:gameId/analysis"
                  element={
                    <ProtectedRoute>
                      <CoachGameAnalysisPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach/games/:gameId/review"
                  element={
                    <ProtectedRoute>
                      <CoachReviewPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <ProtectedRoute customCheck="hasAccessToReports">
                      <ReportsModulePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reports/:reportId"
                  element={
                    <ProtectedRoute customCheck="hasAccessToReports">
                      <ReportsModulePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/logs"
                  element={
                    <ProtectedRoute requiredPermission="admin">
                      <LogViewerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute requiredPermission="admin">
                      <AdminUserManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/groups"
                  element={
                    <ProtectedRoute requiredPermission="admin">
                      <AdminGroupsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/instructor/groups"
                  element={
                    <ProtectedRoute requiredPermission="manage_student_groups">
                      <InstructorGroupsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/activity"
                  element={
                    <ProtectedRoute requiredPermission="admin">
                      <AdminActivityLogPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/admin/roles" element={<Navigate to="/admin/users" replace />} />
                <Route
                  path="/feedback"
                  element={
                    <ProtectedRoute>
                      <FeedbackPage />
                    </ProtectedRoute>
                  }
                />
              </Route>
            </Routes>
          </Router>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
