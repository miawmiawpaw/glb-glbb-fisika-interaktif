import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

const AuthContext = createContext(null)

function readUser() {
  if (!localStorage.getItem('token')) return null
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)
  const [expired, setExpired] = useState(false)
  const login = useCallback((token, u) => {
    setExpired(false)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(u))
    setUser(u)
  }, [])
  const clear = useCallback((byExpiry) => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setExpired(byExpiry)
    setUser(null)
  }, [])
  const logout = useCallback(() => {
    sessionStorage.removeItem('resumeAttempt')
    clear(false)
  }, [clear])
  useEffect(() => {
    const onExpired = () => clear(true)
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [clear])
  const value = useMemo(() => ({ user, expired, login, logout }), [user, expired, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

export function RequireRole({ roles, children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!roles.includes(user.role)) {
    return (
      <section className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight">Tidak punya akses</h1>
        <p className="mt-2 text-muted-foreground">Akun Anda tidak memiliki izin untuk membuka halaman ini.</p>
      </section>
    )
  }
  return children
}
