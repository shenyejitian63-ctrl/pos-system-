'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useApp, calcTaxBreakdown, formatElapsed } from '@/lib/store'
import type { Table, Order } from '@/types'
import GuestCountModal from '@/components/GuestCountModal'

// ---------------------------------------------------------------------------
// TableCard
// ---------------------------------------------------------------------------

function TableCard({
  table,
  order,
  onClick,
}: {
  table: Table
  order?: Order
  onClick: () => void
}) {
  const isOccupied = table.status === 'occupied'
  const total = order ? calcTaxBreakdown(order.items).total : 0

  return (
    <button
      onClick={onClick}
      className={[
        'w-full rounded-2xl p-4 text-left transition-all duration-150 border-2',
        'shadow-sm hover:shadow-md active:scale-95 select-none',
        isOccupied
          ? 'bg-red-50 border-red-200 hover:border-red-400'
          : 'bg-white border-gray-200 hover:border-emerald-400 hover:bg-emerald-50',
      ].join(' ')}
    >
      {/* テーブル名 + ステータスバッジ */}
      <div className="flex items-start justify-between mb-2">
        <span className="font-bold text-gray-900 text-xl">{table.name}</span>
        <span
          className={[
            'text-xs font-medium px-2 py-0.5 rounded-full',
            isOccupied
              ? 'bg-red-100 text-red-700'
              : 'bg-emerald-100 text-emerald-700',
          ].join(' ')}
        >
          {isOccupied ? '使用中' : '空席'}
        </span>
      </div>

      {/* 定員 */}
      <p className="text-xs text-gray-400 mb-2">
        定員 {table.capacity}名
      </p>

      {/* 使用中情報 */}
      {isOccupied && order && (
        <div className="pt-2 border-t border-red-100 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-700 font-medium">{order.numGuests}名</span>
            <span className="text-xs text-gray-500">{formatElapsed(order.startedAt)}</span>
          </div>
          <p className="text-base font-semibold text-red-700 tabular-nums">
            ¥{total.toLocaleString()}
          </p>
          <p className="text-xs text-gray-400">{order.items.length}品</p>
        </div>
      )}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function FloorPage() {
  const router = useRouter()
  const { state, openTable, getOrderByTableId } = useApp()

  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [showGuestModal, setShowGuestModal] = useState(false)

  const sections = useMemo(
    () => Array.from(new Set(state.tables.map(t => t.section))),
    [state.tables]
  )

  const stats = useMemo(() => {
    const occupied  = state.tables.filter(t => t.status === 'occupied').length
    const available = state.tables.filter(t => t.status === 'available').length
    const todayRevenue = Object.values(state.orders)
      .filter(o => o.status === 'closed')
      .reduce((sum, o) => sum + calcTaxBreakdown(o.items).total, 0)
    const todayGuests = Object.values(state.orders)
      .filter(o => o.status === 'closed')
      .reduce((sum, o) => sum + o.numGuests, 0)
    return { occupied, available, todayRevenue, todayGuests }
  }, [state.tables, state.orders])

  const handleTableClick = (table: Table) => {
    if (table.status === 'occupied') {
      router.push(`/orders/${table.id}`)
    } else if (table.status === 'available') {
      setSelectedTable(table)
      setShowGuestModal(true)
    }
  }

  const handleConfirmGuests = async (numGuests: number) => {
    if (!selectedTable) return
    await openTable(selectedTable.id, numGuests)
    setShowGuestModal(false)
    router.push(`/orders/${selectedTable.id}`)
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* ヘッダー */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-sm tracking-tight">POS</span>
            </div>
            <div>
              <h1 className="font-bold text-gray-900 leading-none">フロアマップ</h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date().toLocaleDateString('ja-JP', {
                  year: 'numeric', month: 'long', day: 'numeric', weekday: 'short',
                })}
              </p>
            </div>
          </div>

          {/* 統計 */}
          <div className="flex items-center gap-5 text-sm">
            <Stat label="使用中" value={`${stats.occupied}卓`} color="text-red-600" dot="bg-red-500" />
            <Stat label="空席"   value={`${stats.available}卓`} color="text-emerald-600" dot="bg-emerald-500" />
            <div className="hidden sm:block h-8 w-px bg-gray-200" />
            <Stat label="本日の売上" value={`¥${stats.todayRevenue.toLocaleString()}`} color="text-indigo-700" />
            <Stat label="本日の客数" value={`${stats.todayGuests}名`}                  color="text-gray-700" />
          </div>
        </div>
      </header>

      {/* フロアマップ本体 */}
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-10">
        {sections.map(section => {
          const tables = state.tables.filter(t => t.section === section)
          return (
            <section key={section}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-widest">
                  {section}
                </h2>
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400">
                  {tables.filter(t => t.status === 'occupied').length}/{tables.length} 使用中
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {tables.map(table => (
                  <TableCard
                    key={table.id}
                    table={table}
                    order={getOrderByTableId(table.id)}
                    onClick={() => handleTableClick(table)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </main>

      {/* 来店人数モーダル */}
      {showGuestModal && selectedTable && (
        <GuestCountModal
          table={selectedTable}
          onConfirm={handleConfirmGuests}
          onCancel={() => { setShowGuestModal(false); setSelectedTable(null) }}
        />
      )}
    </div>
  )
}

function Stat({
  label, value, color, dot,
}: {
  label: string; value: string; color: string; dot?: string
}) {
  return (
    <div className="text-right">
      <div className="flex items-center justify-end gap-1.5">
        {dot && <span className={`w-2 h-2 rounded-full ${dot}`} />}
        <span className={`font-semibold tabular-nums ${color}`}>{value}</span>
      </div>
      <p className="text-xs text-gray-400 leading-none mt-0.5">{label}</p>
    </div>
  )
}
