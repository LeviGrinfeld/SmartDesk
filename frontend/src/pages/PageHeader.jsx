import { useAuth } from '../auth/AuthContext.jsx'

export default function PageHeader({ title }) {
  const { user, signOut } = useAuth()
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        <p>שלום, {user.name}</p>
      </div>
      <button className="secondary" onClick={signOut}>
        יציאה
      </button>
    </header>
  )
}
