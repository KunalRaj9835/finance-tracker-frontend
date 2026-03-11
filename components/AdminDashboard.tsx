"use client"

// components/AdminDashboard.tsx
// Moved here from app/admin/page.tsx so next/dynamic can lazy-load it.
// No logic changes from your original — just the file location changes.

import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation"
import api from "@/services/api"
import { useAuth } from "@/context/AuthContext"

interface User {
  id: string
  name: string
  email: string
  role: "admin" | "user" | "read-only"
  created_at: string
}

interface Transaction {
  id: string
  description: string
  amount: number
  type: "income" | "expense"
  category?: string
  category_id?: string
  created_at: string
}

interface Category {
  id: string
  name: string
}

interface UserSummary {
  income: number
  expense: number
  count: number
  topCategory: string
  recent: Transaction[]
}

const ROLE_COLORS: Record<string, string> = {
  admin: "#f59e0b",
  user: "#7c5cfc",
  "read-only": "#22d3ee",
}

const ROLE_BG: Record<string, string> = {
  admin: "rgba(245,158,11,0.1)",
  user: "rgba(124,92,252,0.1)",
  "read-only": "rgba(34,211,238,0.1)",
}

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
  const hue = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `hsl(${hue},55%,30%)`,
      border: `2px solid hsl(${hue},55%,45%)`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.35, fontWeight: 700, color: `hsl(${hue},80%,85%)`,
      flexShrink: 0, fontFamily: "'Syne', sans-serif",
    }}>{initials}</div>
  )
}

