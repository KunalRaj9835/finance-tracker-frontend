// components/AdminLoadingSkeleton.tsx
// Fallback for the Admin page dynamic import — matches the two-column layout

export default function AdminLoadingSkeleton() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#080810",
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <style>{`
        .skeleton {
          background: linear-gradient(90deg, #111, #1a1a2e, #111);
          background-size: 200%;
          animation: shimmer 1.5s infinite;
          border-radius: 6px;
        }
        @keyframes shimmer { to { background-position: -200% 0; } }
      `}</style>

      <div style={{
        display: "grid",
        gridTemplateColumns: "280px 1fr",
        gridTemplateRows: "56px 1fr",
        height: "100vh",
      }}>
        {/* Topbar */}
        <div style={{
          gridColumn: "1/-1",
          background: "#0d0d18",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 28px",
        }}>
          <div className="skeleton" style={{ width: 60, height: 20 }} />
          <div style={{ display: "flex", gap: 12 }}>
            <div className="skeleton" style={{ width: 60, height: 14 }} />
            <div className="skeleton" style={{ width: 80, height: 32, borderRadius: 8 }} />
          </div>
        </div>

        {/* Sidebar */}
        <div style={{
          background: "#0d0d18",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}>
          <div className="skeleton" style={{ height: 38, borderRadius: 9, marginBottom: 8 }} />
          {[...Array(7)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 52, animationDelay: `${i * 0.08}s` }} />
          ))}
        </div>

        {/* Main */}
        <div style={{ padding: 32, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12 }}>
            <div className="skeleton" style={{ width: 48, height: 48, borderRadius: "50%" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="skeleton" style={{ width: 160, height: 22 }} />
              <div className="skeleton" style={{ width: 120, height: 14 }} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 90 }} />
            ))}
          </div>
          <div className="skeleton" style={{ height: 280 }} />
        </div>
      </div>
    </div>
  )
}