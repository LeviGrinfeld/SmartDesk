import { useAuth } from '../auth/AuthContext.jsx'

// מסך זמני, עד שהמסך האמיתי של כל תפקיד ייבנה
export default function PlaceholderPage({ title }) {
  const { user, signOut } = useAuth()
  return (
    <main className="card">
      <h1>{title}</h1>
      <p>שלום, {user.name}</p>
      <button onClick={signOut}>יציאה</button>
    </main>
  )
}
