// components/LoadingSkeleton.tsx
// Used as the fallback for all dynamic() imports

export default function LoadingSkeleton() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#080810",
      fontFamily: "'DM Sans', sans-serif",
      display: "flex",
      flexDirection: "column",
    }}>
      <style>{`
        .skeleton {
          background: linear-gradient(90deg, #111, #1a1a2e, #111);
          background-size: 200%;
          animation: shimmer 1.5s infinite;
          border-radius: 8px;
        }
        @keyframes shimmer { to { background-position: -200% 0; } }
      `}</style>

      {/* Topbar skeleton */}
      <div style={{
        height: 56,
        background: "#0d0d18",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 32px",
      }}>
        <div className="skeleton" style={{ width: 80, height: 22 }} />
        <div style={{ display: "flex", gap: 10 }}>
          <div className="skeleton" style={{ width: 120, height: 32, borderRadius: 8 }} />
          <div className="skeleton" style={{ width: 80, height: 32, borderRadius: 8 }} />
        </div>
      </div>

      {/* Content skeleton */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px", width: "100%" }}>
        {/* Greeting */}
        <div style={{ marginBottom: 28 }}>
          <div className="skeleton" style={{ width: 220, height: 32, marginBottom: 8 }} />
          <div className="skeleton" style={{ width: 160, height: 14 }} />
        </div>

        {/* Stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 88 }} />
          ))}
        </div>

        {/* Chart cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 24 }}>
          <div className="skeleton" style={{ height: 200 }} />
          <div className="skeleton" style={{ height: 200 }} />
        </div>

        {/* Transaction list */}
        <div className="skeleton" style={{ height: 320, borderRadius: 14 }} />
      </div>
    </div>
  )
}