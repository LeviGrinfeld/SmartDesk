import { createContext, useContext, useState } from 'react'
import { login } from './authService.js'
import { homePathFor } from './roles.js'

const STORAGE_KEY = 'currentUser'
const AuthContext = createContext(null)

function loadUser() {
  try {
    const user = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    return homePathFor(user?.role) ? user : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  // נשמר ב-sessionStorage כדי שרענון הדף לא ינתק את המשתמש
  const [user, setUser] = useState(loadUser)

  async function signIn(email, password) {
    const loggedIn = await login(email, password)
    if (!homePathFor(loggedIn.role)) {
      throw Object.assign(new Error('Unknown role'), { code: 'UNKNOWN_ROLE' })
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(loggedIn))
    setUser(loggedIn)
  }

  function signOut() {
    sessionStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
