import { Link } from 'react-router-dom'

export default function UnauthorizedPage() {
  return (
    <main className="card">
      <h1>אין לך הרשאה למסך הזה</h1>
      <Link to="/login">חזרה למסך שלי</Link>
    </main>
  )
}
