"use client"

import { createContext, useContext, useEffect, useState } from "react"
import api from "@/services/api"

interface User {
  id: string
  name: string
  email: string
  role: "admin" | "user" | "read-only"
  created_at: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (data: { token: string; user: User }) => void
  logout: () => void
  isAdmin: boolean
  isReadOnly: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)

  // Rehydrate session on page refresh
  useEffect(() => {
    const storedToken = localStorage.getItem("token")
    const storedUser  = localStorage.getItem("user")

    if (storedToken && storedUser) {
      try {
        const parsedUser: User = JSON.parse(storedUser)
        setToken(storedToken)
        setUser(parsedUser)
        api.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`
      } catch {
        // Corrupted storage — wipe it
        localStorage.removeItem("token")
        localStorage.removeItem("user")
      }
    }
  }, [])

  const login = (data: { token: string; user: User }) => {
    localStorage.setItem("token", data.token)
    localStorage.setItem("user", JSON.stringify(data.user))
    api.defaults.headers.common["Authorization"] = `Bearer ${data.token}`
    setToken(data.token)
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    delete api.defaults.headers.common["Authorization"]
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      logout,
      isAdmin:    user?.role === "admin",
      isReadOnly: user?.role === "read-only",
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}