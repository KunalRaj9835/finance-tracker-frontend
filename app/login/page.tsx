"use client"

import { useState } from "react"
import api from "@/services/api"
import { useAuth } from "@/context/AuthContext"
import { useRouter } from "next/navigation"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const res = await api.post("/auth/login", { email, password })
      const { token, user } = res.data

      // Store token for Bearer auth on subsequent requests
      login(res.data)
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`

      // Role-based redirect
      if (user.role === "admin") {
        router.push("/admin")
      } else if (user.role === "read-only") {
        router.push("/admin")
      } else {
        router.push(`/dashboard?id=${user.id}`)
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid email or password.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0f",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'DM Sans', sans-serif",
      padding: "24px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }

        .card {
          width: 100%;
          max-width: 420px;
          background: #111118;
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 20px;
          padding: 48px 40px;
          animation: slideUp 0.5s cubic-bezier(0.16,1,0.3,1) both;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .brand {
          font-family: 'Syne', sans-serif;
          font-size: 26px;
          font-weight: 800;
          color: #fff;
          letter-spacing: -0.5px;
          margin-bottom: 6px;
        }
        .subtitle {
          color: #555;
          font-size: 14px;
          margin-bottom: 36px;
        }

        .field { margin-bottom: 18px; }
        .label {
          display: block;
          font-size: 12px;
          font-weight: 500;
          color: #666;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          margin-bottom: 8px;
        }

        .input-wrap { position: relative; }
        .input {
          width: 100%;
          background: #0e0e15;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          padding: 13px 16px;
          color: #f0f0f0;
          font-size: 15px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input::placeholder { color: #333; }
        .input:focus {
          border-color: rgba(120,100,255,0.5);
          box-shadow: 0 0 0 3px rgba(120,100,255,0.08);
        }
        .input.has-toggle { padding-right: 46px; }

        .toggle-btn {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #444;
          display: flex;
          align-items: center;
          padding: 4px;
          transition: color 0.2s;
        }
        .toggle-btn:hover { color: #888; }

        .error {
          background: rgba(239,68,68,0.08);
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 10px;
          padding: 12px 14px;
          color: #f87171;
          font-size: 13px;
          margin-bottom: 20px;
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }

        .btn {
          width: 100%;
          padding: 14px;
          border-radius: 10px;
          border: none;
          background: linear-gradient(135deg, #7c5cfc, #5c9cff);
          color: #fff;
          font-size: 15px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          margin-top: 8px;
          letter-spacing: 0.2px;
          transition: opacity 0.2s, transform 0.15s;
        }
        .btn:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .btn:active:not(:disabled) { transform: translateY(0); }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .spinner {
          display: inline-block;
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          vertical-align: middle;
          margin-right: 8px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .register-link {
          text-align: center;
          margin-top: 24px;
          font-size: 13px;
          color: #444;
        }
        .register-link a {
          color: #9b8cff;
          text-decoration: none;
          font-weight: 500;
        }
        .register-link a:hover { text-decoration: underline; }

        .role-hint {
          display: flex;
          gap: 8px;
          margin-top: 20px;
          flex-wrap: wrap;
        }
        .badge {
          font-size: 11px;
          padding: 4px 10px;
          border-radius: 20px;
          border: 1px solid rgba(255,255,255,0.07);
          color: #444;
          background: #0e0e15;
        }
        .badge span { margin-right: 5px; }
      `}</style>

      <div className="card">
        <div className="brand">Welcome back</div>
        <div className="subtitle">Sign in to continue to your account</div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="label">Email address</label>
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="field">
            <label className="label">Password</label>
            <div className="input-wrap">
              <input
                className="input has-toggle"
                type={showPass ? "text" : "password"}
                placeholder="Your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="toggle-btn"
                onClick={() => setShowPass(s => !s)}
                aria-label="Toggle password visibility"
              >
                {showPass ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && <div className="error">⚠ {error}</div>}

          <button className="btn" type="submit" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? "Signing in…" : "Sign in →"}
          </button>
        </form>

        {/* Role redirect hints */}
        <div className="role-hint">
          <div className="badge"><span>👑</span>Admin → /admin</div>
          <div className="badge"><span>👤</span>User → /dashboard?id=…</div>
          <div className="badge"><span>👁</span>Read Only → /admin</div>
        </div>

        <div className="register-link">
          Don't have an account? <a href="/register">Create one</a>
        </div>
      </div>
    </div>
  )
}