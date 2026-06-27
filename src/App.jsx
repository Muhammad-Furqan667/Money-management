import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { AppDataProvider } from './context/AppDataContext'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import Spinner from './components/common/Spinner'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Income = lazy(() => import('./pages/Income'))
const Expenses = lazy(() => import('./pages/Expenses'))
const Budgets = lazy(() => import('./pages/Budgets'))
const Overtime = lazy(() => import('./pages/Overtime'))
const GroceryPlanner = lazy(() => import('./pages/GroceryPlanner'))
const Loans = lazy(() => import('./pages/Loans'))
const MonthlyHistory = lazy(() => import('./pages/MonthlyHistory'))
const GlobalSearch = lazy(() => import('./pages/GlobalSearch'))
const Settings = lazy(() => import('./pages/Settings'))

// Redirects an already-authenticated user away from the auth pages.
function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner fullPage size={36} />
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppDataProvider>
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
            <Suspense fallback={<Spinner fullPage size={36} />}>
              <Routes>
                <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
                <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/income" element={<Income />} />
                    <Route path="/expenses" element={<Expenses />} />
                    <Route path="/budgets" element={<Budgets />} />
                    <Route path="/overtime" element={<Overtime />} />
                    <Route path="/grocery" element={<GroceryPlanner />} />
                    <Route path="/loans" element={<Loans />} />
                    <Route path="/history" element={<MonthlyHistory />} />
                    <Route path="/search" element={<GlobalSearch />} />
                    <Route path="/settings" element={<Settings />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AppDataProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
