"use client"

// components/Dashboard.tsx
// Combines: next/dynamic lazy loading + smart list rendering:
//   - <= 30 filtered results  → plain rendered list (fast, no overhead)
//   - >  30 filtered results  → VirtualList (only visible rows in DOM)

import { useEffect, useState, useMemo, useCallback } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import api from "@/services/api"
import { useAuth } from "@/context/AuthContext"
import VirtualList from "@/components/VirtualList"

const CATEGORY_MAP: Record<string, string> = {
  "2894d962-fbe4-41ed-bb27-35d5a1ab6fac": "Food",
  "8c2089c2-9d83-41ea-8e76-5b1357041f90": "Transport",
  "a2d1ae71-5e7f-4453-b43f-935351793f30": "Entertainment",
  "323e1412-8617-415a-adea-13d5ac29830a": "Shopping",
  "c6d13f23-557b-4976-a20d-ef66dacd429c": "Bills",
  "eaffe1b1-9340-46e7-a476-0b6c1fe7d8f8": "Salary",
}

const SALARY_CATEGORY_ID = "eaffe1b1-9340-46e7-a476-0b6c1fe7d8f8"
const VIRTUAL_THRESHOLD  = 30    // switch to virtual scroll above this count
const VIRTUAL_LIST_H     = 520   // px — height of virtual scroll window

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#f59e0b", Transport: "#22d3ee", Entertainment: "#a78bfa",
  Shopping: "#f472b6", Bills: "#fb923c", Salary: "#4ade80",
}

interface Transaction {
  id: string; user_id: string; category_id: string
  amount: number; type: "income" | "expense"
  description: string; created_at: string
}
interface TxForm { amount: string; category_id: string; description: string }

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

function getCatName(id: string) { return CATEGORY_MAP[id] ?? "Other" }
function fmt(n: number) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n) }
function fmtFull(n: number) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n) }
function fmtDate(d: string) { return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) }

