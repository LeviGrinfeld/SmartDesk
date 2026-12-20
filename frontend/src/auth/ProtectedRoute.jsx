import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

// לא מחובר -> מסך כניסה. מחובר בתפקיד אחר -> מסך "אין הרשאה"
export default function ProtectedRoute({ role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to="/unauthorized" replace />
  return <Outlet />
}