export default function AdminDashboard() {
  const router = useRouter()
  const { logout, user } = useAuth()
  const isReadOnly = user?.role === "read-only"

  const [users, setUsers] = useState<User[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState("")
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [summary, setSummary] = useState<UserSummary | null>(null)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingTx, setLoadingTx] = useState(false)
  const [panel, setPanel] = useState<"summary" | "edit">("summary")

  const [editForm, setEditForm] = useState({ name: "", email: "", role: "user" })
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)

  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.get("/users").then(res => setUsers(res.data)).finally(() => setLoadingUsers(false))
    api.get("/categories").then(res => setCategories(res.data)).catch(() => {})
  }, [])

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.includes(search.toLowerCase())
  )

  const getCategoryName = (tx: Transaction): string => {
    if (tx.category) return tx.category
    if (tx.category_id) {
      const found = categories.find(c => c.id === tx.category_id)
      return found?.name ?? "—"
    }
    return "—"
  }

  const selectUser = async (u: User) => {
    setSelectedUser(u)
    setEditForm({ name: u.name, email: u.email, role: u.role })
    setPanel(u.role === "read-only" ? "edit" : "summary")
    setConfirmDelete(false)
    setSaveMsg("")

    if (u.role === "read-only") {
      setSummary(null)
      setLoadingTx(false)
      return
    }

    setLoadingTx(true)
    setSummary(null)
    try {
      const res = await api.get(`/transactions?user=${u.id}`)
      const txs: Transaction[] = res.data

      const income  = txs.filter(t => t.type === "income").reduce((s, t) => s + Math.abs(t.amount), 0)
      const expense = txs.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0)

      const cats: Record<string, number> = {}
      txs.filter(t => t.type === "expense").forEach(t => {
        const name = getCategoryName(t)
        if (name && name !== "—") cats[name] = (cats[name] || 0) + Math.abs(t.amount)
      })

      const topCategory = Object.entries(cats).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"
      setSummary({ income, expense, count: txs.length, topCategory, recent: txs.slice(0, 5) })
    } catch {
      setSummary({ income: 0, expense: 0, count: 0, topCategory: "—", recent: [] })
    } finally {
      setLoadingTx(false)
    }
  }

  const saveEdit = async () => {
    if (!selectedUser) return
    setSaving(true)
    setSaveMsg("")
    try {
      await api.put(`/users/${selectedUser.id}`, editForm)
      setUsers(prev => prev.map(u => u.id === selectedUser.id ? { ...u, ...editForm } as User : u))
      setSelectedUser(prev => prev ? { ...prev, ...editForm } as User : prev)
      setSaveMsg("✓ Saved")
    } catch {
      setSaveMsg("✗ Failed to save")
    } finally {
      setSaving(false)
    }
  }

  const deleteUser = async () => {
    if (!selectedUser) return
    try {
      await api.delete(`/users/${selectedUser.id}`)
      setUsers(prev => prev.filter(u => u.id !== selectedUser.id))
      setSelectedUser(null)
      setSummary(null)
    } catch {}
  }

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n)

  const topbarLabel =
    user?.role === "admin" ? "Admin" :
    user?.role === "read-only" ? "Read Only" :
    "Dashboard"

  return (
    <div style={{ minHeight: "100vh", background: "#080810", fontFamily: "'DM Sans', sans-serif", color: "#e0e0e0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #222; border-radius: 4px; }

        .layout { display: grid; grid-template-columns: 280px 1fr; grid-template-rows: 56px 1fr; height: 100vh; }
        .topbar { grid-column: 1/-1; background: #0d0d18; border-bottom: 1px solid rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: space-between; padding: 0 28px; }
        .topbar-brand { font-family: 'Syne', sans-serif; font-size: 18px; font-weight: 800; color: #fff; letter-spacing: -0.5px; }
        .topbar-brand span { color: #7c5cfc; }
        .topbar-right { display: flex; align-items: center; gap: 16px; }
        .logout-btn { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #666; border-radius: 8px; padding: 6px 14px; font-size: 13px; cursor: pointer; font-family: inherit; transition: all 0.2s; }
        .logout-btn:hover { color: #ccc; border-color: rgba(255,255,255,0.15); }

        .sidebar { background: #0d0d18; border-right: 1px solid rgba(255,255,255,0.06); display: flex; flex-direction: column; overflow: hidden; }
        .search-wrap { padding: 16px; border-bottom: 1px solid rgba(255,255,255,0.05); position: relative; }
        .search-input { width: 100%; background: #111120; border: 1px solid rgba(255,255,255,0.08); border-radius: 9px; padding: 9px 12px 9px 34px; color: #e0e0e0; font-size: 13px; font-family: inherit; outline: none; transition: border-color 0.2s; }
        .search-input:focus { border-color: rgba(124,92,252,0.4); }
        .search-input::placeholder { color: #333; }
        .search-icon { position: absolute; left: 26px; top: 50%; transform: translateY(-50%); color: #333; pointer-events: none; }
        .user-list { overflow-y: auto; flex: 1; }
        .role-group-header { padding: 10px 16px 6px; font-size: 10px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; border-bottom: 1px solid rgba(255,255,255,0.04); position: sticky; top: 0; z-index: 1; }
        .user-row { display: flex; align-items: center; gap: 10px; padding: 11px 16px; cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.03); transition: background 0.15s; animation: fadeIn 0.3s ease both; }
        .user-row:hover { background: rgba(255,255,255,0.03); }
        .user-row.active { background: rgba(124,92,252,0.08); border-right: 2px solid #7c5cfc; }
        .user-row-info { flex: 1; min-width: 0; }
        .user-row-name { font-size: 13px; font-weight: 600; color: #ccc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .user-row-email { font-size: 11px; color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }

        .main { overflow-y: auto; padding: 32px; }
        .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: #333; gap: 12px; }
        .empty-icon { font-size: 48px; opacity: 0.3; }

        .user-header { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
        .user-header-info h2 { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; color: #fff; }
        .user-header-info p { font-size: 13px; color: #555; margin-top: 2px; }
        .member-since { font-size: 11px; color: #333; margin-top: 4px; }
        .header-actions { margin-left: auto; display: flex; gap: 8px; }

        .action-btn { padding: 8px 16px; border-radius: 9px; font-size: 13px; font-weight: 500; cursor: pointer; font-family: inherit; border: 1px solid transparent; transition: all 0.18s; }
        .btn-ghost { background: rgba(255,255,255,0.04); border-color: rgba(255,255,255,0.08); color: #888; }
        .btn-ghost:hover { color: #ccc; border-color: rgba(255,255,255,0.15); }
        .btn-primary { background: linear-gradient(135deg,#7c5cfc,#5c9cff); color: #fff; }
        .btn-primary:hover { opacity: 0.85; }
        .btn-danger { background: rgba(239,68,68,0.1); border-color: rgba(239,68,68,0.25); color: #f87171; }
        .btn-danger:hover { background: rgba(239,68,68,0.2); }
        .btn-confirm { background: #ef4444; color: #fff; }
        .btn-confirm:hover { background: #dc2626; }

        .tabs { display: flex; gap: 4px; margin-bottom: 24px; background: #0d0d18; border-radius: 10px; padding: 4px; border: 1px solid rgba(255,255,255,0.06); width: fit-content; }
        .tab { padding: 7px 18px; border-radius: 7px; font-size: 13px; font-weight: 500; cursor: pointer; color: #555; transition: all 0.18s; border: none; background: none; font-family: inherit; }
        .tab.active { background: rgba(124,92,252,0.15); color: #c4b5fd; }

        .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; margin-bottom: 24px; }
        .stat-card { background: #0d0d18; border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 18px 20px; animation: fadeUp 0.4s ease both; }
        .stat-label { font-size: 11px; color: #555; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 8px; }
        .stat-value { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; }
        .stat-value.green { color: #4ade80; }
        .stat-value.red { color: #f87171; }
        .stat-value.purple { color: #c4b5fd; }
        .stat-value.balance-pos { color: #4ade80; }
        .stat-value.balance-neg { color: #f87171; }
        .stat-sub { font-size: 12px; color: #444; margin-top: 4px; }

        .tx-list { background: #0d0d18; border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; overflow: hidden; }
        .tx-list-header { padding: 14px 20px; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: space-between; }
        .tx-list-title { font-size: 12px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.6px; }
        .tx-count-badge { font-size: 11px; color: #444; background: rgba(255,255,255,0.04); padding: 2px 8px; border-radius: 20px; }
        .tx-row { display: flex; align-items: center; gap: 12px; padding: 13px 20px; border-bottom: 1px solid rgba(255,255,255,0.03); animation: fadeUp 0.3s ease both; }
        .tx-row:last-child { border-bottom: none; }
        .tx-icon { width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; }
        .tx-icon.income { background: rgba(74,222,128,0.1); color: #4ade80; }
        .tx-icon.expense { background: rgba(248,113,113,0.1); color: #f87171; }
        .tx-info { flex: 1; min-width: 0; }
        .tx-desc { font-size: 14px; color: #bbb; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tx-meta { font-size: 11px; color: #444; margin-top: 3px; display: flex; gap: 8px; align-items: center; }
        .tx-cat { background: rgba(255,255,255,0.04); padding: 1px 7px; border-radius: 20px; }
        .tx-amount { font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 700; flex-shrink: 0; }
        .tx-amount.income { color: #4ade80; }
        .tx-amount.expense { color: #f87171; }

        .edit-form { background: #0d0d18; border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 24px; }
        .edit-field { margin-bottom: 18px; }
        .edit-label { display: block; font-size: 11px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 8px; }
        .edit-input { width: 100%; background: #111120; border: 1px solid rgba(255,255,255,0.08); border-radius: 9px; padding: 11px 14px; color: #e0e0e0; font-size: 14px; font-family: inherit; outline: none; transition: border-color 0.2s; }
        .edit-input:focus { border-color: rgba(124,92,252,0.4); }
        .edit-select { appearance: none; cursor: pointer; }
        .edit-actions { display: flex; align-items: center; gap: 10px; margin-top: 24px; }
        .save-msg { font-size: 13px; color: #4ade80; }
        .save-msg.err { color: #f87171; }

        .delete-zone { margin-top: 24px; background: rgba(239,68,68,0.04); border: 1px solid rgba(239,68,68,0.12); border-radius: 12px; padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; }
        .delete-label h4 { font-size: 14px; font-weight: 600; color: #f87171; margin-bottom: 3px; }
        .delete-label p { font-size: 12px; color: #555; }

        .readonly-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px 32px; gap: 14px; text-align: center; }
        .readonly-empty-icon { font-size: 40px; opacity: 0.25; }
        .readonly-empty-text { font-size: 14px; color: #333; }

        .skeleton { background: linear-gradient(90deg,#111,#1a1a2e,#111); background-size: 200%; animation: shimmer 1.5s infinite; border-radius: 6px; }
        @keyframes shimmer { to { background-position: -200% 0; } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
      `}</style>

      <div className="layout">
        {/* TOPBAR */}
        <div className="topbar">
          <div className="topbar-brand">{topbarLabel}<span>.</span></div>
          <div className="topbar-right">
            <span style={{ fontSize: 13, color: "#444" }}>{users.length} users</span>
            <button className="logout-btn" onClick={() => { logout(); router.push("/login") }}>Sign out</button>
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="sidebar">
          <div className="search-wrap">
            <svg className="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input ref={searchRef} className="search-input" placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="user-list">
            {loadingUsers ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 16 }}>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 52, animationDelay: `${i * 0.1}s` }} />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", color: "#333", fontSize: 13 }}>No users found</div>
            ) : (
              (["admin", "user", "read-only"] as const).map(role => {
                const group = filteredUsers.filter(u => u.role === role)
                if (group.length === 0) return null
                return (
                  <div key={role}>
                    <div className="role-group-header" style={{ color: ROLE_COLORS[role], background: ROLE_BG[role] }}>
                      {role === "read-only" ? "Read Only" : role.charAt(0).toUpperCase() + role.slice(1)} · {group.length}
                    </div>
                    {group.map((u, i) => (
                      <div
                        key={u.id}
                        className={`user-row${selectedUser?.id === u.id ? " active" : ""}`}
                        style={{ animationDelay: `${i * 0.04}s` }}
                        onClick={() => selectUser(u)}
                      >
                        <Avatar name={u.name} />
                        <div className="user-row-info">
                          <div className="user-row-name">{u.name}</div>
                          <div className="user-row-email">{u.email}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* MAIN */}
        <div className="main">
          {!selectedUser ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <div style={{ fontSize: 15, color: "#444" }}>Select a user to view their profile</div>
            </div>
          ) : (
            <>
              <div className="user-header">
                <Avatar name={selectedUser.name} size={48} />
                <div className="user-header-info">
                  <h2>{selectedUser.name}</h2>
                  <p>{selectedUser.email}</p>
                  <p className="member-since">
                    Member since {new Date(selectedUser.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                  </p>
                </div>
                <div style={{ color: ROLE_COLORS[selectedUser.role], background: ROLE_BG[selectedUser.role], fontSize: 12, padding: "4px 12px", borderRadius: 20, fontWeight: 600 }}>
                  {selectedUser.role}
                </div>
                <div className="header-actions">
                  {selectedUser.role !== "read-only" && (
                    <button className="action-btn btn-ghost" onClick={() => router.push(`/dashboard?id=${selectedUser.id}`)}>
                      ↗ View Dashboard
                    </button>
                  )}
                </div>
              </div>

              {!isReadOnly && (
                <div className="tabs">
                  {selectedUser.role !== "read-only" && (
                    <button className={`tab${panel === "summary" ? " active" : ""}`} onClick={() => setPanel("summary")}>Summary</button>
                  )}
                  <button className={`tab${panel === "edit" ? " active" : ""}`} onClick={() => setPanel("edit")}>Edit Profile</button>
                </div>
              )}

              {(panel === "summary" || isReadOnly) && (
                <>
                  {selectedUser.role === "read-only" ? (
                    <div className="readonly-empty">
                      <div className="readonly-empty-icon">🔒</div>
                      <div className="readonly-empty-text">Read-only users have no transaction data</div>
                    </div>
                  ) : loadingTx ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
                        {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 90 }} />)}
                      </div>
                      <div className="skeleton" style={{ height: 260 }} />
                    </div>
                  ) : summary && (
                    <>
                      <div className="stats-grid">
                        <div className="stat-card">
                          <div className="stat-label">Total Income</div>
                          <div className="stat-value green">{fmt(summary.income)}</div>
                          <div className="stat-sub">from salary</div>
                        </div>
                        <div className="stat-card" style={{ animationDelay: "0.08s" }}>
                          <div className="stat-label">Total Expenses</div>
                          <div className="stat-value red">{fmt(summary.expense)}</div>
                          <div className="stat-sub">{summary.count} transactions</div>
                        </div>
                        <div className="stat-card" style={{ animationDelay: "0.16s" }}>
                          <div className="stat-label">Balance</div>
                          <div className={`stat-value ${summary.income - summary.expense >= 0 ? "balance-pos" : "balance-neg"}`}>
                            {fmt(summary.income - summary.expense)}
                          </div>
                          <div className="stat-sub">income − expenses</div>
                        </div>
                        <div className="stat-card" style={{ animationDelay: "0.24s" }}>
                          <div className="stat-label">Top Category</div>
                          <div className="stat-value purple" style={{ fontSize: summary.topCategory.length > 8 ? 16 : 22, marginTop: 4 }}>
                            {summary.topCategory}
                          </div>
                          <div className="stat-sub">highest spending</div>
                        </div>
                      </div>

                      <div className="tx-list">
                        <div className="tx-list-header">
                          <div className="tx-list-title">Recent Transactions</div>
                          <div className="tx-count-badge">{summary.recent.length} shown</div>
                        </div>
                        {summary.recent.length === 0 ? (
                          <div style={{ padding: 32, textAlign: "center", color: "#333", fontSize: 13 }}>No transactions yet</div>
                        ) : summary.recent.map((t, i) => {
                          const catName = getCategoryName(t)
                          return (
                            <div key={t.id} className="tx-row" style={{ animationDelay: `${i * 0.07}s` }}>
                              <div className={`tx-icon ${t.type}`}>{t.type === "income" ? "↑" : "↓"}</div>
                              <div className="tx-info">
                                <div className="tx-desc">{t.description}</div>
                                <div className="tx-meta">
                                  <span>{new Date(t.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                                  {catName !== "—" && <span className="tx-cat">{catName}</span>}
                                </div>
                              </div>
                              <div className={`tx-amount ${t.type}`}>
                                {t.type === "income" ? "+" : "−"}{fmt(Math.abs(t.amount))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}
                </>
              )}

              {panel === "edit" && !isReadOnly && (
                <>
                  <div className="edit-form">
                    <div className="edit-field">
                      <label className="edit-label">Full Name</label>
                      <input className="edit-input" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div className="edit-field">
                      <label className="edit-label">Email Address</label>
                      <input className="edit-input" type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                    </div>
                    <div className="edit-field">
                      <label className="edit-label">Role</label>
                      <select className="edit-input edit-select" value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}>
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                        <option value="read-only">Read Only</option>
                      </select>
                    </div>
                    <div className="edit-actions">
                      <button className="action-btn btn-primary" onClick={saveEdit} disabled={saving}>
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                      {saveMsg && <span className={`save-msg${saveMsg.startsWith("✗") ? " err" : ""}`}>{saveMsg}</span>}
                    </div>
                  </div>

                  <div className="delete-zone">
                    <div className="delete-label">
                      <h4>Delete User</h4>
                      <p>This action is permanent and cannot be undone.</p>
                    </div>
                    {!confirmDelete ? (
                      <button className="action-btn btn-danger" onClick={() => setConfirmDelete(true)}>Delete user</button>
                    ) : (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="action-btn btn-ghost" onClick={() => setConfirmDelete(false)}>Cancel</button>
                        <button className="action-btn btn-confirm" onClick={deleteUser}>Yes, delete</button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}