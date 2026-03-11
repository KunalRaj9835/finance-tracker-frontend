"use client"

// components/VirtualList.tsx
// A lightweight virtual scroller — only renders rows currently visible
// in the viewport. Replaces the paginated tx list in Dashboard.tsx
// when you have very large transaction sets (100s–1000s of rows).
//
// HOW IT WORKS:
//   - Measures the container height and each row height (ROW_H)
//   - Calculates which slice of `items` is currently in view
//   - Renders a tall spacer div to keep the scrollbar accurate
//   - Only the visible rows + OVERSCAN buffer are in the DOM
//
// USAGE in Dashboard.tsx:
//   import VirtualList from "@/components/VirtualList"
//
//   <VirtualList
//     items={filtered}          // your full filtered array
//     height={520}              // container height in px
//     renderItem={(t, i) => (   // same JSX you'd render per row
//       <div key={t.id} className="tx-row">…</div>
//     )}
//   />

import { useRef, useState, useCallback, useEffect } from "react"

const ROW_H  = 64   // px — must match your .tx-row height (padding 13px top+bottom + content)
const OVERSCAN = 5  // extra rows rendered above/below viewport for smooth scrolling

interface VirtualListProps<T> {
  items: T[]
  height: number                              // fixed container height in px
  renderItem: (item: T, index: number) => React.ReactNode
  emptyState?: React.ReactNode               // shown when items.length === 0
}

export default function VirtualList<T>({
  items,
  height,
  renderItem,
  emptyState,
}: VirtualListProps<T>) {
  const containerRef           = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)

  const totalHeight = items.length * ROW_H

  // Which rows are currently visible?
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN)
  const visibleCount = Math.ceil(height / ROW_H) + OVERSCAN * 2
  const endIdx = Math.min(items.length - 1, startIdx + visibleCount)

  const visibleItems = items.slice(startIdx, endIdx + 1)
  const offsetY = startIdx * ROW_H   // push visible rows down to their correct position

  const onScroll = useCallback(() => {
    if (containerRef.current) {
      setScrollTop(containerRef.current.scrollTop)
    }
  }, [])

  // Attach scroll listener
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [onScroll])

  // Scroll to top whenever items change (filter/search changed)
  useEffect(() => {
    if (containerRef.current) containerRef.current.scrollTop = 0
    setScrollTop(0)
  }, [items])

  if (items.length === 0) {
    return <>{emptyState}</>
  }

  return (
    <div
      ref={containerRef}
      style={{
        height,
        overflowY: "auto",
        position: "relative",
        // Custom scrollbar to match the rest of your UI
        scrollbarWidth: "thin",
        scrollbarColor: "#1e1e30 transparent",
      }}
    >
      {/* Full-height spacer — keeps scrollbar proportional */}
      <div style={{ height: totalHeight, position: "relative" }}>

        {/* Only render the visible slice, offset to correct scroll position */}
        <div style={{ position: "absolute", top: offsetY, left: 0, right: 0 }}>
          {visibleItems.map((item, i) => (
            <div key={startIdx + i} style={{ height: ROW_H, overflow: "hidden" }}>
              {renderItem(item, startIdx + i)}
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}