import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import { ROLES } from './auth/roles.js'
import ConnectionTestPage from './pages/ConnectionTestPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
import UnauthorizedPage from './pages/UnauthorizedPage.jsx'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* מסך בדיקת החיבור לשרת, לשימוש הצוות בפיתוח */}
        <Route path="/test" element={<ConnectionTestPage />} />

        <Route element={<ProtectedRoute role={ROLES.CUSTOMER} />}>
          <Route path="/customer" element={<PlaceholderPage title="מסך לקוח" />} />
        </Route>
        <Route element={<ProtectedRoute role={ROLES.AGENT} />}>
          <Route path="/agent" element={<PlaceholderPage title="מסך נציג שירות" />} />
        </Route>
        <Route element={<ProtectedRoute role={ROLES.MANAGER} />}>
          <Route path="/manager" element={<PlaceholderPage title="מסך מנהל חברה" />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  )
}
