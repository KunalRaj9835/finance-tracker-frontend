"use client"
// app/admin/page.tsx
// Same pattern — AdminDashboard is lazy-loaded on demand.

import dynamic from "next/dynamic"
import AdminLoadingSkeleton from "@/components/AdminLoadingSkeleton"

const AdminDashboard = dynamic(
  () => import("@/components/AdminDashboard"),
  {
    loading: () => <AdminLoadingSkeleton />,
    ssr: false,
  }
)

export default function AdminPage() {
  return <AdminDashboard />
}