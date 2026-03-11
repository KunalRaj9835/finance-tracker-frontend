
"use client"

// app/dashboard/page.tsx
// Wraps the heavy Dashboard component in next/dynamic so it is
// code-split into its own JS chunk and lazy-loaded on demand.

import dynamic from "next/dynamic"
import LoadingSkeleton from "@/components/LoadingSkeleton"

// next/dynamic is Next.js's built-in answer to React.lazy() + Suspense.
// The dashboard bundle (charts, hooks, all logic) is only downloaded
// when the user actually navigates to /dashboard.
const Dashboard = dynamic(
  () => import("@/components/Dashboard"),
  {
    loading: () => <LoadingSkeleton />,
    // ssr: false because the component uses browser APIs
    // (Date, window, useSearchParams) and is already "use client"
    ssr: false,
  }
)

export default function DashboardPage() {
  return <Dashboard />
}