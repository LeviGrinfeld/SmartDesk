import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { messageFor, validateLogin } from '../auth/loginErrors.js'
import { homePathFor } from '../auth/roles.js'

export default function LoginPage() {
  const { user, sessionExpired, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  // אחרי כניסה מוצלחת (או אם כבר מחוברים) עוברים למסך של התפקיד
  if (user) return <Navigate to={homePathFor(user.role)} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    const fieldErrors = validateLogin({ email, password })
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) return

    setLoading(true)
    try {
      await signIn(email.trim(), password)
    } catch (error) {
      setErrors({ form: messageFor(error) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="card">
      <h1>כניסה למערכת</h1>
      {sessionExpired && <p role="status">פג תוקף ההתחברות. יש להיכנס שוב</p>}
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">אימייל</label>
        <input
          id="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby="email-error"
        />
        <p id="email-error" className="error">
          {errors.email}
        </p>

        <label htmlFor="password">סיסמה</label>
        <input
          id="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
          aria-describedby="password-error"
        />
        <p id="password-error" className="error">
          {errors.password}
        </p>

        {errors.form && (
          <p role="alert" className="error">
            {errors.form}
          </p>
        )}
        <button type="submit" disabled={loading}>
          {loading ? 'מתחבר...' : 'כניסה'}
        </button>
      </form>
    </main>
  )
}