function BarChart({ data, color = "#7c5cfc", height = 80 }: { data: { label: string; value: number }[]; color?: string; height?: number }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height, width: "100%" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, height: "100%", justifyContent: "flex-end" }}>
          <div title={`${d.label}: ${fmt(d.value)}`} style={{ width: "100%", borderRadius: "3px 3px 0 0", background: color, height: `${Math.max((d.value / max) * 100, 2)}%`, opacity: 0.85, transition: "height 0.4s ease" }} />
          <span style={{ fontSize: 9, color: "#444", textAlign: "center", lineHeight: 1 }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

function DualBarChart({ data, height = 100 }: { data: { label: string; income: number; expense: number }[]; height?: number }) {
  const max = Math.max(...data.flatMap(d => [d.income, d.expense]), 1)
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height, width: "100%" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, height: "100%", justifyContent: "flex-end" }}>
          <div style={{ display: "flex", gap: 2, alignItems: "flex-end", width: "100%", flex: 1 }}>
            <div title={`Income: ${fmt(d.income)}`} style={{ flex: 1, borderRadius: "3px 3px 0 0", background: "#4ade80", height: `${Math.max((d.income / max) * 100, 2)}%`, opacity: 0.8, transition: "height 0.4s ease" }} />
            <div title={`Expense: ${fmt(d.expense)}`} style={{ flex: 1, borderRadius: "3px 3px 0 0", background: "#f87171", height: `${Math.max((d.expense / max) * 100, 2)}%`, opacity: 0.8, transition: "height 0.4s ease" }} />
          </div>
          <span style={{ fontSize: 9, color: "#444", textAlign: "center" }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

function DonutChart({ segments, size = 120 }: { segments: { label: string; value: number; color: string }[]; size?: number }) {
  const total = segments.reduce((s, x) => s + x.value, 0)
  if (total === 0) return <div style={{ width: size, height: size, borderRadius: "50%", background: "#1a1a2e" }} />
  const r = 40, cx = 50, cy = 50, stroke = 16, circumference = 2 * Math.PI * r
  let offset = 0
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1a1a2e" strokeWidth={stroke} />
      {segments.map((seg, i) => {
        const pct = seg.value / total, dash = pct * circumference, gap = circumference - dash, rotation = offset * 360 - 90
        offset += pct
        return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={seg.color} strokeWidth={stroke} strokeDasharray={`${dash} ${gap}`} strokeDashoffset={0} transform={`rotate(${rotation} ${cx} ${cy})`}><title>{seg.label}: {fmt(seg.value)}</title></circle>
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="Syne,sans-serif">{segments.length}</text>
      <text x={cx} y={cy + 8} textAnchor="middle" fill="#555" fontSize="6" fontFamily="DM Sans,sans-serif">categories</text>
    </svg>
  )
}

function Sparkline({ data, color = "#7c5cfc", height = 50, width = 200 }: { data: number[]; color?: string; height?: number; width?: number }) {
  if (data.length < 2) return null
  const max = Math.max(...data, 1), min = Math.min(...data, 0), range = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * (height - 8) - 4}`).join(" ")
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={`0,${height} ${pts} ${width},${height}`} fill={color} fillOpacity="0.08" stroke="none" />
    </svg>
  )
}

// ── Transaction row — extracted so VirtualList can reuse it ─────
function TxRow({ t, canEdit, deletingId, onEdit, onDelete }: {
  t: Transaction; canEdit: boolean; deletingId: string | null
  onEdit: (t: Transaction) => void; onDelete: (id: string) => void
}) {
  const catName = getCatName(t.category_id)
  return (
    <div className="tx-row">
      <div className={`tx-icon ${t.type}`}>{t.type === "income" ? "↑" : "↓"}</div>
      <div className="tx-info">
        <div className="tx-desc">{t.description}</div>
        <div className="tx-meta">
          <span>{fmtDate(t.created_at)}</span>
          <span className="tx-cat-pill" style={{ color: CATEGORY_COLORS[catName] ?? "#888" }}>{catName}</span>
        </div>
      </div>
      <div className={`tx-amount ${t.type}`}>{t.type === "income" ? "+" : "−"}{fmtFull(Math.abs(t.amount))}</div>
      {canEdit && (
        <div className="tx-actions">
          <button className="icon-btn" onClick={() => onEdit(t)}>✎</button>
          <button className="icon-btn del" onClick={() => onDelete(t.id)} disabled={deletingId === t.id}>{deletingId === t.id ? "…" : "✕"}</button>
        </div>
      )}
    </div>
  )
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const router           = useRouter()
  const searchParams     = useSearchParams()

  const urlId    = searchParams.get("id")
  const targetId = urlId || user?.id

  const isReadOnly     = user?.role === "read-only"
  const isAdmin        = user?.role === "admin"
  const isOwnPage      = targetId === user?.id
  const canEdit        = !isReadOnly && (isAdmin || isOwnPage)
  const isViewingOther = !!urlId && urlId !== user?.id

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading]           = useState(true)
  const [filter, setFilter]             = useState<"all" | "income" | "expense">("all")
  const [search, setSearch]             = useState("")
  const [periodFilter, setPeriodFilter] = useState<"all" | "month" | "year">("month")
  const [activeChart, setActiveChart]   = useState<"monthly" | "trend">("monthly")
  const [showAdd, setShowAdd]           = useState(false)
  const [editTx, setEditTx]             = useState<Transaction | null>(null)
  const [deletingId, setDeletingId]     = useState<string | null>(null)
  const [txForm, setTxForm]             = useState<TxForm>({ amount: "", category_id: "", description: "" })
  const [submitting, setSubmitting]     = useState(false)
  const [formError, setFormError]       = useState("")

  const fetchData = useCallback(async () => {
    if (!targetId) return
    setLoading(true)
    try { const res = await api.get(`/transactions?user=${targetId}`); setTransactions(res.data) }
    finally { setLoading(false) }
  }, [targetId])

  useEffect(() => { fetchData() }, [fetchData])

  const totals = useMemo(() => {
    const income  = transactions.filter(t => t.type === "income").reduce((s, t) => s + Math.abs(t.amount), 0)
    const expense = transactions.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0)
    return { income, expense, net: income - expense }
  }, [transactions])

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {}
    transactions.filter(t => t.type === "expense").forEach(t => { const n = getCatName(t.category_id); map[n] = (map[n] || 0) + Math.abs(t.amount) })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value, color: CATEGORY_COLORS[label] ?? "#888" }))
  }, [transactions])

  const monthlyData = useMemo(() => {
    const now = new Date()
    const buckets: Record<string, { income: number; expense: number }> = {}
    for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); buckets[`${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`] = { income: 0, expense: 0 } }
    transactions.forEach(t => { const d = new Date(t.created_at); const k = `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; if (k in buckets) { if (t.type === "income") buckets[k].income += Math.abs(t.amount); else buckets[k].expense += Math.abs(t.amount) } })
    return Object.entries(buckets).map(([label, v]) => ({ label, ...v }))
  }, [transactions])

  const yearlyData = useMemo(() => {
    const year = new Date().getFullYear()
    const buckets = MONTHS.map(m => ({ label: m, income: 0, expense: 0 }))
    transactions.forEach(t => { const d = new Date(t.created_at); if (d.getFullYear() === year) { if (t.type === "income") buckets[d.getMonth()].income += Math.abs(t.amount); else buckets[d.getMonth()].expense += Math.abs(t.amount) } })
    return buckets
  }, [transactions])

  const dailySpend = useMemo(() => {
    const days = 14, buckets: number[] = Array(days).fill(0), now = Date.now()
    transactions.filter(t => t.type === "expense").forEach(t => { const diff = Math.floor((now - new Date(t.created_at).getTime()) / 86400000); if (diff >= 0 && diff < days) buckets[days - 1 - diff] += Math.abs(t.amount) })
    return buckets
  }, [transactions])

  const filtered = useMemo(() => {
    const now = new Date()
    return transactions
      .filter(t => filter === "all" || t.type === filter)
      .filter(t => { if (periodFilter === "month") { const d = new Date(t.created_at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() }; if (periodFilter === "year") return new Date(t.created_at).getFullYear() === now.getFullYear(); return true })
      .filter(t => t.description?.toLowerCase().includes(search.toLowerCase()) || getCatName(t.category_id).toLowerCase().includes(search.toLowerCase()))
  }, [transactions, filter, search, periodFilter])

  const openAdd  = () => { setTxForm({ amount: "", category_id: "", description: "" }); setFormError(""); setEditTx(null); setShowAdd(true) }
  const openEdit = useCallback((t: Transaction) => { setTxForm({ amount: String(t.amount), category_id: t.category_id, description: t.description }); setFormError(""); setEditTx(t); setShowAdd(true) }, [])

  const submitTx = async () => {
    if (!txForm.amount || !txForm.category_id || !txForm.description) { setFormError("All fields are required"); return }
    setSubmitting(true); setFormError("")
    try {
      const type = txForm.category_id === SALARY_CATEGORY_ID ? "income" : "expense"
      const payload = { amount: Number(txForm.amount), type, category_id: txForm.category_id, description: txForm.description, ...(isAdmin && targetId ? { user_id: targetId } : {}) }
      if (editTx) { await api.put(`/transactions/${editTx.id}`, payload) } else { await api.post("/transactions", payload) }
      setShowAdd(false); await fetchData()
    } catch { setFormError("Failed to save transaction") } finally { setSubmitting(false) }
  }

  const deleteTx = useCallback(async (id: string) => {
    setDeletingId(id)
    try { await api.delete(`/transactions/${id}`); await fetchData() } finally { setDeletingId(null) }
  }, [fetchData])

  const renderTxRow = useCallback((t: Transaction, _i: number) => (
    <TxRow t={t} canEdit={canEdit} deletingId={deletingId} onEdit={openEdit} onDelete={deleteTx} />
  ), [canEdit, deletingId, openEdit, deleteTx])

  const topCat = categoryTotals[0]
  const totalExpenseCats = categoryTotals.reduce((s, c) => s + c.value, 0)
  const useVirtual = filtered.length > VIRTUAL_THRESHOLD

  const banner = (() => {
    if (isReadOnly) return { show: true, bg: "rgba(34,211,238,0.05)", border: "rgba(34,211,238,0.15)", color: "#22d3ee", text: "👁 Read-only — you can view transactions but cannot make changes" }
    if (isAdmin && isViewingOther) return { show: true, bg: "rgba(245,158,11,0.05)", border: "rgba(245,158,11,0.2)", color: "#f59e0b", text: `👑 Admin mode — managing transactions for user: ${targetId}` }
    if (isViewingOther) return { show: true, bg: "rgba(124,92,252,0.07)", border: "rgba(124,92,252,0.15)", color: "#9b8cff", text: `👁 Viewing dashboard for user: ${targetId}` }
    return { show: false, bg: "", border: "", color: "", text: "" }
  })()

  return (
    <div style={{ minHeight: "100vh", background: "#080810", fontFamily: "'DM Sans', sans-serif", color: "#e0e0e0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar { width:4px; } ::-webkit-scrollbar-thumb { background:#1e1e30; border-radius:4px; }
        .topbar { background:#0d0d18; border-bottom:1px solid rgba(255,255,255,0.06); display:flex; align-items:center; justify-content:space-between; padding:0 32px; height:56px; position:sticky; top:0; z-index:50; }
        .brand { font-family:'Syne',sans-serif; font-size:18px; font-weight:800; color:#fff; } .brand span { color:#7c5cfc; }
        .topbar-right { display:flex; align-items:center; gap:10px; }
        .btn-sm { border-radius:8px; padding:6px 14px; font-size:13px; font-weight:500; cursor:pointer; font-family:inherit; border:1px solid transparent; transition:all 0.2s; }
        .btn-purple { background:linear-gradient(135deg,#7c5cfc,#5c9cff); color:#fff; border:none; } .btn-purple:hover { opacity:0.85; }
        .btn-ghost { background:rgba(255,255,255,0.05); border-color:rgba(255,255,255,0.08); color:#666; } .btn-ghost:hover { color:#ccc; }
        .btn-amber { background:rgba(245,158,11,0.1); border-color:rgba(245,158,11,0.25); color:#f59e0b; } .btn-amber:hover { background:rgba(245,158,11,0.18); }
        .btn-back { background:rgba(124,92,252,0.1); border-color:rgba(124,92,252,0.25); color:#c4b5fd; } .btn-back:hover { background:rgba(124,92,252,0.2); }
        .page { max-width:1100px; margin:0 auto; padding:32px 24px; }
        .greeting { margin-bottom:28px; animation:fadeUp 0.4s ease both; }
        .greeting h1 { font-family:'Syne',sans-serif; font-size:26px; font-weight:800; color:#fff; margin-bottom:3px; }
        .greeting p { font-size:13px; color:#555; }
        .stat-row { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:24px; }
        .stat-card { background:#0d0d18; border:1px solid rgba(255,255,255,0.06); border-radius:14px; padding:18px 20px; animation:fadeUp 0.4s ease both; position:relative; overflow:hidden; }
        .stat-label { font-size:11px; color:#555; text-transform:uppercase; letter-spacing:0.7px; margin-bottom:8px; }
        .stat-val { font-family:'Syne',sans-serif; font-size:22px; font-weight:800; }
        .stat-val.green { color:#4ade80; } .stat-val.red { color:#f87171; } .stat-val.purple { color:#c4b5fd; }
        .stat-sub { font-size:11px; color:#444; margin-top:5px; } .stat-spark { position:absolute; bottom:0; right:0; opacity:0.5; }
        .charts-row { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:24px; }
        .chart-card { background:#0d0d18; border:1px solid rgba(255,255,255,0.06); border-radius:14px; padding:20px; animation:fadeUp 0.45s ease both; }
        .chart-card.full { grid-column:1/-1; }
        .chart-title { font-size:12px; font-weight:600; color:#555; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; }
        .chart-tabs { display:flex; gap:3px; } .ctab { padding:4px 10px; border-radius:5px; font-size:11px; cursor:pointer; color:#444; border:none; background:none; font-family:inherit; } .ctab.active { background:rgba(124,92,252,0.15); color:#c4b5fd; }
        .legend { display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; } .legend-item { display:flex; align-items:center; gap:5px; font-size:11px; color:#555; } .legend-dot { width:8px; height:8px; border-radius:2px; }
        .cat-list { display:flex; flex-direction:column; gap:10px; } .cat-row { display:flex; align-items:center; gap:10px; }
        .cat-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; } .cat-name { font-size:13px; color:#bbb; flex:1; }
        .cat-bar-wrap { flex:2; background:rgba(255,255,255,0.04); border-radius:4px; height:6px; overflow:hidden; } .cat-bar { height:100%; border-radius:4px; transition:width 0.5s ease; }
        .cat-amt { font-family:'Syne',sans-serif; font-size:13px; font-weight:700; color:#888; min-width:60px; text-align:right; }
        .toolbar { display:flex; align-items:center; gap:10px; margin-bottom:16px; flex-wrap:wrap; }
        .search-wrap { position:relative; flex:1; min-width:160px; }
        .search-icon { position:absolute; left:11px; top:50%; transform:translateY(-50%); color:#333; pointer-events:none; }
        .search-input { width:100%; background:#0d0d18; border:1px solid rgba(255,255,255,0.07); border-radius:9px; padding:8px 12px 8px 32px; color:#e0e0e0; font-size:13px; font-family:inherit; outline:none; transition:border-color 0.2s; }
        .search-input:focus { border-color:rgba(124,92,252,0.4); } .search-input::placeholder { color:#333; }
        .filter-tabs { display:flex; gap:3px; background:#0d0d18; border-radius:8px; padding:3px; border:1px solid rgba(255,255,255,0.06); }
        .ftab { padding:5px 12px; border-radius:6px; font-size:12px; font-weight:500; cursor:pointer; color:#555; border:none; background:none; font-family:inherit; transition:all 0.18s; } .ftab.active { background:rgba(124,92,252,0.15); color:#c4b5fd; }
        .tx-card { background:#0d0d18; border:1px solid rgba(255,255,255,0.06); border-radius:14px; overflow:hidden; animation:fadeUp 0.5s ease both; }
        .tx-card-header { padding:14px 20px; border-bottom:1px solid rgba(255,255,255,0.05); display:flex; align-items:center; justify-content:space-between; }
        .tx-card-title { font-size:12px; font-weight:600; color:#555; text-transform:uppercase; letter-spacing:0.6px; }
        .virtual-badge { font-size:11px; color:#7c5cfc; background:rgba(124,92,252,0.1); padding:2px 8px; border-radius:20px; border:1px solid rgba(124,92,252,0.2); }
        .tx-row { display:flex; align-items:center; padding:13px 20px; border-bottom:1px solid rgba(255,255,255,0.03); gap:12px; transition:background 0.15s; height:64px; }
        .tx-row:hover { background:rgba(255,255,255,0.02); }
        .tx-icon { width:34px; height:34px; border-radius:9px; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700; flex-shrink:0; }
        .tx-icon.income { background:rgba(74,222,128,0.1); color:#4ade80; } .tx-icon.expense { background:rgba(248,113,113,0.1); color:#f87171; }
        .tx-info { flex:1; min-width:0; } .tx-desc { font-size:14px; color:#ccc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .tx-meta { font-size:11px; color:#444; margin-top:2px; display:flex; gap:6px; align-items:center; } .tx-cat-pill { background:rgba(255,255,255,0.04); padding:1px 7px; border-radius:20px; }
        .tx-amount { font-family:'Syne',sans-serif; font-size:14px; font-weight:700; flex-shrink:0; } .tx-amount.income { color:#4ade80; } .tx-amount.expense { color:#f87171; }
        .tx-actions { display:flex; gap:6px; opacity:0; transition:opacity 0.2s; } .tx-row:hover .tx-actions { opacity:1; }
        .icon-btn { background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.07); border-radius:6px; padding:4px 8px; cursor:pointer; font-size:12px; color:#666; transition:all 0.15s; }
        .icon-btn:hover { color:#ccc; } .icon-btn.del:hover { color:#f87171; border-color:rgba(248,113,113,0.3); background:rgba(248,113,113,0.07); }
        .empty { padding:44px; text-align:center; color:#333; } .empty-icon { font-size:32px; margin-bottom:10px; opacity:0.3; }
        .overlay { position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:100; display:flex; align-items:center; justify-content:center; padding:24px; animation:fadeIn 0.2s ease; }
        .modal { background:#111118; border:1px solid rgba(255,255,255,0.08); border-radius:16px; padding:28px; width:100%; max-width:420px; animation:slideUp 0.3s cubic-bezier(0.16,1,0.3,1) both; }
        .modal-title { font-family:'Syne',sans-serif; font-size:18px; font-weight:800; color:#fff; margin-bottom:4px; }
        .modal-sub { font-size:13px; color:#555; margin-bottom:20px; } .modal-banner { font-size:12px; padding:8px 12px; border-radius:8px; margin-bottom:16px; }
        .field { margin-bottom:16px; } .field-label { display:block; font-size:11px; font-weight:600; color:#555; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:7px; }
        .field-input { width:100%; background:#0e0e15; border:1px solid rgba(255,255,255,0.08); border-radius:9px; padding:11px 14px; color:#f0f0f0; font-size:14px; font-family:inherit; outline:none; transition:border-color 0.2s; }
        .field-input:focus { border-color:rgba(120,100,255,0.45); } .field-input::placeholder { color:#333; }
        .type-badge { padding:10px 14px; border-radius:9px; font-size:13px; border:1px solid rgba(255,255,255,0.06); display:inline-block; }
        .modal-actions { display:flex; gap:8px; margin-top:20px; }
        .modal-err { font-size:13px; color:#f87171; margin-bottom:12px; background:rgba(248,113,113,0.07); border:1px solid rgba(248,113,113,0.18); padding:9px 12px; border-radius:8px; }
        .btn-full { flex:1; padding:12px; border-radius:9px; font-size:14px; font-weight:600; font-family:inherit; cursor:pointer; border:none; transition:all 0.18s; }
        .btn-cancel { background:rgba(255,255,255,0.05); color:#666; } .btn-cancel:hover { color:#ccc; }
        .btn-save { background:linear-gradient(135deg,#7c5cfc,#5c9cff); color:#fff; } .btn-save:hover { opacity:0.88; } .btn-save:disabled { opacity:0.4; cursor:not-allowed; }
        .skeleton { background:linear-gradient(90deg,#111,#1a1a2e,#111); background-size:200%; animation:shimmer 1.5s infinite; border-radius:8px; }
        @keyframes shimmer { to { background-position:-200% 0; } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        @keyframes slideUp { from { opacity:0; transform:translateY(20px) } to { opacity:1; transform:translateY(0) } }
      `}</style>

      <div className="topbar">
        <div className="brand">Dash<span>.</span></div>
        <div className="topbar-right">
          {isAdmin && isViewingOther && <button className="btn-sm btn-amber" onClick={() => router.push("/admin")}>← Admin</button>}
          {!isAdmin && isViewingOther && <button className="btn-sm btn-back" onClick={() => router.back()}>← Back</button>}
          {canEdit && <button className="btn-sm btn-purple" onClick={openAdd}>+ Add Transaction</button>}
          <button className="btn-sm btn-ghost" onClick={() => { logout(); router.push("/login") }}>Sign out</button>
        </div>
      </div>

      {banner.show && <div style={{ background: banner.bg, borderBottom: `1px solid ${banner.border}`, padding: "9px 32px", fontSize: 13, color: banner.color, display: "flex", alignItems: "center", gap: 8 }}>{banner.text}</div>}

      <div className="page">
        <div className="greeting">
          <h1>{isAdmin && isViewingOther ? "Managing User Account" : isViewingOther ? "User Dashboard" : `Hey, ${user?.name?.split(" ")[0] ?? "there"} 👋`}</h1>
          <p>{isAdmin && isViewingOther ? `You have full control over this account (ID: ${targetId})` : isViewingOther ? `Viewing transactions for user ${targetId}` : "Your complete financial overview"}</p>
        </div>

        {loading ? (
          <div className="stat-row">{[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 88 }} />)}</div>
        ) : (
          <div className="stat-row">
            <div className="stat-card"><div className="stat-label">Total Income</div><div className="stat-val green">{fmt(totals.income)}</div><div className="stat-sub">{transactions.filter(t => t.type === "income").length} entries</div><div className="stat-spark"><Sparkline data={monthlyData.map(m => m.income)} color="#4ade80" height={44} width={90} /></div></div>
            <div className="stat-card" style={{ animationDelay: "0.08s" }}><div className="stat-label">Total Expenses</div><div className="stat-val red">{fmt(totals.expense)}</div><div className="stat-sub">{transactions.filter(t => t.type === "expense").length} entries</div><div className="stat-spark"><Sparkline data={monthlyData.map(m => m.expense)} color="#f87171" height={44} width={90} /></div></div>
            <div className="stat-card" style={{ animationDelay: "0.16s" }}><div className="stat-label">Net Balance</div><div className={`stat-val ${totals.net >= 0 ? "green" : "red"}`}>{fmt(totals.net)}</div><div className="stat-sub">income − expenses</div></div>
            <div className="stat-card" style={{ animationDelay: "0.24s" }}><div className="stat-label">Transactions</div><div className="stat-val purple">{transactions.length}</div><div className="stat-sub">{topCat ? `Top: ${topCat.label}` : "no expenses yet"}</div></div>
          </div>
        )}

        {!loading && (
          <>
            <div className="charts-row">
              <div className="chart-card">
                <div className="chart-title"><span>Income vs Expense</span><div className="chart-tabs"><button className={`ctab${activeChart === "monthly" ? " active" : ""}`} onClick={() => setActiveChart("monthly")}>6M</button><button className={`ctab${activeChart === "trend" ? " active" : ""}`} onClick={() => setActiveChart("trend")}>Year</button></div></div>
                <DualBarChart data={activeChart === "trend" ? yearlyData : monthlyData} height={110} />
                <div className="legend"><div className="legend-item"><div className="legend-dot" style={{ background: "#4ade80" }} />Income</div><div className="legend-item"><div className="legend-dot" style={{ background: "#f87171" }} />Expense</div></div>
              </div>
              <div className="chart-card">
                <div className="chart-title"><span>Category Breakdown</span></div>
                <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 16 }}>
                  <DonutChart segments={categoryTotals} size={100} />
                  <div style={{ flex: 1 }}>
                    {categoryTotals.slice(0, 3).map((c, i) => (
                      <div key={i} style={{ marginBottom: 6 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#999", marginBottom: 3 }}><span>{c.label}</span><span style={{ color: c.color, fontWeight: 600 }}>{totalExpenseCats > 0 ? Math.round(c.value / totalExpenseCats * 100) : 0}%</span></div>
                        <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 3, height: 5, overflow: "hidden" }}><div style={{ height: "100%", borderRadius: 3, background: c.color, width: `${totalExpenseCats > 0 ? (c.value / totalExpenseCats) * 100 : 0}%`, transition: "width 0.5s ease" }} /></div>
                      </div>
                    ))}
                    {categoryTotals.length === 0 && <div style={{ color: "#333", fontSize: 12 }}>No expense data yet</div>}
                  </div>
                </div>
              </div>
            </div>
            <div className="charts-row" style={{ marginBottom: 24 }}>
              <div className="chart-card"><div className="chart-title"><span>Monthly Expenses</span></div><BarChart data={monthlyData.map(m => ({ label: m.label, value: m.expense }))} color="#f87171" height={90} /></div>
              <div className="chart-card"><div className="chart-title"><span>Daily Spend — Last 14 Days</span></div><div style={{ paddingTop: 8 }}><Sparkline data={dailySpend} color="#7c5cfc" height={70} width={340} /></div><div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}><span style={{ fontSize: 11, color: "#333" }}>14 days ago</span><span style={{ fontSize: 11, color: "#333" }}>Today</span></div></div>
            </div>
            <div className="chart-card full" style={{ marginBottom: 24 }}>
              <div className="chart-title"><span>All Category Totals</span></div>
              {categoryTotals.length === 0 ? <div style={{ textAlign: "center", color: "#333", fontSize: 13, padding: "12px 0" }}>No expense data</div> : (
                <div className="cat-list">{categoryTotals.map((c, i) => (<div key={i} className="cat-row"><div className="cat-dot" style={{ background: c.color }} /><div className="cat-name">{c.label}</div><div className="cat-bar-wrap"><div className="cat-bar" style={{ width: `${totalExpenseCats > 0 ? (c.value / totalExpenseCats) * 100 : 0}%`, background: c.color }} /></div><div className="cat-amt">{fmt(c.value)}</div></div>))}</div>
              )}
            </div>
          </>
        )}

        <div className="toolbar">
          <div className="search-wrap">
            <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input className="search-input" placeholder="Search transactions…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="filter-tabs">{(["all","income","expense"] as const).map(f => <button key={f} className={`ftab${filter === f ? " active" : ""}`} onClick={() => setFilter(f)}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>)}</div>
          <div className="filter-tabs">{(["all","month","year"] as const).map(p => <button key={p} className={`ftab${periodFilter === p ? " active" : ""}`} onClick={() => setPeriodFilter(p)}>{p === "all" ? "All time" : p === "month" ? "This month" : "This year"}</button>)}</div>
        </div>

        <div className="tx-card">
          <div className="tx-card-header">
            <div className="tx-card-title">Transactions</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {useVirtual && <span className="virtual-badge">⚡ Virtual scroll</span>}
              <span style={{ fontSize: 12, color: "#444" }}>{filtered.length} results</span>
            </div>
          </div>

          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 16 }}>{[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 64, animationDelay: `${i * 0.07}s` }} />)}</div>
          ) : useVirtual ? (
            <VirtualList items={filtered} height={VIRTUAL_LIST_H} renderItem={renderTxRow}
              emptyState={<div className="empty"><div className="empty-icon">🧾</div><div style={{ fontSize: 14 }}>No transactions found</div></div>} />
          ) : filtered.length === 0 ? (
            <div className="empty"><div className="empty-icon">🧾</div><div style={{ fontSize: 14 }}>No transactions found</div></div>
          ) : (
            filtered.map((t) => <TxRow key={t.id} t={t} canEdit={canEdit} deletingId={deletingId} onEdit={openEdit} onDelete={deleteTx} />)
          )}
        </div>
      </div>

      {showAdd && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
          <div className="modal">
            <div className="modal-title">{editTx ? "Edit Transaction" : "New Transaction"}</div>
            <div className="modal-sub">{editTx ? "Update the details below" : "Fill in the details to add a transaction"}</div>
            {isAdmin && isViewingOther && <div className="modal-banner" style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.2)", color: "#f59e0b" }}>👑 Adding to user account: {targetId?.slice(0, 8)}…</div>}
            <div className="field"><label className="field-label">Category</label><select className="field-input" value={txForm.category_id} onChange={e => setTxForm(f => ({ ...f, category_id: e.target.value }))} style={{ appearance: "none", cursor: "pointer" }}><option value="">Select category</option>{Object.entries(CATEGORY_MAP).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
            <div className="field"><label className="field-label">Type</label><div className="type-badge" style={{ color: txForm.category_id === SALARY_CATEGORY_ID ? "#4ade80" : "#f87171", background: txForm.category_id === SALARY_CATEGORY_ID ? "rgba(74,222,128,0.07)" : "rgba(248,113,113,0.07)" }}>{txForm.category_id === SALARY_CATEGORY_ID ? "↑ Income" : "↓ Expense"}<span style={{ color: "#444", marginLeft: 8, fontSize: 11 }}>(auto from category)</span></div></div>
            <div className="field"><label className="field-label">Amount (USD)</label><input className="field-input" type="number" min="0" placeholder="0.00" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} /></div>
            <div className="field"><label className="field-label">Description</label><input className="field-input" placeholder="e.g. Dinner at restaurant" value={txForm.description} onChange={e => setTxForm(f => ({ ...f, description: e.target.value }))} /></div>
            {formError && <div className="modal-err">⚠ {formError}</div>}
            <div className="modal-actions">
              <button className="btn-full btn-cancel" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn-full btn-save" onClick={submitTx} disabled={submitting}>{submitting ? "Saving…" : editTx ? "Update" : "Add Transaction"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}