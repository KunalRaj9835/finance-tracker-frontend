"use client"

import { useRouter } from "next/navigation"

export default function Home() {
  const router = useRouter()

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0f",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'DM Sans', sans-serif",
      padding: "24px",
      position: "relative",
      overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,300&family=Syne:wght@700;800&display=swap');

        html, body {
          background: #0a0a0f;
          margin: 0;
          padding: 0;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .bg-glow {
          position: fixed;
          border-radius: 50%;
          filter: blur(120px);
          pointer-events: none;
          z-index: 0;
        }
        .bg-glow-1 {
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(124,92,252,0.12) 0%, transparent 70%);
          top: -200px;
          left: -100px;
        }
        .bg-glow-2 {
          width: 500px;
          height: 500px;
          background: radial-gradient(circle, rgba(92,156,255,0.08) 0%, transparent 70%);
          bottom: -150px;
          right: -100px;
        }

        .noise {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          opacity: 0.025;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
          background-size: 128px 128px;
        }

        .content {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) both;
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(32px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: 100px;
          border: 1px solid rgba(124,92,252,0.3);
          background: rgba(124,92,252,0.08);
          font-size: 12px;
          color: #9b8cff;
          font-weight: 500;
          letter-spacing: 0.4px;
          margin-bottom: 32px;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) 0.05s both;
        }

        .dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #7c5cfc;
          animation: pulse 2s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.8); }
        }

        .headline {
          font-family: 'Syne', sans-serif;
          font-size: clamp(42px, 7vw, 76px);
          font-weight: 800;
          color: #fff;
          letter-spacing: -2px;
          line-height: 1.05;
          margin-bottom: 24px;
          max-width: 720px;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) 0.1s both;
        }

        .headline .gradient-text {
          background: linear-gradient(135deg, #7c5cfc 0%, #5c9cff 50%, #a78bfa 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .subtext {
          color: #555;
          font-size: clamp(15px, 2vw, 18px);
          font-weight: 400;
          line-height: 1.7;
          max-width: 460px;
          margin-bottom: 48px;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) 0.15s both;
        }

        .cta-group {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          justify-content: center;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) 0.2s both;
        }

        .btn-primary {
          padding: 14px 32px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #7c5cfc, #5c9cff);
          color: #fff;
          font-size: 15px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          letter-spacing: 0.2px;
          transition: opacity 0.2s, transform 0.15s, box-shadow 0.2s;
          box-shadow: 0 0 0 0 rgba(124,92,252,0);
        }
        .btn-primary:hover {
          opacity: 0.92;
          transform: translateY(-2px);
          box-shadow: 0 8px 32px rgba(124,92,252,0.35);
        }
        .btn-primary:active { transform: translateY(0); }

        .btn-secondary {
          padding: 14px 32px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.09);
          background: rgba(255,255,255,0.03);
          color: #aaa;
          font-size: 15px;
          font-weight: 500;
          font-family: inherit;
          cursor: pointer;
          letter-spacing: 0.2px;
          transition: all 0.2s;
          backdrop-filter: blur(4px);
        }
        .btn-secondary:hover {
          border-color: rgba(255,255,255,0.18);
          color: #fff;
          background: rgba(255,255,255,0.06);
          transform: translateY(-2px);
        }
        .btn-secondary:active { transform: translateY(0); }

        .divider-row {
          display: flex;
          align-items: center;
          gap: 16px;
          margin: 56px 0 40px;
          width: 100%;
          max-width: 480px;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) 0.25s both;
        }
        .divider-line {
          flex: 1;
          height: 1px;
          background: rgba(255,255,255,0.05);
        }
        .divider-label {
          font-size: 11px;
          color: #333;
          letter-spacing: 1px;
          text-transform: uppercase;
          font-weight: 500;
        }

        .features {
          display: flex;
          gap: 20px;
          flex-wrap: wrap;
          justify-content: center;
          max-width: 520px;
          animation: fadeUp 0.8s cubic-bezier(0.16,1,0.3,1) 0.3s both;
        }

        .feature-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          border-radius: 100px;
          border: 1px solid rgba(255,255,255,0.06);
          background: #111118;
          color: #444;
          font-size: 13px;
          font-weight: 400;
          transition: all 0.2s;
        }
        .feature-chip:hover {
          border-color: rgba(255,255,255,0.12);
          color: #666;
        }
        .feature-chip .icon {
          font-size: 14px;
          opacity: 0.7;
        }

        .footer-note {
          position: fixed;
          bottom: 24px;
          font-size: 12px;
          color: #2a2a35;
          letter-spacing: 0.3px;
          z-index: 1;
        }

        @media (max-width: 480px) {
          .cta-group { flex-direction: column; width: 100%; }
          .btn-primary, .btn-secondary { width: 100%; text-align: center; }
        }
      `}</style>

      {/* Fixed background — always #0a0a0f even on fast scroll */}
      <div className="noise" />
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />

      <div className="content">
        <div className="badge">
          <div className="dot" />
          Now in early access
        </div>

        <h1 className="headline">
          Your workspace,<br />
          <span className="gradient-text">reimagined.</span>
        </h1>

        <p className="subtext">
          A smarter platform for teams who move fast. Manage access, collaborate in real time, and stay in control.
        </p>

        <div className="cta-group">
          <button className="btn-primary" onClick={() => router.push("/register")}>
            Get started →
          </button>
          <button className="btn-secondary" onClick={() => router.push("/login")}>
            Sign in
          </button>
        </div>

        <div className="divider-row">
          <div className="divider-line" />
          <span className="divider-label">everything you need</span>
          <div className="divider-line" />
        </div>

        <div className="features">
          <div className="feature-chip"><span className="icon">👑</span> Admin controls</div>
          <div className="feature-chip"><span className="icon">👁</span> Read-only roles</div>
          <div className="feature-chip"><span className="icon">⚡</span> Instant access</div>
          <div className="feature-chip"><span className="icon">🔒</span> Secure by default</div>
        </div>
      </div>

      <div className="footer-note">© 2026 · Built with care</div>
    </div>
  )
}