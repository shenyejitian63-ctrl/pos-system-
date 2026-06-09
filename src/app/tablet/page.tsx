'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useApp, calcTaxBreakdown, formatElapsed } from '@/lib/store'
import type { Table, Order } from '@/types'

// ─── ページ ────────────────────────────────────────────────────────────────

export default function TabletFloorPage() {
  const router = useRouter()
  const { state, getOrderByTableId } = useApp()

  const sections = useMemo(
    () => Array.from(new Set(state.tables.map(t => t.section))),
    [state.tables]
  )

  const stats = useMemo(() => {
    const occupied  = state.tables.filter(t => t.status === 'occupied').length
    const available = state.tables.filter(t => t.status === 'available').length
    const liveTotal = Object.values(state.orders)
      .filter(o => o.status === 'open')
      .reduce((sum, o) => sum + calcTaxBreakdown(o.items).total, 0)
    const closedRevenue = Object.values(state.orders)
      .filter(o => o.status === 'closed')
      .reduce((sum, o) => sum + calcTaxBreakdown(o.items).total, 0)
    return { occupied, available, liveTotal, closedRevenue }
  }, [state.tables, state.orders])

  return (
    <div className="h-screen bg-slate-900 text-white flex flex-col overflow-hidden">

      {/* ── ヘッダー ── */}
      <header className="shrink-0 bg-slate-800 border-b border-slate-700 px-8 py-4
                         flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-black text-sm tracking-tight">POS</span>
          </div>
          <div>
            <h1 className="font-bold text-white text-xl leading-none">レジ — フロアマップ</h1>
            <p className="text-slate-400 text-xs mt-0.5">
              {new Date().toLocaleDateString('ja-JP', {
                year: 'numeric', month: 'long', day: 'numeric', weekday: 'short',
              })}
            </p>
          </div>
        </div>

        {/* KPI バー */}
        <div className="flex items-center gap-6">
          <KpiChip
            icon="🔴"
            label="使用中"
            value={`${stats.occupied} 卓`}
            sub={`現在売上 ¥${stats.liveTotal.toLocaleString()}`}
          />
          <div className="w-px h-10 bg-slate-600" />
          <KpiChip
            icon="🟢"
            label="空席"
            value={`${stats.available} 卓`}
          />
          <div className="w-px h-10 bg-slate-600" />
          <KpiChip
            icon="💰"
            label="本日売上（確定）"
            value={`¥${stats.closedRevenue.toLocaleString()}`}
            highlight
          />
        </div>
      </header>

      {/* ── フロア本体 ── */}
      <main className="flex-1 overflow-y-auto p-8 space-y-10">
        {sections.map(section => {
          const tables = state.tables.filter(t => t.section === section)
          return (
            <section key={section}>
              <div className="flex items-center gap-4 mb-4">
                <h2 className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                  {section}
                </h2>
                <div className="flex-1 h-px bg-slate-700" />
                <span className="text-slate-500 text-xs">
                  {tables.filter(t => t.status === 'occupied').length}/{tables.length} 使用中
                </span>
              </div>

              <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {tables.map(table => (
                  <FloorTableCard
                    key={table.id}
                    table={table}
                    order={getOrderByTableId(table.id)}
                    onCheckout={() => router.push(`/tablet/checkout/${table.id}`)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </main>
    </div>
  )
}

// ─── テーブルカード ────────────────────────────────────────────────────────

function FloorTableCard({
  table, order, onCheckout,
}: {
  table: Table
  order: Order | undefined
  onCheckout: () => void
}) {
  const isOccupied = table.status === 'occupied'
  const breakdown  = order ? calcTaxBreakdown(order.items) : null

  return (
    <button
      onClick={isOccupied ? onCheckout : undefined}
      disabled={!isOccupied}
      className={[
        'w-full rounded-2xl border-2 p-5 text-left transition-all duration-150',
        isOccupied
          ? 'bg-slate-700 border-indigo-400 hover:border-indigo-300 hover:bg-slate-600 cursor-pointer'
          : 'bg-slate-800 border-slate-700 cursor-default opacity-60',
      ].join(' ')}
    >
      {/* テーブル名・バッジ */}
      <div className="flex items-start justify-between mb-3">
        <span className="font-black text-2xl text-white leading-none">{table.name}</span>
        <span className={[
          'text-[10px] font-bold px-2 py-0.5 rounded-full',
          isOccupied
            ? 'bg-indigo-500/30 text-indigo-300'
            : 'bg-slate-600 text-slate-400',
        ].join(' ')}>
          {isOccupied ? '使用中' : '空席'}
        </span>
      </div>

      <p className="text-slate-500 text-xs mb-3">定員 {table.capacity}名</p>

      {isOccupied && order && breakdown ? (
        <>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{order.numGuests}名</span>
            <span>{formatElapsed(order.startedAt)}</span>
          </div>
          <p className="text-xl font-bold text-emerald-400 tabular-nums">
            ¥{breakdown.total.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {order.items.reduce((s, i) => s + i.quantity, 0)}品
          </p>
          <div className="mt-3 pt-3 border-t border-slate-600">
            <span className="text-xs text-indigo-400 font-semibold">
              タップして会計 →
            </span>
          </div>
        </>
      ) : (
        <p className="text-slate-600 text-xs">注文なし</p>
      )}
    </button>
  )
}

// ─── KPI チップ ───────────────────────────────────────────────────────────

function KpiChip({
  icon, label, value, sub, highlight,
}: {
  icon: string
  label: string
  value: string
  sub?: string
  highlight?: boolean
}) {
  return (
    <div className="text-right">
      <div className="flex items-center gap-1.5 justify-end">
        <span className="text-base">{icon}</span>
        <span className={`font-bold text-lg tabular-nums ${highlight ? 'text-emerald-400' : 'text-white'}`}>
          {value}
        </span>
      </div>
      <p className="text-slate-400 text-xs">{label}</p>
      {sub && <p className="text-slate-500 text-xs">{sub}</p>}
    </div>
  )
}
