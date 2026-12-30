import { useCallback, useEffect, useState } from 'react'
import { AuthContext } from './authContextObject'
import {
  clearStoredAuth,
  getCurrentUser,
  getStoredToken,
  getStoredUser,
  loginUser,
  registerUser,
  setStoredAuth,
} from '../services/api'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(() => getStoredUser())
  const [loadingAuth, setLoadingAuth] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    const existingToken = getStoredToken()
    if (!existingToken) {
      return
    }

    let active = true
    getCurrentUser()
      .then((profile) => {
        if (!active || getStoredToken() !== existingToken) return
        setUser(profile)
        setStoredAuth(existingToken, profile)
      })
      .catch((err) => {
        if (!active || getStoredToken() !== existingToken) return
        if (err?.status === 401 || err?.status === 403) {
          clearStoredAuth()
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (active) setLoadingAuth(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password })
    setStoredAuth(data.access_token, data.user)
    setToken(data.access_token)
    setUser(data.user)
    setLoadingAuth(false)
    return data
  }, [])

  const register = useCallback(async ({ full_name, email, password, faculty }) => {
    const createdUser = await registerUser({ full_name, email, password, faculty })
    const loginData = await loginUser({ email, password })
    setStoredAuth(loginData.access_token, loginData.user)
    setToken(loginData.access_token)
    setUser(loginData.user)
    setLoadingAuth(false)
    return { createdUser, loginData }
  }, [])

  const logout = useCallback(() => {
    clearStoredAuth()
    setToken(null)
    setUser(null)
    setLoadingAuth(false)
  }, [])

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    loadingAuth,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
